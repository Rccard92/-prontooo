import { and, eq, inArray } from 'drizzle-orm'

import { alimenti, db, giornataPasti, giornate, ricette } from '@prontooo/db'

import { regimeDi } from '../nutrizione/regime'
import { leggiProfilo } from '../profilo/leggi'

import { type Bilancio, bilancioDi } from './bilancio'
import { numeroDiRicetta } from './daRicetta'
import { fabbisognoOggi } from './dalMazzo'
import type { Componente, TipoGiorno } from './modello'

/** I sette giorni di una settimana, coi conti rifatti su quello che c'e' in tavola. */
export async function bilancioSettimana(utenteId: number, date: string[]): Promise<Bilancio> {
  const [p, righe] = await Promise.all([
    leggiProfilo(utenteId),
    db()
      .select({
        data: giornate.data,
        tipoGiorno: giornate.tipoGiorno,
        fascia: giornataPasti.fascia,
        stato: giornataPasti.stato,
        previsti: giornataPasti.previsti,
      })
      .from(giornataPasti)
      .innerJoin(giornate, eq(giornate.id, giornataPasti.giornataId))
      .where(and(eq(giornate.utenteId, utenteId), inArray(giornate.data, date))),
  ])
  const ids = [
    ...new Set(righe.flatMap((r) => r.previsti.map((c) => c.alimentoId)).filter((i): i is number => i !== null)),
  ]
  const usati = ids.length === 0 ? [] : await db().select().from(alimenti).where(inArray(alimenti.id, ids))

  return bilancioDi(
    date.map((data) => {
      const sue = righe.filter((r) => r.data === data)
      const tipo = (sue[0]?.tipoGiorno ?? 'standard') as TipoGiorno

      return { data, pasti: sue, servono: fabbisognoOggi(p, tipo)?.proteine ?? null }
    }),
    regimeDi(p),
    new Map(usati.map((a) => [a.id, a])),
  )
}

export type Contorno = { chiave: string; titolo: string; ruolo: string | null; passi: string[] }

/** Le ricette che stanno accanto ai piatti: nel pasto c'e' solo la loro chiave. */
export async function contorniDei(pasti: { previsti: Componente[] }[]): Promise<Map<string, Contorno>> {
  const ids = [
    ...new Set(
      pasti
        .flatMap((p) => p.previsti.map((c) => numeroDiRicetta(c.da ?? null)))
        .filter((n): n is number => n !== null),
    ),
  ]

  if (ids.length === 0) return new Map()

  const righe = await db()
    .select({ id: ricette.id, titolo: ricette.titolo, ruolo: ricette.ruolo, passi: ricette.passaggi })
    .from(ricette)
    .where(inArray(ricette.id, ids))

  return new Map(righe.map((r) => [`catalogo-${r.id}`, { chiave: `catalogo-${r.id}`, titolo: r.titolo, ruolo: r.ruolo, passi: r.passi }]))
}
