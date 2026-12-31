import { and, asc, eq, inArray, isNull, notInArray, or, sql } from 'drizzle-orm'

import { alimenti, db, ricettaIngredienti, ricette, sceltePiatti } from '@prontooo/db'
import { SENZA_LATTOSIO, eOccasionale } from '@prontooo/db/alimenti'
import { type Carta as CartaRicetta, FRITTURA, conCereale } from '@prontooo/db/carta'
import { PREFISSO_NOSTRE } from '@prontooo/db/nostre'

import { PREFISSO_CATALOGO } from './chiavi'
import { COMBINAZIONI, PREFISSO_COMBO, combinazioneDa } from './combinazioni'
import {
  type Etichettatura,
  FASCE_MAZZO,
  type FasciaMazzo,
  type PastoGrande,
  type Portata,
  type TipoMazzo,
  propostaPerRicetta,
  pulisci,
} from './etichette'
import { propostaStagioni } from './stagioni'
import { conviventi } from '../casa/archivio'
import { gruppiDi } from '../cibo'
import { type MieiStrumenti, impossibiliCon, senzaFriggere } from '../cucina/strumenti'
import { noti, stimati } from '../gusti/noti'
import { daChiedere } from '../gusti/nuovi'
import { ammesso, categorie, nonMangia, singoli } from '../nutrizione/esclusioni'
import { vuoleDimagrire } from '../nutrizione/limiti'
import { metaDi } from '../nutrizione/regime'
import { leggiProfilo } from '../profilo/leggi'
import { porzioniVere } from '../ricette/porzioni'
import { entroIlTempo, maiDeciso, minutiDavvero, siPropone, tempoPerPasto, unaPerPiatto } from '../ricette/proponibili'

export { PREFISSO_CATALOGO }

/**
 * Le portate che il mazzo dei piatti mostra. I dolci restano fuori: nei cinque
 * pasti della giornata non c'e' un posto per il dolce, e sfogliarli sarebbe
 * tempo speso per niente.
 */
const RUOLI_NEL_MAZZO = ['primo', 'secondo', 'piatto_unico', 'contorno']

function durata(minuti: number | null): string | null {
  if (minuti === null || minuti <= 0) return null
  if (minuti < 60) return `${minuti} min`

  const ore = Math.floor(minuti / 60)
  const resto = minuti % 60

  return resto === 0 ? `${ore} h` : `${ore} h ${resto} min`
}

export type Carta = {
  chiave: string
  titolo: string
  immagineUrl: string | null
  /** Una riga sotto il titolo: fonte, minuti, dolce o salata. */
  dettagli: string[]
  ingredienti: string[]
  /** Le famiglie da disegnare quando la foto non c'e'. */
  gruppi: string[]
  proposta: Etichettatura
  /** Gli ingredienti che non ti ho mai chiesto, dal piu' strano. */
  nuovi: string[]
}

/** Quello che serve per sapere cosa chiedere: cosa sai gia', e cosa e' stimato. */
type Sapere = { noti: Set<string>; stimati: Set<string> }

async function sapere(utenteId: number): Promise<Sapere> {
  const [a, b] = await Promise.all([noti(utenteId), stimati()])

  return { noti: a, stimati: b }
}

function cartaDaCombinazione(id: string, sa?: Sapere): Carta | null {
  const c = combinazioneDa(PREFISSO_COMBO + id)

  if (!c) return null

  return {
    chiave: PREFISSO_COMBO + c.id,
    titolo: c.titolo,
    immagineUrl: null,
    dettagli: [
      c.gusto === 'dolce' ? 'Dolce' : 'Salata',
      `${c.minuti} min`,
      ...(c.weekend ? ['Da weekend'] : []),
    ],
    ingredienti: c.alimenti.map((a) => a.nome),
    gruppi: gruppiDi(c.alimenti.map((a) => a.nome)),
    nuovi: sa ? daChiedere(c.alimenti.map((a) => a.nome), sa.noti, sa.stimati) : [],
    proposta: {
      fasce: [...c.fasce],
      portata: null,
      lavoro: false,
      stagioni: propostaStagioni(
        c.titolo,
        c.alimenti.map((a) => a.nome),
      ),
    },
  }
}

