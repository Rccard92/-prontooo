'use client'

import { useRef, useState } from 'react'

import type { EsitoFoto } from '@/lib/foto/leggi'
import type { TipoFoto } from '@/lib/foto/modello'

import { Icona, type NomeIcona } from '../../componenti/icone'
import { leggiUnaFoto } from '../azioni'

/** Il lato lungo oltre cui i dettagli non servono piu' a leggere. */
const LATO = 1568

/**
 * Rimpicciolisce la foto **sul telefono**.
 *
 * Una foto da 12 megapixel pesa cinque mega: sulla rete del supermercato sono
 * venti secondi, e chi legge la rimpicciolirebbe comunque.
 */
async function rimpicciolisci(file: File): Promise<Blob> {
  const originale = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scala = Math.min(1, LATO / Math.max(originale.width, originale.height))
  const tela = document.createElement('canvas')

  tela.width = Math.round(originale.width * scala)
  tela.height = Math.round(originale.height * scala)
  tela.getContext('2d')!.drawImage(originale, 0, 0, tela.width, tela.height)
  originale.close()

  return new Promise((ok, no) =>
    tela.toBlob((b) => (b ? ok(b) : no(new Error('foto vuota'))), 'image/jpeg', 0.85),
  )
}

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
