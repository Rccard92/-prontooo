'use client'

import { useEffect, useRef, useState } from 'react'

import { Icona } from '../../componenti/icone'

/**
 * Gli aiuti che servono davvero mentre cucini: lo schermo acceso e un timer.
 *
 * Prima qui c'era un passo per schermata, con avanti e indietro. Sembrava
 * giusto e non lo era: per sapere cosa viene dopo dovevi toccare, e per
 * tornare su una cosa letta male dovevi tornare indietro - con le mani
 * sporche, che e' il momento in cui il telefono non lo vuoi toccare. Una
 * ricetta si legge tutta, come su un libro aperto sul tavolo.
 *
 * Questi due pero' restano, perche' non sono modi di leggere: sono attrezzi.
 * Lo schermo che non si spegne mentre aspetti la pentola, e i minuti che
 * scorrono senza aprire un'altra app.
 */
export function AiutiCucina() {
  const [timer, setTimer] = useState<number | null>(null)
  const [durata, setDurata] = useState(1)
  const chiusura = useRef<(() => void) | null>(null)

  // Lo schermo resta acceso finche' si sta su questa pagina. Non tutti i
  // telefoni lo permettono, e va bene: e' una comodita', non un requisito.
  useEffect(() => {
    let vivo = true

    const tieniAcceso = async () => {
      try {
        const schermo = (
          navigator as Navigator & {
            wakeLock?: { request: (tipo: 'screen') => Promise<{ release: () => Promise<void> }> }
          }
        ).wakeLock

        if (!schermo) return

        const presa = await schermo.request('screen')

        if (!vivo) {
          void presa.release()

          return
        }

        chiusura.current = () => void presa.release()
      } catch {
        // Negato o non disponibile: si cucina lo stesso.
      }
    }

    void tieniAcceso()

    return () => {
      vivo = false
      chiusura.current?.()
      chiusura.current = null
    }
  }, [])

  useEffect(() => {
    if (timer === null) return

    if (timer <= 0) {
      setTimer(null)
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate?.(600)

      return
    }

    const battito = setTimeout(() => setTimer((t) => (t === null ? null : t - 1)), 1000)

    return () => clearTimeout(battito)
  }, [timer])

  const minuti = Math.floor((timer ?? 0) / 60)
  const secondi = (timer ?? 0) % 60

  const quota = timer === null ? 0 : timer / durata

  return (
    <section className={`rounded-scheda p-5 shadow-appoggio ${timer === null ? 'bg-bianco' : 'bosco'}`}>
      <div className="flex items-center gap-3">
        <span className="foglia flex size-11 items-center justify-center bg-basilico-tenue text-basilico-scuro">
          <Icona nome="timer" className="size-6" />
        </span>
        <h2 className="flex-1 font-marchio text-xl font-bold tracking-[-0.02em]">
          {timer === null ? 'Metti un timer' : 'Sta andando'}
        </h2>
        {timer === null ? null : (
          <button type="button" onClick={() => setTimer(null)} className="gettone">
            Ferma
          </button>
        )}
      </div>

      {timer === null ? (
        <div className="fila mt-4">
          {[3, 5, 8, 10, 15, 20, 30, 45].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setDurata(m * 60)
                setTimer(m * 60)
              }}
              className="gettone cifre"
            >
              {m} min
            </button>
          ))}
        </div>
      ) : (
        <>
          <p role="timer" className="cifre mt-4 font-marchio text-6xl leading-none font-extrabold tracking-[-0.04em]">
            {minuti}:{String(secondi).padStart(2, '0')}
          </p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-bianco/18">
            <div className="h-full rounded-full bg-lime transition-[width] duration-1000 ease-linear" style={{ width: `${quota * 100}%` }} />
          </div>
        </>
      )}
    </section>
  )
}
