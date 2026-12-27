import Link from 'next/link'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { type Conteggio, PREFISSO_CATALOGO, type Scelta, conteggio, scelteVolute } from '@/lib/mazzo/archivio'
import {
  type FasciaMazzo,
  MAZZI,
  NOME_FASCIA,
  NOME_PORTATA,
  type Portata,
  type TipoMazzo,
} from '@/lib/mazzo/etichette'

import { Navigazione } from '../componenti/navigazione'

import { NOME_STAGIONE, STAGIONI_ANNO, type Stagione } from '@/lib/mazzo/stagioni'

import { togliScelta } from './azioni'

export const dynamic = 'force-dynamic'

/**
 * Quante ne servono per fascia perche' il piano non si ripeta troppo.
 *
 * Una colazione al giorno che ruota su sei combinazioni ne ripete una ogni
 * settimana, che e' quello che fa chiunque. Pranzi e cene ne vogliono di
 * piu': quattordici pasti a settimana, e la stessa ricetta non deve tornare
 * prima di due o tre settimane.
 */
const OBIETTIVO: Record<FasciaMazzo, number> = {
  colazione: 6,
  spuntino: 5,
  merenda: 5,
  pranzo: 40,
  cena: 30,
}

export default async function LeTueRicette() {
  const utenteId = await utenteObbligatorio()

  const [leggeri, piatti, sceltiLeggeri, sceltiPiatti] = await Promise.all([
    conteggio(utenteId, 'leggeri'),
    conteggio(utenteId, 'piatti'),
    scelteVolute(utenteId, 'leggeri'),
    scelteVolute(utenteId, 'piatti'),
  ])

  return (
    <div className="min-h-dvh bg-fondo pb-28">
      <main className="mx-auto w-full max-w-md px-4 py-8">
        <h1 className="font-marchio text-3xl text-inchiostro">Le tue ricette</h1>
        <p className="mt-2 text-fumo">
          Il piano pesca da qui, e solo nei pasti che gli hai dato. Dove non bastano ci metto una
          proposta, e te lo scrivo. A destra la tieni, a sinistra la scarti.
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm font-semibold text-basilico-scuro">
          {[
            { href: '/ricette', nome: 'Cerca' },
            { href: '/importa', nome: 'Da un link' },
            { href: '/ricette/nuova', nome: 'Scrivila tu' },
          ].map((v) => (
            <Link key={v.href} href={v.href} className="rounded-controllo bg-basilico-tenue px-2 py-3">
              {v.nome}
            </Link>
          ))}
        </div>

        <Mazzo tipo="leggeri" conto={leggeri} />
        <Mazzo tipo="piatti" conto={piatti} />

        <Elenco titolo="Colazioni e merende che hai tenuto" scelte={sceltiLeggeri} />
        <Elenco titolo="Pranzi e cene che hai tenuto" scelte={sceltiPiatti} />
      </main>
      <Navigazione attiva="ricette" />
    </div>
  )
}

function Mazzo({ tipo, conto }: { tipo: TipoMazzo; conto: Conteggio }) {
  const mazzo = MAZZI[tipo]

  return (
    <section className="scheda mt-6 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-marchio text-xl text-inchiostro">{mazzo.titolo}</h2>
        <p className="cifre text-sm text-fumo">{conto.restano} da vedere</p>
      </div>

      <ul className="mt-4 space-y-3">
        {mazzo.fasce.map((f) => (
          <Avanzamento key={f} fascia={f} tenute={conto.perFascia[f] ?? 0} />
        ))}
      </ul>

      {mazzo.lavoro && conto.lavoro > 0 ? (
        <p className="cifre mt-3 text-sm text-fumo">{conto.lavoro} si portano in ufficio</p>
      ) : null}

      {conto.restano > 0 ? (
        <Link href={`/mazzo/${tipo}`} className="bottone mt-5 w-full hover:bg-basilico-scuro">
          {conto.viste === 0 ? 'Inizia a sfogliare' : 'Continua a sfogliare'}
        </Link>
      ) : (
        <p className="mt-5 text-sm text-fumo">Le hai viste tutte.</p>
      )}
    </section>
  )
}

const BARRA: Record<FasciaMazzo, string> = {
  colazione: 'bg-limone',
  spuntino: 'bg-limone',
  merenda: 'bg-limone',
  pranzo: 'bg-basilico',
  cena: 'bg-pomodoro',
}

function Avanzamento({ fascia, tenute }: { fascia: FasciaMazzo; tenute: number }) {
  const obiettivo = OBIETTIVO[fascia]
  const quota = Math.min(1, tenute / obiettivo)

  return (
    <li>
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-semibold text-inchiostro">{NOME_FASCIA[fascia]}</span>
        <span className="cifre text-fumo">
          {tenute} {tenute >= obiettivo ? '' : `di ${obiettivo}`}
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-fondo">
        <div className={`h-full rounded-full ${BARRA[fascia]}`} style={{ width: `${quota * 100}%` }} />
      </div>
    </li>
  )
}

function Elenco({ titolo, scelte }: { titolo: string; scelte: Scelta[] }) {
  if (scelte.length === 0) return null

  return (
    <section className="mt-8">
      <h2 className="font-marchio text-xl text-inchiostro">{titolo}</h2>
      <ul className="scheda mt-3 divide-y divide-bordo">
        {scelte.map((s) => (
          <li key={s.chiave} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              {s.chiave.startsWith(PREFISSO_CATALOGO) ? (
                <Link
                  href={`/ricette/${s.chiave.slice(PREFISSO_CATALOGO.length)}`}
                  className="leading-snug font-semibold text-inchiostro"
                >
                  {s.titolo}
                </Link>
              ) : (
                <p className="leading-snug font-semibold text-inchiostro">{s.titolo}</p>
              )}
              <p className="mt-0.5 text-sm text-fumo">
                {[
                  ...s.fasce.map((f) => NOME_FASCIA[f as FasciaMazzo] ?? f),
                  ...(s.portata ? [NOME_PORTATA[s.portata as Portata] ?? s.portata] : []),
                  ...(s.lavoro ? ['in ufficio'] : []),
                  ...(s.stagioni.length > 0 && s.stagioni.length < STAGIONI_ANNO.length
                    ? [s.stagioni.map((st) => NOME_STAGIONE[st as Stagione] ?? st).join(' e ')]
                    : []),
                ].join(' · ')}
              </p>
            </div>
            <form action={togliScelta}>
              <input type="hidden" name="chiave" value={s.chiave} />
              <button type="submit" className="text-sm font-semibold text-pomodoro">
                Togli
              </button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  )
}
