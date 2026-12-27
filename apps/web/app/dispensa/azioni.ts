'use server'

import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

import { alimenti, db } from '@prontooo/db'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import {
  aggiungi,
  alimentiPerNome,
  cancella,
  chiudi,
  modifica,
  riapri,
} from '@/lib/dispensa/archivio'
import { eLuogo, eTipoScadenza, eUnita } from '@/lib/dispensa/modello'
import { type EsitoCodice, cercaCodice, codiceNoto, imparaCodice } from '@/lib/dispensa/prodotti'
import { type EsitoFoto, leggiFoto } from '@/lib/foto/leggi'
import { PESO_MASSIMO, eTipoFoto } from '@/lib/foto/modello'
import { eData, sposta } from '@/lib/giornata/settimana'
import { oggi } from '@/lib/giornata/componi'
import { aggiungiVociLibere } from '@/lib/spesa/libere'

function aggiorna() {
  revalidatePath('/dispensa')
  revalidatePath('/dispensa/cucina')
  revalidatePath('/spesa')
}

function idDa(dati: FormData): number | null {
  const id = Number(dati.get('id'))

  return Number.isInteger(id) && id > 0 ? id : null
}

/** Un numero scritto da una persona italiana: la virgola vale. */
function numero(v: unknown): number | null {
  const testo = String(v ?? '').trim().replace(',', '.')

  if (testo === '') return null

  const n = Number(testo)

  return Number.isFinite(n) && n >= 0 && n < 100_000 ? n : null
}

export async function leggiCodice(codice: string): Promise<EsitoCodice> {
  await utenteObbligatorio()

  return cercaCodice(String(codice).trim())
}

export type EsitoAggiunta = { ok: true; nome: string } | { ok: false; motivo: string }

export async function aggiungiScorta(dati: FormData): Promise<EsitoAggiunta> {
  const utenteId = await utenteObbligatorio()

  const luogo = dati.get('luogo')
  const unita = dati.get('unita')
  const tipoScadenza = dati.get('tipoScadenza')
  const quantita = numero(dati.get('quantita'))
  const scadenza = String(dati.get('scadenza') ?? '')
  const codice = String(dati.get('codice') ?? '').trim() || null
  const alimento = Number(dati.get('alimento'))

  if (!eLuogo(luogo) || !eUnita(unita) || !eTipoScadenza(tipoScadenza)) {
    return { ok: false, motivo: 'Manca dove la metti.' }
  }
  if (quantita === null || quantita === 0) return { ok: false, motivo: 'Scrivi quanta ne hai.' }
  if (scadenza !== '' && !eData(scadenza)) return { ok: false, motivo: 'Questa data non esiste.' }

  let alimentoId: number | null = null
  let nome = String(dati.get('nome') ?? '').trim().slice(0, 120)

  if (Number.isInteger(alimento) && alimento > 0) {
    const [riga] = await db().select().from(alimenti).where(eq(alimenti.id, alimento)).limit(1)

    if (riga) {
      alimentoId = riga.id
      // "zucchine" scritto di fretta diventa "Zucchine".
      if (!nome || nome.toLowerCase() === riga.nome.toLowerCase()) nome = riga.nome
    }
  }

  if (!nome) return { ok: false, motivo: 'Scrivi che cos’è.' }

  // Marca e foto non si prendono dal form: si rileggono dal codice, cosi' un
  // form scritto a mano non puo' infilare un indirizzo qualsiasi nella pagina.
  // Si guarda solo in casa: il catalogo l'ha gia' interrogato la ricerca, e
  // se non rispondeva allora non si fa aspettare di nuovo chi salva.
  const noto = codice === null ? null : await codiceNoto(codice)

  if (codice !== null && noto === null) {
    await imparaCodice({
      codice,
      nome,
      marca: null,
      quantita: unita === 'pz' ? null : quantita,
      unita: unita === 'pz' ? null : unita,
      immagineUrl: null,
      alimentoId,
    })
  }

  await aggiungi(utenteId, [
    {
      alimentoId,
      nome,
      marca: noto?.marca ?? null,
      immagineUrl: noto?.immagineUrl ?? null,
      codice,
      luogo,
      quantita,
      unita,
      scadenza: scadenza || null,
      tipoScadenza,
      prezzo: numero(dati.get('prezzo')),
    },
  ])

  aggiorna()

  return { ok: true, nome }
}

