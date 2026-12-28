'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/** Finche' qualcosa si sta leggendo la pagina si riguarda da sola. */
export function Aggiorna({ ogni = 10 }: { ogni?: number }) {
  const vai = useRouter()

  useEffect(() => {
    const giro = setInterval(() => {
      if (document.visibilityState === 'visible') vai.refresh()
    }, ogni * 1000)

    return () => clearInterval(giro)
  }, [ogni, vai])

  return null
}
