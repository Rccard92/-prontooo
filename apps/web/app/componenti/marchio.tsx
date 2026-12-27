import { useId } from 'react'

/**
 * Il marchio: la "è" di èProntooo, col suo accento che e' una foglia.
 *
 * Il file di riferimento e' `public/icona.svg`. Qui sta senza lo sfondo, cosi'
 * la "è" entra dentro il nome come una lettera qualsiasi.
 */
export function Segno({ className = 'size-9' }: { className?: string }) {
  const id = useId()

  return (
    <svg viewBox="100 26 312 446" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="156" y1="60" x2="318" y2="172" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--foglia-a, #a9e635)" />
          <stop offset="1" stopColor="var(--foglia-b, #1fb866)" />
        </linearGradient>
      </defs>
      <path
        d="M158 322H372A114 114 0 1 0 336 405"
        fill="none"
        stroke="currentColor"
        strokeWidth="58"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M322 158C254 180 170 150 150 60C236 42 316 80 322 158Z" fill={`url(#${id})`} />
    </svg>
  )
}

/** Il nome per intero: la "è" disegnata, e le tre "o" che sfumano. */
export function Marchio({
  className = 'text-2xl',
  chiaro = false,
}: {
  className?: string
  /** Sul bosco: testo bianco e foglia lime. */
  chiaro?: boolean
}) {
  const verdi = chiaro
    ? ['text-bianco', 'text-menta', 'text-lime']
    : ['text-bosco', 'text-basilico', 'text-menta']

  return (
    <span
      role="img"
      aria-label="èProntooo"
      className={`inline-flex items-baseline font-marchio leading-none font-extrabold tracking-[-0.045em] ${
        chiaro ? 'text-bianco [--foglia-a:#f0ffb4] [--foglia-b:#a4e52e]' : 'text-bosco'
      } ${className}`}
    >
      <Segno className="mr-[0.03em] h-[0.99em] w-auto translate-y-[0.115em]" />
      <span aria-hidden="true">
        Pront
        {verdi.map((v) => (
          <span key={v} className={v}>
            o
          </span>
        ))}
      </span>
    </span>
  )
}