/**
 * Le combinazioni con dentro qualcosa che hai escluso.
 *
 * Chiederti se vuoi il caffellatte dopo che hai tolto il lattosio e' non
 * averti ascoltato. Il lattosio pero' qui passa quando esiste il gemello
 * senza: il piano lo cambia da solo, e la colazione resta la tua.
 */
async function combinazioniVietate(esclusioni: string[]): Promise<string[]> {
  if (esclusioni.length === 0) return []

  const righe = await db()
    .select({ nome: alimenti.nome, etichette: alimenti.etichette })
    .from(alimenti)
  const vietati = new Set(
    righe
      .filter((a) => {
        const etichette =
          SENZA_LATTOSIO[a.nome] === undefined
            ? a.etichette
            : a.etichette.filter((e) => e !== 'lattosio')

        return !ammesso({ nome: a.nome, etichette }, esclusioni)
      })
      .map((a) => a.nome),
  )

  return COMBINAZIONI.filter((c) => c.alimenti.some((a) => vietati.has(a.nome))).map(
    (c) => PREFISSO_COMBO + c.id,
  )
}

/**
 * Il filtro delle esclusioni sulle ricette.
 *
 * Vale solo su quelle capite per intero: `posti` vuoto vuol dire che una riga
 * non si sa cos'e', e di quella ricetta non si puo' giurare niente.
 */
export function senzaEsclusi(esclusioni: string[]) {
  const rigide = categorie(esclusioni).filter((e) => e !== 'lattosio')
  const nonPiace = singoli(esclusioni)

  return [
    sql`jsonb_array_length(${ricette.posti}) > 0`,
    ...(rigide.length > 0
      ? [sql`not (${ricette.etichette} ?| ${sql.param(`{${rigide.join(',')}}`)}::text[])`]
      : []),
    // Quello che non ti piace, alimento per alimento. Le righe che insaporiscono
    // e basta non hanno un alimento: la ricetta resta, e si fa senza.
    ...(nonPiace.length > 0
      ? [
          sql`not exists (
            select 1 from ${ricettaIngredienti}
            join ${alimenti} on ${alimenti.id} = ${ricettaIngredienti.alimentoId}
            where ${ricettaIngredienti.ricettaId} = ${ricette.id}
              and ${inArray(alimenti.nome, nonPiace)}
          )`,
        ]
      : []),
    // Il lattosio si puo' sostituire, ma solo dove il gemello c'e'.
    ...(esclusioni.includes('lattosio')
      ? [
          sql`not exists (
            select 1 from ${ricettaIngredienti}
            join ${alimenti} on ${alimenti.id} = ${ricettaIngredienti.alimentoId}
            where ${ricettaIngredienti.ricettaId} = ${ricette.id}
              and ${alimenti.etichette} ? 'lattosio'
              and ${alimenti.nome} <> all(${Object.keys(SENZA_LATTOSIO)})
          )`,
        ]
      : []),
  ]
}

/** Le ricette che nella sua cucina si possono fare. */
export function conQuestiStrumenti(strumenti: MieiStrumenti) {
  const no = impossibiliCon(strumenti)

  // Nullo = non calcolata: `?|` su un nullo e' nullo, e la riga sparirebbe.
  return no.length === 0
    ? []
    : [
        sql`not (coalesce(${ricette.cotture}, '[]'::jsonb) ?| ${sql.param(`{${no.join(',')}}`)}::text[])`,
      ]
}

/**
 * Quelle che vanno bene a chi vuole perdere peso.
 *
 * Lo dice la carta d'identita' salvata sulla ricetta, ed e' la stessa risposta
 * che da' `adattoAlPeso` quando si compone il pasto. L'unico motivo che uno
 * strumento puo' togliere e' la frittura: con la friggitrice ad aria una
 * cotoletta va bene, una pastella no.
 */
