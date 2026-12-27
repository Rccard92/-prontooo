import Link from 'next/link'

import { Icona, type NomeIcona } from './icone'

/**
 * La barra in basso, staccata dal bordo come una cosa che si prende in mano.
 *
 * **Cinque voci, non sette.** Sotto il pollice ogni voce vuole il suo spazio:
 * a sette diventano bersagli da centrare, e un bersaglio da centrare si
 * sbaglia. Quello che si apre ogni tanto sta nel profilo.
 */
export type Sezione = 'oggi' | 'dispensa' | 'spesa' | 'ricette' | 'offerte' | 'profilo'

const VOCI: { href: string; nome: string; chiave: Sezione; icona: NomeIcona }[] = [
  { href: '/', nome: 'Oggi', chiave: 'oggi', icona: 'oggi' },
  { href: '/dispensa', nome: 'Dispensa', chiave: 'dispensa', icona: 'dispensa' },
  { href: '/spesa', nome: 'Spesa', chiave: 'spesa', icona: 'spesa' },
  { href: '/mazzo', nome: 'Ricette', chiave: 'ricette', icona: 'ricette' },
  { href: '/profilo', nome: 'Profilo', chiave: 'profilo', icona: 'profilo' },
]

export function Navigazione({ attiva }: { attiva?: Sezione }) {
  // Le offerte si leggono facendo la spesa: la voce accesa e' quella.
  const qui = attiva === 'offerte' ? 'spesa' : attiva

  return (
    <nav
      aria-label="Sezioni"
      // Lo spazio sotto e' la barra di casa del telefono: senza, il tocco lo
      // prende lui invece dell'app.
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[calc(0.625rem+env(safe-area-inset-bottom))] print:hidden"
    >
      <ul className="pointer-events-auto mx-auto flex max-w-md items-stretch rounded-[1.75rem] bg-bianco/92 p-1.5 shadow-sollevata ring-1 ring-bosco/5 backdrop-blur-xl">
        {VOCI.map((voce) => {
          const accesa = qui === voce.chiave

          return (
            <li key={voce.href} className="flex-1">
              <Link
                href={voce.href}
                aria-current={accesa ? 'page' : undefined}
                className={`flex flex-col items-center gap-0.5 rounded-[1.4rem] py-1.5 transition-transform active:scale-95 ${
                  accesa ? 'text-bosco' : 'text-fumo'
                }`}
              >
                <span
                  className={`foglia flex h-8 w-12 items-center justify-center ${
                    accesa ? 'bg-linear-135 from-[#e4ff93] to-[#a9e635]' : ''
                  }`}
                >
                  <Icona nome={voce.icona} className="size-6" strokeWidth={accesa ? 2.1 : 1.8} />
                </span>
                <span className={`text-[0.75rem] leading-none ${accesa ? 'font-bold' : 'font-medium'}`}>
                  {voce.nome}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/** Tempo e porzioni si scrivono sempre allo stesso modo in tutta l'app. */
export function durata(minuti: number | null): string | null {
  if (minuti === null) return null
  if (minuti < 60) return `${minuti} min`

  const ore = Math.floor(minuti / 60)
  const resto = minuti % 60

  return resto === 0 ? `${ore} h` : `${ore} h ${resto} min`
}
