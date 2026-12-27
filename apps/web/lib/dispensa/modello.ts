import type { Reparto } from '@prontooo/db/alimenti'

/**
 * Le regole della dispensa, senza database: dove va una cosa, quanto le manca,
 * da quale confezione si prende.
 */

export const LUOGHI = ['frigo', 'freezer', 'dispensa'] as const
export type Luogo = (typeof LUOGHI)[number]

export const NOME_LUOGO: Record<Luogo, string> = {
  frigo: 'Frigo',
  freezer: 'Freezer',
  dispensa: 'Dispensa',
}

export const UNITA = ['g', 'ml', 'pz'] as const
export type Unita = (typeof UNITA)[number]

export const TIPI_SCADENZA = ['entro', 'preferibile'] as const
export type TipoScadenza = (typeof TIPI_SCADENZA)[number]

export function eLuogo(v: unknown): v is Luogo {
  return LUOGHI.includes(v as Luogo)
}

export function eUnita(v: unknown): v is Unita {
  return UNITA.includes(v as Unita)
}

export function eTipoScadenza(v: unknown): v is TipoScadenza {
  return TIPI_SCADENZA.includes(v as TipoScadenza)
}

/** Dove si mette una cosa appena comprata, dal reparto in cui l'hai presa. */
export function luogoPerReparto(reparto: Reparto | string | null): Luogo {
  if (reparto === 'surgelati') return 'freezer'
  if (reparto === 'dispensa' || reparto === 'panetteria' || reparto === null) return 'dispensa'

  return 'frigo'
}

function inGiorni(data: string): number {
  const [a, m, g] = data.split('-').map(Number)

  return Date.UTC(a ?? 1970, (m ?? 1) - 1, g ?? 1) / 86_400_000
}

/** Quanti giorni mancano. Negativo quando la data e' passata. */
export function giorniMancanti(scadenza: string, oggi: string): number {
  return inGiorni(scadenza) - inGiorni(oggi)
}

/**
 * - `scaduto`: la data vera e' passata, non si mangia
 * - `controlla`: e' passato il "preferibilmente entro", si guarda e si annusa
 * - `presto`: tre giorni o meno, e' quello che va cucinato prima
 * - `settimana`: entro sette giorni
 * - `tranquillo`: piu' avanti
 * - `senza_data`: non l'hai scritta. Non si inventa: una data finta fa
 *   scattare allarmi finti, e dopo tre allarmi finti non li leggi piu'
 */
export type Urgenza =
  | 'scaduto'
  | 'controlla'
  | 'presto'
  | 'settimana'
  | 'tranquillo'
  | 'senza_data'

export const GIORNI_PRESTO = 3

export function urgenzaDi(
  scadenza: string | null,
  tipo: string,
  oggi: string,
): Urgenza {
  if (scadenza === null) return 'senza_data'

  const mancano = giorniMancanti(scadenza, oggi)

  if (mancano < 0) return tipo === 'preferibile' ? 'controlla' : 'scaduto'
  if (mancano <= GIORNI_PRESTO) return 'presto'
  if (mancano <= 7) return 'settimana'

  return 'tranquillo'
}

/** "scade domani", "scaduto da 2 giorni", "meglio entro 5 giorni". */
export function testoScadenza(scadenza: string | null, tipo: string, oggi: string): string {
  if (scadenza === null) return 'senza data'

  const mancano = giorniMancanti(scadenza, oggi)
  const preferibile = tipo === 'preferibile'

  if (mancano < 0) {
    const da = mancano === -1 ? 'da ieri' : `da ${-mancano} giorni`

    return preferibile ? `oltre la data ${da}, controlla` : `scaduto ${da}`
  }

  // Oltre i due mesi i giorni non li conta nessuno.
  const lontano = mancano > 60
  const quanto = lontano ? `${Math.round(mancano / 30)} mesi` : `${mancano} giorni`
  const quando = mancano === 0 ? 'oggi' : mancano === 1 ? 'domani' : `fra ${quanto}`

  if (!preferibile) return `scade ${quando}`

  return mancano <= 1 ? `meglio entro ${quando}` : `meglio entro ${quanto}`
}

const FATTORI: Record<string, { per: number; unita: Unita }> = {
  g: { per: 1, unita: 'g' },
  gr: { per: 1, unita: 'g' },
  kg: { per: 1000, unita: 'g' },
  ml: { per: 1, unita: 'ml' },
  cl: { per: 10, unita: 'ml' },
  dl: { per: 100, unita: 'ml' },
  l: { per: 1000, unita: 'ml' },
  lt: { per: 1000, unita: 'ml' },
}

