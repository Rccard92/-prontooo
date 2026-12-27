import Anthropic from '@anthropic-ai/sdk'

/**
 * La chiave Anthropic funziona davvero?
 *
 * Che ci sia non basta: una chiave revocata resta scritta fra le variabili, e
 * tutto quello che la usa fallisce una cosa alla volta, ognuna con una scusa
 * diversa - la foto "non ha risposto", il volantino "il sito non lo fa
 * leggere". E' successo, e per mesi non se n'e' accorto nessuno. Qui si chiede
 * l'elenco dei modelli, che non costa niente, e si ricorda la risposta.
 */
export type StatoChiave = 'buona' | 'manca' | 'rifiutata'

const DURA = { buona: 10 * 60_000, rifiutata: 60_000 }

let ricordo: { stato: 'buona' | 'rifiutata'; fino: number } | null = null

/** L'errore dice che la chiave non va, non che la richiesta era sbagliata. */
export function eLaChiave(errore: unknown): boolean {
  return (
    errore instanceof Anthropic.AuthenticationError ||
    errore instanceof Anthropic.PermissionDeniedError
  )
}

export async function statoChiave(): Promise<StatoChiave> {
  if (!process.env.ANTHROPIC_API_KEY?.trim()) return 'manca'
  if (ricordo && ricordo.fino > Date.now()) return ricordo.stato

  let stato: 'buona' | 'rifiutata' = 'buona'

  try {
    await new Anthropic({ timeout: 5000, maxRetries: 0 }).models.list({ limit: 1 })
  } catch (errore) {
    // Se non risponde nessuno la chiave non c'entra: si prova lo stesso.
    if (eLaChiave(errore)) stato = 'rifiutata'
  }

  ricordo = { stato, fino: Date.now() + DURA[stato] }

  return stato
}
