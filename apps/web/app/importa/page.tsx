import Link from 'next/link'

import { utenteConProfilo } from '@/lib/accesso/sessione'
import { trovaIndirizzo } from '@/lib/ricette/importa'

import { Invia } from '../componenti/invia'
import { Navigazione } from '../componenti/navigazione'
import { portaDentro } from '../ricette/azioni'

export const dynamic = 'force-dynamic'

export default async function Importa({
  searchParams,
}: {
  searchParams: Promise<{ errore?: string; url?: string; testo?: string; titolo?: string }>
}) {
  await utenteConProfilo()

  const { errore, ...arrivato } = await searchParams
  const testi = [arrivato.url, arrivato.testo, arrivato.titolo].filter(
    (t): t is string => typeof t === 'string',
  )
  // Chi condivide da un'altra app a volte mette il link nel testo. Si riempie
  // solo il campo: l'import parte col tocco, mai da un indirizzo aperto.
  const pronto = trovaIndirizzo(...testi)

  return (
    <div className="min-h-dvh bg-fondo">
      <main className="mx-auto w-full max-w-2xl px-4 pt-8 pb-28 sm:px-6 sm:pt-12">
        <div className="scheda p-6 sm:p-10">
          <h1 className="font-marchio text-3xl leading-tight text-inchiostro sm:text-4xl">
            Incolla una ricetta
          </h1>
          <p className="mt-3 text-base text-fumo">
            Il link deve puntare alla ricetta, non alla categoria. Dal telefono puoi anche usare
            Condividi dal sito e scegliere èProntooo.
          </p>

          <form action={portaDentro} className="mt-8">
            <label htmlFor="url" className="block text-sm font-semibold text-inchiostro">
              Indirizzo della ricetta
            </label>
            <input
              id="url"
              name="url"
              type="url"
              required
              defaultValue={pronto || undefined}
              autoComplete="off"
              placeholder="https://www.giallozafferano.it/ricette/..."
              className="rounded-controllo mt-2 w-full border border-bordo bg-fondo px-4 py-3 text-base text-inchiostro outline-none placeholder:text-fumo/60 focus:border-basilico"
            />
            <div className="mt-6">
              <Invia attesa="La leggo…">Porta dentro la ricetta</Invia>
            </div>
          </form>

          {errore ? (
            <p className="rounded-controllo bg-pomodoro-tenue mt-6 px-4 py-3 text-sm text-pomodoro">
              {errore}
            </p>
          ) : null}

          <p className="mt-6 text-sm text-fumo">
            Non sta su nessun sito?{' '}
            <Link href="/ricette/nuova" className="font-semibold text-basilico-scuro underline underline-offset-4">
              Scrivila tu
            </Link>
            .
          </p>
        </div>
      </main>
      <Navigazione attiva="ricette" />
    </div>
  )
}