/** Da "4 x 125 g", "1,5 L" o "33 cl" a quantita' e unita'. */
export function leggiFormato(testo: string): { quantita: number; unita: Unita } | null {
  const trovato = /(?:(\d+)\s*[x×*]\s*)?(\d+(?:[.,]\d+)?)\s*(kg|gr|g|ml|cl|dl|lt|l)\b/i.exec(testo)

  if (!trovato) return null

  const fattore = FATTORI[trovato[3]!.toLowerCase()]!
  const quanti = Number(trovato[1] ?? 1)
  const quantita = quanti * Number(trovato[2]!.replace(',', '.')) * fattore.per

  if (!Number.isFinite(quantita) || quantita <= 0 || quantita > 100_000) return null

  return { quantita: Math.round(quantita * 100) / 100, unita: fattore.unita }
}

/**
 * Un codice a barre che torna: EAN-13, EAN-8 o UPC-A, con la cifra di
 * controllo giusta. La fotocamera ogni tanto legge una cifra per un'altra, e
 * senza questo controllo chiederemmo un prodotto che non e' quello in mano.
 */
export function codiceValido(codice: string): boolean {
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(codice)) return false

  const cifre = [...codice].map(Number)
  const controllo = cifre.pop()!
  const somma = cifre
    .reverse()
    .reduce((t, c, i) => t + c * (i % 2 === 0 ? 3 : 1), 0)

  return (10 - (somma % 10)) % 10 === controllo
}

export type Confezione = {
  id: number
  alimentoId: number | null
  quantita: number
  unita: string
  scadenza: string | null
  tipoScadenza: string
}

export type Prelievo = { id: number; quantita: number }

/**
 * Un peso si puo' sottrarre, un numero di pezzi no: sei uova non sono sei
 * grammi. Grammi e millilitri invece si trattano uguali - il latte delle
 * ricette e' in grammi e sulla bottiglia c'e' scritto un litro.
 */
export function siPesa(unita: string): boolean {
  return unita === 'g' || unita === 'ml'
}

/**
 * Da quali confezioni si prende quello che hai cucinato: prima quella che
 * scade prima, che e' quello che si fa davanti al frigo aperto. Quello che e'
 * scaduto non si conta, perche' non l'hai mangiato tu.
 */
export function daDovePrendere(
  confezioni: Confezione[],
  servono: { alimentoId: number | null; quantita: number }[],
  oggi: string,
): Prelievo[] {
  const restano = new Map(confezioni.map((c) => [c.id, c.quantita]))
  const presi = new Map<number, number>()

  const inOrdine = confezioni
    .filter(
      (c) => siPesa(c.unita) && urgenzaDi(c.scadenza, c.tipoScadenza, oggi) !== 'scaduto',
    )
    .sort((a, b) => (a.scadenza ?? '9999').localeCompare(b.scadenza ?? '9999') || a.id - b.id)

  for (const s of servono) {
    if (s.alimentoId === null) continue

    let mancano = s.quantita

    for (const c of inOrdine) {
      if (mancano <= 0) break
      if (c.alimentoId !== s.alimentoId) continue

      const preso = Math.min(mancano, restano.get(c.id) ?? 0)

      if (preso <= 0) continue

      restano.set(c.id, (restano.get(c.id) ?? 0) - preso)
      presi.set(c.id, (presi.get(c.id) ?? 0) + preso)
      mancano -= preso
    }
  }

  return [...presi].map(([id, quantita]) => ({ id, quantita }))
}

export type Bilancio = { finite: number; buttate: number; euroButtati: number; quotaButtata: number }

/** Quanto hai finito e quanto hai buttato. Gli euro solo dove il prezzo c'e'. */
export function bilancioDi(chiuse: { stato: string; prezzo: number | null }[]): Bilancio {
  const buttate = chiuse.filter((c) => c.stato === 'buttato')
  const finite = chiuse.filter((c) => c.stato === 'finito').length
  const tutte = finite + buttate.length

  return {
    finite,
    buttate: buttate.length,
    euroButtati: Math.round(buttate.reduce((t, c) => t + (c.prezzo ?? 0), 0) * 100) / 100,
    quotaButtata: tutte === 0 ? 0 : Math.round((buttate.length / tutte) * 100),
  }
}
