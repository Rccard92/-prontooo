import Link from 'next/link'

import { NOME_FAMIGLIA } from '@prontooo/db/carta'

import { type Bilancio, type GiornoLetto, esitoDi } from '@/lib/giornata/bilancio'
import { giornoPerEsteso } from '@/lib/giornata/settimana'
import { NOME_META, type Regime } from '@/lib/nutrizione/regime'

import { rifaiSettimana } from '../azioni-giornata'

import { Icona } from './icone'
import { Invia } from './invia'
import { Cassetto } from './ui'

function Riga({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2.5">
      <Icona
        nome={ok ? 'spunta' : 'attenzione'}
        className={`size-5 shrink-0 ${ok ? 'text-basilico' : 'text-pomodoro'}`}
        strokeWidth={2.4}
      />
      <span className="cifre min-w-0">{children}</span>
    </li>
  )
}

/** Il giorno torna o no: proteine e verdura, due righe e basta. */
export function GiornoTorna({ g }: { g: GiornoLetto }) {
  return (
    <ul className="scheda mt-3 grid gap-2 px-5 py-4 text-[0.9375rem]">
      {g.servono === null ? null : (
        <Riga ok={g.proteineOk}>
          Proteine nel piano: <strong>{g.proteine} g</strong> su {g.servono}
        </Riga>
      )}
      <Riga ok={g.senzaVerdura.length === 0}>
        {g.senzaVerdura.length === 0 ? 'Verdura a pranzo e a cena' : `Poca verdura a ${g.senzaVerdura.join(' e a ')}`}
      </Riga>
    </ul>
  )
}

/**
 * La settimana in un cassetto: quante volte si mangia ogni cosa, contro
 * quanto dovrebbe, e il modo di rifarla se non torna.
 */
export function SettimanaTorna({
  b,
  regime,
  data,
  rifare,
}: {
  b: Bilancio
  regime: Regime
  data: string
  /** Ci sono ancora giorni davanti, in questa settimana. */
  rifare: boolean
}) {
  const buoni = b.giorni.filter((g) => g.proteineOk && g.senzaVerdura.length === 0).length
  const storte = b.famiglie.filter((f) => esitoDi(f, b.pastiGrandi) !== 'giusto').length
  const torna = buoni === b.giorni.length && storte === 0

  return (
    <Cassetto
      icona="grafico"
      luce={torna ? 'luce-colazione' : 'bg-limone-tenue text-inchiostro'}
      titolo="Come torna la settimana"
      sotto={
        torna
          ? 'Proteine, verdura e varietà a posto'
          : `${buoni} giorni su ${b.giorni.length} a posto${
              storte === 0 ? '' : storte === 1 ? ', una cosa fuori misura' : `, ${storte} cose fuori misura`
            }`
      }
    >
      <p className="text-[0.9375rem] text-fumo">
        Le tue regole sono per {NOME_META[regime.meta]}
        {regime.dieta === 'onnivora' ? '' : `, dieta ${regime.dieta}`}. Conto pranzi e cene.
      </p>

      <ul className="my-3 divide-y divide-bordo">
        {b.famiglie.map((f) => {
          const esito = esitoDi(f, b.pastiGrandi)

          return (
            <li key={f.famiglia} className="flex min-h-12 items-center justify-between gap-3 py-2">
              <span className="min-w-0 leading-snug font-semibold">{NOME_FAMIGLIA[f.famiglia]}</span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="cifre text-sm text-fumo">
                  {f.min === 0 ? `al massimo ${f.max}` : `da ${f.min} a ${f.max}`}
                </span>
                <span
                  className={`pillola cifre min-w-10 justify-center ${
                    esito === 'giusto' ? 'bg-basilico-tenue text-basilico-scuro' : 'bg-limone-tenue text-inchiostro'
                  }`}
                >
                  {f.volte}
                  {esito === 'giusto' ? '' : esito === 'poco' ? ', poco' : ', troppo'}
                </span>
              </span>
            </li>
          )
        })}
      </ul>

      <ul className="mb-4 divide-y divide-bordo border-t border-bordo">
        {b.giorni.map((g) => (
          <li key={g.data}>
            <Link href={`/?giorno=${g.data}`} className="flex min-h-12 items-center justify-between gap-3 py-2">
              <span className="leading-snug font-semibold first-letter:uppercase">{giornoPerEsteso(g.data)}</span>
              <span className="cifre flex shrink-0 items-center gap-2 text-sm text-fumo">
                {g.proteine} g di proteine
                <Icona
                  nome={g.proteineOk && g.senzaVerdura.length === 0 ? 'spunta' : 'attenzione'}
                  className={`size-4.5 ${g.proteineOk && g.senzaVerdura.length === 0 ? 'text-basilico' : 'text-pomodoro'}`}
                  strokeWidth={2.4}
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {rifare ? (
        <form action={rifaiSettimana}>
          <input type="hidden" name="data" value={data} />
          <Invia attesa="Rifaccio la settimana…" className={`w-full ${torna ? 'bottone-chiaro min-h-13' : 'bottone'}`}>
            <Icona nome="cambia" className="size-4.5" />
            Rifai questa settimana
          </Invia>
          <p className="mt-2 text-sm text-fumo">
            Da oggi in avanti. Quello che hai mangiato o già cucinato non si tocca.
          </p>
        </form>
      ) : null}
    </Cassetto>
  )
}
