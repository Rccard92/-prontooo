import type { Alimento } from '@prontooo/db'
import {
  type Famiglia,
  type VoceCarta,
  AMIDO_CONTA,
  VERDURA_CONTA,
  amidoDi,
  famigliaDi,
  famiglieDi,
  verduraIn,
} from '@prontooo/db/carta'

import { nutrientiDi, sommaNutrienti } from '../lista/modello'
import { ammesso } from '../nutrizione/esclusioni'

import { dosiRagionevoli } from './dosi'
import type { Componente } from './modello'
import {
  type Contesto,
  type Piatto,
  ammissibile,
  cartaDelPiatto,
  eLeggera,
  giorniFra,
  meseDi,
  nutrientiDelPiatto,
  pesca,
  spintaFamiglia,
} from './piatti-scelti'

/**
 * Il piatto servito: i grammi di chi mangia, e quello che gli sta accanto.
 *
 * Una ricetta da sola quasi mai e' un pasto. La fettina vuole l'insalata e il
 * pane, la pasta al pomodoro non ha proteine, le patate al forno sono pane e
 * non verdura. Qui si guarda la carta del piatto, si vede cosa manca e lo si
 * mette accanto. Le regole sono quattro:
 *
 * 1. **la verdura c'e' sempre**, e le patate non sono verdura
 * 2. **un amido solo**: se c'e' la pasta non c'e' il pane, se ci sono le patate
 *    nemmeno
 * 3. **le proteine tornano**: prima cresce quello che c'e' nel piatto, poi si
 *    aggiunge qualcosa
 * 4. **le calorie tornano**, e si aggiustano sull'amido prima che sul resto
 *
 * La ricetta non si riscrive: quello che si aggiunge porta scritto `da`.
 */
export type Bersaglio = { kcal: number; proteine: number }

