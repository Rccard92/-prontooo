import type { Alimento } from '@prontooo/db'
import { eOccasionale } from '@prontooo/db/alimenti'
import { type Carta, type Famiglia, FRITTURA, VERDURA_CONTA, cartaDi, famiglieDi } from '@prontooo/db/carta'

import { type MieiStrumenti, senzaFriggere, siPuoFare } from '../cucina/strumenti'
import { type Nutrienti, nutrientiDi, sommaNutrienti } from '../lista/modello'
import type { Etichettatura } from '../mazzo/etichette'
import { vaBeneNel } from '../mazzo/stagioni'
import { ammesso } from '../nutrizione/esclusioni'
import type { Limiti } from '../nutrizione/limiti'
import type { Regime } from '../nutrizione/regime'

import { sposta } from './settimana'

/**
 * Quale piatto oggi, fra quelli che hai tenuto.
 *
 * Qui non c'e' il database: entrano i piatti gia' letti ed esce una scelta,
 * cosi' le regole si provano una per una. Le regole sono di due specie.
 * **Dure**: esclusioni, stagione, minuti, gli strumenti che hai, "non lo
 * stesso piatto di ieri". Per chi vuole perdere peso, anche niente fritti e
 * niente piatti che sono piu' condimento che cibo, fra le proposte.
 * **Morbide**, e pesano soltanto: quello che scade in casa, la proteina che
 * non esce da un po', la tua salute. Una regola morbida non svuota mai il
 * mazzo.
 */
export type Ingrediente = { alimento: Alimento; grammi: number }

export type Piatto = {
  /** `catalogo-12` o `combo-latte-cereali`. */
  chiave: string
  /** Le altre ricette dello stesso piatto: il risotto, se questa e' la pasta. */
  gemelle?: string[]
  titolo: string
  minuti: number | null
  weekend: boolean
  etichette: Etichettatura
  /** L'hai tenuto nel mazzo, o e' una proposta dell'app. */
  tuo: boolean
  /** Come si cuoce. Nullo = non lo sappiamo. */
  cotture?: string[] | null
  /** Gli ingredienti **per una porzione**. */
  /** Gli allergeni scritti sulla ricetta, comprese le righe senza alimento. */
  porta?: string[]
  ingredienti: Ingrediente[]
}

/** Cosa hai mangiato, o mangerai, nei giorni intorno a questo. */
export type Uso = {
  data: string
  chiave: string | null
  alimenti: number[]
  /** Da dove venivano le proteine: e' quello che si conta nella settimana. */
  famiglie?: Famiglia[]
  /** I contorni che gli stavano accanto. */
  accanto?: string[]
}

export type Contesto = {
  data: string
  esclusioni: string[]
  /** Le etichette da ridurre senza togliere: una fonte e non a tutti i pasti. */
  riduci: string[]
  usi: Uso[]
  /** Alimento -> giorni alla scadenza, per quello che hai in casa. */
  inCasa: Map<number, number | null>
  /** Quanto spesso far uscire un alimento: salute, abitudini, offerte. */
  pesi: Map<number, number>
  /** Quando hai chiesto la settimana con le offerte: cosa e' in offerta. */
  offerte?: Set<number>
  settimaneSenzaRipetere: number
  minuti: Record<string, number>
  /** Con cosa cucini. Nullo = non l'hai ancora detto. */
  strumenti?: MieiStrumenti
  /** Vuoi perdere peso: cambia quali piatti escono e quanto ce n'e' dentro. */
  dimagrire?: boolean
  /** Quanto puo' pesare ogni cosa nel piatto di chi mangia. */
  limiti?: Limiti
  /** Per cosa mangi, e quante volte a settimana tocca a ogni cosa. */
  regime?: Regime
}

export function meseDi(data: string): number {
  return Number(data.slice(5, 7))
}

/** 0 = lunedi', come nel profilo. */
export function giornoDellaSettimana(data: string): number {
  return (new Date(`${data}T00:00:00Z`).getUTCDay() + 6) % 7
}

