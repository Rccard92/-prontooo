import { and, eq, isNotNull } from 'drizzle-orm'

import { db, ricettaIngredienti, ricette } from '@prontooo/db'
import { cottureDi } from '@prontooo/db/cotture'

import { type Cercato, classifica, daTenereInCatalogo, haTuttoDentro, nominaPasta } from './fasce'
import { estraiRicetta } from './jsonld'

const AGENTE = 'Mozilla/5.0 (compatible; eProntoooBot/0.1; progetto personale)'
const ATTESA_MASSIMA = 12_000

/** Il primo indirizzo web dentro un testo condiviso da un'altra app. */
export function trovaIndirizzo(...testi: (string | undefined)[]): string {
  for (const testo of testi) {
    const trovato = /https?:\/\/[^\s<>"']+/i.exec(testo ?? '')?.[0]

    if (trovato) return trovato.replace(/[).,;!?]+$/, '')
  }

  return ''
}

export type EsitoImport =
  | { ok: true; id: number; titolo: string; giaPresente: boolean }
  | { ok: false; motivo: string }

/**
 * Indirizzi che il server non deve andare a prendere per conto di chi incolla.
 * Da dentro Railway la rete privata e' raggiungibile: senza questo filtro il
 * campo "importa" diventa un modo per far bussare il server dove non deve,
 * e il login non basta a rendere sicura una cosa del genere.
 */
function indirizzoVietato(host: string): boolean {
  const nome = host.toLowerCase()

  if (nome === 'localhost' || nome.endsWith('.localhost')) return true
  if (nome.endsWith('.internal') || nome.endsWith('.local')) return true
  if (nome === '[::1]' || nome === '::1') return true

  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(nome)

  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])]
    if (a === 10 || a === 127 || a === 0) return true
    if (a === 192 && b === 168) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 169 && b === 254) return true
  }

  return false
}

function urlValido(grezzo: string): URL | null {
  try {
    const url = new URL(grezzo.trim())

    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    if (indirizzoVietato(url.hostname)) return null

    return url
  } catch {
    return null
  }
}

/**
 * Scarica una pagina, ne estrae la ricetta e la salva. Reimportare lo stesso
 * link aggiorna la ricetta che c'e' gia' invece di duplicarla: le righe
 * ingrediente vengono riscritte da zero, perche' la fonte e' l'unica verita'.
 */
export async function importaDaUrl(
  indirizzo: string,
  /** Vero quando la chiede una persona: allora vale anche un dolce. */
  qualunque = false,
  /** Il worker sta cercando solo questo: il resto non si salva e non si paga. */
  cerca: Cercato | null = null,
): Promise<EsitoImport> {
  const url = urlValido(indirizzo)

  if (!url) {
    return { ok: false, motivo: 'Questo non e un indirizzo web che posso aprire.' }
  }

  // Gia' in catalogo e gia' letta: riscaricarla vorrebbe dire rileggerla, e
  // pagare di nuovo per lo stesso risultato.
  if (qualunque) {
    const [gia] = await db()
      .select({ id: ricette.id, titolo: ricette.titolo })
      .from(ricette)
      .where(and(eq(ricette.fonteUrl, url.href), isNotNull(ricette.normalizzataIl)))
      .limit(1)

    if (gia) return { ok: true, ...gia, giaPresente: true }
  }

  let html: string

  try {
    const risposta = await fetch(url, {
      headers: { 'user-agent': AGENTE, accept: 'text/html,application/xhtml+xml' },
      signal: AbortSignal.timeout(ATTESA_MASSIMA),
      redirect: 'follow',
    })

    if (!risposta.ok) {
      return { ok: false, motivo: `Il sito ha risposto ${risposta.status}. Riprova piu tardi.` }
    }

    html = await risposta.text()
  } catch (errore) {
    console.error('scaricamento pagina fallito:', url.href, errore)

    return { ok: false, motivo: 'Non sono riuscito ad aprire la pagina.' }
  }

  const estratta = estraiRicetta(html, url.href)

  if (!estratta) {
    return {
      ok: false,
      motivo: 'In questa pagina non trovo una ricetta leggibile. Prova con il link diretto alla ricetta.',
    }
  }

  const { ruolo, fasce } = classifica(estratta.categoriaFonte, estratta.fonteUrl, estratta.titolo)

  // Il catalogo tiene solo quello che puo' reggere un pranzo o una cena. Il
  // filtro sta **qui**, dove la ricetta e' gia' classificata, e non nel
  // worker: la tabella delle parole vive in `fasce.ts` e deve restare una
  // sola, altrimenti fra un po' il worker e il web non sono piu' d'accordo su
  // cos'e' un dolce.
  if (!qualunque && !daTenereInCatalogo(ruolo)) {
    return {
      ok: false,
      motivo: `Questa è ${ruolo ?? 'una ricetta non classificabile'}: il catalogo tiene primi, secondi, piatti unici e contorni.`,
    }
  }

  if (cerca === 'contorno' && ruolo !== 'contorno') {
    return { ok: false, motivo: `Cercavo un contorno, questa è ${ruolo}.` }
  }
  if (cerca === 'piatto_unico' && (ruolo === 'contorno' || nominaPasta(estratta.titolo) || !haTuttoDentro(estratta.ingredienti))) {
    return { ok: false, motivo: 'Cercavo un piatto unico, qui manca cereale, proteina o verdura.' }
  }

  const cotture = cottureDi(estratta.titolo, estratta.passaggi, estratta.ingredienti)
  const connessione = db()

  const [salvata] = await connessione
    .insert(ricette)
    .values({
      titolo: estratta.titolo,
      fonteUrl: estratta.fonteUrl,
      fonteNome: estratta.fonteNome,
      immagineUrl: estratta.immagineUrl,
      descrizione: estratta.descrizione,
      minutiPreparazione: estratta.minutiPreparazione,
      minutiCottura: estratta.minutiCottura,
      minutiTotali: estratta.minutiTotali,
      porzioni: estratta.porzioni,
      categoriaFonte: estratta.categoriaFonte,
      ruolo,
      fasce,
      passaggi: estratta.passaggi,
      cotture,
    })
    .onConflictDoUpdate({
      target: ricette.fonteUrl,
      set: {
        titolo: estratta.titolo,
        immagineUrl: estratta.immagineUrl,
        descrizione: estratta.descrizione,
        minutiPreparazione: estratta.minutiPreparazione,
        minutiCottura: estratta.minutiCottura,
        minutiTotali: estratta.minutiTotali,
        porzioni: estratta.porzioni,
        categoriaFonte: estratta.categoriaFonte,
        ruolo,
        fasce,
        passaggi: estratta.passaggi,
        cotture,
        // Gli ingredienti cambiano: quello che l'LLM aveva capito non vale piu'.
        normalizzataIl: null,
      },
    })
    .returning({ id: ricette.id, importataIl: ricette.importataIl })

  if (!salvata) {
    return { ok: false, motivo: 'Il salvataggio non e andato a buon fine.' }
  }

  await connessione.delete(ricettaIngredienti).where(eq(ricettaIngredienti.ricettaId, salvata.id))

  await connessione.insert(ricettaIngredienti).values(
    estratta.ingredienti.map((riga, posizione) => ({
      ricettaId: salvata.id,
      posizione,
      rigaGrezza: riga,
    })),
  )

  return {
    ok: true,
    id: salvata.id,
    titolo: estratta.titolo,
    giaPresente: Date.now() - salvata.importataIl.getTime() > 5_000,
  }
}
