import type { ReactNode } from 'react'

import { Icona, type NomeIcona } from './icone'
import { Marchio } from './marchio'
import { Avviso, Nervature } from './ui'

const ORTO: { nome: NomeIcona; posto: string }[] = [
  { nome: 'verdura', posto: 'left-[4%] bottom-[26%] size-20 -rotate-12 luce-spuntino' },
  { nome: 'pesce', posto: 'left-[29%] bottom-[37%] size-14 rotate-6 luce-merenda' },
  { nome: 'frutta', posto: 'left-[45%] bottom-[24%] size-22 -rotate-3 luce-colazione' },
  { nome: 'pane', posto: 'right-[17%] bottom-[41%] size-13 rotate-12 bg-bianco' },
  { nome: 'pentola', posto: 'right-[3%] bottom-[22%] size-18 rotate-6 luce-pranzo' },
]

/** L'ingresso: il bosco sopra, il modulo che ci sale sopra. */
export function Porta({
  titolo,
  sotto,
  errore,
  children,
}: {
  titolo: ReactNode
  sotto: ReactNode
  errore?: string
  children: ReactNode
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-fondo sm:items-center sm:justify-center sm:py-10">
      <div className="bosco relative h-[17.5rem] shrink-0 overflow-hidden sm:w-full sm:max-w-md sm:rounded-t-[2.25rem]">
        <Nervature className="-top-10 -right-16 size-72 text-bianco/8" />
        <Marchio chiaro className="absolute top-[calc(2.5rem+env(safe-area-inset-top))] left-6 text-[2.75rem]" />
        {ORTO.map((o) => (
          <span
            key={o.nome}
            aria-hidden="true"
            className={`foglia absolute flex items-center justify-center text-bosco shadow-sollevata ${o.posto}`}
          >
            <Icona nome={o.nome} className="size-[56%]" strokeWidth={1.7} />
          </span>
        ))}
      </div>

      <main className="relative -mt-9 flex-1 rounded-t-[2.25rem] bg-bianco px-6 pt-8 pb-[calc(2rem+env(safe-area-inset-bottom))] sm:w-full sm:max-w-md sm:flex-none sm:rounded-b-[2.25rem] sm:shadow-sollevata">
        <h1 className="font-marchio text-[2rem] leading-[1.05] font-extrabold tracking-[-0.035em]">{titolo}</h1>
        <p className="mt-2 text-base text-fumo">{sotto}</p>
        {errore ? (
          <Avviso tono="rosso" className="mt-5">
            {errore}
          </Avviso>
        ) : null}
        {children}
      </main>
    </div>
  )
}
