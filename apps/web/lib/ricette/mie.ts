import { randomUUID } from 'node:crypto'

import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm'

import { alimenti, db, ricettaIngredienti, ricette } from '@prontooo/db'
import { cottureDi } from '@prontooo/db/cotture'

import { conviventi } from '../casa/archivio'

import { type EsitoLettura, rifaiPosti } from './archivio'
import { RUOLI, type Ruolo } from './fasce'

/**
 * Le ricette scritte in casa.
 *
 * Quella della nonna non sta su nessun sito. Si scrive come la detteresti -
 * una riga per ingrediente - e passa dalla stessa lettura delle altre: alimenti
 * del vocabolario, etichette sommate dagli alimenti, posti. La vede solo chi
 * abita con te.
 */
export type RicettaScritta = {
  titolo: string
  ruolo: Ruolo
  porzioni: number
  minuti: number | null
  ingredienti: string[]
  passaggi: string[]
}

/** Righe di un campo di testo, senza vuoti ne' trattini d'elenco. */
export function righeDi(testo: string, massimo = 40): string[] {
  return testo
    .split(/\r?\n/)
    .map((r) => r.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim().slice(0, 600))
    .filter(Boolean)
    .slice(0, massimo)
}

export function eRuolo(v: unknown): v is Ruolo {
  return RUOLI.includes(v as Ruolo)
}

/** Il filtro di chi puo' vedere una ricetta: tutti, o solo la sua casa. */
export async function visibili(utenteId: number) {
  return or(isNull(ricette.creataDa), inArray(ricette.creataDa, await conviventi(utenteId)))
}

/** Questa ricetta la puo' vedere? Un id nell'indirizzo non e' un permesso. */
export async function laVede(utenteId: number, id: number): Promise<boolean> {
  const [riga] = await db()
    .select({ id: ricette.id })
    .from(ricette)
    .where(and(eq(ricette.id, id), await visibili(utenteId)))
    .limit(1)

  return riga !== undefined
}

export async function scriviRicetta(utenteId: number, r: RicettaScritta): Promise<number> {
  const [salvata] = await db()
    .insert(ricette)
    .values({
      titolo: r.titolo,
      fonteUrl: `casa://${randomUUID()}`,
      fonteNome: 'Di casa',
      minutiTotali: r.minuti,
      porzioni: r.porzioni,
      ruolo: r.ruolo,
      passaggi: r.passaggi,
      cotture: cottureDi(r.titolo, r.passaggi, r.ingredienti),
      creataDa: utenteId,
    })
    .returning({ id: ricette.id })

  await db()
    .insert(ricettaIngredienti)
    .values(r.ingredienti.map((rigaGrezza, posizione) => ({ ricettaId: salvata!.id, posizione, rigaGrezza })))

  return salvata!.id
}

export async function cancellaMia(utenteId: number, id: number): Promise<void> {
  await db().delete(ricette).where(and(eq(ricette.id, id), eq(ricette.creataDa, utenteId)))
}

/**
 * Corregge a mano gli ingredienti di una ricetta di casa.
 *
 * Vale solo sulle tue: una correzione sul catalogo cambierebbe gli allergeni
 * che vedono gli altri, e li' un errore non lo puo' fare uno solo per tutti.
 */
export async function correggi(
  utenteId: number,
  id: number,
  righe: { id: number; alimento: string; grammi: number | null }[],
): Promise<EsitoLettura | null> {
  const [mia] = await db()
    .select({ id: ricette.id })
    .from(ricette)
    .where(and(eq(ricette.id, id), inArray(ricette.creataDa, await conviventi(utenteId))))
    .limit(1)

  if (!mia) return null

  const vocaboli = await db().select({ id: alimenti.id, nome: alimenti.nome }).from(alimenti)
  const per = new Map(vocaboli.map((v) => [v.nome.toLowerCase(), v.id]))

  for (const r of righe) {
    const alimentoId = per.get(r.alimento.trim().toLowerCase()) ?? null

    await db()
      .update(ricettaIngredienti)
      .set({ alimentoId, grammi: alimentoId === null || r.grammi === null ? null : String(r.grammi) })
      .where(and(eq(ricettaIngredienti.id, r.id), eq(ricettaIngredienti.ricettaId, id)))
  }

  return rifaiPosti(id)
}

export async function ingredientiDi(id: number) {
  return db()
    .select({
      id: ricettaIngredienti.id,
      rigaGrezza: ricettaIngredienti.rigaGrezza,
      grammi: ricettaIngredienti.grammi,
      alimentoId: ricettaIngredienti.alimentoId,
      alimento: alimenti.nome,
      gruppo: alimenti.gruppo,
    })
    .from(ricettaIngredienti)
    .leftJoin(alimenti, eq(alimenti.id, ricettaIngredienti.alimentoId))
    .where(eq(ricettaIngredienti.ricettaId, id))
    .orderBy(asc(ricettaIngredienti.posizione))
}
