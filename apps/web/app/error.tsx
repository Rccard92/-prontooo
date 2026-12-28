'use client'

import { useEffect } from 'react'

import { ricaricaSeVecchia } from '@/lib/pagina-vecchia'

import { Vuoto } from './componenti/ui'

/** Qualcosa si e' rotto in una pagina: si dice, e si da' un modo di uscirne. */
export default function Errore({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    if (!ricaricaSeVecchia(error)) console.error(error)
  }, [error])

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-5 py-10">
      <Vuoto
        icona="attenzione"
        titolo="Qui si è rotto qualcosa"
        testo="Quello che avevi già salvato c’è ancora. Riprova: se succede di nuovo, il numero qui sotto dice dov’è il guasto."
      >
        <button type="button" onClick={() => retry()} className="bottone bottone-lime w-full">
          Riprova
        </button>
        {/* Non un Link: se si e' rotta l'app conviene ricaricarla intera. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="bottone-testo text-bianco">
          Torna a oggi
        </a>
      </Vuoto>
      {error.digest ? <p className="cifre mt-4 text-center text-sm text-fumo">Guasto {error.digest}</p> : null}
    </main>
  )
}
