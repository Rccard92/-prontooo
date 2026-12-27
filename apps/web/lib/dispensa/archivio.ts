import { and, asc, desc, eq, gte, inArray, ne, sql } from 'drizzle-orm'

import { alimenti, db, dispensa } from '@prontooo/db'

import { conviventi } from '../casa/archivio'
import { alChiloDa } from '../spesa/costo'
import { ricordaPrezzo } from '../spesa/prezzi'

import {
  type Bilancio,
  type Luogo,
  type Prelievo,
  type TipoScadenza,
  type Unita,
  bilancioDi,
  daDovePrendere,
  siPesa,
  urgenzaDi,
} from './modello'

export type Scorta = {
  id: number
  alimentoId: number | null
  /** Il nome nel vocabolario: `nome` e' quello scritto sulla confezione. */
  alimento: string | null
  nome: string
  marca: string | null
  immagineUrl: string | null
  luogo: Luogo
  quantita: number
  unita: Unita
  scadenza: string | null
  tipoScadenza: TipoScadenza
  prezzo: number | null
  stato: string
}

const CAMPI = {
  id: dispensa.id,
  alimentoId: dispensa.alimentoId,
  alimento: alimenti.nome,
  nome: sql<string>`coalesce(nullif(${dispensa.nome}, ''), ${alimenti.nome}, 'Senza nome')`,
  marca: dispensa.marca,
  immagineUrl: dispensa.immagineUrl,
  luogo: dispensa.luogo,
  quantita: dispensa.quantita,
  unita: dispensa.unita,
  scadenza: dispensa.scadenza,
  tipoScadenza: dispensa.tipoScadenza,
  prezzo: dispensa.prezzo,
  stato: dispensa.stato,
}

type Riga = Omit<Scorta, 'luogo' | 'quantita' | 'unita' | 'tipoScadenza' | 'prezzo'> & {
  luogo: string
  quantita: string
  unita: string
  tipoScadenza: string
  prezzo: string | null
}

function comeScorta(r: Riga): Scorta {
  return {
    ...r,
    luogo: r.luogo as Luogo,
    unita: r.unita as Unita,
    tipoScadenza: r.tipoScadenza as TipoScadenza,
    quantita: Number(r.quantita),
    prezzo: r.prezzo === null ? null : Number(r.prezzo),
  }
}

/** Tutto quello che hai in casa, da quello che scade prima. */
export async function inCasa(utenteId: number): Promise<Scorta[]> {
  const righe = await db()
    .select(CAMPI)
    .from(dispensa)
    .leftJoin(alimenti, eq(alimenti.id, dispensa.alimentoId))
    .where(and(inArray(dispensa.utenteId, await conviventi(utenteId)), eq(dispensa.stato, 'in_casa')))
    .orderBy(sql`${dispensa.scadenza} asc nulls last`, asc(dispensa.id))

  return righe.map(comeScorta)
}

/** Le ultime cose chiuse: servono a rimettere a posto un tocco sbagliato. */
export async function chiuseDaPoco(utenteId: number, quante = 8): Promise<Scorta[]> {
  const righe = await db()
    .select(CAMPI)
    .from(dispensa)
    .leftJoin(alimenti, eq(alimenti.id, dispensa.alimentoId))
    .where(and(inArray(dispensa.utenteId, await conviventi(utenteId)), ne(dispensa.stato, 'in_casa')))
    .orderBy(desc(dispensa.chiusoIl), desc(dispensa.id))
    .limit(quante)

  return righe.map(comeScorta)
}

/** Finito contro buttato, negli ultimi trenta giorni. */
export async function bilancio(utenteId: number): Promise<Bilancio> {
  const righe = await db()
    .select({ stato: dispensa.stato, prezzo: dispensa.prezzo })
    .from(dispensa)
    .where(
      and(
        inArray(dispensa.utenteId, await conviventi(utenteId)),
        ne(dispensa.stato, 'in_casa'),
        gte(dispensa.chiusoIl, sql`now() - interval '30 days'`),
      ),
    )

  return bilancioDi(
    righe.map((r) => ({ stato: r.stato, prezzo: r.prezzo === null ? null : Number(r.prezzo) })),
  )
}

export type NuovaScorta = {
  alimentoId: number | null
  nome: string
  marca?: string | null
  codice?: string | null
  immagineUrl?: string | null
  luogo: Luogo
  quantita: number
  unita: Unita
  scadenza: string | null
  tipoScadenza: TipoScadenza
  prezzo?: number | null
}

