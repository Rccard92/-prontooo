'use client'

import type { ReactNode } from 'react'
import { useFormStatus } from 'react-dom'

/** Il pulsante di un'azione che dura qualche secondo: dice cosa sta facendo. */
export function Invia({
  children,
  attesa,
  className = 'bottone w-full',
}: {
  children: ReactNode
  attesa: string
  className?: string
}) {
  const { pending } = useFormStatus()

  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={className}>
      {pending ? (
        <>
          <span className="foglia size-4 animate-spin bg-current" aria-hidden="true" />
          {attesa}
        </>
      ) : (
        children
      )}
    </button>
  )
}
