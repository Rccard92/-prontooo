'use server'

import { and, eq, inArray } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { alimenti, db, profilo, spesaSpuntati } from '@prontooo/db'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { conviventi } from '@/lib/casa/archivio'
import { preparaGiorni, rifaiConLeOfferte } from '@/lib/giornata/componi'
import { eData, settimanaDi } from '@/lib/giornata/settimana'
import { aggiungi } from '@/lib/dispensa/archivio'
import { luogoPerReparto } from '@/lib/dispensa/modello'
import { lunediDi } from '@/lib/spesa/calcola'
import { ricordaPrezzo } from '@/lib/spesa/prezzi'
import {
  aggiungiVociLibere,
  portaACasa,
  spuntaLibera,
  togliLibera,
} from '@/lib/spesa/libere'

export async function spunta(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const alimentoId = Number(dati.get('alimento'))
  const chiesta = dati.get('settimana')
  const settimana = eData(chiesta) ? chiesta : lunediDi()
  const ora = dati.get('spuntato') !== 'si'

  if (!Number.isInteger(alimentoId)) return

  // Si toglie la spunta di chiunque in casa e se serve se ne mette una: cosi'
  // due telefoni nello stesso supermercato non si contraddicono.
  await db()
    .delete(spesaSpuntati)
    .where(
      and(
        inArray(spesaSpuntati.utenteId, await conviventi(utenteId)),
        eq(spesaSpuntati.settimana, settimana),
        eq(spesaSpuntati.alimentoId, alimentoId),
      ),
    )

  if (ora) {
    await db().insert(spesaSpuntati).values({ utenteId, settimana, alimentoId, spuntato: true })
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
  const chiesta = dati.get('settimana')
  const settimana = eData(chiesta) ? chiesta : lunediDi()

  await preparaGiorni(utenteId, settimanaDi(settimana))
  revalidatePath('/spesa')
  revalidatePath('/')
}

/** "Fammi la settimana con le offerte": riscrive i pasti non ancora mangiati. */
export async function settimanaConLeOfferte(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const chiesta = dati.get('settimana')
  const settimana = eData(chiesta) ? chiesta : lunediDi()

  await rifaiConLeOfferte(utenteId, settimanaDi(settimana))
  revalidatePath('/')
  redirect(`/spesa?${settimana === lunediDi() ? '' : 'settimana=prossima&'}fatta=1`)
}

function numero(v: unknown): number | null {
  const testo = String(v ?? '').trim().replace(',', '.')
  const n = Number(testo)

  return testo !== '' && Number.isFinite(n) && n > 0 && n < 10_000 ? n : null
}

export async function segnaPrezzo(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const alimentoId = Number(dati.get('alimento'))
  const alChilo = numero(dati.get('alChilo'))

  if (Number.isInteger(alimentoId) && alimentoId > 0 && alChilo !== null) {
    await ricordaPrezzo(utenteId, alimentoId, alChilo)
  }

  revalidatePath('/spesa')
}

export async function salvaTetto(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const tetto = numero(dati.get('tetto'))

  await db()
    .update(profilo)
    .set({ tettoSpesa: tetto === null ? null : tetto.toFixed(2) })
    .where(eq(profilo.utenteId, utenteId))
  revalidatePath('/spesa')
}
