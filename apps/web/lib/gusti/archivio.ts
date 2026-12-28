import { and, asc, eq, gte, inArray, sql } from 'drizzle-orm'

import { alimenti, db, giornataPasti, giornate, profilo, ricette } from '@prontooo/db'

import { cambiaPiatto } from '@/lib/giornata/cambia'
import { oggi } from '@/lib/giornata/componi'
import { combinazioneDa } from '@/lib/mazzo/combinazioni'
import { PREFISSO_CATALOGO } from '@/lib/mazzo/chiavi'
import { leggiProfilo } from '@/lib/profilo/leggi'

import { noti, stimati } from './noti'
import { daChiedere } from './nuovi'

export type Domanda = { nome: string; pasto: number; data: string; fascia: string }

/**
 * Le domande aperte sui pasti preparati: una per pasto, da oggi in poi.
 *
 * Si fanno appena la settimana e' pronta, non la sera ai fornelli: cambiare un
 * piatto prima della spesa non costa niente, dopo si'.
 */
export async function domandeAperte(utenteId: number, soloPasto?: number): Promise<Domanda[]> {
  const pasti = await db()
    .select({
      id: giornataPasti.id,
      data: giornate.data,
      fascia: giornataPasti.fascia,
      previsti: giornataPasti.previsti,
    })
    .from(giornataPasti)
    .innerJoin(giornate, eq(giornate.id, giornataPasti.giornataId))
    .where(
      and(
        eq(giornate.utenteId, utenteId),
        eq(giornataPasti.stato, 'previsto'),
        gte(giornate.data, oggi()),
        soloPasto === undefined ? undefined : eq(giornataPasti.id, soloPasto),
      ),
    )
    .orderBy(asc(giornate.data), asc(giornataPasti.id))

  if (pasti.length === 0) return []

  const [sa, nuovi] = await Promise.all([noti(utenteId), stimati()])
  const domande: Domanda[] = []
  const chiesti = new Set<string>()

  for (const p of pasti) {
    const nome = daChiedere(
      p.previsti.map((c) => c.nome),
      sa,
      nuovi,
    )[0]

    if (nome === undefined || chiesti.has(nome)) continue

    chiesti.add(nome)
    domande.push({ nome, pasto: p.id, data: p.data, fascia: p.fascia })
  }

  return domande
}

/** Salva la risposta: sta da una parte sola, mai in tutte e due. */
async function segna(utenteId: number, nome: string, piace: boolean): Promise<boolean> {
  const [esiste] = await db().select({ id: alimenti.id }).from(alimenti).where(eq(alimenti.nome, nome)).limit(1)

  if (!esiste) return false

  const p = await leggiProfilo(utenteId)

  if (!p) return false

  const senza = (elenco: string[]) => elenco.filter((n) => n !== nome)

  await db()
    .update(profilo)
    .set({
      piacciono: piace ? [...senza(p.piacciono), nome] : senza(p.piacciono),
      daEvitare: piace ? senza(p.daEvitare) : [...senza(p.daEvitare), nome],
      aggiornatoIl: new Date(),
    })
    .where(eq(profilo.utenteId, utenteId))

  return true
}

/** Ti piace: non te lo chiedo piu', e ogni tanto lo propongo un po' di piu'. */
export async function piace(utenteId: number, nome: string): Promise<boolean> {
  return segna(utenteId, nome, true)
}

/**
 * Non ti piace: via da adesso, e via anche dai giorni gia' preparati.
 *
 * Quello gia' cucinato per due giorni resta: e' in frigo. Torna quanti pasti
 * sono cambiati.
 */
export async function nonPiace(utenteId: number, nome: string): Promise<number> {
  if (!(await segna(utenteId, nome, false))) return 0

  const pasti = await db()
    .select({ id: giornataPasti.id, previsti: giornataPasti.previsti })
    .from(giornataPasti)
    .innerJoin(giornate, eq(giornate.id, giornataPasti.giornataId))
    .where(
      and(
        eq(giornate.utenteId, utenteId),
        eq(giornataPasti.stato, 'previsto'),
        eq(giornataPasti.bloccato, false),
        gte(giornate.data, oggi()),
      ),
    )
    .orderBy(asc(giornate.data))

  let cambiati = 0

  // Uno alla volta: ognuno guarda i piatti che ha intorno per non ripeterli.
  for (const p of pasti) {
    if (p.previsti.some((c) => c.nome === nome) && (await cambiaPiatto(utenteId, p.id))) cambiati += 1
  }

  return cambiati
}

/** I titoli dei piatti di questi pasti, per dire dove sta l'ingrediente. */
export async function titoliDi(pasti: number[]): Promise<Map<number, string>> {
  if (pasti.length === 0) return new Map()

  const righe = await db()
    .select({ id: giornataPasti.id, chiave: giornataPasti.ricettaLibro, titolo: ricette.titolo })
    .from(giornataPasti)
    .leftJoin(ricette, sql`${giornataPasti.ricettaLibro} = ${PREFISSO_CATALOGO} || ${ricette.id}`)
    .where(inArray(giornataPasti.id, pasti))

  return new Map(
    righe.flatMap((r) => {
      const titolo = r.titolo ?? combinazioneDa(r.chiave ?? '')?.titolo

      return titolo ? [[r.id, titolo] as const] : []
    }),
  )
}
