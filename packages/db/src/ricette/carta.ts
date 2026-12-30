import { type Porzionabile, OLIO_ASSORBITO, porzioniVere } from './porzioni'

export { OLIO_ASSORBITO, porzioniVere }

/**
 * La carta d'identita' di una ricetta: cosa c'e' davvero in una porzione.
 *
 * Una ricetta diceva solo come si fa. Per metterla in una dieta serve sapere
 * altro: quante proteine porta e da dove vengono, se ha gia' il suo amido,
 * quanta verdura c'e', quanto condimento, e per chi va bene. Prima ognuna di
 * queste domande aveva la sua risposta in un angolo diverso dell'app, qualcuna
 * scritta due volte - in SQL e in TypeScript - e la pasta con la panna passava
 * da dove le due copie non si parlavano.
 *
 * Adesso la risposta e' una, si calcola **dagli ingredienti gia' letti** (non
 * costa niente), si salva sulla riga della ricetta e tutti leggono quella.
 * Il seed la ricalcola a ogni deploy: corretta una regola qui, si corregge
 * tutto il catalogo.
 */

// ─── Da dove viene la proteina ──────────────────────────────────────────────

/**
 * Le famiglie che si contano nella settimana.
 *
 * "Carne" non bastava: pollo, manzo e prosciutto erano la stessa cosa, e una
 * settimana con carne rossa tre giorni di fila risultava varia.
 */
export const FAMIGLIE = [
  'pollame',
  'carne_rossa',
  'salumi',
  'pesce_bianco',
  'pesce_azzurro',
  'frutti_di_mare',
  'uova',
  'legumi',
  'soia',
  'formaggi',
] as const
export type Famiglia = (typeof FAMIGLIE)[number]

export const NOME_FAMIGLIA: Record<Famiglia, string> = {
  pollame: 'Carni bianche',
  carne_rossa: 'Carne rossa',
  salumi: 'Salumi',
  pesce_bianco: 'Pesce bianco',
  pesce_azzurro: 'Salmone e pesce azzurro',
  frutti_di_mare: 'Gamberi, cozze, calamari',
  uova: 'Uova',
  legumi: 'Legumi',
  soia: 'Tofu, tempeh, seitan',
  formaggi: 'Formaggi',
}

const SALUMI =
  /prosciutto|bresaola|speck|mortadella|pancetta|guanciale|nduja|salame|salsiccia|cotechino|wurstel|lardo|coppa|culatello/i
const BIANCHE = /pollo|tacchino|coniglio|gallina|faraona|anatra|quaglia/i
const AZZURRO = /salmone|sgombro|sard|alici|acciug|tonno|azzurro|trota|aringa|triglie|pesce spada/i
const DI_MARE = /gamber|calamar|cozze|vongole|polpo|seppi|totan|moscardin|scampi|granchio|astice|aragosta|mazzancoll|frutti di mare/i
const SOIA = /tofu|tempeh|seitan|edamame|soia/i

export type AlimentoCarta = {
  nome: string
  gruppo: string
  ruoli?: string[]
  kcal: string | number | null
  proteine: string | number | null
  carboidrati: string | number | null
  grassi: string | number | null
  fibre?: string | number | null
}

export function famigliaDi(a: Pick<AlimentoCarta, 'nome' | 'gruppo' | 'ruoli'>): Famiglia | null {
  if (a.gruppo === 'carne') {
    if (SALUMI.test(a.nome)) return 'salumi'

    return BIANCHE.test(a.nome) ? 'pollame' : 'carne_rossa'
  }
  if (a.gruppo === 'pesce') {
    if (DI_MARE.test(a.nome)) return 'frutti_di_mare'

    return AZZURRO.test(a.nome) ? 'pesce_azzurro' : 'pesce_bianco'
  }
  if (a.gruppo === 'uova') return 'uova'
  if (SOIA.test(a.nome) && (a.gruppo === 'legume' || a.gruppo === 'cereale')) return 'soia'
  if (a.gruppo === 'legume') return 'legumi'
  // Yogurt e latte non sono formaggio, e la panna e' un condimento.
  if (a.gruppo === 'latticino' && (a.ruoli?.[0] ?? 'proteina') === 'proteina') return 'formaggi'

  return null
}

const n = (v: string | number | null | undefined) => {
  const x = Number(v ?? 0)

  return Number.isFinite(x) ? x : 0
}

