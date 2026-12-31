import Link from 'next/link'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { type Conteggio, PREFISSO_CATALOGO, type Scelta, conteggio, scelteVolute } from '@/lib/mazzo/archivio'
import {
  type FasciaMazzo,
  MAZZI,
  NOME_FASCIA,
  NOME_PORTATA,
  PER_COMINCIARE,
  type Portata,
  type TipoMazzo,
} from '@/lib/mazzo/etichette'

import { NOME_STAGIONE, STAGIONI_ANNO, type Stagione } from '@/lib/mazzo/stagioni'
import { leggiProfilo } from '@/lib/profilo/leggi'
import { tempoPerPasto } from '@/lib/ricette/proponibili'

import { Icona, type NomeIcona } from '../componenti/icone'
import { Barra, Bollo, Nervature, Pagina, Testata, Titolino, luceDi } from '../componenti/ui'

import { togliScelta } from './azioni'

export const dynamic = 'force-dynamic'

/**
 * Quante ne servono per fascia perche' il piano non si ripeta troppo.
 *
 * Una colazione al giorno che ruota su sei combinazioni ne ripete una ogni
 * settimana, che e' quello che fa chiunque. Pranzi e cene ne vogliono di
 * piu': ventuno vuol dire tre settimane senza rivedere lo stesso piatto. Ma
 * per cominciare ne bastano otto, ed e' quello il primo traguardo che si vede.
 */
const OBIETTIVO: Record<FasciaMazzo, number> = {
  colazione: 6,
  spuntino: 5,
  merenda: 5,
  pranzo: 21,
  cena: 21,
}