export type OpzioniServi = {
  vocabolario: Map<string, Alimento>
  /** I contorni fra cui scegliere, tuoi e proposti. */
  contorni: Piatto[]
  glutineGia: boolean
  /** Da dove sono gia' arrivate le proteine oggi. */
  oggiGia?: Famiglia[]
  caso?: () => number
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
 * Le proteine che si aggiungono a un piatto che ne ha poche.
 *
 * Cose che si preparano mentre l'acqua bolle: niente ricette dentro le
 * ricette. Ognuna e' nella sua famiglia, e la settimana la conta.
 */
const COMPLEMENTI: [string, number][] = [
  ['Petto di pollo', 120],
  ['Petto di tacchino', 120],
  ['Tonno al naturale', 80],
  ['Sgombro al naturale', 80],
  ['Merluzzo', 150],
  ['Gamberi', 150],
  ['Uova', 60],
  ['Bresaola', 50],
  ['Fiocchi di latte', 150],
  ['Ricotta vaccina', 100],
  ['Ricotta senza lattosio', 100],
  ['Tofu', 120],
  ['Tempeh', 80],
  ['Seitan', 80],
  ['Edamame', 120],
  ['Lupini', 60],
  ['Lenticchie lessate', 150],
  ['Ceci lessati', 120],
  ['Fagioli cannellini', 150],
]

/** A fine pasto al posto del dolce: quando manca poco basta questo. */
const FINE_PASTO = ['Yogurt greco 0%', 'Skyr', 'Yogurt greco senza lattosio']

/** Un uovo. Mezzo uovo non esiste. */
const UN_UOVO = 60

const ruoloDi = (a: Alimento) => a.ruoli[0] ?? 'base'
const kcalDi = (a: Alimento) => Number(a.kcal ?? 0) / 100
const proteineDi = (a: Alimento) => Number(a.proteine ?? 0) / 100

export function kcalComponenti(componenti: Componente[], per: Map<number, Alimento>): number {
  return nutrientiComponenti(componenti, per).kcal
}

export function nutrientiComponenti(componenti: Componente[], per: Map<number, Alimento>) {
  return sommaNutrienti(
    componenti.map((c) =>
      nutrientiDi(c.alimentoId === null ? null : (per.get(c.alimentoId) ?? null), c.quantita),
    ),
  )
}

/** Le voci pesate di un pasto, come le vuole la carta. */
export function vociDi(
  componenti: Componente[],
  per: Map<number, Alimento>,
): (VoceCarta & { alimento: Alimento })[] {
  return componenti.flatMap((c) => {
    const alimento = c.alimentoId === null ? undefined : per.get(c.alimentoId)

    return alimento && c.quantita > 0 ? [{ alimento, grammi: c.quantita }] : []
  })
}

function componente(a: Alimento, quantita: number, da?: string): Componente {
  return {
    ruolo: ruoloDi(a),
    alimentoId: a.id,
    nome: a.nome,
    quantita,
    unita: a.unita,
    ...(da ? { da } : {}),
  }
}

function comeComponenti(p: Piatto, fattore: number, da?: string): Componente[] {
  return p.ingredienti.map((i) =>
    componente(i.alimento, Math.max(5, Math.round((i.grammi * fattore) / 5) * 5), da),
  )
}

// ─── I grammi ───────────────────────────────────────────────────────────────

type Riga = { c: Componente; a: Alimento; q0: number; min: number; max: number; passo: number }

/** Quello che lega o impana: raddoppiarlo non sfama, impasta. */
const LEGA = /farina|fecola|amido|pangrattato|panko/i

/** La verdura di un ingrediente solo: oltre, e' un secchio e non un piatto. */
const VERDURA_AL_MASSIMO = 300

/** Le foglie non pesano niente: raddoppiarle riempie un'insalatiera. */
const FOGLIE = /rucola|lattuga|songino|valeriana|insalata/i

/** Cose che si comprano a pezzi interi: mezza barretta non e' uno spuntino. */
const INTERE = [
  'Barretta proteica',
  'Budino proteico',
  'Mousse proteica',
  'Yogurt da bere probiotico',
  'Cornetto',
  'Brioche col tuppo',
  'Gelato',
]

/**
 * Quanto puo' muoversi ogni cosa senza che il piatto diventi un altro piatto.
 *
 * `scritta` e' la dose della ricetta, per una persona.
 */
function rigaDi(c: Componente, a: Alimento, contesto: Contesto, scritta?: number): Riga {
  if (scritta !== undefined && c.quantita > 0) {
    if (a.gruppo === 'cereale' && LEGA.test(a.nome)) {
      c.quantita = Math.min(c.quantita, Math.max(5, Math.round((scritta * 1.2) / 5) * 5))

      return { c, a, q0: c.quantita, min: c.quantita, max: c.quantita, passo: 5 }
    }
    if (a.gruppo === 'verdura') {
      const quanta = Math.max(scritta, Math.min(VERDURA_AL_MASSIMO, scritta * (FOGLIE.test(a.nome) ? 1.2 : 1.6)))

      c.quantita = Math.min(c.quantita, Math.round(quanta / 5) * 5)
    }
  }

  const q = c.quantita
  const porzione = Number(a.quantita) || 100
  const tetto = porzione * (contesto.limiti?.gruppi[a.gruppo] ?? contesto.limiti?.altri ?? 2)
  const ferma = { c, a, q0: q, min: q, max: q, passo: 5 }

  // "Q.b." resta "q.b.", e il contorno ha gia' la sua porzione.
  if (q <= 0 || (c.da && !['pane', 'proteina'].includes(c.da))) return ferma

  if (a.nome === 'Uova' && q >= UN_UOVO * 0.75) {
    const pezzi = Math.max(1, Math.round(q / UN_UOVO)) * UN_UOVO

    c.quantita = pezzi

    return {
      ...ferma,
      q0: pezzi,
      min: UN_UOVO,
      max: Math.max(pezzi, Math.floor(tetto / UN_UOVO) * UN_UOVO),
      passo: UN_UOVO,
    }
  }

  const amido = amidoDi(a)

  if (amido) {
    const conta = q >= AMIDO_CONTA[amido] * 0.8
    const minimo = { pasta: 50, riso: 45, cereali: 45, gnocchi: 120, pane: 30, patate: 100 }[amido]

    return {
      ...ferma,
      // La piadina che avvolge tutto resta una piadina.
      min: conta ? Math.min(q, Math.max(minimo, amido === 'pane' ? (scritta ?? 0) * 0.75 : 0)) : q * 0.7,
      max: Math.max(q, Math.min(tetto, conta ? tetto : q * 1.5)),
      passo: ['patate', 'gnocchi', 'pane'].includes(amido) ? 10 : 5,
    }
  }

  if (famigliaDi(a) || a.gruppo === 'latticino') {
    return { ...ferma, min: q * 0.7, max: Math.max(q, Math.min(tetto, q * 1.7)) }
  }

  // Condimenti e verdure non sono la leva: i primi si possono solo togliere.
  if (['grasso', 'dolce', 'frutta_secca'].includes(a.gruppo)) return { ...ferma, min: q * 0.6 }

  const largo = a.gruppo === 'verdura' ? VERDURA_AL_MASSIMO : tetto

  return { ...ferma, min: q * 0.8, max: Math.max(q, Math.min(largo, q * 1.3)) }
}

/**
 * Sposta i grammi, un passo alla volta, finche' calorie e proteine tornano.
 *
 * Ogni passo e' quello che migliora di piu' il pasto intero; allontanarsi
 * dalla ricetta costa, quindi le proporzioni di chi l'ha scritta restano finche'
 * non c'e' un motivo per toccarle.
 */
function pareggia(righe: Riga[], b: Bersaglio): void {
  const mobili = righe.filter((r) => r.max > r.min)
  const lontano = (r: Riga, q: number) => 0.012 * Math.log(q / r.q0) ** 2
  let kcal = righe.reduce((t, r) => t + r.c.quantita * kcalDi(r.a), 0)
  let proteine = righe.reduce((t, r) => t + r.c.quantita * proteineDi(r.a), 0)

  const costo = (k: number, p: number) => {
    const suK = (k - b.kcal) / Math.max(1, b.kcal)
    const suP = b.proteine > 0 ? (p - b.proteine) / b.proteine : 0

    // Una proteina in piu' non fa danno finche' le calorie tornano.
    return 4 * suK ** 2 + (suP < 0 ? 2.5 * suP ** 2 : 0.3 * Math.max(0, suP - 0.2) ** 2)
  }

  for (let giro = 0; giro < 80; giro += 1) {
    const ora = costo(kcal, proteine)
    let meglio: { riga: Riga; q: number; guadagno: number } | null = null

    for (const riga of mobili) {
      for (const verso of [riga.passo, -riga.passo]) {
        const q = riga.c.quantita + verso

        if (q < riga.min - 0.01 || q > riga.max + 0.01 || q <= 0) continue

        const guadagno =
          ora -
          costo(kcal + verso * kcalDi(riga.a), proteine + verso * proteineDi(riga.a)) +
          lontano(riga, riga.c.quantita) -
          lontano(riga, q)

        if (guadagno > 1e-6 && (!meglio || guadagno > meglio.guadagno)) meglio = { riga, q, guadagno }
      }
    }

    if (!meglio) return

    const verso = meglio.q - meglio.riga.c.quantita

    kcal += verso * kcalDi(meglio.riga.a)
    proteine += verso * proteineDi(meglio.riga.a)
    meglio.riga.c.quantita = meglio.q
  }
}

// ─── Quello che sta accanto ─────────────────────────────────────────────────

type Tavola = OpzioniServi & {
  c: Contesto
  fascia: string
  caso: () => number
  puoEntrare: (a: Alimento | undefined) => a is Alimento
}

const diStagione = (a: Alimento, data: string) =>
  a.mesiStagione.length === 0 || a.mesiStagione.includes(meseDi(data))

/** Una verdura e il suo olio: il contorno di chi non ha voglia di ricette. */
function verduraSemplice(t: Tavola): Componente[] {
  const { c, vocabolario } = t
  const verdure = CONTORNI_SEMPLICI.map((n) => vocabolario.get(n)).filter(
    (a): a is Alimento => t.puoEntrare(a) && diStagione(a, c.data),
  )
  const usate = new Set(c.usi.filter((u) => giorniFra(u.data, c.data) <= 2).flatMap((u) => u.alimenti))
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
    t.caso,
  )

  if (!verdura) return []

  const olio = vocabolario.get('Olio extravergine di oliva')

  return [
    componente(verdura, 200, 'contorno'),
    ...(t.puoEntrare(olio) ? [componente(olio, 5, 'contorno')] : []),
  ]
}

