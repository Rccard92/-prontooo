import Link from 'next/link'
import type { ReactNode } from 'react'

import { Icona, type NomeIcona } from './icone'
import { Navigazione, type Sezione } from './navigazione'

/**
 * I pezzi con cui sono fatte tutte le pagine.
 *
 * Una schermata nuova si monta con questi e non aggiunge stili: e' l'unico
 * modo perche' l'ultima pagina del profilo sia curata quanto la prima.
 */

export function Pagina({
  children,
  attiva,
  larga = false,
  barra = true,
}: {
  children: ReactNode
  attiva?: Sezione
  larga?: boolean
  barra?: boolean
}) {
  return (
    <div className="relative min-h-dvh">
      <div aria-hidden="true" className="alba pointer-events-none absolute inset-x-0 top-0 h-80 [mask-image:linear-gradient(#000,transparent)] print:hidden" />
      <main
        className={`relative mx-auto w-full px-5 pt-[calc(1.5rem+env(safe-area-inset-top))] ${
          larga ? 'max-w-5xl' : 'max-w-2xl'
        } ${barra ? 'pb-36' : 'pb-12'}`}
      >
        {children}
      </main>
      {barra ? <Navigazione attiva={attiva} /> : null}
    </div>
  )
}

/** Il ritorno: un tondo da premere, non una riga di testo da centrare. */
export function Torna({ href, nome }: { href: string; nome: string }) {
  return (
    <Link href={href} className="group -ml-1 mb-4 inline-flex items-center gap-2.5 text-[0.9375rem] font-semibold text-fumo">
      <span className="tondo">
        <Icona nome="indietro" strokeWidth={2.4} />
      </span>
      {nome}
    </Link>
  )
}

export function Testata({
  titolo,
  sotto,
  torna,
  children,
}: {
  titolo: ReactNode
  sotto?: ReactNode
  torna?: { href: string; nome: string }
  /** Quello che sta accanto al titolo, a destra. */
  children?: ReactNode
}) {
  return (
    <header>
      {torna ? <Torna {...torna} /> : null}
      <div className="flex items-start justify-between gap-4">
        <h1 className="font-marchio text-[2.125rem] leading-[1.05] font-extrabold tracking-[-0.035em] text-inchiostro sm:text-[2.75rem]">
          {titolo}
        </h1>
        {children}
      </div>
      {sotto ? <p className="mt-2.5 max-w-xl text-base text-fumo">{sotto}</p> : null}
    </header>
  )
}

export type Tono = 'verde' | 'giallo' | 'rosso' | 'chiaro'

const TONO: Record<Tono, { riquadro: string; bollo: string; icona: NomeIcona }> = {
  verde: { riquadro: 'bg-basilico-tenue text-basilico-scuro', bollo: 'bg-basilico text-bianco', icona: 'spunta' },
  giallo: { riquadro: 'bg-limone-tenue text-inchiostro', bollo: 'bg-limone text-inchiostro', icona: 'info' },
  rosso: { riquadro: 'bg-pomodoro-tenue text-pomodoro', bollo: 'bg-pomodoro text-bianco', icona: 'attenzione' },
  chiaro: { riquadro: 'bg-bianco text-fumo inset-ring inset-ring-bordo', bollo: 'bg-basilico-tenue text-basilico-scuro', icona: 'info' },
}

/** Una cosa da sapere: verde se e' andata, gialla se chiede, rossa se blocca. */
export function Avviso({
  tono = 'giallo',
  icona,
  children,
  className = '',
}: {
  tono?: Tono
  icona?: NomeIcona
  children: ReactNode
  className?: string
}) {
  const t = TONO[tono]

  return (
    <div
      role={tono === 'rosso' ? 'alert' : tono === 'verde' ? 'status' : undefined}
      className={`flex gap-3 rounded-[1.25rem] px-4 py-3.5 text-[0.9375rem] leading-snug ${t.riquadro} ${className}`}
    >
      <span className={`foglia mt-px flex size-7 shrink-0 items-center justify-center ${t.bollo}`}>
        <Icona nome={icona ?? t.icona} className="size-4" strokeWidth={2.3} />
      </span>
      <div className="min-w-0 flex-1 self-center">{children}</div>
    </div>
  )
}

const LUCE: Record<string, string> = {
  colazione: 'luce-colazione',
  spuntino: 'luce-spuntino',
  pranzo: 'luce-pranzo',
  merenda: 'luce-merenda',
  cena: 'luce-cena',
}

/** La luce di un pasto, uguale in tutta l'app. */
export function luceDi(fascia: string): string {
  return LUCE[fascia] ?? 'luce-pranzo'
}

/** L'icona dentro la foglia: il segno di ogni voce, pasto o reparto. */
export function Bollo({
  icona,
  luce = 'bg-basilico-tenue text-basilico-scuro',
  className = 'size-11',
}: {
  icona: NomeIcona
  luce?: string
  className?: string
}) {
  return (
    <span className={`foglia flex shrink-0 items-center justify-center ${luce} ${className}`}>
      <Icona nome={icona} className="size-[56%]" />
    </span>
  )
}

/** Una scheda col titolo. `spiega` sta sotto e non piu' di due righe. */
export function Riquadro({
  titolo,
  spiega,
  icona,
  accanto,
  children,
  id,
  className = '',
}: {
  titolo?: ReactNode
  spiega?: ReactNode
  icona?: NomeIcona
  accanto?: ReactNode
  children?: ReactNode
  id?: string
  className?: string
}) {
  return (
    <section id={id} className={`scheda p-5 sm:p-6 ${className}`}>
      {titolo ? (
        <div className="flex items-center gap-3">
          {icona ? <Bollo icona={icona} /> : null}
          <h2 className="min-w-0 flex-1 font-marchio text-xl leading-tight font-bold tracking-[-0.02em] text-inchiostro">
            {titolo}
          </h2>
          {accanto}
        </div>
      ) : null}
      {spiega ? <p className="mt-2.5 text-[0.9375rem] text-fumo">{spiega}</p> : null}
      {children ? <div className={titolo || spiega ? 'mt-4' : ''}>{children}</div> : null}
    </section>
  )
}

