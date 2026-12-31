import { and, desc, eq, exists, inArray, lte, or, sql } from 'drizzle-orm'

import { alimenti, db, ricettaIngredienti, ricette, sceltePiatti } from '@prontooo/db'

import { PREFISSO_CATALOGO, senzaEsclusi } from '../mazzo/archivio'

import { visibili } from './mie'
import { minutiDavvero, siPropone, unaPerPiatto } from './proponibili'

/** Quante per pagina: due schermate di pollice, poi si chiede il resto. */
export const PER_PAGINA = 24

export type Filtri = {
  testo: string
  ruolo: string | null
  /** Minuti al massimo. */
  entro: number | null
  /** Solo quelle tenute. */
  tenute: boolean
  /** Le esclusioni da rispettare; vuoto = fai vedere tutto. */
  esclusioni: string[]
  /** Solo le ricette scritte in casa. */
  diCasa: boolean
  pagina: number
}

/** Le parole di una ricerca, senza i caratteri che `like` capisce a modo suo. */
export function paroleDi(testo: string): string[] {
  return testo
    .toLowerCase()
    .replace(/[%_\\]/g, ' ')
    .split(/\s+/)
    .filter((p) => p.length > 1)
    .slice(0, 5)
}

/**
 * Cerca nel catalogo. Ogni parola deve stare nel titolo **o** in un
 * ingrediente: "pollo zucchine" trova anche il pollo alla mediterranea.
 */
export async function cercaRicette(utenteId: number, f: Filtri) {
  const condizioni = and(
    await visibili(utenteId),
    siPropone,
    // Le pizze sono un'abitudine, non una ricetta: si accendono dal profilo.
    sql`${ricette.ruolo} is distinct from 'pizza'`,
    // Una ricetta letta e non capita resta sfogliabile, in fondo.
    ...paroleDi(f.testo).map((p) =>
      or(
        sql`${ricette.titolo} ilike ${`%${p}%`}`,
        exists(
          db()
            .select({ uno: sql`1` })
            .from(ricettaIngredienti)
            .leftJoin(alimenti, eq(alimenti.id, ricettaIngredienti.alimentoId))
            .where(
              and(
                eq(ricettaIngredienti.ricettaId, ricette.id),
                or(
                  sql`${ricettaIngredienti.rigaGrezza} ilike ${`%${p}%`}`,
                  sql`${alimenti.nome} ilike ${`%${p}%`}`,
                ),
              ),
            ),
        ),
      ),
    ),
    f.ruolo ? eq(ricette.ruolo, f.ruolo) : undefined,
    f.entro ? lte(minutiDavvero, f.entro) : undefined,
    f.diCasa ? sql`${ricette.creataDa} is not null` : undefined,
    f.esclusioni.length > 0 ? and(...senzaEsclusi(f.esclusioni)) : undefined,
    f.tenute
      ? exists(
          db()
            .select({ uno: sql`1` })
            .from(sceltePiatti)
            .where(
              and(
                eq(sceltePiatti.utenteId, utenteId),
                eq(sceltePiatti.voluta, true),
                sql`${sceltePiatti.chiave} = ${PREFISSO_CATALOGO} || ${ricette.id}`,
              ),
            ),
        )
      : undefined,
  )
  // Una ricetta per piatto. Fra le tue no: quelle le hai tenute tu, una per una.
  const dove = f.tenute || f.diCasa ? condizioni : unaPerPiatto(condizioni)
  const prima = paroleDi(f.testo)[0]

  const [righe, [conto]] = await Promise.all([
    db()
      .select({
        id: ricette.id,
        titolo: ricette.titolo,
        immagineUrl: ricette.immagineUrl,
        minutiTotali: minutiDavvero,
        porzioni: ricette.porzioni,
        ruolo: ricette.ruolo,
        fonteNome: ricette.fonteNome,
        kcal: ricette.kcal,
        // Per disegnare il piatto quando la foto non c'e'.
        gruppi: sql<string[]>`array(select distinct a.gruppo::text from ricetta_ingredienti ri join alimenti a on a.id = ri.alimento_id where ri.ricetta_id = ${ricette}.id limit 4)`,
        usabile: sql<boolean>`jsonb_array_length(${ricette.posti}) > 0`,
        letta: sql<boolean>`${ricette.normalizzataIl} is not null`,
      })
      .from(ricette)
      .where(dove)
      .orderBy(
        // Chi cerca "zucchine" vuole prima le zucchine nel titolo.
        ...(prima ? [sql`${ricette.titolo} not ilike ${`%${prima}%`}`] : []),
        sql`${ricette.creataDa} is null`,
        sql`jsonb_array_length(${ricette.posti}) = 0`,
        desc(ricette.importataIl),
        desc(ricette.id),
      )
      .limit(PER_PAGINA)
      .offset((f.pagina - 1) * PER_PAGINA),
    db().select({ n: sql<number>`count(*)::int` }).from(ricette).where(dove),
  ])

  const scelte =
    righe.length === 0
      ? []
      : await db()
          .select({ chiave: sceltePiatti.chiave })
          .from(sceltePiatti)
          .where(
            and(
              eq(sceltePiatti.utenteId, utenteId),
              eq(sceltePiatti.voluta, true),
              inArray(
                sceltePiatti.chiave,
                righe.map((r) => PREFISSO_CATALOGO + r.id),
              ),
            ),
          )
  const tenute = new Set(scelte.map((s) => s.chiave))

  return {
    totale: conto?.n ?? 0,
    righe: righe.map((r) => ({ ...r, tenuta: tenute.has(PREFISSO_CATALOGO + r.id) })),
  }
}
