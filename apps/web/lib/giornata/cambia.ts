import { and, eq } from 'drizzle-orm'

import { db, giornataPasti, giornate } from '@prontooo/db'

import { altroPiatto } from './dalMazzo'

/** Un altro piatto al posto di questo. Torna falso se non c'e' niente di meglio. */
export async function cambiaPiatto(utenteId: number, id: number): Promise<boolean> {
  const [riga] = await db()
    .select({ pasto: giornataPasti, data: giornate.data })
    .from(giornataPasti)
    .innerJoin(giornate, eq(giornate.id, giornataPasti.giornataId))
    .where(and(eq(giornataPasti.id, id), eq(giornate.utenteId, utenteId)))
    .limit(1)

  if (!riga || riga.pasto.stato !== 'previsto') return false

  const nuovo = await altroPiatto(utenteId, riga.data, riga.pasto)

  if (!nuovo) return false

  await db()
    .update(giornataPasti)
    .set({ previsti: nuovo.componenti, ricettaLibro: nuovo.ricetta, bloccato: false })
    .where(eq(giornataPasti.id, id))

  return true
}
