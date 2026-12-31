import { and, asc, eq, gte, inArray, isNotNull, isNull, like, lte, ne, not, or, sql } from 'drizzle-orm'

import {
  type Alimento,
  alimenti,
  db,
  giornataPasti,
  giornate,
  ricettaIngredienti,
  ricette,
  sceltePiatti,
} from '@prontooo/db'
import { SENZA_LATTOSIO } from '@prontooo/db/alimenti'
import { type Carta, OLIO_ASSORBITO, conCereale, famiglieDi } from '@prontooo/db/carta'
import { PREFISSO_NOSTRE } from '@prontooo/db/nostre'

import { conviventi } from '../casa/archivio'
import { type MieiStrumenti } from '../cucina/strumenti'
import { inCasa } from '../dispensa/archivio'
import { urgenzaDi } from '../dispensa/modello'
import { arrotonda, nutrientiDi, sommaNutrienti } from '../lista/modello'
import { COMBINAZIONI, PREFISSO_COMBO } from '../mazzo/combinazioni'
import { type Etichettatura, propostaPerRicetta } from '../mazzo/etichette'
import { conQuestiStrumenti, perIlPeso, perPasto, senzaEsclusi } from '../mazzo/archivio'
import { propostaStagioni } from '../mazzo/stagioni'
import { attive, senzaLeEscluse } from '../nutrizione/attenuazioni'
import { nonMangia, singoli } from '../nutrizione/esclusioni'
import { bersagliPerFascia, datiCompleti, fabbisognoDi } from '../nutrizione/fabbisogno'
import { type Limiti, limitiPer, vuoleDimagrire } from '../nutrizione/limiti'
import { pesiDiScelta } from '../nutrizione/preferenze'
import { type Regime, corpoDi, regimeDi } from '../nutrizione/regime'
import { alimentiInOfferta } from '../offerte/archivio'
import { leggiProfilo } from '../profilo/leggi'
import { FASCE } from '../ricette/fasce'
import { porzioniVere } from '../ricette/porzioni'
import { entroIlTempo, maiDeciso, minutiDavvero, siPropone, tempoPerPasto, unaPerPiatto } from '../ricette/proponibili'

import {
  bersagliConPizza,
  bersagliDomenica,
  eLaPizza,
  perLaDomenica,
  pranzoDellaDomenica,
  scegliPizza,
  serataPizza,
  serviPizza,
} from './abitudini'
import { numeroDiRicetta } from './daRicetta'
import { type PastoComposto, difetti, miglioreGiornata, pranzoInDueTempi } from './giorno'
import type { Componente, TipoGiorno } from './modello'
import {
  type Contesto,
  type Ingrediente,
  type Piatto,
  type Uso,
  eLeggera,
  finestra,
  giornoDellaSettimana,
  scegliPiatto,
} from './piatti-scelti'
import { kcalComponenti, servi, vociDi } from './servi'

export type { PastoComposto }

const PREFISSO_CATALOGO = 'catalogo-'

/** Quante ricette del catalogo leggere quando il mazzo non basta. */
const CAMPIONE = 90

/** Con le offerte se ne leggono di piu': quelle scontate vanno trovate. */
const CAMPIONE_OFFERTE = 350

type Mondo = {
  vocabolario: Map<string, Alimento>
  perId: Map<number, Alimento>
  /** Le decisioni del mazzo: quelle volute e quelle scartate. */
  scelte: Map<string, { voluta: boolean; etichette: Etichettatura }>
  piatti: Piatto[]
  /** Le pizze stanno per conto loro: escono solo la sera della pizza. */
  pizze: Piatto[]
  contesto: Contesto
  /** I pasti di quel giorno che ci sono gia'. */
  stessoGiorno: (PastoComposto & { fermo: boolean; stato: string })[]
}

