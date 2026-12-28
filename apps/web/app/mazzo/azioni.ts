'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { nonPiace, piace } from '@/lib/gusti/archivio'
import {
  type Carta,
  PREFISSO_CATALOGO,
  decidi,
  dimentica,
  prossimeCarte,
} from '@/lib/mazzo/archivio'
import { type Etichettatura, FASCE_MAZZO, PORTATE, ePastoGrande, eTipoMazzo } from '@/lib/mazzo/etichette'
import { STAGIONI_ANNO } from '@/lib/mazzo/stagioni'
import { laVede } from '@/lib/ricette/mie'

/** Quante carte si chiedono per volta: abbastanza da non far mai aspettare. */
const PER_VOLTA = 12

function chiavi(valore: unknown): string[] {
  if (!Array.isArray(valore)) return []

  return valore.filter((v): v is string => typeof v === 'string' && v.length < 120).slice(0, 200)
}

export async function altreCarte(tipo: string, inViaggio: unknown, pasto?: unknown): Promise<Carta[]> {
  const utenteId = await utenteObbligatorio()

  if (!eTipoMazzo(tipo)) return []

  return prossimeCarte(
    utenteId,
    tipo,
    chiavi(inViaggio),
    PER_VOLTA,
    tipo === 'piatti' && ePastoGrande(pasto) ? pasto : null,
  )
}

/** La risposta a "ti piace?" mentre si sfoglia. Torna quanti pasti sono cambiati. */
export async function rispondi(nome: unknown, siNo: unknown): Promise<number | null> {
  const utenteId = await utenteObbligatorio()

  if (typeof nome !== 'string' || nome.length > 120 || typeof siNo !== 'boolean') return null

  if (siNo) return (await piace(utenteId, nome)) ? 0 : null

  const cambiati = await nonPiace(utenteId, nome)

  revalidatePath('/')
  revalidatePath('/spesa')

  return cambiati
}

export async function salvaCarta(
  tipo: string,
  chiave: unknown,
  voluta: unknown,
  etichette: unknown,
): Promise<boolean> {
  const utenteId = await utenteObbligatorio()

  if (!eTipoMazzo(tipo) || typeof chiave !== 'string' || typeof voluta !== 'boolean') return false

  const e = (etichette ?? {}) as Partial<Etichettatura>

  return decidi(utenteId, tipo, {
    chiave,
    voluta,
    etichette: {
      fasce: Array.isArray(e.fasce) ? e.fasce : [],
      portata: typeof e.portata === 'string' ? e.portata : null,
      lavoro: e.lavoro === true,
      stagioni: Array.isArray(e.stagioni) ? e.stagioni : [],
    },
  })
}

export async function annullaCarta(chiave: unknown): Promise<void> {
  const utenteId = await utenteObbligatorio()

  if (typeof chiave !== 'string') return

  await dimentica(utenteId, chiave)
}

/** Dalla pagina delle scelte: toglie una carta, che torna nel mazzo. */
export async function togliScelta(dati: FormData): Promise<void> {
  const utenteId = await utenteObbligatorio()
  const chiave = dati.get('chiave')

  if (typeof chiave !== 'string') return

  await dimentica(utenteId, chiave)
  revalidatePath('/mazzo')
}

/** Dalla scheda di una ricetta: la tieni nei pasti che dici tu. */
export async function tieniDallaScheda(dati: FormData): Promise<void> {
  const utenteId = await utenteObbligatorio()
  const id = Number(dati.get('ricetta'))

  if (!Number.isInteger(id) || id <= 0 || !(await laVede(utenteId, id))) return

  const fasce = FASCE_MAZZO.filter((f) => dati.get(`fascia-${f}`) === 'si')

  if (fasce.length === 0) redirect(`/ricette/${id}?manca=1`)

  await decidi(
    utenteId,
    'piatti',
    {
      chiave: `${PREFISSO_CATALOGO}${id}`,
      voluta: true,
      etichette: {
        fasce,
        portata: PORTATE.find((p) => p === dati.get('portata')) ?? null,
        lavoro: dati.get('lavoro') === 'si',
        stagioni: STAGIONI_ANNO.filter((s) => dati.get(`stagione-${s}`) === 'si'),
      },
    },
    true,
  )
  revalidatePath('/mazzo')
  redirect(`/ricette/${id}?tenuta=1`)
}

export async function scartaDallaScheda(dati: FormData): Promise<void> {
  const utenteId = await utenteObbligatorio()
  const id = Number(dati.get('ricetta'))

  if (!Number.isInteger(id) || id <= 0) return

  await decidi(utenteId, 'piatti', {
    chiave: `${PREFISSO_CATALOGO}${id}`,
    voluta: false,
    etichette: { fasce: [], portata: null, lavoro: false, stagioni: [] },
  })
  revalidatePath('/mazzo')
  redirect(`/ricette/${id}`)
}
