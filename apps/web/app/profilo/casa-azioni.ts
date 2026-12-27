'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { creaCasa, entraInCasa, esciDiCasa } from '@/lib/casa/archivio'

function aggiorna() {
  revalidatePath('/profilo')
  revalidatePath('/dispensa')
  revalidatePath('/spesa')
}

export async function apriCasa(dati: FormData) {
  await creaCasa(await utenteObbligatorio(), String(dati.get('nome') ?? ''))
  aggiorna()
  redirect('/profilo#casa')
}

export async function entra(dati: FormData) {
  const dentro = await entraInCasa(await utenteObbligatorio(), String(dati.get('codice') ?? ''))

  aggiorna()
  redirect(dentro ? '/profilo#casa' : '/profilo?casa=1#casa')
}

export async function esci() {
  await esciDiCasa(await utenteObbligatorio())
  aggiorna()
  redirect('/profilo#casa')
}
