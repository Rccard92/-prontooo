import Link from 'next/link'

import { DA_SFOGLIARE, PER_COMINCIARE, type PastoGrande } from '@/lib/mazzo/etichette'

import { Icona } from './icone'
import { Barra, Bollo, luceDi } from './ui'

/**
 * I due pasti grandi, da sfogliare uno alla volta.
 *
 * Mescolati in un mazzo solo si finiva con dodici cene e un pranzo. Separati
 * si vede quanto manca a ognuno, e otto e' un numero che si fa in dieci minuti.
 */
export function PranziECene({
  tenute,
  fasce = ['pranzo', 'cena'],
  benvenuto = false,
}: {
  tenute: Record<string, number>
  fasce?: PastoGrande[]
  benvenuto?: boolean
}) {
  return (
    <div className="grid gap-3">
      {fasce.map((f) => {
        const quante = tenute[f] ?? 0
        const bastano = PER_COMINCIARE[f]

        return (
          <Link
            key={f}
            href={`/mazzo/piatti?pasto=${f}${benvenuto ? '&benvenuto=1' : ''}`}
            className="scheda block p-4"
          >
            <span className="flex items-center gap-3.5">
              <Bollo icona={f} luce={luceDi(f)} className="size-12" />
              <span className="min-w-0 flex-1">
                <span className="block font-marchio text-lg leading-tight font-bold tracking-[-0.02em]">
                  {DA_SFOGLIARE[f].titolo}
                </span>
                <span className="block text-[0.9375rem] leading-snug text-fumo">{DA_SFOGLIARE[f].spiega}</span>
              </span>
              <span className="cifre text-[0.9375rem] font-bold text-basilico-scuro">
                {quante < bastano ? `${quante} di ${bastano}` : quante}
              </span>
              <Icona nome="avanti" className="size-4.5 text-fumo" strokeWidth={2.2} />
            </span>
            <Barra quota={(quante / bastano) * 100} className="mt-3.5 h-2.5" />
          </Link>
        )
      })}
    </div>
  )
}
