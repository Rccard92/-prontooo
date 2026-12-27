import { eq } from 'drizzle-orm'

import { alimenti, db, prodotti } from '@prontooo/db'

import { agganciaOfferta, eCerta } from '@/lib/offerte/aggancia'

import { type Unita, codiceValido, eUnita } from './modello'
import { chiediOpenFoodFacts } from './openfoodfacts'

export type ProdottoTrovato = {
  codice: string
  nome: string
  marca: string | null
  quantita: number | null
  unita: Unita | null
  immagineUrl: string | null
  alimentoId: number | null
}

export type EsitoCodice =
  | { esito: 'trovato'; prodotto: ProdottoTrovato }
  | { esito: 'sconosciuto' }
  | { esito: 'non_valido' }
  | { esito: 'non_risponde' }

function comeTrovato(p: typeof prodotti.$inferSelect): ProdottoTrovato {
  return {
    codice: p.codice,
    nome: p.nome,
    marca: p.marca,
    quantita: p.quantita === null ? null : Number(p.quantita),
    unita: eUnita(p.unita) ? p.unita : null,
    immagineUrl: p.immagineUrl,
    alimentoId: p.alimentoId,
  }
}

/** Un codice che abbiamo gia' visto, senza chiedere fuori. */
export async function codiceNoto(codice: string): Promise<ProdottoTrovato | null> {
  const [riga] = await db().select().from(prodotti).where(eq(prodotti.codice, codice)).limit(1)

  return riga ? comeTrovato(riga) : null
}

/** Cosa c'e' dietro un codice a barre: prima quello che sappiamo gia'. */
export async function cercaCodice(codice: string): Promise<EsitoCodice> {
  if (!codiceValido(codice)) return { esito: 'non_valido' }

  const noto = await codiceNoto(codice)

  if (noto) return { esito: 'trovato', prodotto: noto }

  let letto

  try {
    letto = await chiediOpenFoodFacts(codice)
  } catch (errore) {
    console.error('codice a barre non letto:', errore)

    return { esito: 'non_risponde' }
  }

  if (!letto) return { esito: 'sconosciuto' }

  // Lo stesso aggancio dei volantini, con la stessa soglia: sotto, il campo
  // resta vuoto e lo scegli tu. Un aggancio sbagliato qui toglierebbe dalla
  // spesa una cosa che non hai.
  const vocabolario = await db().select({ id: alimenti.id, nome: alimenti.nome }).from(alimenti)
  const aggancio = agganciaOfferta(letto.nome, vocabolario)
  const alimentoId = aggancio && eCerta(aggancio.confidenza) ? aggancio.alimentoId : null

  const riga = {
    codice,
    nome: letto.nome,
    marca: letto.marca,
    quantita: letto.quantita === null ? null : String(letto.quantita),
    unita: letto.unita,
    immagineUrl: letto.immagineUrl,
    alimentoId,
    origine: 'openfoodfacts',
  }

  await db().insert(prodotti).values(riga).onConflictDoNothing()

  return {
    esito: 'trovato',
    prodotto: { ...riga, quantita: letto.quantita, unita: letto.unita },
  }
}

/**
 * Impara un codice che non conoscevamo. Uno gia' noto non si tocca: e'
 * condiviso, e il tuo "yogurt di Luca" non deve diventare il nome per tutti.
 */
export async function imparaCodice(p: ProdottoTrovato): Promise<void> {
  if (!codiceValido(p.codice)) return

  await db()
    .insert(prodotti)
    .values({ ...p, quantita: p.quantita === null ? null : String(p.quantita), origine: 'mano' })
    .onConflictDoNothing()
}
