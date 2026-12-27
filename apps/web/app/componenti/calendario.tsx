import Link from 'next/link'

import type { GiornoDiSettimana } from '@/lib/giornata/componi'
import { INIZIALI, lunediDi, meseEAnno, numeroDelMese, quando, sposta } from '@/lib/giornata/settimana'

import { preparaSettimana } from '../azioni-giornata'
import { Icona } from './icone'
import { Invia } from './invia'

/**
 * I sette giorni in cima alla schermata.
 *
 * Non e' solo un modo per cambiare giorno: ogni casella si riempie dal basso
 * man mano che registri i pasti, e porta le kcal. La settimana si legge tutta
 * insieme senza aprirla giorno per giorno.
 */
export function Calendario({
  giorni,
  scelto,
  oggi,
}: {
  giorni: GiornoDiSettimana[]
  scelto: string
  oggi: string
}) {
  const lunedi = lunediDi(scelto)
  const settimanaDiOggi = lunediDi(oggi) === lunedi

  // Da preparare sono i giorni vuoti da oggi in avanti: un menu per ieri non
  // vuol dire niente, e quelli gia' fatti non si toccano.
  const daPreparare = giorni.filter((g) => !g.esiste && g.data >= oggi).length

  return (
    <nav aria-label="Settimana">
      <div className="flex items-center justify-between gap-2">
        <Freccia href={`/?giorno=${sposta(lunedi, -7)}`} verso="indietro" />
        <p className="text-[0.9375rem] font-bold text-inchiostro first-letter:uppercase">
          {meseEAnno(lunedi)}
          {settimanaDiOggi ? null : (
            <Link href="/" className="ml-2 inline-flex min-h-11 items-center text-basilico-scuro underline underline-offset-4">
              Torna a oggi
            </Link>
          )}
        </p>
        <Freccia href={`/?giorno=${sposta(lunedi, 7)}`} verso="avanti" />
      </div>

      <ol className="mt-3 grid grid-cols-7 gap-1.5">
        {giorni.map((giorno, i) => (
          <li key={giorno.data}>
            <Casella giorno={giorno} iniziale={INIZIALI[i] ?? ''} scelto={scelto} oggi={oggi} />
          </li>
        ))}
      </ol>

      {daPreparare > 0 ? (
        <form action={preparaSettimana} className="mt-3">
          <input type="hidden" name="data" value={lunedi} />
          <Invia attesa="Preparo i pasti…" className="bottone-chiaro w-full">
            <Icona nome="stella" className="size-4.5" />
            {daPreparare === 1 ? 'Prepara il giorno che manca' : `Prepara i ${daPreparare} giorni che mancano`}
          </Invia>
        </form>
      ) : null}
    </nav>
  )
}

function Casella({
  giorno,
  iniziale,
  scelto,
  oggi,
}: {
  giorno: GiornoDiSettimana
  iniziale: string
  scelto: string
  oggi: string
}) {
  const attivo = giorno.data === scelto
  const eOggi = giorno.data === oggi
  const passato = quando(giorno.data, oggi) === 'passato'
  const quota = giorno.pasti > 0 ? (giorno.registrati / giorno.pasti) * 100 : 0

  return (
    <Link
      href={eOggi ? '/' : `/?giorno=${giorno.data}`}
      aria-current={attivo ? 'date' : undefined}
      className={`relative flex flex-col items-center gap-1 overflow-hidden rounded-[1.1rem] py-2.5 transition-transform active:scale-95 ${
        attivo
          ? 'bg-bosco text-bianco shadow-appoggio'
          : `bg-bianco shadow-appoggio ${passato ? 'text-fumo' : 'text-inchiostro'}`
      } ${eOggi && !attivo ? 'ring-2 ring-basilico' : ''}`}
    >
      {quota > 0 ? (
        <span
          aria-hidden="true"
          className={`absolute inset-x-0 bottom-0 ${attivo ? 'bg-basilico' : 'bg-basilico-tenue'}`}
          style={{ height: `${quota}%` }}
        />
      ) : null}
      <span className={`relative text-xs font-semibold ${attivo ? 'text-lime' : 'text-fumo'}`}>{iniziale}</span>
      <span className="cifre relative font-marchio text-xl leading-none font-bold">
        {numeroDelMese(giorno.data)}
      </span>
      {/* Dove non c'e' ancora un piano resta un trattino: uno zero direbbe che
          quel giorno non mangi. */}
      <span className={`cifre relative text-[0.6875rem] leading-none ${attivo ? 'text-bianco/85' : 'text-fumo'}`}>
        {giorno.esiste ? giorno.kcal : '–'}
      </span>
    </Link>
  )
}

function Freccia({ href, verso }: { href: string; verso: 'indietro' | 'avanti' }) {
  return (
    <Link href={href} aria-label={verso === 'indietro' ? 'Settimana prima' : 'Settimana dopo'} className="tondo">
      <Icona nome={verso} className="size-4.5" strokeWidth={2.4} />
    </Link>
  )
}
