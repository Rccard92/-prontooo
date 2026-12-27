import Link from 'next/link'

import { utenteConProfilo } from '@/lib/accesso/sessione'
import { type Scorta, bilancio, chiuseDaPoco, inCasa } from '@/lib/dispensa/archivio'
import {
  LUOGHI,
  type Luogo,
  NOME_LUOGO,
  type Urgenza,
  eLuogo,
  testoScadenza,
  urgenzaDi,
} from '@/lib/dispensa/modello'
import { oggi } from '@/lib/giornata/componi'

import { Navigazione } from '../componenti/navigazione'

import { butta, finisci, modificaScorta, rimettiInCasa, togliScorta } from './azioni'

export const dynamic = 'force-dynamic'

const stileUrgenza: Record<Urgenza, string> = {
  scaduto: 'bg-pomodoro-tenue text-pomodoro',
  controlla: 'bg-limone-tenue text-inchiostro',
  presto: 'bg-limone text-inchiostro',
  settimana: 'bg-limone-tenue text-inchiostro',
  tranquillo: 'bg-basilico-tenue text-basilico-scuro',
  senza_data: 'bg-fondo text-fumo',
}

const campo =
  'rounded-controllo border border-bordo bg-bianco px-3 py-2 text-base text-inchiostro outline-none focus:border-basilico'

