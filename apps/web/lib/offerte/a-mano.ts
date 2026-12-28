import { randomUUID } from 'node:crypto'

import { eq, sql } from 'drizzle-orm'

import { db, volantini } from '@prontooo/db'

import { eLaChiave } from '../chiave'

import { type DatiVolantino, importaPagine } from './archivio'
import type { Pagina } from './leggi-pagine'

/** Quanti blocchi si leggono insieme, dopo il primo. */
const INSIEME = 3

/** Se da tanto non arriva niente la lettura e' morta con il server. */
export const MINUTI_DI_SILENZIO = 15

/** Un volantino caricato a mano, a che punto e'. */
export type Avanzamento = 'letto' | 'leggo' | 'fermo'

export function avanzamento(
  v: { blocchi: number | null; blocchiLetti: number | null; problema: string | null; caricatoIl: Date },
  adesso = new Date(),
): Avanzamento {
  if (v.blocchi === null) return 'letto'
  if (v.problema !== null) return 'fermo'
  if ((v.blocchiLetti ?? 0) >= v.blocchi) return 'letto'

  return adesso.getTime() - v.caricatoIl.getTime() > MINUTI_DI_SILENZIO * 60_000 ? 'fermo' : 'leggo'
}

/** Mette la riga, vuota: da qui la pagina sa che la lettura e' cominciata. */
export async function apri(meta: DatiVolantino, blocchi: number): Promise<{ id: number; chiave: string }> {
  const chiave = `a-mano-${randomUUID()}`
  const [riga] = await db()
    .insert(volantini)
    .values({ ...meta, fonte: null, chiave, blocchi, blocchiLetti: 0 })
    .returning({ id: volantini.id })

  return { id: riga!.id, chiave }
}

/**
 * Legge i blocchi e segna quanti ne sono passati.
 *
 * Il primo da solo: porta le date della copertina, e scalda la cache del
 * prompt per gli altri. Un blocco che va storto non ferma il resto; se non ne
 * passa nessuno, o se e' la chiave, il motivo resta scritto sulla riga.
 */
export async function leggiBlocchi(
  id: number,
  blocchi: Pagina[][],
  meta: DatiVolantino & { chiave: string },
): Promise<void> {
  let riusciti = 0
  let chiaveFerma = false

  async function uno(pagine: Pagina[]): Promise<void> {
    if (chiaveFerma) return

    try {
      await importaPagine(pagine, { ...meta, fonte: null })
      riusciti += 1
    } catch (errore) {
      chiaveFerma ||= eLaChiave(errore)
      console.error(`volantino a mano ${id}: un blocco non letto:`, errore)
    }

    await db()
      .update(volantini)
      .set({ blocchiLetti: sql`${volantini.blocchiLetti} + 1`, caricatoIl: new Date() })
      .where(eq(volantini.id, id))
  }

  const [primo, ...altri] = blocchi

  if (primo) await uno(primo)

  const coda = [...altri]

  await Promise.all(
    Array.from({ length: INSIEME }, async () => {
      for (let b = coda.shift(); b; b = coda.shift()) await uno(b)
    }),
  )

  console.log(`volantino a mano ${id}: ${riusciti} blocchi letti su ${blocchi.length}`)

  if (riusciti === 0) {
    await db()
      .update(volantini)
      .set({
        problema: chiaveFerma
          ? 'La lettura è ferma: la chiave Anthropic non funziona.'
          : 'Non sono riuscito a leggere le pagine. Riprova fra poco.',
      })
      .where(eq(volantini.id, id))
  }
}
