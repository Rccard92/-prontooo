import { and, eq, sql } from 'drizzle-orm'

import {
  alimenti,
  db,
  giornataPasti,
  giornate,
  profilo,
  ricettaIngredienti,
  ricette,
  sceltePiatti,
} from '@prontooo/db'

import { PREFISSO_CATALOGO } from '@/lib/mazzo/chiavi'
import { PREFISSO_COMBO, combinazioneDa } from '@/lib/mazzo/combinazioni'
import { leggiProfilo } from '@/lib/profilo/leggi'

/**
 * Quello di cui sappiamo gia' cosa pensi.
 *
 * Il si' detto si legge dal profilo. Quello **sottinteso** - hai tenuto una
 * ricetta che ce l'ha dentro, o l'hai mangiato - non si salva: si ricava. Cosi'
 * rimettere nel mazzo una carta tenuta per sbaglio rimette a posto anche
 * questo, da solo.
 */
export async function noti(utenteId: number): Promise<Set<string>> {
  const [p, spuntati, tenuti, combinazioni, mangiati] = await Promise.all([
    leggiProfilo(utenteId),
    db()
      .select({ nome: alimenti.nome })
      .from(alimenti)
      .innerJoin(
        profilo,
        and(
          eq(profilo.utenteId, utenteId),
          sql`${profilo.alimentiScelti} @> to_jsonb(${alimenti.id})`,
        ),
      ),
    db()
      .selectDistinct({ nome: alimenti.nome })
      .from(sceltePiatti)
      .innerJoin(ricette, sql`${sceltePiatti.chiave} = ${PREFISSO_CATALOGO} || ${ricette.id}`)
      .innerJoin(ricettaIngredienti, eq(ricettaIngredienti.ricettaId, ricette.id))
      .innerJoin(alimenti, eq(alimenti.id, ricettaIngredienti.alimentoId))
      .where(and(eq(sceltePiatti.utenteId, utenteId), eq(sceltePiatti.voluta, true))),
    db()
      .select({ chiave: sceltePiatti.chiave })
      .from(sceltePiatti)
      .where(
        and(
          eq(sceltePiatti.utenteId, utenteId),
          eq(sceltePiatti.voluta, true),
          sql`${sceltePiatti.chiave} like ${PREFISSO_COMBO + '%'}`,
        ),
      ),
    db()
      .select({ consumati: giornataPasti.consumati })
      .from(giornataPasti)
      .innerJoin(giornate, eq(giornate.id, giornataPasti.giornataId))
      .where(and(eq(giornate.utenteId, utenteId), eq(giornataPasti.stato, 'mangiato'))),
  ])

  return new Set([
    ...(p?.piacciono ?? []),
    ...(p?.daEvitare ?? []),
    ...spuntati.map((a) => a.nome),
    ...tenuti.map((t) => t.nome),
    ...combinazioni.flatMap((c) => combinazioneDa(c.chiave)?.alimenti.map((a) => a.nome) ?? []),
    ...mangiati.flatMap((m) => m.consumati.map((c) => c.nome)),
  ])
}

/** I nomi degli alimenti aggiunti da soli leggendo le ricette. */
export async function stimati(): Promise<Set<string>> {
  const righe = await db().select({ nome: alimenti.nome }).from(alimenti).where(eq(alimenti.stimato, true))

  return new Set(righe.map((r) => r.nome))
}
