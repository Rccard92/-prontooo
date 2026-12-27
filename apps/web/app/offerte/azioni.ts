'use server'

import { randomUUID } from 'node:crypto'

import { and, eq, gte, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { after } from 'next/server'

import { db, lettureFoto, offerte, volantini } from '@prontooo/db'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { statoChiave } from '@/lib/chiave'
import { eData } from '@/lib/giornata/settimana'
import { importaPagine, importaVolantino } from '@/lib/offerte/archivio'
import { insegnaDi } from '@/lib/offerte/insegne'
import type { Pagina } from '@/lib/offerte/leggi-pagine'

const TIPI = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']

/** Quanti volantini a mano al giorno, a testa: ognuno costa circa un euro. */
const A_MANO_AL_GIORNO = 3
const MASSIMO = 18 * 1024 * 1024

function errore(motivo: string): never {
  redirect(`/offerte?errore=${encodeURIComponent(motivo)}`)
}

/**
 * Un volantino caricato a mano: un PDF, o le foto delle pagine.
 *
 * Con la chiave le pagine si guardano, e guardarne trenta dura minuti: si
 * risponde subito e si legge dopo. Senza, dal PDF si cava il testo che c'e'.
 */
export async function caricaVolantino(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const file = dati.getAll('volantino').filter((f): f is File => f instanceof File && f.size > 0)
  const insegna = insegnaDi(String(dati.get('insegna') ?? ''))?.nome
  const fine = dati.get('validoAl')
  const validoAl = eData(fine) ? fine : null

  if (file.length === 0 || !insegna) errore('Scegli il PDF o le foto del volantino.')
  if (file.reduce((t, f) => t + f.size, 0) > MASSIMO) errore('Pesa troppo: al massimo 18 MB.')
  if (file.some((f) => !TIPI.includes(f.type))) errore('Va bene un PDF, o foto JPG e PNG.')

  const pdf = file.find((f) => f.type === 'application/pdf')
  const meta = { insegna, puntoVendita: null, validoDal: null, validoAl, nomeFile: file[0]!.name }

  if ((await statoChiave()) !== 'buona') {
    if (!pdf) errore('La lettura delle foto adesso è ferma. Prova col PDF.')

    const esito = await importaVolantino(await pdf.arrayBuffer(), meta)

    if (esito.quante === 0) errore('Dentro questo PDF non c’è testo: non sono riuscito a leggerlo.')

    revalidatePath('/spesa')
    redirect(`/offerte?caricato=${esito.quante}`)
  }

  const [oggiGia] = await db()
    .select({ quanti: sql<number>`count(*)::int` })
    .from(lettureFoto)
    .where(
      and(
        eq(lettureFoto.utenteId, utenteId),
        eq(lettureFoto.tipo, 'volantino'),
        gte(lettureFoto.lettaIl, sql`now() - interval '1 day'`),
      ),
    )

  if ((oggiGia?.quanti ?? 0) >= A_MANO_AL_GIORNO) {
    errore(`Per oggi basta: ${A_MANO_AL_GIORNO} volantini in un giorno.`)
  }

  await db().insert(lettureFoto).values({ utenteId, tipo: 'volantino' })

  const pagine = await Promise.all(
    (pdf ? [pdf] : file).map(async (f) => ({
      dati: Buffer.from(await f.arrayBuffer()).toString('base64'),
      tipo: f.type as Pagina['tipo'],
    })),
  )
  const chiave = `a-mano-${randomUUID()}`

  after(async () => {
    try {
      for (let i = 0; i < pagine.length; i += 4) {
        await importaPagine(pagine.slice(i, i + 4), { ...meta, fonte: null, chiave })
      }
    } catch (problema) {
      console.error('lettura del volantino caricato a mano fallita:', problema)
    }
  })

  redirect('/offerte?caricato=dopo')
}

/** "Sì, è proprio quello": da qui in poi l'offerta è certa. */
export async function confermaAggancio(dati: FormData) {
  await utenteObbligatorio()
  const id = Number(dati.get('offerta'))

  if (!Number.isInteger(id)) return

  await db().update(offerte).set({ confermato: true }).where(eq(offerte.id, id))

  revalidatePath('/offerte')
  revalidatePath('/spesa')
}

/** "No, non c'entra": l'aggancio si toglie e l'offerta resta senza alimento. */
export async function scollegaOfferta(dati: FormData) {
  await utenteObbligatorio()
  const id = Number(dati.get('offerta'))

  if (!Number.isInteger(id)) return

  await db()
    .update(offerte)
    .set({ alimentoId: null, confidenza: '0', confermato: false })
    .where(eq(offerte.id, id))

  revalidatePath('/offerte')
  revalidatePath('/spesa')
}

export async function cancellaVolantino(dati: FormData) {
  await utenteObbligatorio()
  const id = Number(dati.get('volantino'))

  if (!Number.isInteger(id)) return

  await db().delete(volantini).where(eq(volantini.id, id))

  revalidatePath('/offerte')
  revalidatePath('/spesa')
}