export function perIlPeso(strumenti: MieiStrumenti) {
  const cotture = sql`coalesce(${ricette.cotture}, '[]'::jsonb)`

  return [
    sql`not (${ricette.etichette} ? 'fritto')`,
    strumenti?.includes('friggitrice_aria')
      ? sql`(${ricette.carta} -> 'adatta' ? 'dimagrire' or (
          ${ricette.carta} ->> 'contro' = ${FRITTURA} and ${cotture} ? 'fritto' and not ${cotture} ? 'pastella'))`
      : sql`${ricette.carta} -> 'adatta' ? 'dimagrire'`,
  ]
}

type Gusti = Awaited<ReturnType<typeof leggiProfilo>>

/**
 * Le ricette che il mazzo dei piatti mostra a questa persona.
 *
 * Il tempo e' una regola e non un ordine: chi ha detto quaranta minuti non
 * vuole vedere un piatto da due ore nemmeno in fondo.
 */
function nelMazzo(p: Gusti, casa: number[], pasto: PastoGrande | null = null) {
  const esclusioni = nonMangia(p)
  const tempo = tempoPerPasto(p)
  const quando = (f: PastoGrande) => and(perPasto(f), entroIlTempo(tempo[f]!))

  return [
    siPropone,
    pasto ? quando(pasto) : or(quando('pranzo'), quando('cena')),
    ...conQuestiStrumenti(p?.strumenti),
    ...(vuoleDimagrire(p) ? perIlPeso(p?.strumenti) : []),
    inArray(ricette.ruolo, RUOLI_NEL_MAZZO),
    or(isNull(ricette.creataDa), inArray(ricette.creataDa, casa)),
    ...senzaEsclusi(esclusioni),
  ]
}

/** Le chiavi che hai gia' deciso, voluta o no: non tornano nel mazzo. */
async function chiaviDecise(utenteId: number, prefisso: string): Promise<string[]> {
  const righe = await db()
    .select({ chiave: sceltePiatti.chiave })
    .from(sceltePiatti)
    .where(and(eq(sceltePiatti.utenteId, utenteId), sql`${sceltePiatti.chiave} like ${prefisso + '%'}`))

  return righe.map((r) => r.chiave)
}

/**
 * Le prossime carte da sfogliare.
 *
 * `inViaggio` sono quelle che il telefono ha gia' in mano o sta ancora
 * salvando: senza, una carta decisa da mezzo secondo tornerebbe in fondo al
 * mazzo perche' il salvataggio non e' ancora arrivato.
 */
