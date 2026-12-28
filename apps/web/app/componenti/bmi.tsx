import Link from 'next/link'

import { type FasciaBmi, type LetturaBmi, NOME_FASCIA_BMI, SOGLIE, bmi } from '@/lib/nutrizione/bmi'

/** Da dove parte la scala: sotto non ci arriva quasi nessuno. */
const INIZIO = 14

const virgola = (n: number) => n.toFixed(1).replace('.', ',')

const PILLOLA: Record<FasciaBmi, string> = {
  sottopeso: 'bg-limone text-inchiostro',
  norma: 'bg-basilico-tenue text-basilico-scuro',
  sovrappeso: 'bg-limone-tenue text-inchiostro',
  obesita: 'bg-limone text-inchiostro',
}

/**
 * Il BMI con la sua scala: dove sei, da dove sei partito, quanto manca.
 *
 * Il colore accompagna e basta: la fascia e' scritta, le soglie pure.
 */
export function Bmi({
  lettura,
  altezza,
  partenza,
  adessoKg,
}: {
  lettura: LetturaBmi
  altezza: number
  /** Il primo peso segnato, se non e' quello di adesso. */
  partenza?: number | null
  adessoKg: number
}) {
  const primo = partenza ? bmi(partenza, altezza) : null
  const fine = Math.max(36, Math.ceil(Math.max(lettura.valore, primo ?? 0)) + 1)
  const dove = (v: number) => Math.max(1.5, Math.min(98.5, ((v - INIZIO) / (fine - INIZIO)) * 100))
  const tratti = [
    { nome: 'Sotto', da: INIZIO, a: SOGLIE.norma, colore: 'bg-limone' },
    { nome: 'Norma', da: SOGLIE.norma, a: SOGLIE.sovrappeso, colore: 'bg-menta' },
    { nome: 'Sovrappeso', da: SOGLIE.sovrappeso, a: SOGLIE.obesita, colore: 'bg-limone/50' },
    { nome: 'Obesità', da: SOGLIE.obesita, a: fine, colore: 'bg-limone' },
  ]
  const colonne = { gridTemplateColumns: tratti.map((t) => `${t.a - t.da}fr`).join(' ') }
  const cambio = partenza ? adessoKg - partenza : 0

  return (
    <div>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="cifre font-marchio text-[2.25rem] leading-none font-extrabold tracking-[-0.04em]">
          {virgola(lettura.valore)}
        </span>
        <span className="font-semibold text-fumo">BMI</span>
        <span className={`pillola ${PILLOLA[lettura.fascia]}`}>{NOME_FASCIA_BMI[lettura.fascia]}</span>
      </p>

      <div
        role="img"
        aria-label={`BMI ${virgola(lettura.valore)}, ${NOME_FASCIA_BMI[lettura.fascia].toLowerCase()}. La norma va da 18,5 a 24,9.`}
        className="mt-5"
      >
        <div className="relative">
          <div className="grid h-3 gap-0.5 overflow-hidden rounded-full" style={colonne}>
            {tratti.map((t) => (
              <span key={t.nome} className={t.colore} />
            ))}
          </div>
          {primo !== null && Math.abs(primo - lettura.valore) >= 0.1 ? (
            <span
              className="absolute top-1/2 size-3.5 -translate-1/2 rounded-full border-2 border-fumo bg-bianco"
              style={{ left: `${dove(primo)}%` }}
            />
          ) : null}
          <span
            className="absolute top-1/2 size-6 -translate-1/2 rounded-full border-4 border-bianco bg-bosco shadow-appoggio"
            style={{ left: `${dove(lettura.valore)}%` }}
          />
        </div>
        <div className="mt-2.5 grid gap-0.5 text-center text-xs font-semibold text-fumo" style={colonne}>
          {tratti.map((t) => (
            <span key={t.nome} className="flex justify-center whitespace-nowrap">
              {t.nome}
            </span>
          ))}
        </div>
      </div>

      <p className="cifre mt-4 text-[0.9375rem] leading-snug">{messaggio(lettura)}</p>

      {partenza && primo !== null && Math.abs(cambio) >= 0.1 ? (
        <p className="cifre mt-2 text-[0.9375rem] leading-snug text-fumo">
          Dall&rsquo;inizio {cambio > 0 ? '+' : '−'}
          {virgola(Math.abs(cambio))} kg: il BMI era {virgola(primo)}, il pallino vuoto.
        </p>
      ) : null}
    </div>
  )
}

function messaggio(l: LetturaBmi) {
  const norma = `fra ${virgola(l.norma.da)} e ${virgola(l.norma.a)} kg`

  if (l.fascia === 'norma') return <>Per la tua altezza il peso normale è {norma}, e ci sei dentro.</>

  if (l.fascia === 'sottopeso') {
    return (
      <>
        Per la tua altezza il peso normale è {norma}: ne mancano <strong>{virgola(l.manca)}</strong>. Finché
        sei sotto, «Perdere peso» resta spento. Parlane col medico.
      </>
    )
  }

  if (l.tappa) {
    return (
      <>
        Prima tappa: scendere a <strong>{virgola(l.tappa.kg)} kg</strong>, ne mancano{' '}
        <strong>{virgola(l.tappa.manca)}</strong>. La norma comincia da {virgola(l.norma.a)} kg. Con questo
        valore vale la pena farsi seguire dal medico.
      </>
    )
  }

  return (
    <>
      Per tornare nella norma mancano <strong>{virgola(l.manca)} kg</strong>: ci arrivi a{' '}
      {virgola(l.norma.a)} kg.
    </>
  )
}

/** Cosa farne: una proposta sola, e solo quando ha senso. */
export function PropostaBmi({
  lettura,
  dimagrire,
  eraSopra,
}: {
  lettura: LetturaBmi
  dimagrire: boolean
  eraSopra: boolean
}) {
  const sopra = lettura.fascia === 'sovrappeso' || lettura.fascia === 'obesita'

  if (sopra && !dimagrire) {
    return (
      <Link href="/profilo?apri=corpo#corpo" className="bottone-chiaro mt-4 w-full">
        Imposta «Perdere peso»
      </Link>
    )
  }

  if (lettura.fascia === 'norma' && dimagrire && eraSopra) {
    return (
      <Link href="/profilo?apri=corpo#corpo" className="bottone-chiaro mt-4 w-full">
        Passa a «Restare come sto»
      </Link>
    )
  }

  return null
}

/** Quello che il BMI non sa. */
export function LimitiBmi({ eta }: { eta: number }) {
  return (
    <p className="mt-3 text-sm text-fumo">
      Guarda solo peso e altezza: non distingue i muscoli dal grasso e non vale in gravidanza.
      {eta >= 65 ? ' Dopo i 65 anni qualche chilo in più è normale.' : ''} Non cambia le tue ricette.
    </p>
  )
}
