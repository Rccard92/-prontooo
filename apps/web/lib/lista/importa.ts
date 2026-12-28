import { and, asc, eq, ne } from 'drizzle-orm'

import { type NuovaListaVoce, alimenti, db, liste, listaVoci } from '@prontooo/db'

import { type VocePdf, agganciaAlimento, leggiDieta, righeDa } from './pdf'

export type Anteprima = {
  voci: (VocePdf & { alimentoId: number | null; alimentoNome: string | null })[]
  scartate: string[]
  giorniTrovati: number
}

/**
 * Estrae il testo da un PDF con testo selezionabile, riga per riga.
 *
 * Le righe si ricostruiscono qui: fondendo le pagine unpdf restituisce una
 * riga sola lunga dieci pagine, e il lettore, che ragiona a righe, non ci
 * trovava nemmeno un giorno.
 */
export async function testoDelPdf(dati: ArrayBuffer): Promise<string> {
  const { getDocumentProxy } = await import('unpdf')
  const documento = await getDocumentProxy(new Uint8Array(dati))
  const pagine: string[] = []

  for (let n = 1; n <= documento.numPages; n += 1) {
    const { items } = await (await documento.getPage(n)).getTextContent()

    pagine.push(
      righeDa(
        items.flatMap((i) => ('str' in i ? [{ testo: i.str, y: Number(i.transform[5]), aCapo: i.hasEOL }] : [])),
      ),
    )
  }

  return pagine.join('\n')
}

/**
 * Legge il PDF e prepara l'anteprima da confermare.
 *
 * Non salva niente: un import che entra in silenzio con i grammi sbagliati lo
 * scopri fra tre settimane. Prima si guarda, poi si conferma.
 */
export async function anteprimaDaPdf(dati: ArrayBuffer): Promise<Anteprima> {
  const esito = leggiDieta(await testoDelPdf(dati))
  const vocabolario = await db()
    .select({ id: alimenti.id, nome: alimenti.nome })
    .from(alimenti)
    .orderBy(asc(alimenti.nome))

  const perId = new Map(vocabolario.map((a) => [a.id, a.nome]))

  return {
    ...esito,
    voci: esito.voci.map((v) => {
      const alimentoId = agganciaAlimento(v.testo, vocabolario)

      return { ...v, alimentoId, alimentoNome: alimentoId ? (perId.get(alimentoId) ?? null) : null }
    }),
  }
}

export type VoceDaSalvare = {
  fascia: string
  riga: number
  ordine: number
  testo: string
  quantita: number
  unita: string
  alimentoId: number | null
}

/** Salva una lista nuova e la rende attiva. */
export async function salvaLista(
  utenteId: number,
  nome: string,
  origine: 'pdf' | 'manuale',
  voci: VoceDaSalvare[],
  giorno = 'standard',
): Promise<number> {
  const connessione = db()

  const [lista] = await connessione
    .insert(liste)
    .values({ utenteId, nome, origine, attiva: true })
    .returning({ id: liste.id })

  if (!lista) throw new Error('creazione della lista fallita')

  // Le altre liste di questo utente si spengono: ce n'e' sempre una sola
  // attiva, e solo fra le sue.
  await connessione
    .update(liste)
    .set({ attiva: false })
    .where(and(eq(liste.utenteId, utenteId), ne(liste.id, lista.id)))

  if (voci.length > 0) {
    const righe: NuovaListaVoce[] = voci.map((v) => ({
      listaId: lista.id,
      giorno,
      fascia: v.fascia,
      riga: v.riga,
      ordine: v.ordine,
      alimentoId: v.alimentoId,
      testoGrezzo: v.alimentoId === null ? v.testo : null,
      quantita: String(v.quantita),
      unita: v.unita,
    }))

    await connessione.insert(listaVoci).values(righe)
  }

  return lista.id
}