/** Grammi di proteine che bastano a dire "qui c'e' del pesce". */
const CONTA = 5

/**
 * Le famiglie di un piatto o di un pasto, dalla piu' pesante.
 *
 * Il parmigiano sulla pasta non ne fa un piatto di formaggio, quindi conta
 * quante proteine porta. I salumi no: venti grammi di pancetta sono salumi.
 */
export function famiglieDi(voci: { alimento: AlimentoCarta; grammi: number }[]): Famiglia[] {
  const proteine = new Map<Famiglia, number>()
  const grammi = new Map<Famiglia, number>()

  for (const v of voci) {
    const f = famigliaDi(v.alimento)

    if (f === null) continue

    proteine.set(f, (proteine.get(f) ?? 0) + (n(v.alimento.proteine) * v.grammi) / 100)
    grammi.set(f, (grammi.get(f) ?? 0) + v.grammi)
  }

  return [...proteine.entries()]
    .filter(([f, p]) =>
      f === 'salumi' ? grammi.get(f)! >= 15 : p >= (f === 'formaggi' ? CONTA + 4 : CONTA),
    )
    .sort((a, b) => b[1] - a[1])
    .map(([f]) => f)
}

// ─── L'amido e la verdura ───────────────────────────────────────────────────

export const AMIDI = ['pasta', 'riso', 'cereali', 'gnocchi', 'pane', 'patate'] as const
export type Amido = (typeof AMIDI)[number]

/** Che amido e' questo alimento, se lo e'. La farina di una panatura no. */
export function amidoDi(a: Pick<AlimentoCarta, 'nome' | 'gruppo' | 'ruoli'>): Amido | null {
  if (/gnocch/i.test(a.nome)) return 'gnocchi'
  if (a.gruppo === 'tubero') return 'patate'
  if (a.gruppo === 'pane') return 'pane'
  if (a.gruppo === 'legume' && /^pasta/i.test(a.nome)) return 'pasta'
  if (a.gruppo !== 'cereale' || (a.ruoli?.[0] ?? 'base') !== 'base') return null
  if (/farina|fecola|amido|pangrattato|panko/i.test(a.nome)) return null
  if (/\briso\b/i.test(a.nome)) return /noodles/i.test(a.nome) ? 'pasta' : 'riso'

  return /pasta|noodles|ravioli|tortell|lasagn|fregola/i.test(a.nome) ? 'pasta' : 'cereali'
}

/** Da quanti grammi un amido fa il piatto: sotto, e' un crostino. */
export const AMIDO_CONTA: Record<Amido, number> = {
  pasta: 35,
  riso: 35,
  cereali: 35,
  gnocchi: 90,
  pane: 35,
  patate: 100,
}

/** Passata e sugo sono verdura a meta': fanno il condimento, non il contorno. */
export function verduraIn(voci: { alimento: Pick<AlimentoCarta, 'nome' | 'gruppo'>; grammi: number }[]): number {
  return voci
    .filter((v) => v.alimento.gruppo === 'verdura')
    .reduce((t, v) => t + v.grammi * (/passata|sugo|mais/i.test(v.alimento.nome) ? 0.4 : 1), 0)
}

/** Con cosa il conto torna: un piatto a cui manca la verdura la vuole accanto. */
export const VERDURA_CONTA = 120
export const PROTEINE_CONTA = 25

// ─── Quello che pesa ────────────────────────────────────────────────────────

/**
 * Quello che rende pesante un piatto senza farsi vedere nella quota.
 *
 * Una pasta con la panna ha tanta pasta, quindi in percentuale i grassi
 * sembrano normali. Olio e burro non sono in elenco perche' al momento di
 * servire hanno gia' il loro tetto.
 */
export const PESANTI =
  '^(panna|mascarpone|besciamella|gorgonzola|brie|pancetta|guanciale|salsiccia|mortadella|salame|cotechino|nduja|lardo|strutto|pasta (sfoglia|bris))'

/** Grammi di grassi a porzione che possono arrivare da li', per chi dimagrisce. */
export const GRASSI_PESANTI = 5

/**
 * I titoli che si tradiscono da soli.
 *
 * Gli ingredienti bastano quasi sempre, ma "q.b. di panna" non ha grammi e
 * passerebbe: se il piatto si chiama carbonara, e' una carbonara.
 */