type RigaRicetta = {
  id: number
  piatto: number | null
  ordine: number | null
  titolo: string
  minuti: number | null
  porzioni: number | null
  kcal: string | null
  ruolo: string | null
  cotture: string[] | null
  etichette: string[]
  carta: Carta | null
}

export const CAMPI_RICETTA = {
  id: ricette.id,
  piatto: ricette.piatto,
  ordine: ricette.ordine,
  titolo: ricette.titolo,
  minuti: minutiDavvero,
  porzioni: ricette.porzioni,
  kcal: ricette.kcal,
  ruolo: ricette.ruolo,
  cotture: ricette.cotture,
  etichette: ricette.etichette,
  carta: ricette.carta,
}

/** Da righe del catalogo a piatti per una porzione, con una query sola. */
export async function comePiatti(
  righe: RigaRicetta[],
  scelte: Mondo['scelte'],
  perId: Map<number, Alimento>,
  gemello: (a: Alimento) => Alimento,
): Promise<Piatto[]> {
  if (righe.length === 0) return []

  const numeri = [...new Set(righe.map((r) => r.piatto).filter((n): n is number => n !== null))]
  const [ingredienti, uguali] = await Promise.all([
    db()
      .select({
        ricettaId: ricettaIngredienti.ricettaId,
        alimentoId: ricettaIngredienti.alimentoId,
        grammi: ricettaIngredienti.grammi,
      })
      .from(ricettaIngredienti)
      .where(
        inArray(
          ricettaIngredienti.ricettaId,
          righe.map((r) => r.id),
        ),
      )
      .orderBy(asc(ricettaIngredienti.posizione)),
    numeri.length === 0
      ? Promise.resolve([])
      : db()
          .select({ id: ricette.id, piatto: ricette.piatto })
          .from(ricette)
          .where(inArray(ricette.piatto, numeri)),
  ])
  const gemelle = new Map<number, string[]>()

  for (const g of uguali) {
    gemelle.set(g.piatto!, [...(gemelle.get(g.piatto!) ?? []), PREFISSO_CATALOGO + g.id])
  }

  const per = new Map<number, Ingrediente[]>()

  for (const i of ingredienti) {
    const alimento = i.alimentoId === null ? undefined : perId.get(i.alimentoId)

    if (!alimento) continue

    per.set(i.ricettaId, [
      ...(per.get(i.ricettaId) ?? []),
      { alimento: gemello(alimento), grammi: Number(i.grammi ?? 0) },
    ])
  }

  return righe.map((r) => {
    const chiave = PREFISSO_CATALOGO + r.id
    const scelta = scelte.get(chiave)
    const tutti = per.get(r.id) ?? []
    const porzioni = porzioniVere(r.porzioni, Number(r.kcal ?? 0), r.ruolo)

    return {
      chiave,
      gemelle: r.piatto === null ? undefined : gemelle.get(r.piatto),
      titolo: r.titolo,
      minuti: r.minuti,
      weekend: false,
      tuo: scelta?.voluta === true,
      cotture: r.cotture,
      porta: r.etichette,
      etichette:
        scelta?.voluta === true
          ? scelta.etichette
          : {
              ...propostaPerRicetta(
                r.ruolo,
                tutti.map((i) => i.alimento.gruppo),
                r.carta ? conCereale(r.carta) : undefined,
              ),
              stagioni: propostaStagioni(
                r.titolo,
                tutti.map((i) => i.alimento.nome),
              ),
            },
      ingredienti: tutti
        .filter((i) => i.grammi > 0)
        .map((i) => ({ ...i, grammi: i.grammi / porzioni }))
        // L'olio per friggere sta scritto a mezzi litri e resta in padella:
        // nel piatto ne arriva un cucchiaio.
        .map((i) =>
          r.cotture?.includes('fritto') && i.alimento.gruppo === 'grasso'
            ? { ...i, grammi: Math.min(i.grammi, OLIO_ASSORBITO) }
            : i,
        ),
    }
  })
}

