'use client'

import { useFormStatus } from 'react-dom'

/** Il pulsante di un'azione che dura qualche secondo: dice cosa sta facendo. */
export function Invia({ children, attesa }: { children: React.ReactNode; attesa: string }) {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      className="bottone w-full hover:bg-basilico-scuro disabled:opacity-60"
    >
      {pending ? attesa : children}
    </button>
  )
}
