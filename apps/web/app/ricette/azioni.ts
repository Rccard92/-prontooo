'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { normalizzaUna } from '@/lib/ricette/archivio'
import { importaDaUrl } from '@/lib/ricette/importa'
import { cancellaMia, correggi, eRuolo, ingredientiDi, laVede, righeDi, scriviRicetta } from '@/lib/ricette/mie'

/**
 * Legge gli ingredienti subito, mentre chi l'ha portata dentro aspetta.
 *
 * Se non riesce non e' un errore da mostrare come tale: la ricetta c'e', e la
 * pagina dice che e' ancora da leggere, col pulsante per riprovare.
 */
async function leggiSubito(id: number): Promise<boolean> {
  try {
    await normalizzaUna(id)

    return true
  } catch (errore) {
    console.error('lettura immediata fallita:', id, errore)

    return false
  }
}

function idDa(dati: FormData): number {
  const id = Number(dati.get('ricetta'))

  return Number.isInteger(id) && id > 0 ? id : 0
}

export async function portaDentro(dati: FormData) {
  await utenteObbligatorio()

  const indirizzo = String(dati.get('url') ?? '').trim()
  const male = (motivo: string) =>
    redirect(`/importa?errore=${encodeURIComponent(motivo)}&url=${encodeURIComponent(indirizzo)}`)

  if (!indirizzo) return male('Incolla il link della ricetta.')

  const esito = await importaDaUrl(indirizzo, true)

  if (!esito.ok) return male(esito.motivo)

  // `importaDaUrl` torna subito quelle gia' lette: li' non c'e' da rileggere.
  const righe = await ingredientiDi(esito.id)

  if (righe.every((r) => r.alimentoId === null)) await leggiSubito(esito.id)

  revalidatePath('/ricette')
  redirect(`/ricette/${esito.id}`)
}

export async function scriviLaMia(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const titolo = String(dati.get('titolo') ?? '').trim().slice(0, 140)
  const ingredienti = righeDi(String(dati.get('ingredienti') ?? ''))
  const passaggi = righeDi(String(dati.get('passaggi') ?? ''))
  const ruolo = dati.get('ruolo')
  const porzioni = Math.round(Number(dati.get('porzioni')))
  const minuti = Math.round(Number(dati.get('minuti')))

  if (!titolo || ingredienti.length === 0) redirect('/ricette/nuova?errore=1')

  const id = await scriviRicetta(utenteId, {
    titolo,
    ruolo: eRuolo(ruolo) ? ruolo : 'piatto_unico',
    porzioni: porzioni >= 1 && porzioni <= 20 ? porzioni : 2,
    minuti: minuti >= 1 && minuti <= 1440 ? minuti : null,
    ingredienti,
    passaggi,
  })

  await leggiSubito(id)
  revalidatePath('/ricette')
  redirect(`/ricette/${id}`)
}

export async function rileggi(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = idDa(dati)

  if (!id || !(await laVede(utenteId, id))) return

  // Una gia' letta non si rilegge: costerebbe di nuovo per lo stesso risultato.
  const righe = await ingredientiDi(id)
  const fatta = righe.some((r) => r.alimentoId !== null) || (await leggiSubito(id))

  revalidatePath(`/ricette/${id}`)
  redirect(`/ricette/${id}${fatta ? '' : '?letta=no'}`)
}

export async function correggiRicetta(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = idDa(dati)

  if (!id || !(await laVede(utenteId, id))) return

  const righe = (await ingredientiDi(id)).map((r) => {
    const grammi = Number(String(dati.get(`grammi-${r.id}`) ?? '').replace(',', '.'))

    return {
      id: r.id,
      alimento: String(dati.get(`alimento-${r.id}`) ?? ''),
      grammi: Number.isFinite(grammi) && grammi > 0 && grammi < 20_000 ? grammi : null,
    }
  })

  await correggi(utenteId, id, righe)
  revalidatePath(`/ricette/${id}`)
  redirect(`/ricette/${id}`)
}

export async function cancellaRicetta(dati: FormData) {
  const utenteId = await utenteObbligatorio()

  await cancellaMia(utenteId, idDa(dati))
  revalidatePath('/ricette')
  redirect('/ricette?solo=casa')
}