/**
 * Il contorno giusto per questo piatto: tuo se ne hai, senno' uno nostro.
 *
 * Accanto a un piatto che ha gia' il suo amido le patate non ci vanno: li'
 * serve la verdura. Accanto a una fettina si', e allora fanno loro da pane.
 */
function scegliContorno(t: Tavola, conAmido: boolean): Piatto | null {
  const { c, fascia } = t
  const visti = (k: Piatto) =>
    c.usi.some(
      (u) => giorniFra(u.data, c.data) <= 3 && (u.chiave === k.chiave || u.accanto?.includes(k.chiave)),
    )
  const usate = new Set(c.usi.filter((u) => giorniFra(u.data, c.data) <= 1).flatMap((u) => u.alimenti))
  const buoni = t.contorni.filter((k) => {
    if (k.etichette.portata !== 'contorno' || visti(k)) return false
    if (!ammissibile({ ...k, etichette: { ...k.etichette, portata: null } }, fascia, c)) return false
    if (t.glutineGia && c.riduci.includes('glutine') && k.ingredienti.some((i) => i.alimento.etichette.includes('glutine'))) {
      return false
    }

    const carta = cartaDelPiatto(k)

    return carta !== null && (carta.amidi.length === 0 || !conAmido)
  })
  const tuoi = buoni.filter((k) => k.tuo)
  const gara = tuoi.length > 0 ? tuoi : buoni

  return pesca(
    gara,
    gara.map((k) => {
      const principale = [...k.ingredienti].sort((a, b) => b.grammi - a.grammi)[0]!.alimento
      const giorni = c.inCasa.get(principale.id)

      return (
        (giorni === undefined ? 1 : giorni !== null && giorni <= 5 ? 5 : 1.5) *
        (usate.has(principale.id) ? 0.25 : 1) *
        // Un forno acceso quaranta minuti per una fettina e' una scusa per non farla.
        ((k.minuti ?? 20) > 30 ? 0.4 : 1) *
        (cartaDelPiatto(k)!.amidi.length > 0 ? 0.5 : 1) *
        (c.pesi.get(principale.id) ?? 1)
      )
    }),
    t.caso,
  )
}

