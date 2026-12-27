'use client'

import { Icona } from '../componenti/icone'

/** Il pulsante che apre la stampa. Da lì il telefono salva in PDF. */
export function Stampa() {
  return (
    <button type="button" onClick={() => window.print()} className="bottone w-full">
      <Icona nome="stampa" />
      Stampa o salva in PDF
    </button>
  )
}