export function eWeekend(data: string): boolean {
  return giornoDellaSettimana(data) >= 5
}

export function giorniFra(a: string, b: string): number {
  return Math.abs(Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 864e5
}

const LEGGERE = ['colazione', 'spuntino', 'merenda']

/** Un pasto leggero non e' cucina: sono due cose prese dalla dispensa. */
export function eLeggera(fascia: string): boolean {
  return LEGGERE.includes(fascia)
}

/** Comporre una giornata prova molti piatti molte volte: il conto si fa una volta. */
const conti = new WeakMap<Ingrediente[], Nutrienti>()
const carte = new WeakMap<Piatto, Carta | null>()

export function nutrientiDelPiatto(p: Pick<Piatto, 'ingredienti'>): Nutrienti {
  const gia = conti.get(p.ingredienti)

  if (gia) return gia

  const n = sommaNutrienti(p.ingredienti.map((i) => nutrientiDi(i.alimento, i.grammi)))

  conti.set(p.ingredienti, n)

  return n
}

/**
 * La carta d'identita' del piatto, com'e' adesso.
 *
 * Le regole sono quelle salvate col catalogo, ma si rifa' il conto: gli
 * ingredienti qui possono essere gia' quelli senza lattosio.
 */
export function cartaDelPiatto(p: Piatto): Carta | null {
  const gia = carte.get(p)

  if (gia !== undefined) return gia

  const carta = cartaDi({
    titolo: p.titolo,
    ruolo: p.etichette.portata,
    porzioni: 1,
    voci: p.ingredienti,
    cotture: p.cotture,
  })

  carte.set(p, carta)

  return carta
}

/** Tutto quello che non si discute, tranne la ripetizione. */
export function ammissibile(p: Piatto, fascia: string, c: Contesto): boolean {
  if (!(p.etichette.fasce as string[]).includes(fascia)) return false
  if (!vaBeneNel(p.etichette.stagioni, meseDi(c.data))) return false
  // Un contorno sta accanto, un dolce non e' una cena.
  if (!eLeggera(fascia) && ['contorno', 'dolce'].includes(p.etichette.portata ?? '')) return false
  if (p.weekend && !eWeekend(c.data)) return false
  if (p.ingredienti.length === 0 || nutrientiDelPiatto(p).kcal <= 0) return false
  if (p.ingredienti.some((i) => !ammesso(i.alimento, c.esclusioni))) {
    return false
  }

  // Le etichette della ricetta sanno anche delle righe senza alimento: il
  // brodo di carne nel risotto. Il lattosio no: quello si e' gia' sostituito.
  if (p.porta?.some((e) => e !== 'lattosio' && c.esclusioni.includes(e))) return false

  if (!siPuoFare(p.cotture, c.strumenti)) return false

  // Fra le proposte dell'app non ce n'e' bisogno. Fra i tuoi piatti resta una
  // scelta tua, e ci pensa il peso a farli uscire di rado.
  if (c.dimagrire && !p.tuo && !adattoAlPeso(p, fascia, c)) return false

  return ciStaNelTempo(p, fascia, c)
}

/**
 * Quaranta minuti sono quaranta minuti, attese comprese.
 *
 * Vale sempre: anche nel weekend, e anche per un piatto che hai tenuto. Chi ha
 * piu' tempo alza il numero nel profilo, e i piatti lunghi tornano da soli.
 * Se non si sa quanto ci vuole, una proposta non passa e un piatto tuo si'.
 */
export function ciStaNelTempo(p: Pick<Piatto, 'minuti' | 'tuo'>, fascia: string, c: Pick<Contesto, 'minuti'>): boolean {
  const tetto = c.minuti[fascia]

  if (tetto === undefined) return true
  if (p.minuti === null || p.minuti <= 0) return p.tuo

  return p.minuti <= tetto
}

/** Questa ricetta e' quel piatto: lei, o una che fa la stessa cosa. */
export function eQuelPiatto(p: Pick<Piatto, 'chiave' | 'gemelle'>, chiave: string | null | undefined): boolean {
  return chiave != null && (p.chiave === chiave || (p.gemelle?.includes(chiave) ?? false))
}

/** Un piatto che chi vuole perdere peso puo' mangiare in un giorno qualunque. */
export function adattoAlPeso(p: Piatto, fascia: string, c: Pick<Contesto, 'strumenti'>): boolean {
  if (p.ingredienti.some((i) => i.alimento.etichette.includes('fritto'))) return false
  if (eLeggera(fascia)) return !p.ingredienti.some((i) => eOccasionale(i.alimento.nome))

  const carta = cartaDelPiatto(p)

  if (carta === null) return false

  return carta.contro === null || (carta.contro === FRITTURA && senzaFriggere(p.cotture, c.strumenti))
}

/** Da dove arrivano le proteine di questi ingredienti, dalla piu' importante. */
export function famiglieDelPiatto(p: Piatto): Famiglia[] {
  return cartaDelPiatto(p)?.famiglie ?? []
}

const MANGIATE_POCO = 1.6

/**
 * Quanto conviene oggi una famiglia, guardando la settimana dal lunedi'.
 *
 * Oltre il massimo quasi sparisce; sotto il minimo si spinge, e tanto piu'
 * forte quanti meno pasti restano per arrivarci. Due giorni di fila la stessa
 * cosa si evita, nello stesso giorno di piu'.
 */
export function spintaFamiglia(f: Famiglia, c: Contesto, oggiGia: Famiglia[]): number {
  let voto = 1

  if (oggiGia.includes(f)) voto *= 0.08
  if (c.usi.some((u) => giorniFra(u.data, c.data) === 1 && u.famiglie?.includes(f))) voto *= 0.5

  const frequenza = c.regime?.frequenze[f]

  if (!c.regime) return voto
  // Non e' nella tua dieta: se un piatto ne porta lo stesso l'hai scelto tu.
  if (!frequenza) return voto * 0.3

  const volte = volteInSettimana(f, c) + (oggiGia.includes(f) ? 1 : 0)

  if (volte >= frequenza.max) return voto * 0.04
  // Il tofu a chi mangia tutto si propone ogni tanto, non ogni settimana.
  if (f === 'soia' && c.regime.dieta === 'onnivora') voto *= 0.2
  // L'ultimo posto libero si tiene stretto.
  if (volte === frequenza.max - 1 && volte > 0) voto *= 0.7
  if (volte < frequenza.min) voto *= MANGIATE_POCO + 3 * urgenzaFamiglia(f, c)

  return voto
}

/** Quante volte e' gia' in programma nella settimana di quel giorno, lui escluso. */
export function volteInSettimana(f: Famiglia, c: Contesto): number {
  const lunedi = sposta(c.data, -giornoDellaSettimana(c.data))
  const domenica = sposta(lunedi, 6)

  return c.usi.filter(
    (u) => u.data !== c.data && u.data >= lunedi && u.data <= domenica && u.famiglie?.includes(f),
  ).length
}

/** Da 0 a 1: quanta parte dei pasti che restano serve per arrivare al minimo. */
export function urgenzaFamiglia(f: Famiglia, c: Contesto): number {
  const mancano = (c.regime?.frequenze[f]?.min ?? 0) - volteInSettimana(f, c)

  if (mancano <= 0) return 0

  const lunedi = sposta(c.data, -giornoDellaSettimana(c.data))
  const pieni = new Set(
    c.usi.filter((u) => u.data > c.data && u.data <= sposta(lunedi, 6)).map((u) => u.data),
  )
  const giorni = 7 - giornoDellaSettimana(c.data) - pieni.size

  return Math.min(1, mancano / Math.max(1, giorni * 2))
}

/** Un piatto che oggi va bene cosi' com'e': per il tuo obiettivo e per la settimana. */
export function aPosto(p: Piatto, fascia: string, c: Contesto, oggiGia: Famiglia[]): boolean {
  if (eLeggera(fascia)) return !c.dimagrire || adattoAlPeso(p, fascia, c)
  if (c.dimagrire && !adattoAlPeso(p, fascia, c)) return false

  return famiglieDelPiatto(p).every(
    (f) =>
      !oggiGia.includes(f) &&
      (!c.regime || volteInSettimana(f, c) < (c.regime.frequenze[f]?.max ?? 1)),
  )
}

/** Giorni dall'ultima volta, prima o dopo che sia. Null = non c'e' traccia. */
export function ultimaVolta(p: Pick<Piatto, 'chiave' | 'gemelle'>, c: Contesto): number | null {
  const distanze = c.usi
    .filter((u) => eQuelPiatto(p, u.chiave) || u.accanto?.some((k) => eQuelPiatto(p, k)))
    .map((u) => giorniFra(u.data, c.data))

  return distanze.length === 0 ? null : Math.min(...distanze)
}

/** Sotto questi giorni, lo stesso piatto non torna finche' ce n'e' un altro. */
export function troppoPresto(p: Piatto, fascia: string, c: Contesto): boolean {
  const giorni = ultimaVolta(p, c)

  if (giorni === null) return false

  // A colazione si gira su otto cose: vietarle per tre settimane la
  // svuoterebbe. Basta che non sia quella di ieri.
  return eLeggera(fascia) ? giorni <= 1 : giorni < 7 * Math.max(1, c.settimaneSenzaRipetere)
}

/** Un piatto unico vero: amido, proteina e verdura, tutto li' dentro. */
export function eUnicoIntero(p: Piatto): boolean {
  if (p.etichette.portata !== 'piatto_unico') return false

  const carta = cartaDelPiatto(p)

  return (
    carta !== null &&
    carta.amidi.length > 0 &&
    carta.famiglie.length > 0 &&
    carta.proteine >= 15 &&
    carta.verdura >= VERDURA_CONTA * 0.75
  )
}

const quotaProteine = (n: Nutrienti) => (n.kcal > 0 ? (n.proteine * 4) / n.kcal : 0)

/** Quanto un piatto serve a quello per cui mangi. */
function pesoPerMeta(p: Piatto, c: Contesto): number {
  const carta = cartaDelPiatto(p)

  if (!carta) return 0.2

  const quota = quotaProteine(carta)

  if (!c.regime) return 1

  switch (c.regime.meta) {
    // Di quelli che non vanno bene si occupa gia' il freno qui sotto: in
    // deficit la proteina e' quello che tiene il muscolo, e che sazia.
    case 'dimagrire':
      return quota >= 0.22 ? 1.5 : quota < 0.12 ? 0.4 : 1
    case 'palestra':
      return (carta.adatta.includes('palestra') ? 2 : 0.25) * (quota < 0.12 ? 0.4 : 1)
    case 'massa':
      return carta.adatta.includes('massa') ? 1.8 : 0.4
    default:
      return carta.adatta.includes('equilibrata') ? 1 : 0.3
  }
}

/** Colazioni e merende: chi ha bisogno di proteine comincia da li'. */
function pesoLeggera(p: Piatto, c: Contesto): number {
  if (!c.regime || c.regime.meta === 'equilibrata') return 1

  const quota = quotaProteine(nutrientiDelPiatto(p))

  return quota >= 0.24 ? 1.8 : quota >= 0.16 ? 1.3 : quota < 0.09 ? 0.6 : 1
}

/** Quanto conviene questo piatto oggi. Uno e' "ne' piu' ne' meno". */
export function peso(
  p: Piatto,
  fascia: string,
  c: Contesto,
  oggiGia: Ingrediente[],
): number {
  let voto = 1

  // Quello che scade viene prima di tutto: e' cibo che altrimenti si butta.
  for (const i of p.ingredienti) {
    if (i.grammi < 15) continue

    const giorni = c.inCasa.get(i.alimento.id)

    if (giorni === undefined) continue

    voto *= giorni === null ? 1.1 : giorni <= 2 ? 5 : giorni <= 5 ? 2.5 : 1.15
  }

  // Chiesta apposta, l'offerta pesa davvero. Contano gli ingredienti che fanno
  // il piatto: l'olio scontato non rende conveniente una ricetta. Resta un
  // peso: esclusioni, stagione e "non lo stesso di ieri" decidono prima.
  if (c.offerte) {
    const contano = p.ingredienti.filter((i) => i.grammi >= 40)
    const scontati = contano.filter((i) => c.offerte!.has(i.alimento.id)).length

    const quota = scontati / Math.max(1, contano.length)

    // Al quadrato: un contorno scontato c'e' in mezzo ricettario e da solo non
    // deve decidere, un piatto scontato quasi per intero si'.
    voto *= 1 + 12 * quota * quota
  }

  const medie = p.ingredienti.map((i) => c.pesi.get(i.alimento.id) ?? 1)
  const media = medie.reduce((t, v) => t + v, 0) / Math.max(1, medie.length)

  voto *= Math.min(1.8, Math.max(0.3, media))

  if (eLeggera(fascia)) {
    const giorni = ultimaVolta(p, c)

    if (giorni !== null && giorni <= 3) voto *= 0.3

    voto *= pesoLeggera(p, c)
    // I salumi si contano anche a merenda: e' li' che diventano tutti i giorni.
    if (famiglieDelPiatto(p).includes('salumi')) voto *= spintaFamiglia('salumi', c, famiglieDi(oggiGia))
  } else {
    const oggi = famiglieDi(oggiGia)

    // Le prime due: la terza e' un pizzico, e non deve decidere la settimana.
    for (const f of famiglieDelPiatto(p).slice(0, 2)) voto *= spintaFamiglia(f, c, oggi)

    // A pranzo quasi sempre un primo o un piatto unico: un secondo ci puo'
    // stare, ma e' l'eccezione. La cena senza primi la fanno gia' le fasce.
    if (fascia === 'pranzo' && !['primo', 'piatto_unico'].includes(p.etichette.portata ?? 'primo')) {
      voto *= 0.12
    }

    // Riso, pollo e broccoli: un pasto gia' fatto, che non chiede altro.
    if (fascia === 'pranzo' && eUnicoIntero(p)) voto *= 1.2

    voto *= pesoPerMeta(p, c)
  }

  // Un tuo piatto fritto, o molto grasso, mentre vuoi perdere peso: non
  // sparisce - l'hai scelto tu - ma passa solo se non c'e' di meglio.
  if (c.dimagrire && !adattoAlPeso(p, fascia, c)) voto *= 0.05

  for (const etichetta of c.riduci) {
    const porta = (i: Ingrediente) => i.alimento.etichette.includes(etichetta)

    if (p.ingredienti.some(porta) && oggiGia.some(porta)) voto *= 0.15
  }

  return voto
}

export function pesca<T>(voci: T[], pesi: number[], caso: () => number): T | null {
  const totale = pesi.reduce((t, v) => t + v, 0)

  if (voci.length === 0 || totale <= 0) return voci[0] ?? null

  let tiro = caso() * totale

  for (let i = 0; i < voci.length; i += 1) {
    tiro -= pesi[i]!
    if (tiro < 0) return voci[i]!
  }

  return voci[voci.length - 1]!
}

/**
 * Quante carte tue servono per non cercare altrove quando si e' alle strette.
 *
 * Sotto, l'app aggiunge le sue proposte e lo dice. Sopra, gira solo sulle tue
 * anche a costo di ripeterne una: a quel punto il mazzo l'hai fatto, e
 * infilarci dentro altro sarebbe tradirlo.
 */
export const BASTANO = { leggera: 3, piatto: 8 }

/** Un piatto che hai tenuto tu vale piu' di uno che ti propongo io. */
const VALE_IL_TUO = 3

/**
 * Quanta parte dei pranzi puo' andare a un piatto unico proposto da me, a chi
 * non ne ha ancora tenuto nessuno. Piu' ne tieni e meno te ne propongo: con
 * `BASTANO.piatto` dei tuoi si gira solo su quelli.
 */
const UNICI_PROPOSTI = 0.45

/**
 * Sceglie il piatto di una fascia.
 *
 * Prima fra i tuoi che non hai mangiato da poco. Le proposte entrano in tre
 * casi, e sempre dichiarate: i tuoi sono finiti e il mazzo e' corto; dei tuoi
 * oggi non ne va bene nessuno - troppo grassi per chi vuole perdere peso, o
 * terza carne rossa della settimana; oppure alla settimana manca una cosa, il
 * pesce per dire, che nel tuo mazzo non c'e'. A pranzo ce n'e' un quarto: i
 * piatti unici interi, finche' nel mazzo ne hai pochi.
 */
export function scegliPiatto(
  fascia: string,
  piatti: Piatto[],
  c: Contesto,
  oggiGia: Ingrediente[],
  opzioni: { evita?: string[]; daPortare?: boolean; caso?: () => number } = {},
): Piatto | null {
  const evita = opzioni.evita ?? []
  const buoni = piatti.filter(
    (p) =>
      !evita.some((k) => eQuelPiatto(p, k)) &&
      (!opzioni.daPortare || p.etichette.lavoro) &&
      ammissibile(p, fascia, c),
  )
  const oggi = famiglieDi(oggiGia)
  const tuoi = buoni.filter((p) => p.tuo)
  const freschi = (elenco: Piatto[]) => elenco.filter((p) => !troppoPresto(p, fascia, c))
  const soglia = eLeggera(fascia) ? BASTANO.leggera : BASTANO.piatto
  const mie = freschi(buoni.filter((p) => !p.tuo)).filter((p) => aPosto(p, fascia, c, oggi))

  let gara = freschi(tuoi)
  let unici: Piatto[] = []

  if (gara.length === 0 && tuoi.length < soglia) gara = freschi(buoni.filter((p) => !p.tuo))
  else if (mie.length > 0 && !gara.some((p) => aPosto(p, fascia, c, oggi))) gara = mie
  else if (!eLeggera(fascia)) {
    const coperte = new Set(gara.flatMap(famiglieDelPiatto))

    gara = [
      ...gara,
      ...mie.filter((p) =>
        famiglieDelPiatto(p).some((f) => !coperte.has(f) && urgenzaFamiglia(f, c) >= 0.2),
      ),
    ]

    if (fascia === 'pranzo' && gara.length > 0) {
      const gia = new Set(gara.map((p) => p.chiave))

      unici = mie.filter((p) => eUnicoIntero(p) && !gia.has(p.chiave))
    }
  }

  if (gara.length === 0) {
    gara = [...(tuoi.length > 0 ? tuoi : buoni)]
      .sort((a, b) => (ultimaVolta(b, c) ?? 999) - (ultimaVolta(a, c) ?? 999))
      .slice(0, 5)
  }

  const caso = opzioni.caso ?? Math.random
  const voto = (p: Piatto) => peso(p, fascia, c, oggiGia) * (p.tuo ? VALE_IL_TUO : 1)
  const quota =
    unici.length === 0
      ? 0
      : UNICI_PROPOSTI * Math.max(0, 1 - tuoi.filter(eUnicoIntero).length / BASTANO.piatto)

  if (quota > 0 && caso() < quota) return pesca(unici, unici.map(voto), caso)

  return pesca(gara, gara.map(voto), caso)
}

/** La finestra di giorni da guardare per non ripetersi. */
export function finestra(data: string, settimane: number): { da: string; a: string } {
  const giorni = Math.max(1, settimane) * 7

  return { da: sposta(data, -giorni), a: sposta(data, giorni) }
}
