'use client'

import { useState } from 'react'

import { Icona } from '../componenti/icone'

/**
 * Il codice invito, con un tasto per copiarlo.
 *
 * Mostrarlo qui non regala niente: per stare su questa pagina bisogna essere
 * entrati, e per entrare quel codice l'hai gia' usato. L'unico che non l'ha
 * mai digitato e' il primo iscritto, che e' il padrone di casa.
 *
 * Il tasto e' l'unica riga di JavaScript della pagina, e c'e' per una ragione
 * pratica: un codice lo devi passare a qualcuno, e selezionarlo a dito su un
 * telefono e' il modo piu' facile di sbagliarlo.
 */
export function CodiceInvito({ codice }: { codice: string }) {
  const [copiato, setCopiato] = useState(false)

  const copia = async () => {
    try {
      await navigator.clipboard.writeText(codice)
      setCopiato(true)
      setTimeout(() => setCopiato(false), 2000)
    } catch {
      // Niente appunti: il codice resta scritto li' e si seleziona a mano.
    }
  }

  return (
    <div className="flex items-center gap-2 rounded-[1.25rem] bg-lime-tenue p-2 pl-4">
      <code className="cifre min-w-0 flex-1 font-testo text-xl font-extrabold tracking-[0.12em] break-all">
        {codice}
      </code>
      <button
        type="button"
        onClick={copia}
        aria-label={copiato ? 'Copiato' : 'Copia il codice'}
        className="bottone min-h-12 shrink-0 px-4"
      >
        <Icona nome={copiato ? 'spunta' : 'copia'} />
        {copiato ? 'Copiato' : 'Copia'}
      </button>
    </div>
  )
}
