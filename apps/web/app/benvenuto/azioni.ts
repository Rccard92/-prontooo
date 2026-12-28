'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { db, profilo } from '@prontooo/db'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { type Passo, prossimo } from '@/lib/benvenuto/passi'
import { leggiAbitudini } from '@/lib/giornata/abitudini'
import { oggi, preparaGiorni } from '@/lib/giornata/componi'
import { settimanaDi, sposta } from '@/lib/giornata/settimana'
import { leggiStrumenti } from '@/lib/cucina/strumenti'
import { leggiCosaTogliere } from '@/lib/nutrizione/attenuazioni'
import { erroreLink, leggiSupermercati } from '@/lib/offerte/insegne'
import { eSottopeso } from '@/lib/nutrizione/bmi'
import { registraPeso } from '@/lib/peso/archivio'
import { leggiProfilo } from '@/lib/profilo/leggi'
import { FASCE } from '@/lib/ricette/fasce'
import { CONDIZIONI, chiaveRegola } from '@/lib/nutrizione/condizioni'
import { stimati } from '@/lib/gusti/noti'
import { leggiDaEvitare } from '@/lib/nutrizione/gusti'
import { ATTIVITA, OBIETTIVI, SESSI } from '@/lib/nutrizione/fabbisogno'

function decimale(dati: FormData, campo: string): number | null {
  const grezzo = String(dati.get(campo) ?? '').replace(',', '.').trim()
  const n = Number(grezzo)

  return grezzo.length > 0 && Number.isFinite(n) ? n : null
}

function fraQuelli<T extends string>(valore: string, ammessi: readonly T[]): T | null {
  return (ammessi as readonly string[]).includes(valore) ? (valore as T) : null
}

/**
 * Salva un passo e manda al successivo.
 *
 * Ogni passo scrive subito, invece di tenere tutto in memoria fino alla fine:
 * se chiudi il telefono a meta' non ricominci da capo, e il passo dopo puo'
 * leggere quello che hai appena scelto - che e' il motivo per cui chi toglie
 * il pesce non se lo ritrova fra gli ingredienti da spuntare.
 */
async function scrivi(valori: Record<string, unknown>, passo: Passo, errore?: string) {
  const utenteId = await utenteObbligatorio()

  await db()
    .insert(profilo)
    .values({ id: utenteId, utenteId, ...valori, aggiornatoIl: new Date() })
    .onConflictDoUpdate({
      target: profilo.id,
      set: { ...valori, aggiornatoIl: new Date() },
    })

  revalidatePath('/benvenuto', 'layout')
  revalidatePath('/profilo')

  // Con un errore si resta qui, ma quello che andava bene e' gia' salvato: il
  // modulo non si svuota per colpa di un campo.
  if (errore) redirect(`/benvenuto/${passo}?errore=${encodeURIComponent(errore)}`)

  const dopo = prossimo(passo)

  redirect(dopo ? `/benvenuto/${dopo}` : '/')
}

export async function salvaCorpo(dati: FormData) {
  const eta = decimale(dati, 'eta')
  const altezza = decimale(dati, 'altezza')
  const pesoKg = decimale(dati, 'peso')
  const sesso = fraQuelli(String(dati.get('sesso') ?? ''), SESSI)

  if (eta === null || altezza === null || pesoKg === null || sesso === null) {
    redirect('/benvenuto/corpo?errore=' + encodeURIComponent('Servono tutti e quattro.'))
  }

  if (eta < 14 || eta > 100 || altezza < 120 || altezza > 230 || pesoKg < 30 || pesoKg > 300) {
    redirect('/benvenuto/corpo?errore=' + encodeURIComponent('Qualcuno di questi numeri non torna.'))
  }

  // Il primo peso e' il punto di partenza: si segna subito anche fra le misure.
  // Chi torna indietro senza cambiarlo non sta dicendo di essersi ripesato.
  const utenteId = await utenteObbligatorio()

  if (Number((await leggiProfilo(utenteId))?.pesoKg ?? 0) !== Number(pesoKg.toFixed(2))) {
    await registraPeso(utenteId, pesoKg)
  }

  await scrivi(
    { sesso, eta: Math.round(eta), altezza: Math.round(altezza), pesoKg: pesoKg.toFixed(2) },
    'corpo',
  )
}

