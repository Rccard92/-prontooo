import { and, asc, eq, gte, lte } from 'drizzle-orm'

import { db, giornataPasti, giornate } from '@prontooo/db'

/** Le date fra due giorni in cui c'e' almeno un pasto. */
export async function giorniPreparati(utenteId: number, da: string, a: string): Promise<string[]> {
  const righe = await db()
    .selectDistinct({ data: giornate.data })
    .from(giornate)
    .innerJoin(giornataPasti, eq(giornataPasti.giornataId, giornate.id))
    .where(and(eq(giornate.utenteId, utenteId), gte(giornate.data, da), lte(giornate.data, a)))
    .orderBy(asc(giornate.data))

  return righe.map((r) => r.data)
}