export async function prossimeCarte(
  utenteId: number,
  tipo: TipoMazzo,
  inViaggio: string[],
  quante: number,
  /** Solo quelle da pranzo, o solo quelle da cena. Nullo = tutte. */
  pasto: PastoGrande | null = null,
): Promise<Carta[]> {
  const [p, sa] = await Promise.all([leggiProfilo(utenteId), sapere(utenteId)])
  const esclusioni = nonMangia(p)

  if (tipo === 'leggeri') {
    const fuori = new Set([
      ...(await chiaviDecise(utenteId, PREFISSO_COMBO)),
      ...inViaggio,
      ...(await combinazioniVietate(esclusioni)),
    ])

    const restano = COMBINAZIONI.filter((c) => !fuori.has(PREFISSO_COMBO + c.id))
    const daFesta = (c: (typeof COMBINAZIONI)[number]) => c.alimenti.some((a) => eOccasionale(a.nome))

    // Cornetti e torte non spariscono, ma chi vuole perdere peso li trova in
    // fondo: prima si riempie il mazzo di colazioni da tutti i giorni.
    return (vuoleDimagrire(p) ? restano.sort((a, b) => Number(daFesta(a)) - Number(daFesta(b))) : restano)
      .slice(0, quante)
      .map((c) => cartaDaCombinazione(c.id, sa))
      .filter((c): c is Carta => c !== null)
  }

  const esclusi = inViaggio
    .filter((k) => k.startsWith(PREFISSO_CATALOGO))
    .map((k) => Number(k.slice(PREFISSO_CATALOGO.length)))
    .filter((n) => Number.isInteger(n))

  const righe = await db()
    .select(CAMPI_CARTA)
    .from(ricette)
    .where(
      and(
        // Una carta per piatto: la migliore fra quelle che il piano sa usare e
        // che a te vanno bene.
        unaPerPiatto(...nelMazzo(p, await conviventi(utenteId), pasto), maiDeciso(utenteId)),
        // Dopo, e non dentro: tolta la carta che hai in mano uscirebbe la sua gemella.
        esclusi.length > 0 ? notInArray(ricette.id, esclusi) : undefined,
      ),
    )
    // Prima quelle che e' piu' probabile tu voglia: con la foto. Dentro, un ordine mescolato ma fisso - md5 dell'id - cosi'
    // le fonti si alternano invece di arrivare a blocchi, e ricaricando la
    // pagina non cambia la carta che avevi davanti.
    .orderBy(
      sql`${ricette.creataDa} is null`,
      // Prima quelle fatte per quello per cui mangi: la palestra vuole i piatti
      // proteici, e a chi li cerca non si mostrano trenta paste al pomodoro.
      sql`not coalesce(${ricette.carta} -> 'adatta' ? ${metaDi(p)}, false)`,
      // Le nostre la foto non ce l'hanno e sono scritte apposta: una ogni tre.
      sql`(${ricette.immagineUrl} is null and not (${ricette.fonteUrl} like ${`${PREFISSO_NOSTRE}%`} and ${ricette.id} % 3 = 0)) or ${ricette.kcal} is null or jsonb_array_length(${ricette.passaggi}) = 0`,
      sql`md5(${ricette.id}::text)`,
    )
    .limit(quante)

  return carte(righe, p?.strumenti, sa)
}

/**
 * Pranzo e cena si sfogliano separati, con la stessa regola della proposta: a
 * pranzo i primi e i piatti unici, a cena secondi, contorni e i piatti unici
 * senza pasta ne' riso.
 *
 * Un secondo a pranzo si puo' mettere lo stesso: la carta della cena ce l'ha
 * gia' acceso in tutti e due.
 */
export function perPasto(pasto: PastoGrande) {
  // Lo stesso `conCereale` della carta: il pangrattato su una teglia non conta.
  const cereale = sql`coalesce(${ricette.carta} -> 'amidi' ?| array['pasta', 'riso', 'cereali', 'gnocchi'], false)`

  return pasto === 'pranzo'
    ? inArray(ricette.ruolo, ['primo', 'piatto_unico'])
    : or(
        inArray(ricette.ruolo, ['secondo', 'contorno']),
        and(eq(ricette.ruolo, 'piatto_unico'), sql`not ${cereale}`),
      )
}

const CAMPI_CARTA = {
  id: ricette.id,
  titolo: ricette.titolo,
  immagineUrl: ricette.immagineUrl,
  minutiTotali: minutiDavvero,
  fonteNome: ricette.fonteNome,
  ruolo: ricette.ruolo,
  kcal: ricette.kcal,
  porzioni: ricette.porzioni,
  cotture: ricette.cotture,
  carta: ricette.carta,
}

type RigaCarta = {
  id: number
  titolo: string
  immagineUrl: string | null
  minutiTotali: number | null
  fonteNome: string
  ruolo: string | null
  kcal: string | null
  porzioni: number | null
  cotture: string[] | null
  carta: CartaRicetta | null
}

/** Le carte di ricette precise. */
export async function carteDi(ids: number[]): Promise<Carta[]> {
  const buoni = ids.filter((n) => Number.isInteger(n) && n > 0)

  if (buoni.length === 0) return []

  return carte(await db().select(CAMPI_CARTA).from(ricette).where(inArray(ricette.id, buoni)))
}

