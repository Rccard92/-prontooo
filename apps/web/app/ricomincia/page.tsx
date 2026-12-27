import { revalidatePath } from 'next/cache'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { ricomincia } from '@/lib/accesso/ricomincia'
import { utenteCorrente, utenteObbligatorio } from '@/lib/accesso/sessione'

import { Navigazione } from '../componenti/navigazione'

export const dynamic = 'force-dynamic'

async function cancellaTutto(dati: FormData) {
  'use server'

  const utenteId = await utenteObbligatorio()

  if (dati.get('sicuro') !== 'si') redirect('/ricomincia?manca=1')

  await ricomincia(utenteId)
  revalidatePath('/', 'layout')
  redirect('/benvenuto/corpo')
}

export default async function Ricomincia({
  searchParams,
}: {
  searchParams: Promise<{ manca?: string }>
}) {
  const utente = await utenteCorrente()

  if (!utente) redirect('/entra')

  const manca = (await searchParams).manca === '1'

  return (
    <div className="min-h-dvh bg-fondo">
      <main className="mx-auto w-full max-w-xl px-4 pt-8 pb-28 sm:px-6">
        <h1 className="font-marchio text-3xl text-inchiostro">Ricomincia da zero</h1>
        <p className="mt-2 text-base text-fumo">
          Cancella quello che c&rsquo;è nel pannello di {utente.nome} e ti riporta alla prima
          schermata, come se ti fossi appena iscritto.
        </p>

        <section className="scheda mt-6 p-5">
          <h2 className="text-base font-bold text-inchiostro">Sparisce</h2>
          <p className="mt-1 text-base text-inchiostro">
            Il profilo, il peso, la salute, le ricette tenute e scartate, le giornate, la dispensa,
            la spesa, i prezzi, le ricette che hai scritto tu e i promemoria.
          </p>
          <h2 className="mt-4 text-base font-bold text-inchiostro">Resta</h2>
          <p className="mt-1 text-base text-inchiostro">
            Il tuo accesso con email e password, il catalogo delle ricette, i volantini e i pannelli
            degli altri. Se dividi la casa con qualcuno, la dispensa comune resta a loro.
          </p>

          <form action={cancellaTutto} className="mt-6 flex flex-col gap-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                name="sicuro"
                value="si"
                className="mt-0.5 size-5 shrink-0 accent-pomodoro"
              />
              <span className="text-base text-inchiostro">
                Ho capito: non si può tornare indietro.
              </span>
            </label>
            {manca ? (
              <p role="alert" className="text-sm font-semibold text-pomodoro">
                Spunta la casella per confermare.
              </p>
            ) : null}
            <button
              type="submit"
              className="w-full rounded-full bg-pomodoro px-5 py-3 font-semibold text-bianco"
            >
              Cancella tutto e ricomincia
            </button>
          </form>
        </section>

        <Link href="/profilo" className="mt-5 block text-center text-sm font-semibold text-fumo">
          Lascia tutto com&rsquo;è
        </Link>
      </main>
      <Navigazione attiva="profilo" />
    </div>
  )
}
