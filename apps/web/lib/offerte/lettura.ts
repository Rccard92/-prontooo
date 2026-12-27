import { alChiloDa } from '../spesa/costo'

/**
 * Da quello che il modello ha letto su una pagina a un'offerta da salvare.
 *
 * Qui non si chiama nessuno: e' la parte che puo' sbagliare in silenzio, e si
 * prova senza spendere. Un volantino e' pieno di numeri vicini - prezzo
 * scontato, prezzo pieno, prezzo al chilo, sconto con la tessera - e il modo
 * di accorgersi di uno scambio e' farli tornare fra loro. Quando non tornano
 * l'offerta non si butta: resta sotto soglia, cioe' **da verificare**.
 */
export type OffertaLetta = {
  nome: string
  marca: string | null
  alimento: string | null
  formato: string | null
  quantita: number | null
  unita: 'g' | 'ml' | 'pz'
  prezzo: number
  prezzoPieno: number | null
  prezzoAlChilo: number | null
  sicuro: boolean
}

export type OffertaPronta = {
  nomeGrezzo: string
  marca: string | null
  formato: string | null
  prezzo: number
  prezzoPieno: number | null
  prezzoUnitario: number | null
  unitaPrezzo: 'kg' | 'l' | null
  alimentoId: number | null
  confidenza: number
}

/** Quanto si crede a un aggancio fatto leggendo la pagina, e a uno dubbio. */
export const LETTA_BENE = 0.85
export const LETTA_MALE = 0.6

export function daLettura(
  letta: OffertaLetta,
  perNome: Map<string, { id: number }>,
): OffertaPronta | null {
  const nome = letta.nome.replace(/\s+/g, ' ').trim()

  if (nome.length < 3 || !(letta.prezzo > 0) || letta.prezzo > 100) return null

  const conto = alChiloDa(letta.prezzo, letta.quantita ?? 0, letta.unita)
  const scritto =
    letta.prezzoAlChilo !== null && letta.prezzoAlChilo > 0 ? letta.prezzoAlChilo : null
  const pieno = letta.prezzoPieno

  // Il prezzo al chilo scritto e quello che esce dal conto devono essere lo
  // stesso numero: se non lo sono, uno dei tre l'abbiamo letto male.
  const nonTorna =
    (conto !== null && scritto !== null && Math.abs(conto - scritto) > scritto * 0.12) ||
    (pieno !== null && (pieno <= letta.prezzo || pieno > letta.prezzo * 5))

  const alimento = letta.alimento ? perNome.get(letta.alimento.toLowerCase()) : undefined
  const unitario = scritto ?? conto

  return {
    nomeGrezzo: nome.slice(0, 200),
    marca: letta.marca?.trim().slice(0, 80) || null,
    formato: letta.formato?.trim().slice(0, 80) || null,
    prezzo: letta.prezzo,
    prezzoPieno: pieno !== null && !nonTorna ? pieno : null,
    prezzoUnitario: unitario,
    unitaPrezzo: unitario === null ? null : letta.unita === 'ml' ? 'l' : 'kg',
    alimentoId: alimento?.id ?? null,
    confidenza: !alimento ? 0 : letta.sicuro && !nonTorna ? LETTA_BENE : LETTA_MALE,
  }
}

/** Una data scritta giusta e non assurda: entro due mesi da oggi. */
export function dataDiVolantino(valore: string | null, oggi: string): string | null {
  if (!valore || !/^\d{4}-\d{2}-\d{2}$/.test(valore)) return null

  const distanza = Math.abs(Date.parse(`${valore}T00:00:00Z`) - Date.parse(`${oggi}T00:00:00Z`))

  return Number.isFinite(distanza) && distanza <= 62 * 864e5 ? valore : null
}