export async function salvaMovimento(dati: FormData) {
  const attivita = fraQuelli(String(dati.get('attivita') ?? ''), ATTIVITA)
  const obiettivo = fraQuelli(String(dati.get('obiettivo') ?? ''), OBIETTIVI)

  if (!attivita || !obiettivo) {
    redirect('/benvenuto/movimento?errore=' + encodeURIComponent('Scegli tutt e due.'))
  }

  if (obiettivo === 'dimagrire' && eSottopeso(await leggiProfilo(await utenteObbligatorio()))) {
    redirect(
      '/benvenuto/movimento?errore=' +
        encodeURIComponent('Per la tua altezza sei già sotto il peso normale: «Perdere peso» non te lo posso mettere.'),
    )
  }

  await scrivi({ attivita, obiettivo }, 'movimento')
}

export async function salvaEsclusioni(dati: FormData) {
  // Due forme nello stesso passo: una casella per quasi tutte le etichette,
  // tre risposte per glutine e lattosio, che una via di mezzo ce l'hanno.
  const scelte = leggiCosaTogliere((campo) => {
    const valore = dati.get(campo)

    return typeof valore === 'string' ? valore : null
  })

  await scrivi(scelte, 'togliere')
}

export async function salvaNonMiPiace(dati: FormData) {
  await scrivi({ daEvitare: leggiDaEvitare(dati, [...(await stimati())]) }, 'gusti')
}

export async function salvaCondizioni(dati: FormData) {
  const condizioni = CONDIZIONI.map((c) => c.id).filter((id) => dati.get(`condizione-${id}`) === 'si')

  const regoleSpente = CONDIZIONI.filter((c) => condizioni.includes(c.id)).flatMap((c) =>
    c.regole
      .filter((r) => dati.get(`regola-${chiaveRegola(c.id, r.id)}`) !== 'si')
      .map((r) => chiaveRegola(c.id, r.id)),
  )

  await scrivi({ condizioni, regoleSpente }, 'salute')
}

export async function salvaCucina(dati: FormData) {
  await scrivi({ strumenti: leggiStrumenti((campo) => dati.get(campo)) }, 'cucina')
}

export async function salvaPasti(dati: FormData) {
  const fasce = FASCE.filter((f) => dati.get(`fascia-${f}`) === 'si')

  if (fasce.length === 0) {
    redirect('/benvenuto/pasti?errore=' + encodeURIComponent('Scegli almeno un pasto.'))
  }

  const fra = (campo: string, min: number, max: number, se: number) => {
    const n = decimale(dati, campo)

    return n === null ? se : Math.min(max, Math.max(min, Math.round(n)))
  }

  await scrivi(
    {
      fasceAttive: [...fasce],
      giorniFuoriPranzo: [0, 1, 2, 3, 4, 5, 6].filter((i) => dati.get(`fuori-${i}`) === 'si'),
      abitudini: leggiAbitudini((campo) => dati.get(campo)),
      persone: fra('persone', 1, 8, 1),
      minutiMassimi: { pranzo: fra('minuti-pranzo', 5, 240, 45), cena: fra('minuti-cena', 5, 240, 40) },
    },
    'pasti',
  )
}

export async function salvaSpesa(dati: FormData) {
  const { scelti, linkSbagliati } = leggiSupermercati((campo) => {
    const valore = dati.get(campo)

    return typeof valore === 'string' ? valore : null
  })

  await scrivi(
    { supermercati: scelti },
    'spesa',
    linkSbagliati.length > 0 ? erroreLink(linkSbagliati) : undefined,
  )
}

/**
 * L'ultimo tocco del benvenuto: i giorni che restano, pronti.
 *
 * Da giovedi' in poi anche la settimana dopo: chi comincia di domenica con un
 * giorno solo davanti non vedrebbe ne' il piano ne' la spesa.
 */
export async function preparaPrimaSettimana() {
  const utenteId = await utenteObbligatorio()
  const questa = settimanaDi(oggi())
  const restano = questa.filter((d) => d >= oggi())

  await preparaGiorni(
    utenteId,
    restano.length >= 4 ? restano : [...restano, ...settimanaDi(sposta(oggi(), 7))],
  )
  revalidatePath('/')
  revalidatePath('/spesa')
  redirect('/')
}