async function carte(righe: RigaCarta[], strumenti?: MieiStrumenti, sa?: Sapere): Promise<Carta[]> {
  if (righe.length === 0) return []

  const ingredienti = await db()
    .select({
      ricettaId: ricettaIngredienti.ricettaId,
      riga: ricettaIngredienti.rigaGrezza,
      gruppo: alimenti.gruppo,
      alimento: alimenti.nome,
    })
    .from(ricettaIngredienti)
    .leftJoin(alimenti, eq(alimenti.id, ricettaIngredienti.alimentoId))
    .where(
      inArray(
        ricettaIngredienti.ricettaId,
        righe.map((r) => r.id),
      ),
    )
    .orderBy(asc(ricettaIngredienti.ricettaId), asc(ricettaIngredienti.posizione))

  return righe.map((r) => {
    const sue = ingredienti.filter((i) => i.ricettaId === r.id)
    const gruppi = sue.map((i) => i.gruppo).filter((g): g is string => g !== null)
    const tempo = durata(r.minutiTotali)
    const kcal = Number(r.kcal ?? 0)
    const aTesta = kcal > 0 ? Math.round(kcal / porzioniVere(r.porzioni, kcal, r.ruolo) / 10) * 10 : 0

    return {
      chiave: PREFISSO_CATALOGO + r.id,
      titolo: r.titolo,
      immagineUrl: r.immagineUrl,
      dettagli: [
        r.fonteNome,
        ...(tempo ? [tempo] : []),
        ...(senzaFriggere(r.cotture, strumenti) ? ['Per te in friggitrice ad aria'] : []),
        // Di un fritto non si sa: l'olio scritto e' quello della padella.
        ...(aTesta > 0 && !r.cotture?.includes('fritto') ? [`circa ${aTesta} kcal a porzione`] : []),
        ...(r.carta && r.carta.proteine >= 12 ? [`${Math.round(r.carta.proteine)} g di proteine`] : []),
      ],
      ingredienti: sue.map((i) => i.riga),
      gruppi: [...new Set(gruppi)],
      nuovi: sa
        ? daChiedere(
            sue.map((i) => i.alimento),
            sa.noti,
            sa.stimati,
          )
        : [],
      proposta: {
        ...propostaPerRicetta(r.ruolo, gruppi, r.carta ? conCereale(r.carta) : undefined),
        stagioni: propostaStagioni(
          r.titolo,
          sue.map((i) => i.alimento).filter((n): n is string => n !== null),
        ),
      },
    }
  })
}

/** Una chiave e' di quel mazzo e punta a qualcosa che esiste. */
async function chiaveValida(tipo: TipoMazzo, chiave: string): Promise<boolean> {
  if (tipo === 'leggeri') return combinazioneDa(chiave) !== null

  if (!chiave.startsWith(PREFISSO_CATALOGO)) return false

  const id = Number(chiave.slice(PREFISSO_CATALOGO.length))

  if (!Number.isInteger(id) || id <= 0) return false

  const [riga] = await db().select({ id: ricette.id }).from(ricette).where(eq(ricette.id, id)).limit(1)

  return riga !== undefined
}

export type Decisione = { chiave: string; voluta: boolean; etichette: Etichettatura }

/**
 * Salva una carta. Decidere di nuovo la stessa carta sovrascrive: e' cosi'
 * che si corregge.
 *
 * Una carta voluta senza nessuna fascia non si salva come voluta: non
 * saprebbe dove andare, e una ricetta "si'" che non esce mai e' un "si'" che
 * mente.
 */
