/**
 * Quanto ci vuole davvero a fare un piatto.
 *
 * Il tempo che dichiarano i siti e' quello in cui stai ai fornelli: "20
 * minuti", e al terzo passaggio "lasciate marinare due ore". Chi ha detto di
 * avere quaranta minuti per il pranzo quella ricetta non la puo' fare. Alcune
 * il tempo non lo dichiarano proprio, e nel procedimento c'e' una bollitura da
 * due ore.
 *
 * Qui si legge il procedimento. Il numero che esce non e' mai piu' basso di
 * quello dichiarato: si puo' solo allungare.
 */

const NUMERI: Record<string, number> = {
  un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, dieci: 10,
  dodici: 12, quindici: 15, venti: 20, trenta: 30, quaranta: 40, mezza: 0.5, mezzo: 0.5, qualche: 3, paio: 2,
}

const PAROLE = Object.keys(NUMERI).join('|')
const DURATA = new RegExp(
  `(?:(\\d+(?:[.,]\\d+)?)(?:\\s*(?:-|–|/|o|a|ai|ad)\\s*(\\d+))?|\\b(${PAROLE}))(?:\\s+di)?\\s*['’]?\\s*(minut\\w+|min\\b|ore\\b|ora\\b|h\\b|nott\\w+|giorn[oi]\\b)(\\s+e\\s+mezz[ao])?`,
  'gi',
)
const MEZZORA = /\bmezz['’ ]?\s*ora\b/gi
const NOTTE = /tutta la notte|per una notte|(?:dalla|la) sera prima|il giorno prima/gi

/** Il piatto aspetta, e tu con lui. */
const ATTESA =
  /ammoll|marina|ripos|lievit|frigo|freezer|congel|scongel|spurg|dissal|rassoda|raffredd|insapor|macer|notte|sera prima|giorno prima/i

/** "Si conserva per due giorni" non e' un passaggio. */
const NON_E_UN_PASSAGGIO = /conserv|si mantien|si tiene|consum(?:a|are|arl|ate)\w* entro|preparar\w+ (?:in|con) anticipo|fresc\w+ di/i

const MINUTI: [RegExp, number][] = [
  [/^nott/, 480],
  [/^giorn/, 1440],
  [/^(?:or|h)/, 60],
  [/^min/, 1],
]

/** Sotto, un riposo sta dentro ai tempi morti di qualunque ricetta. */
const ATTESA_VERA = 20

/** Accendere, pesare, tagliare: quello che nel procedimento non ha un numero. */
const PREPARARE = 15

type Tempi = { cotture: number[]; attese: number[] }

export function tempiDelTesto(passaggi: string[]): Tempi {
  const testo = passaggi.join(' . ')
  const cotture: number[] = []
  const attese: number[] = []

  const metti = (minuti: number, da: number, fino: number) => {
    // Solo la frase in cui sta: "riposare" due frasi prima e' un'altra cosa.
    const prima = testo.slice(Math.max(0, da - 70), da).split(/[.;:!]/).at(-1)!
    const dopo = testo.slice(fino, fino + 35).split(/[.;:!]/)[0]!
    const frase = prima + ' ' + testo.slice(da, fino) + ' ' + dopo

    if (NON_E_UN_PASSAGGIO.test(frase)) return
    if (ATTESA.test(frase)) {
      if (minuti >= ATTESA_VERA) attese.push(minuti)
    } else if (minuti < 480) cotture.push(/per (?:lato|parte)/i.test(dopo) ? minuti * 2 : minuti)
  }

  for (const m of testo.matchAll(DURATA)) {
    const uno = m[1] ? Number(m[1].replace(',', '.')) : (NUMERI[m[3]!.toLowerCase()] ?? 0)
    // "10-15 minuti" e' un quarto d'ora per chi guarda l'orologio.
    const quanto = m[2] ? Math.max(uno, Number(m[2])) : uno
    const unita = MINUTI.find(([r]) => r.test(m[4]!.toLowerCase()))![1]

    metti(quanto * unita + (m[5] ? unita / 2 : 0), m.index, m.index + m[0].length)
  }
  for (const m of testo.matchAll(MEZZORA)) metti(30, m.index, m.index + m[0].length)
  for (const m of testo.matchAll(NOTTE)) metti(480, m.index, m.index + m[0].length)

  return { cotture, attese }
}

export function minutiVeri(r: {
  minutiPreparazione: number | null
  minutiCottura: number | null
  minutiTotali: number | null
  passaggi: string[]
}): number | null {
  const dichiarato = Math.max(r.minutiTotali ?? 0, (r.minutiPreparazione ?? 0) + (r.minutiCottura ?? 0))
  const { cotture, attese } = tempiDelTesto(r.passaggi)
  const piuLunga = Math.max(0, ...cotture)
  // Due attese di solito sono la stessa detta due volte: vale la piu' lunga.
  const attesa = Math.max(0, ...attese)

  if (dichiarato === 0) {
    if (cotture.length === 0 && attesa === 0) return null

    // Le cotture si sovrappongono: la piu' lunga per intero, le altre a meta'.
    const altre = cotture.reduce((t, n) => t + n, 0) - piuLunga

    return Math.round(PREPARARE + piuLunga + altre / 2 + attesa)
  }

  const inCucina = Math.max(dichiarato, piuLunga)

  // Se il tempo dichiarato non basta nemmeno per l'attesa e la cottura piu'
  // lunga, l'attesa l'hanno lasciata fuori.
  return Math.round(dichiarato < attesa + piuLunga ? inCucina + attesa : inCucina)
}
