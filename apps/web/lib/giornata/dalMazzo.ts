import { and, asc, eq, gte, inArray, isNotNull, isNull, lte, or, sql } from 'drizzle-orm'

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

import { conviventi } from '../casa/archivio'
import { type MieiStrumenti } from '../cucina/strumenti'
import { inCasa } from '../dispensa/archivio'
import { urgenzaDi } from '../dispensa/modello'
import { arrotonda, nutrientiDi, sommaNutrienti } from '../lista/modello'
import { COMBINAZIONI, PREFISSO_COMBO } from '../mazzo/combinazioni'
import { type Etichettatura, propostaPerRicetta } from '../mazzo/etichette'
import { conQuestiStrumenti, perIlPeso } from '../mazzo/archivio'
import { propostaStagioni } from '../mazzo/stagioni'
import { attive, senzaLeEscluse } from '../nutrizione/attenuazioni'
import { nonMangia, singoli } from '../nutrizione/esclusioni'
import { type DatiCorpo, datiCompleti, fabbisognoDi, kcalPerFascia } from '../nutrizione/fabbisogno'
import { type Limiti, limitiPer, vuoleDimagrire } from '../nutrizione/limiti'
import { pesiDiScelta } from '../nutrizione/preferenze'
import { alimentiInOfferta } from '../offerte/archivio'
import { leggiProfilo } from '../profilo/leggi'
import { FASCE } from '../ricette/fasce'
import { porzioniVere } from '../ricette/porzioni'

import { LIMITI, numeroDiRicetta } from './daRicetta'
import type { Componente, TipoGiorno } from './modello'
import {
  type Contesto,
  type Ingrediente,
  type Piatto,
  type Uso,
  eLeggera,
  finestra,
  giornoDellaSettimana,
  kcalComponenti,
  scegliPiatto,
  servi,
} from './piatti-scelti'

const PREFISSO_CATALOGO = 'catalogo-'

/** Grammi d'olio che un fritto si porta nel piatto, a testa. */
const OLIO_ASSORBITO = 12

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
  contesto: Contesto
  gruppoDi: Map<number, string>
}

type RigaRicetta = {
  id: number
  titolo: string
  minuti: number | null
  porzioni: number | null
  kcal: string | null
  ruolo: string | null
  cotture: string[] | null
  etichette: string[]
}

export const CAMPI_RICETTA = {
  id: ricette.id,
  titolo: ricette.titolo,
  minuti: ricette.minutiTotali,
  porzioni: ricette.porzioni,
  kcal: ricette.kcal,
  ruolo: ricette.ruolo,
  cotture: ricette.cotture,
  etichette: ricette.etichette,
}