/**
 * Se dello stesso piatto ne hai tenute due, vale la migliore.
 *
 * Solo se le hai messe negli stessi pasti: il riso la sera e la pasta a pranzo
 * sono due risposte diverse. Le tue scelte restano dove sono, non si toccano.
 */
function unaPerScelta(righe: RigaRicetta[], scelte: Mondo['scelte']): RigaRicetta[] {
  const viste = new Set<string>()

  return [...righe]
    .sort((a, b) => (a.ordine ?? 0) - (b.ordine ?? 0))
    .filter((r) => {
      if (r.piatto === null) return true

      const fasce = scelte.get(PREFISSO_CATALOGO + r.id)?.etichette.fasce ?? []
      const chiave = `${r.piatto}|${[...fasce].sort().join()}`

      return !viste.has(chiave) && viste.add(chiave)
    })
}

/** Le combinazioni di colazione e merenda come piatti, tue e proposte. */
function combinazioni(
  scelte: Mondo['scelte'],
  vocabolario: Map<string, Alimento>,
  gemello: (a: Alimento) => Alimento,
): Piatto[] {
  return COMBINAZIONI.filter((c) => scelte.get(PREFISSO_COMBO + c.id)?.voluta !== false).map((c) => {
    const scelta = scelte.get(PREFISSO_COMBO + c.id)

    return {
      chiave: PREFISSO_COMBO + c.id,
      titolo: c.titolo,
      minuti: c.minuti,
      weekend: c.weekend === true,
      tuo: scelta !== undefined,
      etichette: scelta?.etichette ?? {
        fasce: [...c.fasce],
        portata: null,
        lavoro: false,
        stagioni: propostaStagioni(
          c.titolo,
          c.alimenti.map((a) => a.nome),
        ),
      },
      ingredienti: c.alimenti.flatMap((a) => {
        const alimento = vocabolario.get(a.nome)

        return alimento ? [{ alimento: gemello(alimento), grammi: a.quantita }] : []
      }),
    }
  })
}

type ProfiloLetto = Awaited<ReturnType<typeof leggiProfilo>>

/** Il fabbisogno del giorno, o niente se mancano i dati del corpo. */
export function fabbisognoOggi(p: ProfiloLetto, tipoGiorno: TipoGiorno = 'standard') {
  const corpo = corpoDi(p)
  const fattore = tipoGiorno === 'on' ? 1.12 : tipoGiorno === 'off' ? 0.92 : 1

  return datiCompleti(corpo) ? fabbisognoDi(corpo, fattore) : null
}

/** Di chi non ha detto quanto pesa si sa solo che e' un adulto. */
const GENERICO = { giornaliero: 2000, proteine: 80 }

function bersagliOggi(p: ProfiloLetto, tipoGiorno: TipoGiorno, fasce: string[]) {
  return bersagliPerFascia(
    fabbisognoOggi(p, tipoGiorno) ?? GENERICO,
    fasce,
    p?.impostazione === 'leggera_sera',
  )
}

/**
 * Il giorno secondo le tue abitudini: la pizza, il pranzo della domenica.
 *
 * Una pizza che non puoi mangiare non c'e', e allora e' un giorno come gli
 * altri: le esclusioni vengono prima di qualunque abitudine.
 */
function giornoTuo(p: ProfiloLetto, data: string, tipoGiorno: TipoGiorno, mondo: Mondo) {
  const fasce: string[] = fasceDi(p)
  const f = fabbisognoOggi(p, tipoGiorno) ?? GENERICO
  const pizza =
    fasce.includes('cena') && serataPizza(p?.abitudini, data) ? scegliPizza(mondo.pizze, mondo.contesto) : null
  const domenica =
    fasce.includes('pranzo') && pranzoDellaDomenica(p?.abitudini, data, p?.giorniFuoriPranzo)

  return {
    pizza,
    domenica,
    bersagli: pizza
      ? bersagliConPizza(f, fasce, pizza)
      : domenica
        ? bersagliDomenica(f, fasce)
        : bersagliOggi(p, tipoGiorno, fasce),
  }
}

