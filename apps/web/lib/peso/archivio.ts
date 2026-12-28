import { and, asc, desc, eq } from 'drizzle-orm'

import { type Peso, db, pesi, profilo } from '@prontooo/db'

import { oggi } from '../giornata/componi'
import { eSottopeso } from '../nutrizione/bmi'
import { leggiProfilo } from '../profilo/leggi'

/**
 * Il peso, uno solo.
 *
 * Stava in due posti che non si parlavano: quello del profilo, da cui escono le
 * porzioni, e le misure dello storico. Chi perdeva cinque chili e li segnava
 * continuava a ricevere le porzioni di prima. Adesso ogni peso passa da qui, e
 * nel profilo c'e' sempre l'ultimo.
 */
export async function registraPeso(utenteId: number, kg: number, data = oggi()): Promise<void> {
  const [gia] = await db()
    .select({ id: pesi.id })
    .from(pesi)
    .where(eq(pesi.utenteId, utenteId))
    .limit(1)

  // La prima misura di chi aveva gia' un peso nel profilo: quello e' il punto
  // di partenza, e senza segnarlo si perderebbe proprio adesso.
  if (!gia) {
    const p = await leggiProfilo(utenteId)
    const quando = p?.aggiornatoIl.toISOString().slice(0, 10)

    if (p?.pesoKg && quando && quando < data) {
      await db().insert(pesi).values({ utenteId, data: quando, kg: p.pesoKg }).onConflictDoNothing()
    }
  }

  await db()
    .insert(pesi)
    .values({ utenteId, data, kg: kg.toFixed(2) })
    .onConflictDoUpdate({ target: [pesi.utenteId, pesi.data], set: { kg: kg.toFixed(2) } })
  await allineaProfilo(utenteId)
}

export async function togliMisura(utenteId: number, id: number): Promise<void> {
  await db().delete(pesi).where(and(eq(pesi.id, id), eq(pesi.utenteId, utenteId)))
  await allineaProfilo(utenteId)
}

/** Nel profilo va la misura piu' recente, non l'ultima scritta. */
async function allineaProfilo(utenteId: number): Promise<void> {
  const [ultima] = await db()
    .select({ kg: pesi.kg })
    .from(pesi)
    .where(eq(pesi.utenteId, utenteId))
    .orderBy(desc(pesi.data))
    .limit(1)
  const p = await leggiProfilo(utenteId)

  if (!ultima || !p) return

  // Chi scende sotto la norma smette di essere a dieta, e non ci torna da solo
  // appena riprende mezzo chilo.
  const basta = eSottopeso({ ...p, pesoKg: ultima.kg })

  await db()
    .update(profilo)
    .set({
      pesoKg: ultima.kg,
      ...(basta && p.obiettivo === 'dimagrire' ? { obiettivo: 'mantenere' } : {}),
      ...(basta && p.impostazione === 'dimagrire' ? { impostazione: 'equilibrata' } : {}),
    })
    .where(eq(profilo.utenteId, utenteId))
}

/** Le ultime misure, dalla piu' recente, e quella da cui sei partito. */
export async function storiaPeso(
  utenteId: number,
  quante = 30,
): Promise<{ misure: Peso[]; partenza: Peso | null }> {
  const [misure, [partenza]] = await Promise.all([
    db().select().from(pesi).where(eq(pesi.utenteId, utenteId)).orderBy(desc(pesi.data)).limit(quante),
    db().select().from(pesi).where(eq(pesi.utenteId, utenteId)).orderBy(asc(pesi.data)).limit(1),
  ])

  return { misure, partenza: partenza ?? null }
}