/** Una scheda che si apre: chiusa dice cosa c'e' dentro, senza allungare. */
export function Cassetto({
  titolo,
  sotto,
  icona,
  luce,
  aperto = false,
  children,
}: {
  titolo: ReactNode
  sotto: ReactNode
  icona: NomeIcona
  luce?: string
  aperto?: boolean
  children: ReactNode
}) {
  return (
    <details open={aperto} className="scheda group mt-3">
      <summary className="flex min-h-19 items-center gap-3.5 px-4 py-3">
        <Bollo icona={icona} luce={luce} className="size-12" />
        <span className="min-w-0 flex-1">
          <span className="block font-marchio text-lg leading-tight font-bold tracking-[-0.02em] text-inchiostro">
            {titolo}
          </span>
          <span className="cifre mt-0.5 block text-[0.9375rem] leading-snug text-fumo">{sotto}</span>
        </span>
        <Icona
          nome="giu"
          className="size-4.5 text-fumo transition-transform group-open:rotate-180"
          strokeWidth={2.2}
        />
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  )
}

/** Il titolo di un gruppo di schede. */
export function Titolino({ children, accanto }: { children: ReactNode; accanto?: ReactNode }) {
  return (
    <div className="mt-9 mb-3 flex items-baseline justify-between gap-3 px-1">
      <h2 className="font-marchio text-[1.375rem] leading-tight font-bold tracking-[-0.025em] text-inchiostro">
        {children}
      </h2>
      {accanto ? <span className="cifre shrink-0 text-sm text-fumo">{accanto}</span> : null}
    </div>
  )
}

/** Quando non c'e' niente: si dice cosa fare, non ci si scusa. */
export function Vuoto({
  icona,
  titolo,
  testo,
  children,
  className = '',
}: {
  icona: NomeIcona
  titolo: ReactNode
  testo?: ReactNode
  children?: ReactNode
  className?: string
}) {
  return (
    <div className={`bosco relative overflow-hidden rounded-[2rem] px-6 py-10 text-center ${className}`}>
      <Nervature className="-top-10 -right-12 size-52 text-bianco/10" />
      <span className="foglia relative mx-auto flex size-20 items-center justify-center bg-linear-135 from-[#e4ff93] to-[#a9e635] text-bosco">
        <Icona nome={icona} className="size-10" />
      </span>
      <h2 className="relative mt-6 font-marchio text-2xl leading-tight font-bold tracking-[-0.025em]">
        {titolo}
      </h2>
      {testo ? <p className="relative mx-auto mt-2 max-w-sm text-base text-bianco/80">{testo}</p> : null}
      {children ? <div className="relative mt-6 flex flex-col items-center gap-3">{children}</div> : null}
    </div>
  )
}

/** Una foglia grande con le nervature, dietro alle superfici scure. */
export function Nervature({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      className={`pointer-events-none absolute ${className}`}
    >
      <path d="M190 190C70 190 10 120 10 10c110 0 180 60 180 180Z" />
      <path d="M10 10l180 180M52 52c0 28-3 45-10 62M84 84c0 30-4 50-14 70M118 118c0 24-4 40-12 58M52 52c28 0 45-3 62-10M84 84c30 0 50-4 70-14M118 118c24 0 40-4 58-12" />
    </svg>
  )
}

/** Una riga che porta da un'altra parte. */
export function Voce({
  href,
  icona,
  nome,
  sotto,
  luce,
}: {
  href: string
  icona: NomeIcona
  nome: ReactNode
  sotto?: ReactNode
  luce?: string
}) {
  return (
    <Link href={href} className="flex min-h-16 items-center gap-3.5 px-4 py-3 active:bg-fondo">
      <Bollo icona={icona} luce={luce} />
      <span className="min-w-0 flex-1">
        <span className="block leading-snug font-bold text-inchiostro">{nome}</span>
        {sotto ? <span className="block text-sm text-fumo">{sotto}</span> : null}
      </span>
      <Icona nome="avanti" className="size-4 text-fumo" strokeWidth={2.4} />
    </Link>
  )
}

/** Una quota da zero a cento, in gradiente. */
export function Barra({
  quota,
  oltre = false,
  className = 'h-2.5',
}: {
  quota: number
  oltre?: boolean
  className?: string
}) {
  return (
    <div className={`overflow-hidden rounded-full ${className.includes('bg-') ? '' : 'bg-basilico-tenue'} ${className}`}>
      <div
        className={`h-full rounded-full ${
          oltre ? 'bg-pomodoro' : 'bg-linear-to-r from-[#a9e635] via-[#34b873] to-basilico'
        }`}
        style={{ width: `${Math.max(0, Math.min(100, quota))}%` }}
      />
    </div>
  )
}

/** Un numero col suo nome sotto. */
export function Numero({ valore, nome }: { valore: ReactNode; nome: ReactNode }) {
  return (
    <div className="rounded-controllo bg-fondo px-4 py-3">
      <p className="cifre font-marchio text-xl leading-tight font-bold tracking-[-0.02em] text-inchiostro">
        {valore}
      </p>
      <p className="mt-0.5 text-sm text-fumo">{nome}</p>
    </div>
  )
}
