'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { oggi } from '@/lib/giornata/componi'
import { registraPeso, togliMisura } from '@/lib/peso/archivio'

/** Segna un peso. Uno al giorno: il secondo sostituisce il primo. */
export async function segnaPeso(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const kg = Number(String(dati.get('kg') ?? '').replace(',', '.'))
  const data = String(dati.get('data') ?? '').trim() || oggi()

  // Una data nel futuro resterebbe "l'ultimo peso" finche' non ci si arriva.
  const dataBuona = /^\d{4}-\d{2}-\d{2}$/.test(data) && !Number.isNaN(Date.parse(data)) && data <= oggi()

  if (!Number.isFinite(kg) || kg < 30 || kg > 300 || !dataBuona) redirect('/storico?errore=peso#peso')

  await registraPeso(utenteId, kg, data)
  revalidatePath('/storico')
  revalidatePath('/profilo')
  redirect('/storico?segnato=1#peso')
}

export async function togliPeso(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = Number(dati.get('peso'))

  if (!Number.isInteger(id)) return

  await togliMisura(utenteId, id)
  revalidatePath('/storico')
  revalidatePath('/profilo')
}