export default async function LeTueRicette() {
  const utenteId = await utenteObbligatorio()

  const [leggeri, piatti, sceltiLeggeri, sceltiPiatti, profilo] = await Promise.all([
    conteggio(utenteId, 'leggeri'),
    conteggio(utenteId, 'piatti'),
    scelteVolute(utenteId, 'leggeri'),
    scelteVolute(utenteId, 'piatti'),
    leggiProfilo(utenteId),
  ])

  return (
    <Pagina attiva="ricette">
      <Testata
        titolo="Le tue ricette"
        sotto="Il piano pesca da qui, e solo nei pasti che gli hai dato. Dove non bastano ci metto una proposta, e te lo scrivo."
      />

      <Mazzo tipo="piatti" conto={piatti} />
      <Mazzo tipo="leggeri" conto={leggeri} />

      <Titolino>Aggiungine altre</Titolino>
      <div className="grid grid-cols-3 gap-2.5">
        {(
          [
            ['/ricette', 'cerca', 'Cerca', 'luce-colazione'],
            ['/importa', 'link', 'Da un link', 'luce-spuntino'],
            ['/ricette/nuova', 'matita', 'Scrivila tu', 'luce-merenda'],
          ] satisfies [string, NomeIcona, string, string][]
        ).map(([href, icona, nome, luce]) => (
          <Link
            key={href}
            href={href}
            className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-[1.5rem] text-[0.9375rem] font-bold shadow-appoggio transition-transform active:scale-95 ${luce}`}
          >
            <Icona nome={icona} className="size-7" />
            {nome}
          </Link>
        ))}
      </div>

      <Elenco titolo="Pranzi e cene tenuti" scelte={sceltiPiatti} tempo={tempoPerPasto(profilo)} />
      <Elenco titolo="Colazioni e merende tenute" scelte={sceltiLeggeri} />
    </Pagina>
  )
}

function Mazzo({ tipo, conto }: { tipo: TipoMazzo; conto: Conteggio }) {
  const mazzo = MAZZI[tipo]
  const scuro = tipo === 'piatti'

  return (
    <section
      className={`relative mt-5 overflow-hidden rounded-[2rem] p-5 ${
        scuro ? 'bosco shadow-sollevata' : 'bg-bianco shadow-appoggio'
      }`}
    >
      {scuro ? <Nervature className="-top-16 -right-20 size-64 text-bianco/8" /> : null}

      <div className="relative flex items-center gap-4">
        <Ventaglio icone={scuro ? ['carne', 'verdura', 'pentola'] : ['pane', 'frutta', 'colazione']} />
        <div className="min-w-0">
          <h2 className="font-marchio text-[1.375rem] leading-tight font-bold tracking-[-0.025em]">{mazzo.titolo}</h2>
          <p className={`cifre mt-0.5 text-[0.9375rem] ${scuro ? 'text-bianco/80' : 'text-fumo'}`}>
            {conto.restano > 0 ? `${conto.restano} da vedere` : 'Le hai viste tutte'}
          </p>
        </div>
      </div>

      <ul className="relative mt-5 space-y-3.5">
        {mazzo.fasce.map((f) => (
          <Avanzamento key={f} fascia={f} tenute={conto.perFascia[f] ?? 0} scuro={scuro} />
        ))}
      </ul>

      {mazzo.lavoro && conto.lavoro > 0 ? (
        <p className={`cifre relative mt-4 flex items-center gap-2 text-sm ${scuro ? 'text-bianco/80' : 'text-fumo'}`}>
          <Icona nome="borsa" className="size-4" />
          {conto.lavoro} si portano in ufficio
        </p>
      ) : null}

      {conto.restano === 0 ? null : scuro ? (
        <div className="relative mt-5 grid grid-cols-2 gap-2.5">
          {(['pranzo', 'cena'] as const).map((f) => (
            <Link key={f} href={`/mazzo/piatti?pasto=${f}`} className="bottone bottone-lime px-3 whitespace-nowrap">
              <Icona nome={f} className="size-5" />
              {f === 'pranzo' ? 'Scegli i pranzi' : 'Scegli le cene'}
            </Link>
          ))}
        </div>
      ) : (
        <Link href={`/mazzo/${tipo}`} className="bottone relative mt-5 w-full">
          {conto.viste === 0 ? 'Inizia a sfogliare' : 'Continua a sfogliare'}
        </Link>
      )}
    </section>
  )
}

/** Tre carte aperte a ventaglio: dice "si sfoglia" senza scriverlo. */
function Ventaglio({ icone }: { icone: [NomeIcona, NomeIcona, NomeIcona] }) {
  const carte = [
    '-rotate-14 -translate-x-3.5 translate-y-1 luce-merenda',
    'rotate-14 translate-x-3.5 translate-y-1 luce-pranzo',
    'luce-colazione',
  ]

  return (
    <div className="relative mx-3 h-20 w-14 shrink-0" aria-hidden="true">
      {icone.map((nome, i) => (
        <span
          key={nome}
          className={`absolute inset-0 flex items-center justify-center rounded-[0.9rem] shadow-appoggio ${carte[i]}`}
        >
          <Icona nome={nome} className="size-7" />
        </span>
      ))}
    </div>
  )
}

function Avanzamento({ fascia, tenute, scuro }: { fascia: FasciaMazzo; tenute: number; scuro: boolean }) {
  const primo = PER_COMINCIARE[fascia]
  const obiettivo = tenute < primo ? primo : OBIETTIVO[fascia]

  return (
    <li>
      <div className="flex items-baseline justify-between text-[0.9375rem]">
        <span className="font-bold">{NOME_FASCIA[fascia]}</span>
        <span className={`cifre text-sm ${scuro ? 'text-bianco/80' : 'text-fumo'}`}>
          {tenute}
          {tenute >= obiettivo ? '' : ` di ${obiettivo}${tenute < primo ? ' per cominciare' : ''}`}
        </span>
      </div>
      <Barra quota={(tenute / obiettivo) * 100} className={`mt-1.5 h-2.5 ${scuro ? 'bg-bianco/18' : ''}`} />
    </li>
  )
}

function Elenco({ titolo, scelte, tempo = {} }: { titolo: string; scelte: Scelta[]; tempo?: Record<string, number> }) {
  if (scelte.length === 0) return null

  return (
    <section>
      <Titolino accanto={String(scelte.length)}>{titolo}</Titolino>
      <ul className="scheda divide-y divide-bordo overflow-hidden">
        {scelte.map((s) => {
          const fascia = s.fasce[0] ?? 'pranzo'
          // Troppo lunga per ogni pasto in cui l'hai messa: finche' il tempo e'
          // quello, il piano non la usa, e qui si dice perche'.
          const lunga = s.minuti !== null && s.fasce.length > 0 && s.fasce.every((f) => s.minuti! > (tempo[f] ?? Infinity))
          const testo = (
            <>
              <span className="block leading-snug font-bold">{s.titolo}</span>
              <span className="mt-0.5 block text-sm text-fumo">
                {[
                  ...s.fasce.map((f) => NOME_FASCIA[f as FasciaMazzo] ?? f),
                  ...(s.portata ? [NOME_PORTATA[s.portata as Portata] ?? s.portata] : []),
                  ...(s.lavoro ? ['in ufficio'] : []),
                  ...(s.stagioni.length > 0 && s.stagioni.length < STAGIONI_ANNO.length
                    ? [s.stagioni.map((st) => NOME_STAGIONE[st as Stagione] ?? st).join(' e ')]
                    : []),
                ].join(' · ')}
              </span>
              {lunga ? (
                <span className="cifre mt-0.5 block text-sm font-bold">
                  Ci vogliono {s.minuti} minuti, più di quelli che hai: il piano non la usa
                </span>
              ) : null}
            </>
          )

          return (
            <li key={s.chiave} className="flex items-center gap-3.5 py-3 pr-3 pl-4">
              <Bollo icona={fascia as NomeIcona} luce={luceDi(fascia)} />
              {s.chiave.startsWith(PREFISSO_CATALOGO) ? (
                <Link href={`/ricette/${s.chiave.slice(PREFISSO_CATALOGO.length)}`} className="min-w-0 flex-1">
                  {testo}
                </Link>
              ) : (
                <div className="min-w-0 flex-1">{testo}</div>
              )}
              <form action={togliScelta}>
                <input type="hidden" name="chiave" value={s.chiave} />
                <button
                  type="submit"
                  aria-label={`Togli ${s.titolo}`}
                  title="Togli"
                  className="flex size-11 items-center justify-center rounded-full text-fumo active:bg-pomodoro-tenue active:text-pomodoro"
                >
                  <Icona nome="croce" />
                </button>
              </form>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
