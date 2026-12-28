'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { oggi, rifaiGiorni } from '@/lib/giornata/componi'
import { sposta } from '@/lib/giornata/settimana'
import { giorniPreparati } from '@/lib/giornata/preparati'

/**
 * I giorni gia' pronti, rifatti col profilo di adesso.
 *
 * Solo quelli che avevi: chi ha preparato fino a giovedi' non si ritrova una
 * settimana in piu'. Quello mangiato o tenuto fermo non si tocca, e oggi si
 * rifa' in ogni caso.
 */
export async function rifaiDaOggi() {
  const utenteId = await utenteObbligatorio()
  const pronti = await giorniPreparati(utenteId, oggi(), sposta(oggi(), 14))

  await rifaiGiorni(utenteId, [...new Set([oggi(), ...pronti])].sort())
  revalidatePath('/')
  revalidatePath('/spesa')
  redirect('/')
}