/** Il pane, o quello che lo sostituisce per te. */
function amidoAccanto(t: Tavola): Alimento | undefined {
  return [...(t.c.dimagrire ? ['Pane integrale'] : []), ...ACCANTO]
    .map((n) => t.vocabolario.get(n))
    .find((a): a is Alimento => t.puoEntrare(a))
}

/** Le proteine che mancano, da una famiglia che questa settimana ci sta. */
function complemento(t: Tavola, mancano: number, nelPiatto: Famiglia[]): Componente | null {
  const oggi = [...(t.oggiGia ?? [])]
  const voci = [
    ...COMPLEMENTI,
    ...(mancano <= 18 ? FINE_PASTO.map((n): [string, number] => [n, 150]) : []),
  ].flatMap(([nome, grammi]) => {
    const alimento = t.vocabolario.get(nome)

    if (!t.puoEntrare(alimento) || !diStagione(alimento, t.c.data)) return []

    const famiglia = famigliaDi(alimento)
    // Il gemello senza lattosio serve a chi il normale non lo puo' mangiare.
    const doppione =
      /senza lattosio/.test(nome) && t.puoEntrare(t.vocabolario.get('Yogurt greco 0%'))

    if (doppione) return []

    // Accanto al pesce non si mette il pollo: o la stessa cosa, o i legumi,
    // o uno yogurt alla fine. Il tofu lo si mette a chi lo mangia davvero.
    const diTerra = famiglia === 'legumi' || famiglia === 'soia'
    const stona =
      famiglia !== null &&
      ((!diTerra && nelPiatto.some((f) => f !== 'legumi' && f !== 'soia' && f !== famiglia)) ||
        (famiglia === 'soia' && t.c.regime?.dieta === 'onnivora'))
    const conta = proteineDi(alimento) * grammi

    return [
      {
        alimento,
        grammi,
        peso:
          (famiglia === null ? 1.2 : nelPiatto.includes(famiglia) ? 0.5 : spintaFamiglia(famiglia, t.c, oggi)) *
          (stona ? 0.03 : 1) *
          Math.max(0.1, 1 - Math.abs(conta - mancano) / Math.max(conta, mancano)) *
          (t.c.inCasa.has(alimento.id) ? 2 : 1) *
          (t.c.pesi.get(alimento.id) ?? 1),
      },
    ]
  })
  const scelto = pesca(
    voci,
    voci.map((v) => v.peso),
    t.caso,
  )

  if (!scelto) return null

  const { alimento, grammi } = scelto
  const giusti = mancano / Math.max(0.01, proteineDi(alimento))
  const quantita =
    alimento.nome === 'Uova'
      ? Math.min(2, Math.max(1, Math.round(giusti / UN_UOVO))) * UN_UOVO
      : Math.round(Math.min(grammi * 1.2, Math.max(grammi * 0.6, giusti)) / 10) * 10

  return componente(alimento, quantita, 'proteina')
}

