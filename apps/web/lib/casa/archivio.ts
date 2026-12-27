import { randomInt } from 'node:crypto'

import { asc, eq, sql } from 'drizzle-orm'

import { caseCondivise, db, dispensa, utenti } from '@prontooo/db'

/**
 * La casa condivisa.
 *
 * Dispensa e spesa sono di chi abita insieme; corpo, salute, ricette scelte e
 * giornate restano di ognuno. Le righe restano firmate da chi le ha messe: si
 * condivide **chi le puo' vedere**, non di chi sono, cosi' uscire da una casa
 * non richiede di spezzare niente.
 */
export type Casa = { id: number; nome: string; codice: string; persone: { id: number; nome: string }[] }

/** Senza 0/O e 1/I/L: il codice si detta a voce. */
const LETTERE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export function nuovoCodice(caso: (max: number) => number = (max) => randomInt(max)): string {
  return Array.from({ length: 8 }, () => LETTERE[caso(LETTERE.length)]).join('')
}

/** Come lo scrive chi lo copia: minuscole, spazi, trattini. */
export function pulisciCodice(grezzo: string): string {
  return grezzo.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

/** Gli id di chi abita con te, te compreso. Mai vuoto. */
export async function conviventi(utenteId: number): Promise<number[]> {
  const righe = await db()
    .select({ id: utenti.id })
    .from(utenti)
    .where(
      sql`${utenti.casaId} is not null and ${utenti.casaId} = (select u.casa_id from ${utenti} u where u.id = ${utenteId})`,
    )

  const ids = righe.map((r) => r.id)

  return ids.includes(utenteId) ? ids : [utenteId]
}

export async function laCasa(utenteId: number): Promise<Casa | null> {
  const [riga] = await db()
    .select({ id: caseCondivise.id, nome: caseCondivise.nome, codice: caseCondivise.codice })
    .from(utenti)
    .innerJoin(caseCondivise, eq(caseCondivise.id, utenti.casaId))
    .where(eq(utenti.id, utenteId))
    .limit(1)

  if (!riga) return null

  const persone = await db()
    .select({ id: utenti.id, nome: utenti.nome })
    .from(utenti)
    .where(eq(utenti.casaId, riga.id))
    .orderBy(asc(utenti.id))

  return { ...riga, persone }
}

export async function creaCasa(utenteId: number, nome: string): Promise<void> {
  if (await laCasa(utenteId)) return

  const [casa] = await db()
    .insert(caseCondivise)
    .values({ nome: nome.trim().slice(0, 40) || 'Casa', codice: nuovoCodice() })
    .returning({ id: caseCondivise.id })

  if (casa) await db().update(utenti).set({ casaId: casa.id }).where(eq(utenti.id, utenteId))
}

export async function entraInCasa(utenteId: number, grezzo: string): Promise<boolean> {
  const codice = pulisciCodice(grezzo)

  // Da una casa si esce prima: portarsi dietro la vecchia senza dirlo
  // lascerebbe chi c'era con una dispensa a meta'.
  if (codice.length !== 8 || (await laCasa(utenteId))) return false

  const [casa] = await db()
    .select({ id: caseCondivise.id })
    .from(caseCondivise)
    .where(eq(caseCondivise.codice, codice))
    .limit(1)

  if (!casa) return false

  await db().update(utenti).set({ casaId: casa.id }).where(eq(utenti.id, utenteId))

  return true
}

/**
 * Esci di casa: la roba in dispensa resta a chi ci abita ancora.
 *
 * Il frigo non trasloca con te. Se eri l'ultimo la casa si chiude e la roba
 * resta tua.
 */
export async function esciDiCasa(utenteId: number): Promise<void> {
  const casa = await laCasa(utenteId)

  if (!casa) return

  const erede = casa.persone.find((p) => p.id !== utenteId)

  await db().transaction(async (tx) => {
    await tx.update(utenti).set({ casaId: null }).where(eq(utenti.id, utenteId))

    if (erede) {
      await tx.update(dispensa).set({ utenteId: erede.id }).where(eq(dispensa.utenteId, utenteId))
    } else {
      await tx.delete(caseCondivise).where(eq(caseCondivise.id, casa.id))
    }
  })
}
