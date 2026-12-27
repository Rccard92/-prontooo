import { asc, inArray } from 'drizzle-orm'

import { db, prezzi } from '@prontooo/db'

import { conviventi } from '../casa/archivio'
import { offertePerAlimenti } from '../offerte/archivio'

import { type PrezzoAlChilo, credibile, prezzoMigliore } from './costo'

/** Si ricorda quanto hai pagato una cosa. L'ultimo prezzo vince. */
export async function ricordaPrezzo(
  utenteId: number,
  alimentoId: number,
  alChilo: number,
): Promise<void> {
  if (!credibile(alChilo)) return

  const valori = { alChilo: alChilo.toFixed(2), aggiornatoIl: new Date() }

  await db()
    .insert(prezzi)
    .values({ utenteId, alimentoId, ...valori })
    .onConflictDoUpdate({ target: [prezzi.utenteId, prezzi.alimentoId], set: valori })
}

/** Quello che ha pagato chi abita con te, il piu' recente. */
export async function prezziPagati(utenteId: number): Promise<Map<number, number>> {
  const righe = await db()
    .select()
    .from(prezzi)
    .where(inArray(prezzi.utenteId, await conviventi(utenteId)))
    .orderBy(asc(prezzi.aggiornatoIl))

  return new Map(righe.map((r) => [r.alimentoId, Number(r.alChilo)]))
}

/** Il prezzo di ogni alimento di cui se ne sa uno. */
export async function prezziPer(
  utenteId: number,
  ids: number[],
): Promise<Map<number, PrezzoAlChilo>> {
  if (ids.length === 0) return new Map()

  const [offerte, pagati] = await Promise.all([
    offertePerAlimenti(utenteId, ids),
    prezziPagati(utenteId),
  ])
  const per = new Map<number, PrezzoAlChilo>()

  for (const id of ids) {
    const prezzo = prezzoMigliore(offerte.get(id) ?? [], pagati.get(id))

    if (prezzo) per.set(id, prezzo)
  }

  return per
}
