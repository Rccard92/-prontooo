import { unstable_isUnrecognizedActionError } from 'next/navigation'

/**
 * La pagina e' rimasta aperta mentre usciva una versione nuova?
 *
 * Il server non riconosce piu' le sue azioni e niente si salva: chi sfoglia il
 * mazzo continua a tenere ricette che non arrivano da nessuna parte. Si
 * ricarica, e la carta non salvata torna da sola.
 *
 * Risponde vero se sta ricaricando.
 */
export function ricaricaSeVecchia(errore: unknown): boolean {
  if (!unstable_isUnrecognizedActionError(errore)) return false

  window.location.reload()

  return true
}