function fasceDi(p: ProfiloLetto) {
  return FASCE.filter((f) => !p || p.fasceAttive.length === 0 || p.fasceAttive.includes(f))
}

/** Quello che del profilo cambia i piatti e le dosi. */
export function manieraDi(
  p: ProfiloLetto,
  tipoGiorno: TipoGiorno = 'standard',
): { strumenti: MieiStrumenti; dimagrire: boolean; limiti: Limiti; regime: Regime } {
  const dimagrire = vuoleDimagrire(p)

  return {
    strumenti: p?.strumenti,
    dimagrire,
    limiti: limitiPer(fabbisognoOggi(p, tipoGiorno)?.giornaliero ?? GENERICO.giornaliero, dimagrire),
    regime: regimeDi(p),
  }
}

/** Tutto quello che serve a scegliere, letto una volta per giornata. */
async function leggiMondo(
  utenteId: number,
  data: string,
  conLeOfferte = false,
  tipoGiorno: TipoGiorno = 'standard',
): Promise<Mondo> {
  const p = await leggiProfilo(utenteId)
  const settimane = p?.settimaneAntiRipetizione ?? 3
  const { da, a } = finestra(data, settimane)
  const esclusioni = nonMangia(p)
  const attenuazioni = senzaLeEscluse(p?.attenuazioni ?? [], esclusioni)
  const cambiaIlLattosio =
    attive(attenuazioni, 'sostituisci').includes('lattosio') || esclusioni.includes('lattosio')

  const [tutti, decise, giorni, scorte, pesi, casa, offerte] = await Promise.all([
    db().select().from(alimenti),
    db().select().from(sceltePiatti).where(eq(sceltePiatti.utenteId, utenteId)),
    db()
      .select({
        data: giornate.data,
        fascia: giornataPasti.fascia,
        chiave: giornataPasti.ricettaLibro,
        previsti: giornataPasti.previsti,
        stato: giornataPasti.stato,
        bloccato: giornataPasti.bloccato,
      })
      .from(giornataPasti)
      .innerJoin(giornate, eq(giornate.id, giornataPasti.giornataId))
      .where(
        and(eq(giornate.utenteId, utenteId), gte(giornate.data, da), lte(giornate.data, a)),
      ),
    inCasa(utenteId),
    pesiDiScelta(utenteId),
    conviventi(utenteId),
    conLeOfferte ? alimentiInOfferta(utenteId) : undefined,
  ])

  const perId = new Map(tutti.map((x) => [x.id, x]))
  const vocabolario = new Map(tutti.map((x) => [x.nome, x]))
  // Quello che non ti piace non si scambia: resta com'e', e il piatto cade.
  const nonPiace = new Set(singoli(esclusioni))
  const gemello = (x: Alimento) =>
    cambiaIlLattosio && !nonPiace.has(x.nome) ? (vocabolario.get(SENZA_LATTOSIO[x.nome] ?? '') ?? x) : x

  const scelte: Mondo['scelte'] = new Map(
    decise.map((d) => [
      d.chiave,
      {
        voluta: d.voluta,
        etichette: {
          fasce: d.fasce,
          portata: d.portata,
          lavoro: d.lavoro,
          stagioni: d.stagioni,
        } as Etichettatura,
      },
    ]),
  )

  const tenute = [...scelte.entries()]
    .filter(([, s]) => s.voluta)
    .map(([k]) => numeroDiRicetta(k))
    .filter((n): n is number => n !== null)

  const tempo = tempoPerPasto(p)
  const buona = and(
    siPropone,
    isNotNull(ricette.normalizzataIl),
    sql`jsonb_array_length(${ricette.posti}) > 0`,
    or(isNull(ricette.creataDa), inArray(ricette.creataDa, casa)),
  )
  const tutte = and(
    buona,
    ...senzaEsclusi(esclusioni),
    ...conQuestiStrumenti(p?.strumenti),
    ...(vuoleDimagrire(p) ? perIlPeso(p?.strumenti) : []),
    // Ne' quelle su cui hai gia' detto la tua, ne' le loro gemelle.
    maiDeciso(utenteId),
    ne(ricette.ruolo, 'pizza'),
  )
  const nostra = like(ricette.fonteUrl, `${PREFISSO_NOSTRE}%`)
  // Del catalogo si pesca solo fra le schede complete: foto, calorie che
  // tornano, e adatte a quello per cui mangi. Le nostre invece vanno bene
  // tutte: sono quelle che riempiono i buchi.
  const completa = and(
    inArray(ricette.ruolo, ['primo', 'secondo', 'piatto_unico']),
    sql`${ricette.carta} -> 'adatta' ? ${regimeDi(p).meta}`,
    isNotNull(ricette.immagineUrl),
    isNotNull(ricette.kcal),
    sql`jsonb_array_length(${ricette.passaggi}) > 0`,
  )
  // Un piatto solo, scelto pasto per pasto: a pranzo le linguine zucchine e
  // gamberetti, e a chi ha quaranta minuti quelle che si fanno in quaranta.
  const proposte = or(
    ...(['pranzo', 'cena'] as const).map((f) =>
      unaPerPiatto(tutte, or(nostra, completa), perPasto(f), entroIlTempo(tempo[f]!)),
    ),
  )

  const [sue, nostre, campione, pizze] = await Promise.all([
    tenute.length === 0
      ? Promise.resolve([])
      : db().select(CAMPI_RICETTA).from(ricette).where(and(buona, inArray(ricette.id, tenute))),
    db()
      .select(CAMPI_RICETTA)
      .from(ricette)
      .where(and(nostra, proposte)),
    db()
      .select(CAMPI_RICETTA)
      .from(ricette)
      .where(and(not(nostra), proposte))
      .orderBy(sql`random()`)
      .limit(conLeOfferte ? CAMPIONE_OFFERTE : CAMPIONE),
    serataPizza(p?.abitudini, data)
      ? db()
          .select(CAMPI_RICETTA)
          .from(ricette)
          .where(and(buona, eq(ricette.ruolo, 'pizza')))
          .orderBy(asc(ricette.id))
      : Promise.resolve([]),
  ])

  // Quello che hai gia' impegnato in altri giorni non e' piu' "da salvare":
  // gli spinaci di lunedi' non devono tirare anche il piatto di martedi'.
  const impegnati = new Map<number, number>()

  for (const g of giorni) {
    if (g.stato !== 'previsto' || g.data === data) continue
    for (const k of g.previsti) {
      if (k.alimentoId !== null) {
        impegnati.set(k.alimentoId, (impegnati.get(k.alimentoId) ?? 0) + k.quantita)
      }
    }
  }

  const casaPer = new Map<number, number | null>()

  for (const s of scorte) {
    if (s.alimentoId === null || urgenzaDi(s.scadenza, s.tipoScadenza, data) === 'scaduto') continue

    if (s.unita !== 'pz') {
      const impegno = impegnati.get(s.alimentoId) ?? 0

      if (impegno >= s.quantita * 0.8) {
        impegnati.set(s.alimentoId, impegno - s.quantita)
        continue
      }
    }

    // `inCasa` torna gia' dalla scadenza piu' vicina: vale la prima.
    if (casaPer.has(s.alimentoId)) continue

    casaPer.set(
      s.alimentoId,
      s.scadenza === null || s.luogo === 'freezer'
        ? null
        : Math.round((Date.parse(s.scadenza) - Date.parse(data)) / 864e5),
    )
  }

  const usi: Uso[] = giorni.map((g) => {
    const famiglie = famiglieDi(vociDi(g.previsti, perId))

    return {
      data: g.data,
      chiave: g.chiave,
      // A colazione si contano solo i salumi: il toast col prosciutto e' una
      // delle volte della settimana, lo yogurt no.
      famiglie: eLeggera(g.fascia) ? famiglie.filter((f) => f === 'salumi') : famiglie,
      accanto: [...new Set(g.previsti.map((k) => k.da).filter((d): d is string => numeroDiRicetta(d ?? null) !== null))],
      alimenti: eLeggera(g.fascia)
        ? []
        : g.previsti.map((k) => k.alimentoId).filter((i): i is number => i !== null),
    }
  })

  return {
    vocabolario,
    perId,
    scelte,
    stessoGiorno: giorni
      .filter((g) => g.data === data)
      .map((g) => ({
        fascia: g.fascia,
        componenti: g.previsti,
        ricetta: g.chiave,
        stato: g.stato,
        fermo: g.stato !== 'previsto' || g.bloccato,
      })),
    pizze: await comePiatti(
      pizze.filter((r) => scelte.get(PREFISSO_CATALOGO + r.id)?.voluta !== false),
      scelte,
      perId,
      gemello,
    ),
    piatti: [
      ...combinazioni(scelte, vocabolario, gemello),
      ...(await comePiatti([...unaPerScelta(sue, scelte), ...nostre, ...campione], scelte, perId, gemello)),
    ],
    contesto: {
      data,
      ...manieraDi(p, tipoGiorno),
      esclusioni,
      riduci: attive(attenuazioni, 'riduci'),
      usi,
      inCasa: casaPer,
      pesi,
      offerte,
      settimaneSenzaRipetere: settimane,
      minuti: tempo,
    },
  }
}