const TITOLO_GRASSO =
  /\bpanna\b|carbonara|(?:quattro|4) formaggi|besciamella|alla gricia|amatriciana|mascarpone|gorgonzola/i
const NON_GRASSO = /senza (?:la )?panna|\blight\b/i
const TITOLO_FRITTO = /\bfritt[oaei]\b|frittur|pastellat|in carrozza|cordon bleu/i
const NON_FRITTO = /al forno|non fritt|senza friggere|friggitrice ad aria|\blight\b/i

const nominaPanna = (titolo: string) => TITOLO_GRASSO.test(titolo) && !NON_GRASSO.test(titolo)
const nominaFritto = (titolo: string) => TITOLO_FRITTO.test(titolo) && !NON_FRITTO.test(titolo)

/**
 * L'unico motivo che uno strumento puo' togliere: in friggitrice ad aria una
 * cotoletta non e' piu' un fritto. Per questo si dice solo se e' l'unico.
 */
export const FRITTURA = 'è una frittura'

/** Oltre questa quota di calorie dai grassi il piatto e' condimento. */
export const QUOTA_GRASSI = 0.4
/** Sotto questi due numeri passa comunque: il salmone e' meta' grasso, ed e' giusto cosi'. */
export const PORZIONE_LEGGERA = { kcal: 500, grassi: 24 }

/** L'olio che ti arriva nel piatto: la ricetta ne scrive il doppio, l'app lo ferma qui. */
const OLIO_SERVITO = 10

// ─── La carta ───────────────────────────────────────────────────────────────

/** Per chi va bene un piatto, detto una volta sola. */
export const METE = ['dimagrire', 'palestra', 'massa', 'equilibrata'] as const
export type Meta = (typeof METE)[number]

export type Carta = {
  /** Tutto a porzione, con l'olio che ti arriva davvero nel piatto. */
  porzioni: number
  kcal: number
  proteine: number
  carboidrati: number
  grassi: number
  fibre: number
  /** Gli amidi che fanno il piatto, dal piu' pesante. Vuoto = ci vuole il pane. */
  amidi: Amido[]
  /** Grammi di verdura. */
  verdura: number
  famiglie: Famiglia[]
  /** Cosa gli manca per essere un pasto intero. */
  manca: ('proteine' | 'verdura' | 'amido')[]
  adatta: Meta[]
  /** Perche' non va bene a chi vuole perdere peso. Nullo = va bene. */
  contro: string | null
}

/**
 * C'e' un cereale che fa il piatto? Il pangrattato su una teglia no.
 *
 * Decide se un piatto unico puo' andare anche a cena, dove pasta e riso non
 * si propongono.
 */
export function conCereale(c: Pick<Carta, 'amidi'>): boolean {
  return c.amidi.some((a) => a !== 'patate' && a !== 'pane')
}

/** Formaggio e salumi insaporiscono: da soli non fanno il secondo dentro al primo. */
const FANNO_IL_SECONDO: Famiglia[] = FAMIGLIE.filter((f) => f !== 'formaggi' && f !== 'salumi')

/**
 * E' un piatto unico anche se la fonte lo chiama primo o secondo?
 *
 * I siti la portata "piatto unico" quasi non ce l'hanno: un'insalata di farro
 * col tonno sta fra i primi, una teglia di merluzzo e patate fra i secondi. Lo
 * dicono gli ingredienti: riso, cereali o patate, una proteina vera e la
 * verdura, a porzione.
 *
 * La pasta resta fuori apposta. Pasta, tonno e zucchine e' completa anche lei,
 * ma la chiamano tutti un primo, e "niente pasta la sera" passa da li'.
 */
export function ePiattoUnico(c: Carta | null): boolean {
  if (c === null || c.manca.length > 0) return false
  if (c.amidi.includes('pasta') || c.amidi.includes('gnocchi')) return false
  if (!c.amidi.some((a) => a !== 'pane')) return false

  return c.famiglie.some((f) => FANNO_IL_SECONDO.includes(f))
}

export type VoceCarta = { alimento: AlimentoCarta; grammi: number }

/** Grassi di condimento: l'olio per intero, la panna per la parte che e' grasso. */
function condimentoDi(v: VoceCarta): number {
  const a = v.alimento

  if (a.gruppo === 'grasso' && n(a.kcal) > 500) return (v.grammi * n(a.grassi)) / 100

  return 0
}