export async function aggiungi(utenteId: number, nuove: NuovaScorta[]): Promise<void> {
  if (nuove.length === 0) return

  await db()
    .insert(dispensa)
    .values(
      nuove.map((n) => ({
        ...n,
        utenteId,
        quantita: String(n.quantita),
        prezzo: n.prezzo == null ? null : String(n.prezzo),
      })),
    )

  // Il prezzo pagato si ricorda adesso, che la confezione e' intera.
  for (const n of nuove) {
    const alChilo = alChiloDa(n.prezzo, n.quantita, n.unita)

    if (n.alimentoId !== null && alChilo !== null) await ricordaPrezzo(utenteId, n.alimentoId, alChilo)
  }
}

/**
 * Il filtro che ogni scrittura si porta dietro: un id non prova la proprieta'.
 * Chi abita con te tocca la tua roba e tu la sua: il frigo e' uno.
 */
async function sua(utenteId: number, id: number) {
  return and(eq(dispensa.id, id), inArray(dispensa.utenteId, await conviventi(utenteId)))
}

export async function chiudi(
  utenteId: number,
  id: number,
  stato: 'finito' | 'buttato',
): Promise<void> {
  await db()
    .update(dispensa)
    .set({ stato, chiusoIl: new Date(), aggiornatoIl: new Date() })
    .where(and(await sua(utenteId, id), eq(dispensa.stato, 'in_casa')))
}

export async function riapri(utenteId: number, id: number): Promise<void> {
  await db()
    .update(dispensa)
    .set({
      stato: 'in_casa',
      chiusoIl: null,
      aggiornatoIl: new Date(),
      // Una confezione svuotata dai pasti torna con un residuo da correggere a
      // mano: zero grammi in casa non vorrebbe dire niente.
      quantita: sql`greatest(${dispensa.quantita}, 1)`,
    })
    .where(await sua(utenteId, id))
}

/** La toglie e basta: era un errore, non va contata fra le finite. */
export async function cancella(utenteId: number, id: number): Promise<void> {
  await db().delete(dispensa).where(await sua(utenteId, id))
}

export async function modifica(
  utenteId: number,
  id: number,
  dati: Pick<NuovaScorta, 'luogo' | 'quantita' | 'unita' | 'scadenza' | 'tipoScadenza'>,
): Promise<void> {
  await db()
    .update(dispensa)
    .set({ ...dati, quantita: String(dati.quantita), aggiornatoIl: new Date() })
    .where(await sua(utenteId, id))
}

/** Quanto ne hai di ogni alimento, senza contare quello che e' scaduto. */
export async function quantitaInCasa(
  utenteId: number,
  oggi: string,
): Promise<Map<number, number>> {
  const totali = new Map<number, number>()

  for (const s of await inCasa(utenteId)) {
    if (s.alimentoId === null || !siPesa(s.unita)) continue
    if (urgenzaDi(s.scadenza, s.tipoScadenza, oggi) === 'scaduto') continue

    totali.set(s.alimentoId, (totali.get(s.alimentoId) ?? 0) + s.quantita)
  }

  return totali
}

/**
 * Toglie dalla dispensa quello che hai mangiato, e dice da dove l'ha tolto:
 * con quella risposta `rimetti` sa disfare.
 */
export async function preleva(
  utenteId: number,
  servono: { alimentoId: number | null; quantita: number }[],
  oggi: string,
): Promise<Prelievo[]> {
  const prelievi = daDovePrendere(await inCasa(utenteId), servono, oggi)

  for (const p of prelievi) {
    const resta = sql`${dispensa.quantita} - ${p.quantita}::numeric`

    await db()
      .update(dispensa)
      .set({
        quantita: sql`greatest(${resta}, 0)`,
        stato: sql`case when ${resta} <= 0 then 'finito' else ${dispensa.stato} end`,
        chiusoIl: sql`case when ${resta} <= 0 then now() else ${dispensa.chiusoIl} end`,
        aggiornatoIl: new Date(),
      })
      .where(await sua(utenteId, p.id))
  }

  return prelievi
}

export async function rimetti(utenteId: number, prelievi: Prelievo[]): Promise<void> {
  for (const p of prelievi) {
    await db()
      .update(dispensa)
      .set({
        quantita: sql`${dispensa.quantita} + ${p.quantita}::numeric`,
        // Se nel frattempo l'hai buttata, resta buttata.
        stato: sql`case when ${dispensa.stato} = 'finito' then 'in_casa' else ${dispensa.stato} end`,
        chiusoIl: sql`case when ${dispensa.stato} = 'finito' then null else ${dispensa.chiusoIl} end`,
        aggiornatoIl: new Date(),
      })
      .where(await sua(utenteId, p.id))
  }
}

/** I nomi degli alimenti, per collegare una voce scritta a mano. */
export async function alimentiPerNome(nomi: string[]) {
  if (nomi.length === 0) return []

  return db()
    .select({ id: alimenti.id, nome: alimenti.nome, reparto: alimenti.reparto })
    .from(alimenti)
    .where(
      inArray(
        sql`lower(${alimenti.nome})`,
        nomi.map((n) => n.toLowerCase()),
      ),
    )
}