/**
 * La giornata fatta coi piatti del tuo mazzo, e con quelli che gli mancano.
 *
 * Quello che hai gia' mangiato o tenuto fermo oggi non si ricompone, ma conta:
 * se a pranzo c'era il pollo, la cena lo sa.
 */
export async function componiDalMazzo(
  utenteId: number,
  data: string,
  tipoGiorno: TipoGiorno,
  conLeOfferte = false,
) {
  const [p, mondo] = await Promise.all([
    leggiProfilo(utenteId),
    leggiMondo(utenteId, data, conLeOfferte, tipoGiorno),
  ])
  const { perId } = mondo
  const fasce = fasceDi(p)
  const fuori = p?.giorniFuoriPranzo.includes(giornoDellaSettimana(data)) ?? false
  const fabbisogno = fabbisognoOggi(p, tipoGiorno)
  const fermi = mondo.stessoGiorno.filter((x) => x.fermo)
  const tuo = giornoTuo(p, data, tipoGiorno, mondo)
  const cenaDecisa = fermi.some((x) => x.fascia === 'cena')
  const pizza = tuo.pizza && !cenaDecisa ? tuo.pizza : null

  const pasti = miglioreGiornata(mondo, {
    fasce: fasce.filter((f) => !fermi.some((x) => x.fascia === f) && !(pizza && f === 'cena')),
    // La cena l'hai gia' decisa e non e' la pizza: il giorno si divide come sempre.
    bersagli: tuo.pizza && !pizza ? bersagliOggi(p, tipoGiorno, fasce) : tuo.bersagli,
    // Un pasto saltato non si recupera sugli altri.
    fissi: [
      ...fermi
        .filter((x) => ['previsto', 'mangiato'].includes(x.stato))
        .map(({ fascia, componenti, ricetta }) => ({ fascia, componenti, ricetta })),
      ...(pizza ? [{ fascia: 'cena', componenti: serviPizza(pizza), ricetta: pizza.chiave }] : []),
    ],
    daPortare: fuori ? ['pranzo'] : [],
    domenica: tuo.domenica,
  })

  return {
    listaId: null as number | null,
    pasti,
    obiettivo: fabbisogno
      ? {
          kcal: fabbisogno.giornaliero,
          proteine: fabbisogno.proteine,
          carboidrati: fabbisogno.carboidrati,
          grassi: fabbisogno.grassi,
        }
      : arrotonda(
          sommaNutrienti(
            pasti.flatMap((x) =>
              x.componenti.map((k) =>
                nutrientiDi(k.alimentoId === null ? null : (perId.get(k.alimentoId) ?? null), k.quantita),
              ),
            ),
          ),
        ),
    fasce: fasce as string[],
  }
}

