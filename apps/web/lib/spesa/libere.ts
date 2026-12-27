import { and, asc, eq, inArray, isNotNull, lt, or } from 'drizzle-orm'

import { db, spesaSpuntati } from '@prontooo/db'

import { conviventi } from '../casa/archivio'
import { type NuovaScorta, aggiungi, alimentiPerNome } from '../dispensa/archivio'
import { luogoPerReparto } from '../dispensa/modello'

import { listaSpesa, lunediDi } from './calcola'

/**
 * Le voci scritte a mano: la carta forno, il caffe', gli ingredienti che
 * mancano per una ricetta. La lista resta derivata dal piano - queste ci
 * stanno accanto, e sono le uniche che si salvano.
 */
export type VoceLibera = { id: number; nome: string; spuntato: boolean }

/** Quelle di questa settimana, piu' quelle vecchie che non hai mai preso. */
export async function vociLibere(
  utenteId: number,
  settimana = lunediDi(),
): Promise<VoceLibera[]> {
  const righe = await db()
    .select()
    .from(spesaSpuntati)
    .where(
      and(
        inArray(spesaSpuntati.utenteId, await conviventi(utenteId)),
        isNotNull(spesaSpuntati.vocelibera),
        or(
          eq(spesaSpuntati.settimana, settimana),
          and(lt(spesaSpuntati.settimana, settimana), eq(spesaSpuntati.spuntato, false)),
        ),
      ),
    )
    .orderBy(asc(spesaSpuntati.id))

  return righe.map((r) => ({ id: r.id, nome: r.vocelibera!, spuntato: r.spuntato }))
}

export async function aggiungiVociLibere(utenteId: number, nomi: string[]): Promise<void> {
  const gia = new Set((await vociLibere(utenteId)).map((v) => v.nome.toLowerCase()))
  const nuove: string[] = []

  for (const grezzo of nomi.slice(0, 30)) {
    const nome = grezzo.trim().slice(0, 80)

    if (!nome || gia.has(nome.toLowerCase())) continue

    gia.add(nome.toLowerCase())
    nuove.push(nome)
  }

  if (nuove.length === 0) return

  const settimana = lunediDi()

  await db()
    .insert(spesaSpuntati)
    .values(nuove.map((vocelibera) => ({ utenteId, settimana, vocelibera, spuntato: false })))
}

export async function spuntaLibera(utenteId: number, id: number, spuntato: boolean) {
  await db()
    .update(spesaSpuntati)
    .set({ spuntato, settimana: lunediDi() })
    .where(
      and(
        eq(spesaSpuntati.id, id),
        inArray(spesaSpuntati.utenteId, await conviventi(utenteId)),
        isNotNull(spesaSpuntati.vocelibera),
      ),
    )
}

export async function togliLibera(utenteId: number, id: number) {
  await db()
    .delete(spesaSpuntati)
    .where(
      and(
        eq(spesaSpuntati.id, id),
        inArray(spesaSpuntati.utenteId, await conviventi(utenteId)),
        isNotNull(spesaSpuntati.vocelibera),
      ),
    )
}

/**
 * Sei tornato a casa: quello che hai spuntato va in dispensa.
 *
 * Le spunte si cancellano nello stesso colpo. Da quel momento la roba e' in
 * casa, e' la dispensa che la toglie dalla lista - e se la settimana ne
 * vuole ancora, la voce torna da sola con quello che manca.
 */
export async function portaACasa(utenteId: number, settimana = lunediDi()): Promise<number> {
  const [gruppi, libere] = await Promise.all([
    listaSpesa(utenteId, settimana),
    vociLibere(utenteId, settimana),
  ])

  const prese = gruppi.flatMap((g) => g.voci).filter((v) => v.spuntato)
  const liberePrese = libere.filter((v) => v.spuntato)
  const noti = new Map(
    (await alimentiPerNome(liberePrese.map((v) => v.nome))).map((a) => [a.nome.toLowerCase(), a]),
  )

  const nuove: NuovaScorta[] = [
    ...prese.map((v) => ({
      alimentoId: v.alimentoId,
      nome: v.nome,
      luogo: luogoPerReparto(v.reparto),
      quantita: v.daComprare,
      unita: v.unita === 'ml' ? ('ml' as const) : ('g' as const),
      scadenza: null,
      tipoScadenza: 'entro' as const,
    })),
    ...liberePrese.map((v) => {
      const alimento = noti.get(v.nome.toLowerCase())

      return {
        alimentoId: alimento?.id ?? null,
        nome: v.nome,
        luogo: luogoPerReparto(alimento?.reparto ?? null),
        quantita: 1,
        unita: 'pz' as const,
        scadenza: null,
        tipoScadenza: 'entro' as const,
      }
    }),
  ]

  if (nuove.length === 0) return 0

  // Prima si tolgono le spunte e poi si aggiunge: se il pulsante viene
  // premuto due volte, la seconda non trova piu' niente da portare a casa.
  if (prese.length > 0) {
    await db()
      .delete(spesaSpuntati)
      .where(
        and(
          inArray(spesaSpuntati.utenteId, await conviventi(utenteId)),
          eq(spesaSpuntati.settimana, settimana),
          inArray(
            spesaSpuntati.alimentoId,
            prese.map((v) => v.alimentoId),
          ),
        ),
      )
  }

  for (const v of liberePrese) await togliLibera(utenteId, v.id)

  await aggiungi(utenteId, nuove)

  return nuove.length
}
