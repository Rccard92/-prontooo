'use server'

import { and, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { alimenti, db, giornate, spesaSpuntati } from '@prontooo/db'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { generaGiornata } from '@/lib/giornata/componi'
import { eData } from '@/lib/giornata/settimana'
import { aggiungi } from '@/lib/dispensa/archivio'
import { luogoPerReparto } from '@/lib/dispensa/modello'
import { lunediDi } from '@/lib/spesa/calcola'
import {
  aggiungiVociLibere,
  portaACasa,
  spuntaLibera,
  togliLibera,
} from '@/lib/spesa/libere'

export async function spunta(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const alimentoId = Number(dati.get('alimento'))
  const settimana = String(dati.get('settimana') ?? lunediDi())
  const ora = dati.get('spuntato') !== 'si'

  if (!Number.isInteger(alimentoId)) return

  const connessione = db()

  const [esistente] = await connessione
    .select()
    .from(spesaSpuntati)
    .where(
      and(
        eq(spesaSpuntati.utenteId, utenteId),
        eq(spesaSpuntati.settimana, settimana),
        eq(spesaSpuntati.alimentoId, alimentoId),
      ),
    )
    .limit(1)

  if (esistente) {
    await connessione
      .update(spesaSpuntati)
      .set({ spuntato: ora })
      .where(eq(spesaSpuntati.id, esistente.id))
  } else {
    await connessione
      .insert(spesaSpuntati)
      .values({ utenteId, settimana, alimentoId, spuntato: ora })
  }

  revalidatePath('/spesa')
}

/** "Ce l'ho gia'": entra in dispensa, e la lista la salta da sola. */
export async function aggiungiInDispensa(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const alimentoId = Number(dati.get('alimento'))
  const quantita = Number(String(dati.get('quantita')).replace(',', '.'))

  if (!Number.isInteger(alimentoId) || !Number.isFinite(quantita) || quantita <= 0) return

  const [alimento] = await db().select().from(alimenti).where(eq(alimenti.id, alimentoId)).limit(1)

  if (!alimento) return

  await aggiungi(utenteId, [
    {
      alimentoId,
      nome: alimento.nome,
      luogo: luogoPerReparto(alimento.reparto),
      quantita,
      unita: alimento.unita === 'ml' ? 'ml' : 'g',
      scadenza: null,
      tipoScadenza: 'entro',
    },
  ])

  revalidatePath('/spesa')
  revalidatePath('/dispensa')
}

export async function scriviVoce(dati: FormData) {
  await aggiungiVociLibere(await utenteObbligatorio(), [String(dati.get('nome') ?? '')])
  revalidatePath('/spesa')
}

export async function spuntaVoceLibera(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = Number(dati.get('id'))

  if (Number.isInteger(id)) await spuntaLibera(utenteId, id, dati.get('spuntato') !== 'si')
  revalidatePath('/spesa')
}

export async function togliVoceLibera(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = Number(dati.get('id'))

  if (Number.isInteger(id)) await togliLibera(utenteId, id)
  revalidatePath('/spesa')
}

/** La spesa e' fatta: le cose spuntate passano in dispensa. */
export async function mettiViaLaSpesa(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const chiesta = dati.get('settimana')
  const quante = await portaACasa(utenteId, eData(chiesta) ? chiesta : lunediDi())

  revalidatePath('/spesa')
  revalidatePath('/dispensa')

  if (quante > 0) redirect('/dispensa')
}

/** Prepara le sette giornate della settimana, cosi' la lista ha cosa sommare. */
export async function preparaSettimana(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const settimana = String(dati.get('settimana') ?? lunediDi())
  const [a, m, g] = settimana.split('-').map(Number)

  for (let i = 0; i < 7; i += 1) {
    const data = new Date(Date.UTC(a ?? 2026, (m ?? 1) - 1, (g ?? 1) + i))
      .toISOString()
      .slice(0, 10)

    const [esistente] = await db()
      .select()
      .from(giornate)
      .where(and(eq(giornate.utenteId, utenteId), eq(giornate.data, data)))
      .limit(1)

    if (!esistente) await generaGiornata(utenteId, data)
  }

  revalidatePath('/spesa')
}