/** Fra quanti piatti si sceglie quando se ne cambia uno solo. */
const ALTERNATIVE = 8

/** Un altro piatto per una fascia sola, sulle stesse calorie di quello di prima. */
export async function altroPiatto(
  utenteId: number,
  data: string,
  pasto: { fascia: string; previsti: Componente[]; ricettaLibro: string | null },
): Promise<PastoComposto | null> {
  const [p, mondo] = await Promise.all([leggiProfilo(utenteId), leggiMondo(utenteId, data)])
  const { contesto, piatti, perId, vocabolario, stessoGiorno } = mondo
  const altri = stessoGiorno.filter((x) => x.fascia !== pasto.fascia && x.stato !== 'saltato')
  const mangiati = altri.flatMap((x) => vociDi(x.componenti, perId))
  // Chi cambia la pizza stasera vuole una cena, non mille calorie di merluzzo.
  const eraPizza = eLaPizza(pasto.previsti)
  const domenica =
    pasto.fascia === 'pranzo' && pranzoDellaDomenica(p?.abitudini, data, p?.giorniFuoriPranzo)
  const suo = (
    domenica
      ? bersagliDomenica(fabbisognoOggi(p) ?? GENERICO, fasceDi(p))
      : bersagliOggi(p, 'standard', fasceDi(p))
  ).get(pasto.fascia)
  const bersaglio = {
    kcal: (eraPizza ? 0 : kcalComponenti(pasto.previsti, perId)) || suo?.kcal || 500,
    proteine: suo?.proteine ?? 0,
  }
  const evita = [
    ...(pasto.ricettaLibro ? [pasto.ricettaLibro] : []),
    ...altri.map((x) => x.ricetta).filter((x): x is string => x !== null),
  ]
  const giornata = { fasce: [pasto.fascia], bersagli: new Map([[pasto.fascia, bersaglio]]) }
  const inDue = domenica ? perLaDomenica(piatti, contesto) : null

  let vince: { pasto: PastoComposto; voto: number } | null = null

  for (let i = 0; i < ALTERNATIVE; i += 1) {
    const due = pranzoInDueTempi(inDue, mondo, mangiati, evita, Math.random)
    const piatto = due?.primo ?? scegliPiatto(pasto.fascia, piatti, contesto, mangiati, { evita })

    if (!piatto) return null

    const nuovo = {
      fascia: pasto.fascia,
      ricetta: piatto.chiave,
      componenti: servi(piatto, pasto.fascia, bersaglio, contesto, {
        vocabolario,
        contorni: piatti,
        glutineGia: mangiati.some((v) => v.alimento.etichette.includes('glutine')),
        oggiGia: famiglieDi(mangiati),
        secondo: due?.secondo,
      }),
    }
    // Un pizzico di caso, senno' "cambia" due volte ridarebbe lo stesso piatto.
    const voto = difetti([nuovo], giornata, mondo) + Math.random() * 0.3

    if (!vince || voto < vince.voto) vince = { pasto: nuovo, voto }
  }

  return vince?.pasto ?? null
}

/** Le chiavi che hai tenuto: il resto, nella giornata, e' una proposta. */
export async function chiaviTenute(utenteId: number): Promise<Set<string>> {
  const righe = await db()
    .select({ chiave: sceltePiatti.chiave })
    .from(sceltePiatti)
    .where(and(eq(sceltePiatti.utenteId, utenteId), eq(sceltePiatti.voluta, true)))

  return new Set(righe.map((r) => r.chiave))
}
