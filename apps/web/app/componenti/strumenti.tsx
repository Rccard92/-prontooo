import {
  type Adattamento,
  type MieiStrumenti,
  NOME_STRUMENTO,
  STRUMENTI,
  type Strumento,
} from '@/lib/cucina/strumenti'

import { Icona, type NomeIcona } from './icone'
import { Bollo } from './ui'

const ICONA: Record<Strumento, NomeIcona> = {
  forno: 'forno',
  friggitrice_aria: 'friggitrice',
  griglia: 'griglia',
  vapore: 'vapore',
  frullatore: 'frullatore',
  pressione: 'pressione',
  microonde: 'microonde',
  robot: 'robot',
}

/** Con cosa cucini, uguale nel benvenuto e nel profilo: tessere da toccare. */
export function SceltaStrumenti({ scelti }: { scelti: NonNullable<MieiStrumenti> }) {
  return (
    <fieldset>
      <legend className="sr-only">Con cosa cucini</legend>
      <div className="grid grid-cols-2 gap-2.5">
        {STRUMENTI.map((s) => (
          <label
            key={s}
            className="scelta relative min-h-30 flex-col items-start justify-between gap-3 rounded-[1.5rem] p-4"
          >
            <input
              type="checkbox"
              name={`strumento-${s}`}
              value="si"
              defaultChecked={scelti.includes(s)}
              className="spunta absolute top-3.5 right-3.5"
            />
            <Icona nome={ICONA[s]} className="size-9 text-basilico" strokeWidth={1.6} />
            <span className="leading-tight font-bold">{NOME_STRUMENTO[s]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Cosa cambia nella ricetta con quello che hai in cucina. */
export function ComeLaFaiTu({ voci, className = '' }: { voci: Adattamento[]; className?: string }) {
  if (voci.length === 0) return null

  return (
    <section className={`scheda divide-y divide-bordo px-4 ${className}`}>
      {voci.map((v) => (
        <div key={v.titolo} className="flex gap-3.5 py-4">
          <Bollo icona={v.titolo.includes('friggitrice') ? 'friggitrice' : 'pentola'} luce="luce-colazione" />
          <div className="min-w-0 flex-1">
            <h3 className="leading-snug font-bold">{v.titolo}</h3>
            <p className="mt-1 text-[0.9375rem] leading-relaxed text-fumo">{v.testo}</p>
          </div>
        </div>
      ))}
    </section>
  )
}
