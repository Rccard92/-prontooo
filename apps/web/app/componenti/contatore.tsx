'use client'

import { useState } from 'react'

import { Icona } from './icone'

/**
 * Un numero che si alza e si abbassa col dito.
 *
 * Resta un campo vero, col suo `name`: chi vuole ci scrive dentro, e il form
 * lo manda come qualsiasi altro.
 */
export function Contatore({
  nome,
  id = nome,
  etichetta,
  valore,
  min = 0,
  max = 99,
  passo = 1,
  unita,
  className = '',
}: {
  nome: string
  /** Serve solo se nella pagina lo stesso nome torna piu' volte. */
  id?: string
  etichetta: string
  valore: number
  min?: number
  max?: number
  passo?: number
  unita?: string
  className?: string
}) {
  const [testo, setTesto] = useState(String(valore))
  const numero = Number(testo.replace(',', '.'))
  const ora = Number.isFinite(numero) && testo !== '' ? numero : min
  const cambia = (di: number) => setTesto(String(Math.min(max, Math.max(min, ora + di))))
  const tasto =
    'flex size-11 shrink-0 items-center justify-center rounded-full bg-basilico-tenue text-basilico-scuro transition-transform active:scale-90 disabled:opacity-40'

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <button type="button" className={tasto} disabled={ora <= min} onClick={() => cambia(-passo)} aria-label={`Meno: ${etichetta}`}>
        <Icona nome="meno" strokeWidth={2.6} />
      </button>
      <span className="flex min-w-14 items-baseline justify-center gap-1 px-1">
        <input
          type="number"
          name={nome}
          id={id}
          inputMode="numeric"
          min={min}
          max={max}
          aria-label={etichetta}
          value={testo}
          onChange={(e) => setTesto(e.target.value)}
          style={{ width: `${Math.max(1, testo.length) + 0.4}ch` }}
          className="cifre bg-transparent text-center font-marchio text-xl font-bold text-inchiostro outline-none"
        />
        {unita ? <span className="text-sm text-fumo">{unita}</span> : null}
      </span>
      <button type="button" className={tasto} disabled={ora >= max} onClick={() => cambia(passo)} aria-label={`Più: ${etichetta}`}>
        <Icona nome="piu" strokeWidth={2.6} />
      </button>
    </div>
  )
}
