import type { Alimento } from '@prontooo/db'
import { eOccasionale } from '@prontooo/db/alimenti'

import { type MieiStrumenti, restaFritto, siPuoFare } from '../cucina/strumenti'
import { type Nutrienti, nutrientiDi, sommaNutrienti } from '../lista/modello'
import type { Etichettatura } from '../mazzo/etichette'
import { vaBeneNel } from '../mazzo/stagioni'
import { ammesso } from '../nutrizione/esclusioni'
import { type Limiti, troppoGrasso, troppoPesante } from '../nutrizione/limiti'

import { dosiRagionevoli } from './dosi'
import type { Componente } from './modello'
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
export type Uso = { data: string; chiave: string | null; alimenti: number[] }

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

function giorniFra(a: string, b: string): number {
  return Math.abs(Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 864e5
}

const LEGGERE = ['colazione', 'spuntino', 'merenda']

/** Un pasto leggero non e' cucina: sono due cose prese dalla dispensa. */
export function eLeggera(fascia: string): boolean {
  return LEGGERE.includes(fascia)
}

export function nutrientiDelPiatto(p: Pick<Piatto, 'ingredienti'>): Nutrienti {
  return sommaNutrienti(p.ingredienti.map((i) => nutrientiDi(i.alimento, i.grammi)))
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

  // Il ragu' della domenica lo hai tenuto sapendo quanto ci vuole: nel
  // weekend il tempo non conta, se il piatto e' tuo.
  const tetto = c.minuti[fascia]

  if (tetto !== undefined && p.minuti !== null && p.minuti > tetto) {
    return p.tuo && eWeekend(c.data)
  }

  return true
}

/** Un piatto che chi vuole perdere peso puo' mangiare in un giorno qualunque. */
export function adattoAlPeso(p: Piatto, fascia: string, c: Pick<Contesto, 'strumenti'>): boolean {
  if (restaFritto(p.cotture, c.strumenti)) return false
  if (p.ingredienti.some((i) => i.alimento.etichette.includes('fritto'))) return false
  if (eLeggera(fascia)) return !p.ingredienti.some((i) => eOccasionale(i.alimento.nome))

  return !troppoGrasso(nutrientiDelPiatto(p)) && !troppoPesante(p.ingredienti)
}

/** Da quale gruppo arriva la proteina: e' quello che non deve ripetersi. */
export function proteinaDi(ingredienti: Ingrediente[]): string | null {
  const gruppi = ['carne', 'pesce', 'uova', 'legume', 'latticino']
  const per = new Map<string, number>()

  for (const i of ingredienti) {
    if (!gruppi.includes(i.alimento.gruppo)) continue

    const grammi = (Number(i.alimento.proteine ?? 0) * i.grammi) / 100

    per.set(i.alimento.gruppo, (per.get(i.alimento.gruppo) ?? 0) + grammi)
  }

  return [...per.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
}

/** Giorni dall'ultima volta, prima o dopo che sia. Null = non c'e' traccia. */
export function ultimaVolta(chiave: string, c: Contesto): number | null {
  const distanze = c.usi.filter((u) => u.chiave === chiave).map((u) => giorniFra(u.data, c.data))

  return distanze.length === 0 ? null : Math.min(...distanze)
}

/** Sotto questi giorni, lo stesso piatto non torna finche' ce n'e' un altro. */
export function troppoPresto(p: Piatto, fascia: string, c: Contesto): boolean {
  const giorni = ultimaVolta(p.chiave, c)

  if (giorni === null) return false

  // A colazione si gira su otto cose: vietarle per tre settimane la
  // svuoterebbe. Basta che non sia quella di ieri.
  return eLeggera(fascia) ? giorni <= 1 : giorni < 7 * Math.max(1, c.settimaneSenzaRipetere)
}

/** Quanto conviene questo piatto oggi. Uno e' "ne' piu' ne' meno". */
export function peso(
  p: Piatto,
  fascia: string,
  c: Contesto,
  oggiGia: Ingrediente[],
  /** Il gruppo proteico di ogni alimento usato intorno, per contarli. */
  gruppoDi: Map<number, string>,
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
    const giorni = ultimaVolta(p.chiave, c)

    if (giorni !== null && giorni <= 3) voto *= 0.3
  } else {
    const proteina = proteinaDi(p.ingredienti)

    if (proteina !== null) {
      if (proteinaDi(oggiGia) === proteina) voto *= 0.15

      const volte = c.usi.filter(
        (u) =>
          giorniFra(u.data, c.data) <= 6 && u.alimenti.some((id) => gruppoDi.get(id) === proteina),
      ).length

      // Pesce e legumi vanno spinti fino a due volte a settimana, il resto
      // si dirada man mano che si ripete.
      if (['pesce', 'legume'].includes(proteina) && volte < 2) voto *= 1.6
      if (volte >= 2) voto *= 1 / volte
    }

    const rossa = (id: Ingrediente) => id.alimento.etichette.includes('carne_rossa')

    if (p.ingredienti.some(rossa) && oggiGia.some(rossa)) voto *= 0.2

    // A pranzo quasi sempre un primo o un piatto unico: un secondo ci puo'
    // stare, ma e' l'eccezione. La cena senza primi la fanno gia' le fasce.
    if (fascia === 'pranzo' && !['primo', 'piatto_unico'].includes(p.etichette.portata ?? 'primo')) {
      voto *= 0.12
    }

    // Un piatto in cui piu' di meta' delle calorie e' grasso esce di meno.
    const n = nutrientiDelPiatto(p)
    const grassi = (n.grassi * 9) / n.kcal

    if (grassi > 0.5) voto *= 0.4

    if (c.dimagrire) {
      // In deficit la proteina e' quello che tiene il muscolo, e che sazia.
      const proteine = (n.proteine * 4) / n.kcal

      if (proteine >= 0.22) voto *= 1.5
      if (proteine < 0.12) voto *= 0.5
    }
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

/**
 * Sceglie il piatto di una fascia.
 *
 * Prima fra i tuoi che non hai mangiato da poco. Se non ce ne sono e il mazzo
 * e' ancora corto, fra le proposte. Se il mazzo e' lungo, fra i tuoi lo
 * stesso, dal meno recente.
 */
export function scegliPiatto(
  fascia: string,
  piatti: Piatto[],
  c: Contesto,
  oggiGia: Ingrediente[],
  gruppoDi: Map<number, string>,
  opzioni: { evita?: string[]; daPortare?: boolean; caso?: () => number } = {},
): Piatto | null {
  const evita = new Set(opzioni.evita ?? [])
  const buoni = piatti.filter(
    (p) =>
      ammissibile(p, fascia, c) &&
      !evita.has(p.chiave) &&
      (!opzioni.daPortare || p.etichette.lavoro),
  )
  const tuoi = buoni.filter((p) => p.tuo)
  const freschi = (elenco: Piatto[]) => elenco.filter((p) => !troppoPresto(p, fascia, c))
  const soglia = eLeggera(fascia) ? BASTANO.leggera : BASTANO.piatto

  let gara = freschi(tuoi)

  if (gara.length === 0 && tuoi.length < soglia) gara = freschi(buoni.filter((p) => !p.tuo))

  // "Solo se non c'e' di meglio" vale anche contro le proposte: se dei tuoi
  // restano solo quelli pesanti, per chi vuole perdere peso ne esce una mia.
  if (c.dimagrire && !eLeggera(fascia) && !gara.some((p) => adattoAlPeso(p, fascia, c))) {
    const leggere = freschi(buoni.filter((p) => !p.tuo))

    if (leggere.length > 0) gara = leggere
  }

  if (gara.length === 0) {
    gara = [...(tuoi.length > 0 ? tuoi : buoni)]
      .sort((a, b) => (ultimaVolta(b.chiave, c) ?? 999) - (ultimaVolta(a.chiave, c) ?? 999))
      .slice(0, 5)
  }

  return pesca(
    gara,
    gara.map((p) => peso(p, fascia, c, oggiGia, gruppoDi)),
    opzioni.caso ?? Math.random,
  )
}

export function kcalComponenti(componenti: Componente[], per: Map<number, Alimento>): number {
  return sommaNutrienti(
    componenti.map((c) =>
      nutrientiDi(c.alimentoId === null ? null : (per.get(c.alimentoId) ?? null), c.quantita),
    ),
  ).kcal
}

function comeComponenti(p: Piatto, fattore: number, da?: string): Componente[] {
  return p.ingredienti.map((i) => ({
    ruolo: i.alimento.ruoli[0] ?? 'base',
    alimentoId: i.alimento.id,
    nome: i.alimento.nome,
    quantita: Math.max(5, Math.round((i.grammi * fattore) / 5) * 5),
    unita: i.alimento.unita,
    ...(da ? { da } : {}),
  }))
}

/** Le verdure che bastano da sole accanto a un secondo, senza una ricetta. */
export const CONTORNI_SEMPLICI = [
  'Insalata mista',
  'Finocchi',
  'Carote',
  'Zucchine',
  'Fagiolini',
  'Spinaci',
  'Broccoli',
  'Cavolfiore',
  'Bietola',
  'Cicoria',
  'Pomodori',
  'Radicchio',
  'Asparagi',
  'Carciofi',
]

/** Quello che chiude il pasto quando manca ancora qualcosa. */
const FRUTTA_DI_FINE_PASTO = [
  'Mela',
  'Pera',
  'Arance',
  'Clementine',
  'Kiwi',
  'Fragole',
  'Ciliegie',
  'Albicocche',
  'Pesche',
  'Melone',
  'Prugne',
]

/** Con cosa si accompagna un secondo, in ordine: il primo ammesso vince. */
const ACCANTO = ['Pane comune', 'Pane senza glutine', 'Patate', 'Riso basmati']

/**
 * Il piatto servito: grammi tuoi, e quello che gli manca accanto.
 *
 * Una fettina e basta non e' una cena. Se nel piatto non c'e' verdura se ne
 * mette, e se non c'e' niente da cui prendere energia si mette il pane. La
 * ricetta non si tocca: quello che si aggiunge porta scritto `da`, e nella
 * scheda sta sotto "Accanto".
 */
export function servi(
  piatto: Piatto,
  fascia: string,
  bersaglio: number,
  c: Contesto,
  opzioni: {
    vocabolario: Map<string, Alimento>
    contorni: Piatto[]
    glutineGia: boolean
    caso?: () => number
  },
): Componente[] {
  const { vocabolario, contorni, glutineGia } = opzioni
  const caso = opzioni.caso ?? Math.random
  const per = new Map([...vocabolario.values()].map((a) => [a.id, a]))
  const uno = Math.max(1, nutrientiDelPiatto(piatto).kcal)

  if (eLeggera(fascia)) {
    return comeComponenti(piatto, Math.min(c.dimagrire ? 1.3 : 1.6, Math.max(0.6, bersaglio / uno)))
  }

  // Quante porzioni di un gruppo ci stanno in questo piatto, in grammi.
  const alMassimo = (a: Alimento, se: number) => {
    const volte = c.limiti?.gruppi[a.gruppo]
    const porzione = Number(a.quantita)

    return volte && porzione > 0 ? Math.round((porzione * volte) / 10) * 10 : se
  }

  const accanto: Componente[] = []
  const grammi = (gruppi: string[]) =>
    piatto.ingredienti
      .filter((i) => gruppi.includes(i.alimento.gruppo))
      .reduce((t, i) => t + i.grammi, 0)
  const puoEntrare = (a: Alimento | undefined): a is Alimento =>
    a !== undefined &&
    ammesso(a, c.esclusioni) &&
    !(glutineGia && c.riduci.includes('glutine') && a.etichette.includes('glutine'))

  if (grammi(['verdura', 'legume']) < 90) {
    const suoi = contorni.filter(
      (k) =>
        k.tuo &&
        k.etichette.portata === 'contorno' &&
        ammissibile({ ...k, etichette: { ...k.etichette, portata: null } }, fascia, c) &&
        !troppoPresto(k, 'colazione', c),
    )
    const contorno = pesca(
      suoi,
      suoi.map((k) => peso(k, 'colazione', c, [], new Map())),
      caso,
    )

    if (contorno) {
      const kcal = nutrientiDelPiatto(contorno).kcal

      accanto.push(...comeComponenti(contorno, Math.min(1, 200 / Math.max(1, kcal)), contorno.chiave))
    } else {
      const mese = meseDi(c.data)
      const verdure = CONTORNI_SEMPLICI.map((n) => vocabolario.get(n)).filter(
        (a): a is Alimento =>
          puoEntrare(a) && (a.mesiStagione.length === 0 || a.mesiStagione.includes(mese)),
      )
      const usate = new Set(
        c.usi.filter((u) => giorniFra(u.data, c.data) <= 2).flatMap((u) => u.alimenti),
      )
      const verdura = pesca(
        verdure,
        verdure.map((a) => {
          const giorni = c.inCasa.get(a.id)

          return (
            (giorni === undefined ? 1 : giorni !== null && giorni <= 5 ? 6 : 2) *
            (usate.has(a.id) ? 0.2 : 1) *
            (c.pesi.get(a.id) ?? 1)
          )
        }),
        caso,
      )
      const olio = vocabolario.get('Olio extravergine di oliva')

      if (verdura) {
        accanto.push({
          ruolo: 'verdura',
          alimentoId: verdura.id,
          nome: verdura.nome,
          quantita: 200,
          unita: verdura.unita,
          da: 'contorno',
        })
        if (puoEntrare(olio)) {
          accanto.push({
            ruolo: 'grasso',
            alimentoId: olio.id,
            nome: olio.nome,
            quantita: 5,
            unita: olio.unita,
            da: 'contorno',
          })
        }
      }
    }
  }

  // Pane, pasta, patate: se il piatto non ne ha, la meta' del pasto manca.
  const senzaBase = grammi(['cereale', 'pane']) < 35 && grammi(['tubero']) < 100
  const pane = senzaBase
    ? ACCANTO.map((n) => vocabolario.get(n)).find((a): a is Alimento => puoEntrare(a))
    : undefined

  if (pane) {
    accanto.push({
      ruolo: 'base',
      alimentoId: pane.id,
      nome: pane.nome,
      quantita: pane.gruppo === 'tubero' ? 200 : 50,
      unita: pane.unita,
      da: 'pane',
    })
  }

  // L'olio del contorno e' olio dello stesso piatto.
  const olioAccanto = accanto
    .filter((k) => k.ruolo === 'grasso')
    .reduce((t, k) => t + k.quantita, 0)
  const limitiQui =
    c.limiti?.condimento === undefined
      ? c.limiti
      : { ...c.limiti, condimento: Math.max(5, c.limiti.condimento - olioAccanto) }

  const resta = Math.max(bersaglio * 0.45, bersaglio - kcalComponenti(accanto, per))
  const fattore = Math.min(1.8, Math.max(0.45, resta / uno))
  const componenti = [...dosiRagionevoli(comeComponenti(piatto, fattore), per, limitiQui), ...accanto]

  // Il pane fa da resto: si allunga o si accorcia prima di toccare il piatto.
  const base = componenti.find((k) => k.da === 'pane')

  if (base && pane) {
    const manca = bersaglio - kcalComponenti(componenti, per)
    const alGrammo = Number(pane.kcal ?? 0) / 100
    const [min, max] = pane.gruppo === 'tubero' ? [100, alMassimo(pane, 350)] : [30, alMassimo(pane, 100)]

    if (alGrammo > 0) {
      base.quantita = Math.min(
        max!,
        Math.max(min!, Math.round((base.quantita + manca / alGrammo) / 10) * 10),
      )
    }
  }

  // Chi ha bisogno di tanto non lo si accontenta col triplo della pasta: le
  // dosi restano quelle di un piatto, e quello che manca lo fa il pane.
  // Chi vuole perdere peso ne prende una fetta, e solo se manca parecchio.
  if (!pane) {
    const manca = bersaglio - kcalComponenti(componenti, per)
    const glutineNelPiatto = piatto.ingredienti.some((i) => i.alimento.etichette.includes('glutine'))
    const fetta = ACCANTO.slice(0, 2)
      .map((n) => vocabolario.get(n))
      .find(
        (a): a is Alimento =>
          puoEntrare(a) &&
          !(glutineNelPiatto && c.riduci.includes('glutine') && a.etichette.includes('glutine')),
      )
    const alGrammo = Number(fetta?.kcal ?? 0) / 100

    if (fetta && alGrammo > 0 && manca > bersaglio * 0.12 && manca > (c.dimagrire ? 160 : 100)) {
      componenti.push({
        ruolo: 'base',
        alimentoId: fetta.id,
        nome: fetta.nome,
        quantita: Math.min(
          c.dimagrire ? 50 : alMassimo(fetta, 100),
          Math.round(manca / alGrammo / 10) * 10,
        ),
        unita: fetta.unita,
        da: 'pane',
      })
    }
  }

  // Chi vuole perdere peso ha dosi piu' strette, e il buco lo riempie un
  // frutto prima di altro pane. Le calorie del giorno devono tornare lo
  // stesso, perche' mangiare troppo poco e' il modo piu' veloce di smettere.
  // Agli altri si aggiunge solo quando manca davvero qualcosa.
  if (bersaglio - kcalComponenti(componenti, per) > (c.dimagrire ? 45 : 120)) {
    const mese = meseDi(c.data)
    const frutti = FRUTTA_DI_FINE_PASTO.map((n) => vocabolario.get(n)).filter(
      (a): a is Alimento =>
        puoEntrare(a) && (a.mesiStagione.length === 0 || a.mesiStagione.includes(mese)),
    )
    const frutto = pesca(
      frutti,
      frutti.map((a) => (c.inCasa.has(a.id) ? 4 : 1) * (c.pesi.get(a.id) ?? 1)),
      caso,
    )

    if (frutto) {
      componenti.push({
        ruolo: 'frutta',
        alimentoId: frutto.id,
        nome: frutto.nome,
        quantita: Number(frutto.quantita) || 150,
        unita: frutto.unita,
        da: 'frutta',
      })
    }
  }

  return componenti
}

/** La finestra di giorni da guardare per non ripetersi. */
export function finestra(data: string, settimane: number): { da: string; a: string } {
  const giorni = Math.max(1, settimane) * 7

  return { da: sposta(data, -giorni), a: sposta(data, giorni) }
}
