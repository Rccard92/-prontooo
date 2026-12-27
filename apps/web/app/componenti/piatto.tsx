import { Icona, type NomeIcona, eIcona } from './icone'
import { luceDi } from './ui'

/**
 * Dove stanno le foglie, a seconda di quante sono: composte, non in fila.
 * L'angolo in alto a destra resta libero, che e' il posto dei pulsanti.
 */
const POSTI: Record<number, string[]> = {
  1: ['left-1/2 top-1/2 -translate-1/2 size-[54cqh] -rotate-6'],
  2: [
    'left-[36%] top-[44%] -translate-1/2 size-[52cqh] -rotate-12',
    'left-[61%] top-[58%] -translate-1/2 size-[42cqh] rotate-6',
  ],
  3: [
    'left-[43%] top-[50%] -translate-1/2 size-[52cqh] -rotate-6',
    'left-[17%] top-[34%] -translate-1/2 size-[36cqh] -rotate-12',
    'left-[68%] top-[64%] -translate-1/2 size-[40cqh] rotate-12',
  ],
  4: [
    'left-[40%] top-[56%] -translate-1/2 size-[48cqh] -rotate-6',
    'left-[15%] top-[34%] -translate-1/2 size-[34cqh] -rotate-12',
    'left-[62%] top-[34%] -translate-1/2 size-[34cqh] rotate-6',
    'left-[80%] top-[70%] -translate-1/2 size-[36cqh] rotate-12',
  ],
}

/**
 * Il piatto quando la foto non c'e': gli ingredienti veri, disegnati.
 *
 * Non e' un segnaposto. Una colazione senza foto si riconosce da quello che
 * c'e' dentro, e la luce dietro dice di che pasto si parla.
 */
export function Natura({
  gruppi,
  fascia,
  className = '',
}: {
  gruppi: string[]
  fascia: string
  className?: string
}) {
  const icone: NomeIcona[] = gruppi.filter(eIcona).slice(0, 4)
  const mostrate: NomeIcona[] = icone.length > 0 ? icone : ['pentola']
  const posti = POSTI[mostrate.length]!

  return (
    <div className={`@container-size relative overflow-hidden ${luceDi(fascia)} ${className}`} aria-hidden="true">
      <span className="foglia absolute -top-[30%] -left-[8%] h-[120%] w-[46%] rotate-12 bg-bianco/18" />
      <span className="foglia absolute -right-[10%] -bottom-[40%] h-[130%] w-[50%] rotate-12 bg-bianco/14" />
      {mostrate.map((nome, i) => (
        <span
          key={nome}
          className={`foglia absolute flex items-center justify-center bg-bianco/85 text-basilico-scuro shadow-appoggio ${posti[i]}`}
        >
          <Icona nome={nome} className="size-[58%]" strokeWidth={1.6} />
        </span>
      ))}
    </div>
  )
}

/** La foto del piatto, o gli ingredienti disegnati. */
export function FotoPiatto({
  src,
  gruppi = [],
  fascia = 'pranzo',
  className = 'aspect-16/10',
  subito = false,
}: {
  src: string | null | undefined
  gruppi?: string[]
  fascia?: string
  className?: string
  /** La foto grande in cima non aspetta lo scorrimento. */
  subito?: boolean
}) {
  if (!src) return <Natura gruppi={gruppi} fascia={fascia} className={`w-full ${className}`} />

  return (
    <div className={`w-full overflow-hidden bg-basilico-tenue ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- le foto arrivano da domini arbitrari */}
      <img src={src} alt="" loading={subito ? 'eager' : 'lazy'} draggable={false} className="size-full object-cover" />
    </div>
  )
}