export async function finisci(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = idDa(dati)

  if (id !== null) await chiudi(utenteId, id, 'finito')
  aggiorna()
}

export async function butta(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = idDa(dati)

  if (id !== null) await chiudi(utenteId, id, 'buttato')
  aggiorna()
}

export async function rimettiInCasa(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = idDa(dati)

  if (id !== null) await riapri(utenteId, id)
  aggiorna()
}

export async function togliScorta(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = idDa(dati)

  if (id !== null) await cancella(utenteId, id)
  aggiorna()
}

export async function modificaScorta(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = idDa(dati)
  const luogo = dati.get('luogo')
  const unita = dati.get('unita')
  const tipoScadenza = dati.get('tipoScadenza')
  const quantita = numero(dati.get('quantita'))
  const scritta = String(dati.get('scadenza') ?? '')

  if (id === null || quantita === null || quantita === 0) return
  if (!eLuogo(luogo) || !eUnita(unita) || !eTipoScadenza(tipoScadenza)) return
  if (scritta !== '' && !eData(scritta)) return

  // Passare in freezer senza toccare la data vuol dire congelarla adesso: la
  // data di prima non vale piu'. Tre mesi e' una regola di qualita', non una
  // scadenza, quindi diventa un "preferibilmente".
  const congelata =
    luogo === 'freezer' &&
    dati.get('luogoPrima') !== 'freezer' &&
    scritta === String(dati.get('scadenzaPrima') ?? '')

  await modifica(utenteId, id, {
    luogo,
    unita,
    quantita,
    scadenza: congelata ? sposta(oggi(), 90) : scritta || null,
    tipoScadenza: congelata ? 'preferibile' : tipoScadenza,
  })
  aggiorna()
}

/** Mette in lista quello che manca per una ricetta. */
export async function mettiInLista(dati: FormData) {
  const utenteId = await utenteObbligatorio()

  await aggiungiVociLibere(utenteId, dati.getAll('nome').map(String))
  aggiorna()
}

export async function leggiUnaFoto(dati: FormData): Promise<EsitoFoto> {
  const utenteId = await utenteObbligatorio()
  const tipo = dati.get('tipo')
  const foto = dati.get('foto')

  if (!eTipoFoto(tipo) || !(foto instanceof File) || foto.type !== 'image/jpeg') {
    return { ok: false, motivo: 'Questa non è una foto.' }
  }
  if (foto.size === 0 || foto.size > PESO_MASSIMO) {
    return { ok: false, motivo: 'La foto è troppo pesante.' }
  }

  return leggiFoto(utenteId, tipo, {
    tipo: 'image/jpeg',
    dati: Buffer.from(await foto.arrayBuffer()).toString('base64'),
  })
}

/** Quello che hai confermato dalla foto. Ogni campo si ricontrolla qui. */
export async function mettiViaLette(righe: unknown): Promise<EsitoAggiunta> {
  const utenteId = await utenteObbligatorio()

  if (!Array.isArray(righe) || righe.length === 0) {
    return { ok: false, motivo: 'Non hai scelto niente.' }
  }

  const buone = (righe as Record<string, unknown>[]).slice(0, 80).flatMap((r) => {
    const nome = String(r?.nome ?? '').trim().slice(0, 120)
    const quantita = numero(r?.quantita)

    if (!nome || quantita === null || quantita === 0) return []
    if (!eLuogo(r.luogo) || !eUnita(r.unita)) return []

    return [
      {
        nome,
        alimento: String(r.alimento ?? '').trim(),
        luogo: r.luogo,
        unita: r.unita,
        quantita,
        prezzo: r.prezzo == null ? null : numero(r.prezzo),
      },
    ]
  })

  if (buone.length === 0) return { ok: false, motivo: 'Scrivi nome e quantità di quello che metti via.' }

  const noti = new Map(
    (await alimentiPerNome(buone.map((b) => b.alimento).filter(Boolean))).map((a) => [
      a.nome.toLowerCase(),
      a.id,
    ]),
  )

  await aggiungi(
    utenteId,
    buone.map(({ alimento, ...b }) => ({
      ...b,
      alimentoId: noti.get(alimento.toLowerCase()) ?? null,
      scadenza: null,
      tipoScadenza: 'entro' as const,
    })),
  )
  aggiorna()

  return { ok: true, nome: String(buone.length) }
}
