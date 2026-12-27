import { Icona, type NomeIcona, eIcona } from './icone'

export type Petalo = { id: number; fascia: string; nome: string; stato: string }

const PETALO = 'M0-44C36-52 44-90 0-118C-44-90-36-52 0-44Z'

/**
 * Il fiore della giornata: un petalo per pasto, e si colora mangiando.
 *
 * Dice in un colpo d'occhio due cose che prima stavano su due righe: quante
 * calorie e a che pasto sei. Toccare un petalo porta alla scheda del pasto.
 */
export function Fiore({
  petali,
  kcal,
  obiettivo,
  className = 'size-52',
}: {
  petali: Petalo[]
  kcal: number
  obiettivo: number
  className?: string
}) {
  const passo = 360 / Math.max(1, petali.length)

  return (
    <div className={`relative ${className}`}>
      <svg viewBox="-122 -122 244 244" className="size-full" role="group" aria-label="I pasti di oggi">
        <defs>
          <linearGradient id="petalo-pieno" x1="0" y1="-118" x2="0" y2="-44" gradientUnits="userSpaceOnUse">
            <stop stopColor="#eaffa3" />
            <stop offset="1" stopColor="#8fdc3a" />
          </linearGradient>
        </defs>
        {petali.map((p, i) => {
          const giro = i * passo
          const pieno = p.stato === 'mangiato' || p.stato === 'fuori_piano'
          const saltato = p.stato === 'saltato'
          const icona: NomeIcona = eIcona(p.fascia) ? p.fascia : 'pranzo'
          const detto = pieno ? 'mangiato' : saltato ? 'saltato' : 'da mangiare'

          return (
            <a key={p.id} href={`#pasto-${p.id}`} aria-label={`${p.nome}: ${detto}`}>
              <g transform={`rotate(${giro})`}>
                <path
                  d={PETALO}
                  fill={pieno ? 'url(#petalo-pieno)' : '#fff'}
                  fillOpacity={pieno ? 1 : saltato ? 0.04 : 0.13}
                  stroke="#fff"
                  strokeOpacity={pieno ? 0 : 0.45}
                  strokeWidth={1.6}
                  strokeDasharray={saltato ? '4 5' : undefined}
                />
                <g transform={`translate(0 -82) rotate(${-giro}) translate(-12 -12)`} className={pieno ? 'text-bosco' : 'text-bianco'} opacity={saltato ? 0.5 : 1}>
                  <Icona nome={icona} width={24} height={24} className="" />
                </g>
              </g>
            </a>
          )
        })}
      </svg>
      <p className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="cifre font-marchio text-[1.625rem] leading-none font-extrabold tracking-[-0.04em]">
          {Math.round(kcal)}
        </span>
        <span className="cifre mt-0.5 text-[0.6875rem] leading-tight text-bianco/80">
          di {Math.round(obiettivo)}
          <br />
          kcal
        </span>
      </p>
    </div>
  )
}