export async function decidi(
  utenteId: number,
  tipo: TipoMazzo,
  d: Decisione,
  /** Dalla scheda della ricetta ogni pasto e' lecito: il dolce lo metti tu dove vuoi. */
  ovunque = false,
): Promise<boolean> {
  if (!(await chiaveValida(tipo, d.chiave))) return false

  const etichette = pulisci(tipo, d.etichette, ovunque ? FASCE_MAZZO : undefined)
  const voluta = d.voluta && etichette.fasce.length > 0
  const valori = {
    voluta,
    fasce: voluta ? etichette.fasce : [],
    portata: voluta ? etichette.portata : null,
    lavoro: voluta ? etichette.lavoro : false,
    stagioni: voluta ? etichette.stagioni : [],
    decisaIl: new Date(),
  }

  await db()
    .insert(sceltePiatti)
    .values({ utenteId, chiave: d.chiave, ...valori })
    .onConflictDoUpdate({ target: [sceltePiatti.utenteId, sceltePiatti.chiave], set: valori })

  return true
}

/**
 * Tiene o scarta un piatto da dentro la giornata.
 *
 * Tenerlo usa la stessa proposta che avresti visto sulla carta, piu' la fascia
 * in cui l'hai appena guardato: se ti e' piaciuto a cena, a cena ci sta.
 */
export async function decidiDalPasto(
  utenteId: number,
  chiave: string,
  fascia: string | null,
  voluta: boolean,
): Promise<void> {
  const tipo: TipoMazzo = chiave.startsWith(PREFISSO_COMBO) ? 'leggeri' : 'piatti'
  const carta =
    tipo === 'leggeri'
      ? cartaDaCombinazione(chiave.slice(PREFISSO_COMBO.length))
      : (await carteDi([Number(chiave.slice(PREFISSO_CATALOGO.length))]))[0]

  if (!carta) return

  const fasce = [...carta.proposta.fasce, ...(fascia ? [fascia as FasciaMazzo] : [])]

  await decidi(utenteId, tipo, { chiave, voluta, etichette: { ...carta.proposta, fasce } })
}

/**
 * Cambia quando si mangia una ricetta, dal pasto in cui l'hai trovata.
 *
 * Il resto di quello che avevi scelto - stagioni, ufficio - non si tocca. Se
 * era una proposta diventa tua: hai appena detto quando la vuoi.
 */
export async function correggiScelta(
  utenteId: number,
  chiave: string,
  fasce: PastoGrande[],
  portata?: Portata,
): Promise<boolean> {
  if (!chiave.startsWith(PREFISSO_CATALOGO) || fasce.length === 0) return false

  const [sua, [carta]] = await Promise.all([
    laScelta(utenteId, chiave),
    carteDi([Number(chiave.slice(PREFISSO_CATALOGO.length))]),
  ])

  if (!carta) return false

  const base = sua?.voluta
    ? {
        portata: sua.portata as Portata | null,
        lavoro: sua.lavoro,
        stagioni: sua.stagioni as Etichettatura['stagioni'],
      }
    : carta.proposta

  return decidi(utenteId, 'piatti', {
    chiave,
    voluta: true,
    etichette: { ...base, fasce, portata: portata ?? base.portata },
  })
}

/** Toglie la decisione: la carta torna nel mazzo. */
export async function dimentica(utenteId: number, chiave: string): Promise<void> {
  await db()
    .delete(sceltePiatti)
    .where(and(eq(sceltePiatti.utenteId, utenteId), eq(sceltePiatti.chiave, chiave)))
}

export type Conteggio = {
  viste: number
  volute: number
  /** Quante volute per fascia, senza i contorni. */
  perFascia: Record<string, number>
  lavoro: number
  /** Quante carte restano da vedere. */
  restano: number
}

