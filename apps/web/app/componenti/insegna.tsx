import { insegnaDi } from '@/lib/offerte/insegne'

/**
 * Il segno di un supermercato: la foglia dell'app coi colori dell'insegna.
 *
 * Non e' il suo logo, e' quanto basta per riconoscerlo al volo in una lista.
 */
export function Insegna({ nome, className = 'size-11' }: { nome: string; className?: string }) {
  const i = insegnaDi(nome)

  return (
    <span
      aria-hidden="true"
      className={`foglia flex shrink-0 items-center justify-center font-marchio text-lg leading-none font-extrabold tracking-[-0.04em] ${className}`}
      style={{ backgroundColor: i?.fondo ?? '#0a7d48', color: i?.testo ?? '#ffffff' }}
    >
      {i?.sigla ?? nome.slice(0, 2)}
    </span>
  )
}