/** Da righe del catalogo a piatti per una porzione, con una query sola. */
export async function comePiatti(
  righe: RigaRicetta[],
  scelte: Mondo['scelte'],
  perId: Map<number, Alimento>,
  gemello: (a: Alimento) => Alimento,
): Promise<Piatto[]> {
  if (righe.length === 0) return []

  const ingredienti = await db()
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
    .orderBy(asc(ricettaIngredienti.posizione))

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
function fabbisognoOggi(p: ProfiloLetto, tipoGiorno: TipoGiorno = 'standard') {
  const corpo: Partial<DatiCorpo> = {
    sesso: (p?.sesso ?? undefined) as DatiCorpo['sesso'] | undefined,
    eta: p?.eta ?? undefined,
    altezza: p?.altezza ?? undefined,
    pesoKg: p?.pesoKg == null ? undefined : Number(p.pesoKg),
    attivita: (p?.attivita ?? undefined) as DatiCorpo['attivita'] | undefined,
    obiettivo: (p?.obiettivo ?? undefined) as DatiCorpo['obiettivo'] | undefined,
  }
  const fattore = tipoGiorno === 'on' ? 1.12 : tipoGiorno === 'off' ? 0.92 : 1

  return datiCompleti(corpo) ? fabbisognoDi(corpo, fattore) : null
}

/** Quello che del profilo cambia i piatti e le dosi. */
export function manieraDi(
  p: ProfiloLetto,
  tipoGiorno: TipoGiorno = 'standard',
): { strumenti: MieiStrumenti; dimagrire: boolean; limiti: Limiti } {
  const dimagrire = vuoleDimagrire(p)

  return {
    strumenti: p?.strumenti,
    dimagrire,
    limiti: limitiPer(fabbisognoOggi(p, tipoGiorno)?.giornaliero ?? 2000, dimagrire),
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
  const scartate = [...scelte.entries()]
    .filter(([, s]) => !s.voluta)
    .map(([k]) => numeroDiRicetta(k))
    .filter((n): n is number => n !== null)

  const buona = and(
    isNotNull(ricette.normalizzataIl),
    sql`jsonb_array_length(${ricette.posti}) > 0`,
    or(isNull(ricette.creataDa), inArray(ricette.creataDa, casa)),
  )
  // Fuori dal mazzo si pesca solo fra le schede complete: foto, tempo che sta
  // in una sera, calorie che tornano. Una proposta e' un biglietto da visita.
  const proposte = and(
    buona,
    inArray(ricette.ruolo, ['primo', 'secondo', 'piatto_unico']),
    ...conQuestiStrumenti(p?.strumenti),
    ...(vuoleDimagrire(p) ? perIlPeso(p?.strumenti) : []),
    isNotNull(ricette.immagineUrl),
    isNotNull(ricette.kcal),
    sql`${ricette.minutiTotali} between 5 and 45`,
    sql`jsonb_array_length(${ricette.passaggi}) > 0`,
    ...[...tenute, ...scartate].length > 0
      ? [sql`${ricette.id} <> all(${sql.param(`{${[...tenute, ...scartate].join(',')}}`)}::int[])`]
      : [],
  )

  const [sue, campione] = await Promise.all([
    tenute.length === 0
      ? Promise.resolve([])
      : db().select(CAMPI_RICETTA).from(ricette).where(and(buona, inArray(ricette.id, tenute))),
    db()
      .select(CAMPI_RICETTA)
      .from(ricette)
      .where(proposte)
      .orderBy(sql`random()`)
      .limit(conLeOfferte ? CAMPIONE_OFFERTE : CAMPIONE),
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

  const usi: Uso[] = giorni.map((g) => ({
    data: g.data,
    chiave: g.chiave,
    alimenti: eLeggera(g.fascia)
      ? []
      : g.previsti.map((k) => k.alimentoId).filter((i): i is number => i !== null),
  }))

  return {
    vocabolario,
    perId,
    scelte,
    gruppoDi: new Map(tutti.map((x) => [x.id, x.gruppo])),
    piatti: [
      ...combinazioni(scelte, vocabolario, gemello),
      ...(await comePiatti([...sue, ...campione], scelte, perId, gemello)),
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
      minuti: {
        ...Object.fromEntries(Object.entries(LIMITI).map(([f, l]) => [f, l.minuti])),
        ...(p?.minutiMassimi ?? {}),
      },
    },
  }
}

export type PastoComposto = { fascia: string; componenti: Componente[]; ricetta: string | null }

/**
 * La giornata fatta coi piatti del tuo mazzo.
 *
 * Prima i pasti leggeri, che hanno poco gioco - un cornetto e' un cornetto -
 * e poi pranzo e cena si dividono quello che resta. Al contrario, una
 * colazione abbondante sfonderebbe la giornata senza che nessuno la riprenda.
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
  const { contesto, piatti, gruppoDi, perId, vocabolario } = mondo

  const attiveOra = p && p.fasceAttive.length > 0 ? p.fasceAttive : [...FASCE]
  const fasce = FASCE.filter((f) => attiveOra.includes(f))
  const fuori = p?.giorniFuoriPranzo.includes(giornoDellaSettimana(data)) ?? false

  const fabbisogno = fabbisognoOggi(p, tipoGiorno)
  const giornaliero = fabbisogno?.giornaliero ?? 2000
  const quote = kcalPerFascia(giornaliero, fasce)

  const pasti: PastoComposto[] = []
  const mangiati: Ingrediente[] = []
  let avanzo = 0

  const componi = (fascia: string, bersaglio: number) => {
    const daPortare = fascia === 'pranzo' && fuori
    const evita = pasti.map((x) => x.ricetta).filter((x): x is string => x !== null)
    const scelta = (daPortare: boolean) =>
      scegliPiatto(fascia, piatti, contesto, mangiati, gruppoDi, { evita, daPortare })
    // Finche' non hai segnato niente "da ufficio" un pranzo qualunque e' meglio
    // di nessun pranzo.
    const piatto = (daPortare ? scelta(true) : null) ?? scelta(false)

    if (!piatto) return false

    const componenti = servi(piatto, fascia, bersaglio, contesto, {
      vocabolario,
      contorni: piatti,
      glutineGia: mangiati.some((i) => i.alimento.etichette.includes('glutine')),
    })

    for (const k of componenti) {
      const alimento = k.alimentoId === null ? undefined : perId.get(k.alimentoId)

      if (alimento) mangiati.push({ alimento, grammi: k.quantita })
    }

    pasti.push({ fascia, componenti, ricetta: piatto.chiave })
    avanzo += bersaglio - kcalComponenti(componenti, perId)

    return true
  }

  for (const fascia of fasce.filter(eLeggera)) componi(fascia, quote.get(fascia) ?? 0)

  const grandi = fasce.filter((f) => !eLeggera(f))

  grandi.forEach((fascia, i) => {
    const suo = quote.get(fascia) ?? 0
    // Quello che e' avanzato o mancato si divide fra i pasti grandi che
    // restano, ma nessuno si allarga o si stringe di piu' di un quarto.
    const correzione = Math.min(suo * 0.25, Math.max(-suo * 0.25, avanzo / (grandi.length - i)))

    avanzo -= correzione
    componi(fascia, suo + correzione)
  })

  pasti.sort((a, b) => FASCE.indexOf(a.fascia as never) - FASCE.indexOf(b.fascia as never))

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

/** Un altro piatto per una fascia sola, sulle stesse calorie di quello di prima. */
export async function altroPiatto(
  utenteId: number,
  data: string,
  pasto: { fascia: string; previsti: Componente[]; ricettaLibro: string | null },
): Promise<PastoComposto | null> {
  const mondo = await leggiMondo(utenteId, data)
  const { contesto, piatti, gruppoDi, perId, vocabolario } = mondo
  const kcal = kcalComponenti(pasto.previsti, perId)
  const evita = [
    ...(pasto.ricettaLibro ? [pasto.ricettaLibro] : []),
    ...contesto.usi
      .filter((u) => u.data === data && u.chiave !== null)
      .map((u) => u.chiave as string),
  ]

  // Chi tocca "cambia" vuole vedere altro, non rigirare fra tre carte: qui le
  // proposte entrano anche se il mazzo basterebbe.
  const piatto =
    scegliPiatto(pasto.fascia, piatti, contesto, [], gruppoDi, { evita }) ??
    scegliPiatto(pasto.fascia, piatti, contesto, [], gruppoDi, {
      evita: pasto.ricettaLibro ? [pasto.ricettaLibro] : [],
    })

  if (!piatto) return null

  return {
    fascia: pasto.fascia,
    ricetta: piatto.chiave,
    componenti: servi(piatto, pasto.fascia, kcal > 0 ? kcal : 500, contesto, {
      vocabolario,
      contorni: piatti,
      glutineGia: false,
    }),
  }
}

/** Le chiavi che hai tenuto: il resto, nella giornata, e' una proposta. */
export async function chiaviTenute(utenteId: number): Promise<Set<string>> {
  const righe = await db()
    .select({ chiave: sceltePiatti.chiave })
    .from(sceltePiatti)
    .where(and(eq(sceltePiatti.utenteId, utenteId), eq(sceltePiatti.voluta, true)))

  return new Set(righe.map((r) => r.chiave))
}