// ─── Il pasto ───────────────────────────────────────────────────────────────

export function servi(
  piatto: Piatto,
  fascia: string,
  voluto: number | Bersaglio,
  c: Contesto,
  opzioni: OpzioniServi,
): Componente[] {
  const { vocabolario, glutineGia } = opzioni
  const b = typeof voluto === 'number' ? { kcal: voluto, proteine: 0 } : voluto
  const per = new Map([...vocabolario.values()].map((a) => [a.id, a]))
  const alimentoDi = (k: Componente) => per.get(k.alimentoId!) ?? null
  const uno = Math.max(1, nutrientiDelPiatto(piatto).kcal)
  const scritte = new Map(piatto.ingredienti.map((i) => [i.alimento.id, i.grammi]))
  const righe = (componenti: Componente[]) =>
    componenti.flatMap((k) => {
      const a = alimentoDi(k)

      return a ? [rigaDi(k, a, c, k.da ? undefined : scritte.get(a.id))] : []
    })
  const kcalOra = (componenti: Componente[]) => kcalComponenti(componenti, per)

  // Un pasto leggero e' quello che e': cambia la porzione, non cosa c'e'.
  if (eLeggera(fascia)) {
    const quanto = Math.min(c.dimagrire ? 1.3 : 1.6, Math.max(0.7, b.kcal / uno))
    const componenti = piatto.ingredienti.map((i) => {
      const intero = INTERE.includes(i.alimento.nome)
      // Una mela e' una mela: si puo' prenderne una piu' grande, non mezza.
      const volte = intero ? 1 : i.alimento.gruppo === 'frutta' ? Math.min(1.5, Math.max(1, quanto)) : quanto

      return componente(i.alimento, Math.max(5, Math.round((i.grammi * volte) / 5) * 5))
    })

    pareggia(
      righe(componenti).map((r) =>
        r.a.gruppo === 'frutta' || INTERE.includes(r.a.nome) ? { ...r, min: r.q0, max: r.q0 } : r,
      ),
      b,
    )

    return componenti
  }

  const t: Tavola = {
    ...opzioni,
    c,
    fascia,
    caso: opzioni.caso ?? Math.random,
    puoEntrare: (a): a is Alimento =>
      a !== undefined &&
      ammesso(a, c.esclusioni) &&
      !(glutineGia && c.riduci.includes('glutine') && a.etichette.includes('glutine')),
  }
  const carta = cartaDelPiatto(piatto)
  const accanto: Componente[] = []
  let amido = (carta?.amidi.length ?? 0) > 0

  // 1. La verdura.
  if (verduraIn(piatto.ingredienti) < (c.regime?.verdura ?? VERDURA_CONTA)) {
    const contorno = scegliContorno(t, amido)

    if (contorno) {
      const suo = cartaDelPiatto(contorno)!
      const parte = comeComponenti(contorno, Math.min(1, 220 / Math.max(1, suo.kcal)), contorno.chiave)

      for (const k of parte) {
        if (c.dimagrire && k.ruolo === 'grasso') k.quantita = Math.min(5, k.quantita)
      }

      accanto.push(...parte)
      if (suo.amidi.length > 0) amido = true
    }

    // Le patate sono arrivate, la verdura no.
    if (verduraIn(vociDi(accanto, per)) < 80) accanto.push(...verduraSemplice(t))
  }

  // 2. L'amido, uno solo.
  const pane = amido ? undefined : amidoAccanto(t)

  if (pane) accanto.push(componente(pane, pane.gruppo === 'tubero' ? 200 : 50, 'pane'))

  // L'olio del contorno e' olio dello stesso piatto.
  const olioAccanto = accanto.filter((k) => k.ruolo === 'grasso').reduce((s, k) => s + k.quantita, 0)
  const limitiQui =
    c.limiti?.condimento === undefined
      ? c.limiti
      : { ...c.limiti, condimento: Math.max(5, c.limiti.condimento - olioAccanto) }
  const resta = Math.max(b.kcal * 0.45, b.kcal - kcalOra(accanto))
  const fattore = Math.min(1.8, Math.max(0.45, resta / uno))
  let componenti = [...dosiRagionevoli(comeComponenti(piatto, fattore), per, limitiQui), ...accanto]

  pareggia(righe(componenti), b)

  // 3. Le proteine che mancano ancora.
  const mancano = b.proteine - nutrientiComponenti(componenti, per).proteine

  if (mancano >= Math.max(8, b.proteine * 0.2)) {
    const aggiunta = complemento(t, mancano, carta?.famiglie ?? [])

    if (aggiunta) {
      componenti.push(aggiunta)
      pareggia(righe(componenti), b)
    }
  }

  // Il pane si mette perche' manca energia: se le calorie ci sono gia', via.
  if (pane && b.proteine > 0 && kcalOra(componenti) > b.kcal * 1.12) {
    const senza = componenti.filter((k) => k.da !== 'pane')

    if (kcalOra(senza) >= b.kcal * 0.9) componenti = senza
  }

  // 4. Chi ha bisogno di tanto non lo si accontenta col triplo della pasta: le
  // dosi restano quelle di un piatto, e quello che manca lo fa il pane.
  if (amido) {
    const manca = b.kcal - kcalOra(componenti)
    const glutineNelPiatto = piatto.ingredienti.some((i) => i.alimento.etichette.includes('glutine'))
    const fetta = [...(c.dimagrire ? ['Pane integrale'] : []), ...ACCANTO.slice(0, 2)]
      .map((n) => vocabolario.get(n))
      .find(
        (a): a is Alimento =>
          t.puoEntrare(a) &&
          !(glutineNelPiatto && c.riduci.includes('glutine') && a.etichette.includes('glutine')),
      )

    if (fetta && kcalDi(fetta) > 0 && manca > b.kcal * 0.2 && manca > 120) {
      const tetto = c.dimagrire ? 40 : Number(fetta.quantita) * (c.limiti?.gruppi.pane ?? 1.6)

      componenti.push(componente(fetta, Math.round(Math.min(tetto, manca / kcalDi(fetta)) / 10) * 10, 'pane'))
    }
  }

  // Chi vuole perdere peso ha dosi piu' strette, e il buco lo riempie un
  // frutto. Le calorie del giorno devono tornare lo stesso, perche' mangiare
  // troppo poco e' il modo piu' veloce di smettere.
  if (b.kcal - kcalOra(componenti) > (c.dimagrire ? 45 : 90)) {
    const frutti = FRUTTA_DI_FINE_PASTO.map((n) => vocabolario.get(n)).filter(
      (a): a is Alimento => t.puoEntrare(a) && diStagione(a, c.data),
    )
    const frutto = pesca(
      frutti,
      frutti.map((a) => (c.inCasa.has(a.id) ? 4 : 1) * (c.pesi.get(a.id) ?? 1)),
      t.caso,
    )

    if (frutto) componenti.push(componente(frutto, Number(frutto.quantita) || 150, 'frutta'))
  }

  return componenti
}

/** Le famiglie di un pasto servito: il piatto, il contorno e quello che si e' aggiunto. */
export function famiglieServite(componenti: Componente[], per: Map<number, Alimento>): Famiglia[] {
  return famiglieDi(vociDi(componenti, per))
}
