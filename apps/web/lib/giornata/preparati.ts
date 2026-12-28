import { and, asc, eq, gte, inArray, lte, sql } from 'drizzle-orm'

import { db, giornataPasti, giornate, sceltePiatti } from '@prontooo/db'

import { oggi } from './componi'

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

/** Quanti pranzi e cene, da oggi in poi, sono ancora proposte dell'app. */
export async function proposteInArrivo(utenteId: number): Promise<number> {
  const [riga] = await db()
    .select({ n: sql<number>`count(*)::int` })
    .from(giornataPasti)
    .innerJoin(giornate, eq(giornate.id, giornataPasti.giornataId))
    .where(
      and(
        eq(giornate.utenteId, utenteId),
        gte(giornate.data, oggi()),
        inArray(giornataPasti.fascia, ['pranzo', 'cena']),
        eq(giornataPasti.stato, 'previsto'),
        eq(giornataPasti.bloccato, false),
        sql`${giornataPasti.ricettaLibro} like 'catalogo-%'`,
        sql`not exists (
          select 1 from ${sceltePiatti}
          where ${sceltePiatti.utenteId} = ${utenteId}
            and ${sceltePiatti.chiave} = ${giornataPasti.ricettaLibro}
            and ${sceltePiatti.voluta}
        )`,
      ),
    )

  return riga?.n ?? 0
}
