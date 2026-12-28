'use client'

import { useRef, useState } from 'react'

import type { EsitoFoto } from '@/lib/foto/leggi'
import type { TipoFoto } from '@/lib/foto/modello'

import { Icona, type NomeIcona } from '../../componenti/icone'
import { rimpicciolisci } from '../../componenti/rimpicciolisci'
import { leggiUnaFoto } from '../azioni'

export function Scatta({
  tipo,
  icona = 'foto',
  children,
  className,
  letta,
}: {
  tipo: TipoFoto
  icona?: NomeIcona
  children: string
  className: string
  letta: (esito: EsitoFoto) => void
}) {
  const campo = useRef<HTMLInputElement>(null)
  const [leggo, setLeggo] = useState(false)

  async function scelta(file: File | undefined) {
    if (!file) return

    setLeggo(true)

    try {
      const dati = new FormData()

      dati.set('tipo', tipo)
      dati.set('foto', await rimpicciolisci(file), 'foto.jpg')
      letta(await leggiUnaFoto(dati))
    } catch {
      letta({ ok: false, motivo: 'La foto non è partita: controlla la rete e riprova.' })
    } finally {
      setLeggo(false)
      if (campo.current) campo.current.value = ''
    }
  }

  return (
    <>
      <input
        ref={campo}
        type="file"
        accept="image/*"
        // Una data si inquadra al momento; uno scontrino puo' anche stare gia'
        // in galleria, quindi li' si lascia scegliere.
        {...(tipo === 'scadenza' ? { capture: 'environment' as const } : {})}
        className="sr-only"
        aria-label={children}
        onChange={(e) => void scelta(e.target.files?.[0])}
      />
      <button
        type="button"
        disabled={leggo}
        onClick={() => campo.current?.click()}
        aria-busy={leggo}
        className={className}
      >
        {leggo ? (
          <span className="foglia size-5 animate-spin bg-current" aria-hidden="true" />
        ) : (
          <Icona nome={icona} className={tipo === 'scadenza' ? 'size-5' : 'size-9'} />
        )}
        {leggo ? 'Leggo…' : children}
      </button>
    </>
  )
}