function Riga({ scorta, giorno }: { scorta: Scorta; giorno: string }) {
  const urgenza = urgenzaDi(scorta.scadenza, scorta.tipoScadenza, giorno)

  return (
    <li>
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
          {scorta.immagineUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- foto di Open Food Facts
            <img
              src={scorta.immagineUrl}
              alt=""
              loading="lazy"
              className="rounded-controllo size-12 shrink-0 bg-fondo object-contain"
            />
          ) : null}

          <span className="min-w-0 flex-1">
            <span className="block leading-snug font-semibold text-inchiostro">{scorta.nome}</span>
            <span className="cifre mt-0.5 block text-sm text-fumo">
              {[scorta.marca, `${scorta.quantita} ${scorta.unita}`].filter(Boolean).join(' · ')}
            </span>
          </span>

          <span className={`cifre pillola shrink-0 ${stileUrgenza[urgenza]}`}>
            {testoScadenza(scorta.scadenza, scorta.tipoScadenza, giorno)}
          </span>
        </summary>

        <div className="px-4 pb-4">
          <div className="flex gap-2">
            <form action={finisci} className="flex-1">
              <input type="hidden" name="id" value={scorta.id} />
              <button type="submit" className="bottone-chiaro w-full">
                L&rsquo;ho finito
              </button>
            </form>
            <form action={butta} className="flex-1">
              <input type="hidden" name="id" value={scorta.id} />
              <button
                type="submit"
                className="w-full rounded-full bg-pomodoro-tenue px-4 py-2 font-semibold text-pomodoro"
              >
                L&rsquo;ho buttato
              </button>
            </form>
          </div>

          <form
            action={modificaScorta}
            // La chiave rifa' il form quando la riga cambia: senza, i campi
            // terrebbero i valori di prima anche dopo il salvataggio.
            key={`${scorta.luogo}-${scorta.quantita}-${scorta.unita}-${scorta.scadenza}-${scorta.tipoScadenza}`}
            className="rounded-controllo mt-3 flex flex-col gap-3 bg-fondo p-3"
          >
            <input type="hidden" name="id" value={scorta.id} />
            <input type="hidden" name="luogoPrima" value={scorta.luogo} />
            <input type="hidden" name="scadenzaPrima" value={scorta.scadenza ?? ''} />

            <div className="flex gap-2">
              <input
                name="quantita"
                inputMode="decimal"
                defaultValue={scorta.quantita}
                aria-label="Quantità"
                className={`cifre min-w-0 flex-1 text-right ${campo}`}
              />
              <select name="unita" defaultValue={scorta.unita} aria-label="Unità" className={campo}>
                <option value="g">g</option>
                <option value="ml">ml</option>
                <option value="pz">pezzi</option>
              </select>
              <select name="luogo" defaultValue={scorta.luogo} aria-label="Dove sta" className={campo}>
                {LUOGHI.map((l) => (
                  <option key={l} value={l}>
                    {NOME_LUOGO[l]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                name="tipoScadenza"
                defaultValue={scorta.tipoScadenza}
                aria-label="Che data è"
                className={`min-w-0 flex-1 ${campo}`}
              >
                <option value="entro">Scade il</option>
                <option value="preferibile">Preferibilmente entro</option>
              </select>
              <input
                type="date"
                name="scadenza"
                defaultValue={scorta.scadenza ?? ''}
                aria-label="Data"
                className={`cifre min-w-0 flex-1 ${campo}`}
              />
            </div>

            <button type="submit" className="bottone-chiaro">
              Salva le modifiche
            </button>
            {scorta.luogo !== 'freezer' ? (
              <p className="text-xs text-fumo">
                Se la sposti in freezer, la data diventa «meglio entro tre mesi».
              </p>
            ) : null}
          </form>

          <form action={togliScorta} className="mt-3 text-center">
            <input type="hidden" name="id" value={scorta.id} />
            <button type="submit" className="text-sm font-semibold text-fumo underline underline-offset-4">
              Era un errore, toglila
            </button>
          </form>
        </div>
      </details>
    </li>
  )
}

function Elenco({ titolo, scorte, giorno }: { titolo: string; scorte: Scorta[]; giorno: string }) {
  if (scorte.length === 0) return null

  return (
    <section className="mt-6">
      <h2 className="font-marchio text-xl text-inchiostro">{titolo}</h2>
      <ul className="scheda mt-3 divide-y divide-bordo overflow-hidden">
        {scorte.map((s) => (
          <Riga key={s.id} scorta={s} giorno={giorno} />
        ))}
      </ul>
    </section>
  )
}

export default async function Dispensa({
  searchParams,
}: {
  searchParams: Promise<{ luogo?: string }>
}) {
  const chiesto = (await searchParams).luogo
  const filtro: Luogo | null = eLuogo(chiesto) ? chiesto : null
  const utenteId = await utenteConProfilo()
  const giorno = oggi()

  const [tutte, chiuse, conto] = await Promise.all([
    inCasa(utenteId),
    chiuseDaPoco(utenteId),
    bilancio(utenteId),
  ])

  const viste = tutte.filter((s) => filtro === null || s.luogo === filtro)
  const con = (...quali: Urgenza[]) =>
    viste.filter((s) => quali.includes(urgenzaDi(s.scadenza, s.tipoScadenza, giorno)))

  const prima = con('scaduto', 'controlla', 'presto')
  const daCucinare = con('controlla', 'presto').length

  return (
    <div className="min-h-dvh bg-fondo">
      <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="font-marchio text-3xl text-inchiostro sm:text-4xl">La dispensa</h1>
        <p className="cifre mt-1 text-sm text-fumo">
          {tutte.length === 1 ? 'Una cosa in casa' : `${tutte.length} cose in casa`}
        </p>

        <div className="mt-5 flex gap-2">
          <Link href="/dispensa/aggiungi" className="bottone flex-1 px-3 whitespace-nowrap hover:bg-basilico-scuro">
            Aggiungi
          </Link>
          <Link href="/dispensa/foto" className="bottone-chiaro flex flex-1 items-center justify-center px-3 whitespace-nowrap">
            Fotografa
          </Link>
          {tutte.length > 0 ? (
            <Link href="/dispensa/cucina" className="bottone-chiaro flex flex-1 items-center justify-center px-3 whitespace-nowrap">
              Cosa cucino
            </Link>
          ) : null}
        </div>

        {tutte.length === 0 ? (
          <div className="scheda mt-6 px-6 py-12 text-center">
            <h2 className="font-marchio text-2xl text-inchiostro">Apri il frigo e comincia</h2>
            <p className="mx-auto mt-2 max-w-md text-base text-fumo">
              Inquadra il codice a barre, scrivi la data e passa alla cosa dopo. Da lì ti dico cosa
              cucinare prima che scada, e la spesa salta quello che hai già.
            </p>
          </div>
        ) : (
          <>
            <nav aria-label="Dove" className="mt-5 flex flex-wrap gap-2">
              {[null, ...LUOGHI].map((l) => (
                <Link
                  key={l ?? 'tutto'}
                  href={l === null ? '/dispensa' : `/dispensa?luogo=${l}`}
                  aria-current={filtro === l ? 'page' : undefined}
                  className={`pillola ${filtro === l ? 'bg-basilico text-bianco' : 'bg-bianco text-fumo'}`}
                >
                  {l === null ? 'Tutto' : NOME_LUOGO[l]}
                </Link>
              ))}
            </nav>

            {viste.length === 0 && filtro !== null ? (
              <p className="scheda mt-6 px-6 py-8 text-center text-base text-fumo">
                Qui non c&rsquo;è niente.
              </p>
            ) : null}

            <Elenco titolo="Prima questi" scorte={prima} giorno={giorno} />
            {daCucinare > 0 ? (
              <Link
                href="/dispensa/cucina"
                className="mt-3 block text-sm font-semibold text-basilico-scuro underline underline-offset-4"
              >
                Trova una ricetta che li usa
              </Link>
            ) : null}
            <Elenco titolo="Questa settimana" scorte={con('settimana')} giorno={giorno} />
            <Elenco titolo="Senza fretta" scorte={con('tranquillo')} giorno={giorno} />
            <Elenco titolo="Senza data" scorte={con('senza_data')} giorno={giorno} />
          </>
        )}

        {conto.finite + conto.buttate > 0 ? (
          <section className="scheda mt-8 p-5">
            <h2 className="font-marchio text-xl text-inchiostro">Gli ultimi trenta giorni</h2>
            <p className="cifre mt-2 text-base text-inchiostro">
              {conto.finite} finite, {conto.buttate} buttate
              {conto.buttate > 0 ? ` · ${conto.quotaButtata}% sprecato` : ''}
            </p>
            {conto.euroButtati > 0 ? (
              <p className="cifre mt-1 text-sm text-fumo">
                Almeno {conto.euroButtati.toFixed(2).replace('.', ',')} € nel bidone, contando solo le
                cose di cui sai il prezzo.
              </p>
            ) : null}
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-basilico">
              <div className="ml-auto h-full bg-pomodoro" style={{ width: `${conto.quotaButtata}%` }} />
            </div>
          </section>
        ) : null}

        {chiuse.length > 0 ? (
          <details className="scheda mt-5 p-5">
            <summary className="cursor-pointer text-base font-semibold text-inchiostro">
              Finite o buttate da poco
            </summary>
            <ul className="mt-3 divide-y divide-bordo">
              {chiuse.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0 flex-1 text-sm text-inchiostro">
                    {s.nome}{' '}
                    <span className={s.stato === 'buttato' ? 'text-pomodoro' : 'text-fumo'}>
                      {s.stato === 'buttato' ? 'buttato' : 'finito'}
                    </span>
                  </span>
                  <form action={rimettiInCasa}>
                    <input type="hidden" name="id" value={s.id} />
                    <button type="submit" className="pillola bg-fondo text-fumo">
                      Rimetti in casa
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </main>
      <Navigazione attiva="dispensa" />
    </div>
  )
}
