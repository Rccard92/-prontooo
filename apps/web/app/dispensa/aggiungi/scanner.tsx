'use client'

import { useEffect, useRef, useState } from 'react'

import { codiceValido } from '@/lib/dispensa/modello'

import { Avviso } from '../../componenti/ui'

/** Il lettore che Chrome su Android ha gia' dentro. TypeScript non lo conosce. */
type Lettore = { detect(sorgente: HTMLVideoElement): Promise<{ rawValue: string }[]> }
type CostruttoreLettore = new (opzioni: { formats: string[] }) => Lettore

function lettoreDelBrowser(): CostruttoreLettore | null {
  return (globalThis as { BarcodeDetector?: CostruttoreLettore }).BarcodeDetector ?? null
}

export function puoScansionare(): boolean {
  return lettoreDelBrowser() !== null && Boolean(navigator.mediaDevices?.getUserMedia)
}

export function Scanner({
  trovato,
  chiudi,
}: {
  trovato: (codice: string) => void
  chiudi: () => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const consegna = useRef(trovato)
  const [errore, setErrore] = useState<string | null>(null)

  useEffect(() => {
    consegna.current = trovato
  }, [trovato])

  useEffect(() => {
    let vivo = true
    let flusso: MediaStream | null = null
    let attesa: ReturnType<typeof setTimeout> | undefined

    async function parti() {
      const Costruttore = lettoreDelBrowser()

      if (!Costruttore) return

      try {
        flusso = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        })
      } catch {
        if (vivo) setErrore('Non posso usare la fotocamera. Dai il permesso o scrivi il codice.')

        return
      }

      // Chi chiude mentre il telefono chiede il permesso non deve restare con
      // la fotocamera accesa.
      if (!vivo || !video.current) {
        flusso.getTracks().forEach((t) => t.stop())

        return
      }

      video.current.srcObject = flusso
      await video.current.play().catch(() => undefined)

      const lettore = new Costruttore({ formats: ['ean_13', 'ean_8', 'upc_a'] })

      const guarda = async () => {
        if (!vivo || !video.current) return

        try {
          const letti = await lettore.detect(video.current)
          const buono = letti.map((l) => l.rawValue).find(codiceValido)

          if (buono && vivo) {
            navigator.vibrate?.(60)
            consegna.current(buono)

            return
          }
        } catch {
          // Un fotogramma non pronto: si riprova al prossimo.
        }

        attesa = setTimeout(guarda, 180)
      }

      void guarda()
    }

    void parti()

    return () => {
      vivo = false
      clearTimeout(attesa)
      flusso?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  return (
    <div className="bosco mt-5 overflow-hidden rounded-[2rem] shadow-sollevata">
      {errore ? (
        <Avviso tono="rosso" icona="foto" className="m-5">
          {errore}
        </Avviso>
      ) : (
        <div className="relative aspect-4/3">
          <video ref={video} muted playsInline className="size-full object-cover" />
          {/* Il mirino: quello che sta dentro si vede, il resto si scurisce. */}
          <div className="pointer-events-none absolute inset-x-8 top-1/2 h-28 -translate-y-1/2 rounded-[1.25rem] border-[3px] border-lime shadow-[0_0_0_999px_rgb(10_46_32/0.5)]" />
        </div>
      )}
      <div className="p-4">
        {errore ? null : (
          <p className="mb-3 text-center text-[0.9375rem] text-bianco/85">Metti il codice dentro il riquadro.</p>
        )}
        <button type="button" onClick={chiudi} className="bottone-chiaro w-full">
          Chiudi la fotocamera
        </button>
      </div>
    </div>
  )
}
