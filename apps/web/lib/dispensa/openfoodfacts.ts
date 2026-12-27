import { type Unita, leggiFormato } from './modello'

export type ProdottoLetto = {
  nome: string
  marca: string | null
  quantita: number | null
  unita: Unita | null
  immagineUrl: string | null
}

function testo(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v.trim().slice(0, 200) : null
}

/**
 * La foto si accetta solo dal loro dominio: la risposta la scrive chiunque -
 * e' un catalogo collaborativo - e l'indirizzo finisce in una pagina nostra.
 */
function foto(v: unknown): string | null {
  const url = testo(v)

  if (!url || !URL.canParse(url)) return null

  const { protocol, hostname } = new URL(url)

  return protocol === 'https:' && hostname.endsWith('.openfoodfacts.org') ? url : null
}

/**
 * Legge la risposta di Open Food Facts.
 *
 * Tanti codici li' dentro sono stati fotografati e mai compilati: senza un
 * nome la risposta vale come "non lo conosco", e il nome lo scrivi tu.
 */
export function leggiRisposta(corpo: unknown): ProdottoLetto | null {
  const p = (corpo as { product?: Record<string, unknown> } | null)?.product

  if (!p || typeof p !== 'object') return null

  const nome = testo(p.product_name_it) ?? testo(p.product_name)

  if (!nome) return null

  const formato = leggiFormato(testo(p.quantity) ?? '')

  return {
    nome,
    // "Barilla, Barilla Group" - la prima basta.
    marca: testo(testo(p.brands)?.split(',')[0]),
    quantita: formato?.quantita ?? null,
    unita: formato?.unita ?? null,
    immagineUrl: foto(p.image_front_small_url),
  }
}

/** Chiede un codice al catalogo. Nullo se non c'e'; solleva se non risponde. */
export async function chiediOpenFoodFacts(codice: string): Promise<ProdottoLetto | null> {
  const campi = 'product_name,product_name_it,brands,quantity,image_front_small_url'
  const risposta = await fetch(
    `https://world.openfoodfacts.org/api/v2/product/${codice}.json?fields=${campi}`,
    {
      headers: { 'user-agent': 'FoodInventory/1.0' },
      signal: AbortSignal.timeout(6000),
      cache: 'no-store',
    },
  )

  if (risposta.status === 404) return null
  if (!risposta.ok) throw new Error(`Open Food Facts ha risposto ${risposta.status}`)

  return leggiRisposta(await risposta.json())
}