/** A che punto sei con un mazzo. */
export async function conteggio(utenteId: number, tipo: TipoMazzo): Promise<Conteggio> {
  const prefisso = tipo === 'leggeri' ? PREFISSO_COMBO : PREFISSO_CATALOGO

  const scelte = await db()
    .select({
      voluta: sceltePiatti.voluta,
      fasce: sceltePiatti.fasce,
      portata: sceltePiatti.portata,
      lavoro: sceltePiatti.lavoro,
    })
    .from(sceltePiatti)
    .where(and(eq(sceltePiatti.utenteId, utenteId), sql`${sceltePiatti.chiave} like ${prefisso + '%'}`))

  const perFascia: Record<string, number> = {}

  for (const s of scelte) {
    // Un contorno accompagna, non fa la cena: contarlo direbbe "hai otto cene"
    // a chi ha otto insalate.
    if (!s.voluta || s.portata === 'contorno') continue
    for (const f of s.fasce) perFascia[f] = (perFascia[f] ?? 0) + 1
  }

  const p = await leggiProfilo(utenteId)
  const esclusioni = nonMangia(p)
  let restano: number

  if (tipo === 'piatti') {
    const [riga] = await db()
      .select({ n: sql<number>`count(*)::int` })
      .from(ricette)
      .where(unaPerPiatto(...nelMazzo(p, await conviventi(utenteId)), maiDeciso(utenteId)))

    restano = riga?.n ?? 0
  } else {
    restano = Math.max(0, COMBINAZIONI.length - (await combinazioniVietate(esclusioni)).length - scelte.length)
  }

  return {
    viste: scelte.length,
    volute: scelte.filter((s) => s.voluta).length,
    perFascia,
    lavoro: scelte.filter((s) => s.voluta && s.lavoro).length,
    restano,
  }
}

export type Scelta = {
  chiave: string
  titolo: string
  fasce: string[]
  portata: string | null
  lavoro: boolean
  stagioni: string[]
  /** Quanto ci vuole, attese comprese. Nullo per le combinazioni e quando non si sa. */
  minuti: number | null
}

/** Le carte volute di un mazzo, per rivederle e toglierne qualcuna. */
export async function scelteVolute(utenteId: number, tipo: TipoMazzo): Promise<Scelta[]> {
  const prefisso = tipo === 'leggeri' ? PREFISSO_COMBO : PREFISSO_CATALOGO

  const scelte = await db()
    .select({
      chiave: sceltePiatti.chiave,
      fasce: sceltePiatti.fasce,
      portata: sceltePiatti.portata,
      lavoro: sceltePiatti.lavoro,
      stagioni: sceltePiatti.stagioni,
    })
    .from(sceltePiatti)
    .where(
      and(
        eq(sceltePiatti.utenteId, utenteId),
        eq(sceltePiatti.voluta, true),
        sql`${sceltePiatti.chiave} like ${prefisso + '%'}`,
      ),
    )
    .orderBy(asc(sceltePiatti.decisaIl))

  const titoli = new Map<string, string>()
  const minuti = new Map<string, number | null>()

  if (tipo === 'leggeri') {
    for (const c of COMBINAZIONI) titoli.set(PREFISSO_COMBO + c.id, c.titolo)
  } else {
    const ids = scelte
      .map((s) => Number(s.chiave.slice(PREFISSO_CATALOGO.length)))
      .filter((n) => Number.isInteger(n))

    if (ids.length > 0) {
      const righe = await db()
        .select({ id: ricette.id, titolo: ricette.titolo, minuti: minutiDavvero })
        .from(ricette)
        .where(inArray(ricette.id, ids))

      for (const r of righe) {
        titoli.set(PREFISSO_CATALOGO + r.id, r.titolo)
        minuti.set(PREFISSO_CATALOGO + r.id, r.minuti)
      }
    }
  }

  return scelte
    .filter((s) => titoli.has(s.chiave))
    .map((s) => ({ ...s, titolo: titoli.get(s.chiave)!, minuti: minuti.get(s.chiave) ?? null }))
}

/** Cosa hai deciso di una ricetta, se l'hai decisa. */
export async function laScelta(utenteId: number, chiave: string) {
  const [riga] = await db()
    .select()
    .from(sceltePiatti)
    .where(and(eq(sceltePiatti.utenteId, utenteId), eq(sceltePiatti.chiave, chiave)))
    .limit(1)

  return riga ?? null
}