export function grassiPesanti(voci: VoceCarta[]): number {
  const pesante = new RegExp(PESANTI, 'i')

  return voci
    .filter((v) => pesante.test(v.alimento.nome))
    .reduce((t, v) => t + (n(v.alimento.grassi) * v.grammi) / 100, 0)
}

export function cartaDi(r: Porzionabile & { titolo: string; voci: VoceCarta[]; cotture?: string[] | null }): Carta | null {
  const somma = (voci: VoceCarta[], campo: 'kcal' | 'proteine' | 'carboidrati' | 'grassi' | 'fibre') =>
    voci.reduce((t, v) => t + (n(v.alimento[campo]) * v.grammi) / 100, 0)
  const porzioni = porzioniVere(r.porzioni, somma(r.voci, 'kcal'), r.ruolo)
  const voci = r.voci
    .filter((v) => v.grammi > 0)
    .map((v) => ({ ...v, grammi: v.grammi / porzioni }))

  if (voci.length === 0 || somma(voci, 'kcal') <= 0) return null

  const olio = voci.reduce((t, v) => t + condimentoDi(v), 0)
  const inPiu = Math.max(0, olio - OLIO_SERVITO)
  const kcal = somma(voci, 'kcal') - inPiu * 9
  const grassi = somma(voci, 'grassi') - inPiu
  const proteine = somma(voci, 'proteine')
  const verdura = verduraIn(voci)
  const perAmido = new Map<Amido, number>()

  for (const v of voci) {
    const a = amidoDi(v.alimento)

    if (a) perAmido.set(a, (perAmido.get(a) ?? 0) + v.grammi)
  }

  const amidi = [...perAmido.entries()]
    .filter(([a, g]) => g >= AMIDO_CONTA[a])
    .sort((a, b) => b[1] - a[1])
    .map(([a]) => a)
  const dolce = voci.filter((v) => v.alimento.gruppo === 'dolce').reduce((t, v) => t + v.grammi, 0)
  const quota = (grassi * 9) / kcal
  const pesanti = grassiPesanti(voci)
  const contorno = r.ruolo === 'contorno'

  const fritto = (r.cotture?.includes('fritto') ?? false) || nominaFritto(r.titolo)

  const contro =
    pesanti > GRASSI_PESANTI || nominaPanna(r.titolo)
      ? 'ha panna, salumi grassi o formaggi pesanti'
      : quota > QUOTA_GRASSI && (kcal > PORZIONE_LEGGERA.kcal || grassi > PORZIONE_LEGGERA.grassi)
        ? 'ha troppi grassi'
        : r.ruolo !== 'dolce' && dolce > 20
          ? 'ha troppo zucchero'
          : contorno && kcal > 260
            ? 'è un contorno troppo ricco'
            : fritto
              ? FRITTURA
              : null

  // Un salmone alla piastra e' piccolo e pieno di proteine: che meta' delle
  // calorie sia grasso buono non lo toglie a nessuno.
  const leggero = kcal <= PORZIONE_LEGGERA.kcal && grassi <= PORZIONE_LEGGERA.grassi
  const quotaProteine = (proteine * 4) / kcal
  const adatta: Meta[] = []

  if (contro === null) adatta.push('dimagrire')
  if (contorno ? contro === null : (quotaProteine >= 0.25 || proteine >= 30) && !fritto && (quota <= 0.45 || leggero)) {
    adatta.push('palestra')
  }
  if (contorno || (!fritto && pesanti <= 15 && (proteine >= 25 || quotaProteine >= 0.2) && (quota <= 0.5 || leggero))) {
    adatta.push('massa')
  }
  if (pesanti <= 20 && (quota <= 0.55 || leggero)) adatta.push('equilibrata')

  const tondo = (v: number) => Math.round(v * 10) / 10

  return {
    porzioni,
    kcal: Math.round(kcal),
    proteine: tondo(proteine),
    carboidrati: tondo(somma(voci, 'carboidrati')),
    grassi: tondo(grassi),
    fibre: tondo(somma(voci, 'fibre')),
    amidi,
    verdura: Math.round(verdura),
    famiglie: famiglieDi(voci),
    manca: contorno
      ? []
      : [
          ...(proteine < PROTEINE_CONTA ? (['proteine'] as const) : []),
          ...(verdura < VERDURA_CONTA ? (['verdura'] as const) : []),
          ...(amidi.length === 0 ? (['amido'] as const) : []),
        ],
    adatta,
    contro,
  }
}
