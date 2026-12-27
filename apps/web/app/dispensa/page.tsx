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

import { gruppiDi } from '@/lib/cibo'

import { Icona, type NomeIcona, eIcona } from '../componenti/icone'
import { Avviso, Bollo, Pagina, Riquadro, Testata, Titolino, Vuoto } from '../componenti/ui'

import { butta, finisci, modificaScorta, rimettiInCasa, togliScorta } from './azioni'

export const dynamic = 'force-dynamic'

const stileUrgenza: Record<Urgenza, string> = {
  scaduto: 'bg-pomodoro text-bianco',
  controlla: 'bg-limone-tenue text-inchiostro',
  presto: 'bg-limone text-inchiostro',
  settimana: 'bg-limone-tenue text-inchiostro',
  tranquillo: 'bg-basilico-tenue text-basilico-scuro',
  senza_data: 'bg-fondo text-fumo',
}

const ICONA_LUOGO: Record<Luogo, NomeIcona> = { frigo: 'frigo', freezer: 'freezer', dispensa: 'scaffale' }

/** L'alimento a cui e' collegata, se lo e'; altrimenti il posto dove sta. */
function iconaDella(scorta: Scorta): NomeIcona {
  const gruppo = gruppiDi([scorta.alimento ?? scorta.nome])[0]

  return gruppo && eIcona(gruppo) ? gruppo : ICONA_LUOGO[scorta.luogo as Luogo]
}

function Riga({ scorta, giorno }: { scorta: Scorta; giorno: string }) {
  const urgenza = urgenzaDi(scorta.scadenza, scorta.tipoScadenza, giorno)

  return (
    <li>
      <details className="group">
        <summary className="flex min-h-18 items-center gap-3.5 px-4 py-3 active:bg-fondo">
          {scorta.immagineUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- foto di Open Food Facts
            <img
              src={scorta.immagineUrl}
              alt=""
              loading="lazy"
              className="foglia size-12 shrink-0 bg-fondo object-contain"
            />
          ) : (
            <Bollo icona={iconaDella(scorta)} className="size-12" />
          )}

          <span className="min-w-0 flex-1">
            <span className="block leading-snug font-bold">{scorta.nome}</span>
            <span className="cifre mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-fumo">
              <span className={`pillola ${stileUrgenza[urgenza]}`}>
                {testoScadenza(scorta.scadenza, scorta.tipoScadenza, giorno)}
              </span>
              {[`${scorta.quantita} ${scorta.unita}`, scorta.marca].filter(Boolean).join(' · ')}
            </span>
          </span>
          <Icona nome="giu" className="size-4.5 text-fumo transition-transform group-open:rotate-180" />
        </summary>

        <div className="px-4 pt-1 pb-5">
          <div className="grid grid-cols-2 gap-2.5">
            <form action={finisci}>
              <input type="hidden" name="id" value={scorta.id} />
              <button type="submit" className="bottone-chiaro w-full px-3 whitespace-nowrap">
                <Icona nome="spunta" className="size-4.5" strokeWidth={2.6} />
                L&rsquo;ho finito
              </button>
            </form>
            <form action={butta}>
              <input type="hidden" name="id" value={scorta.id} />
              <button
                type="submit"
                className="bottone-chiaro w-full bg-pomodoro-tenue px-3 whitespace-nowrap text-pomodoro hover:bg-pomodoro-tenue"
              >
                <Icona nome="cestino" className="size-4.5" />
                L&rsquo;ho buttato
              </button>
            </form>
          </div>

          <form
            action={modificaScorta}
            // La chiave rifa' il form quando la riga cambia: senza, i campi
            // terrebbero i valori di prima anche dopo il salvataggio.
            key={`${scorta.luogo}-${scorta.quantita}-${scorta.unita}-${scorta.scadenza}-${scorta.tipoScadenza}`}
            className="mt-3 grid grid-cols-2 gap-3 rounded-[1.4rem] bg-fondo p-4"
          >
            <input type="hidden" name="id" value={scorta.id} />
            <input type="hidden" name="luogoPrima" value={scorta.luogo} />
            <input type="hidden" name="scadenzaPrima" value={scorta.scadenza ?? ''} />

            <label>
              <span className="nome-campo">Quanta</span>
              <input
                name="quantita"
                inputMode="decimal"
                defaultValue={scorta.quantita}
                aria-label="Quantità"
                className="campo cifre"
              />
            </label>
            <label>
              <span className="nome-campo">Unità</span>
              <select name="unita" defaultValue={scorta.unita} aria-label="Unità" className="campo">
                <option value="g">g</option>
                <option value="ml">ml</option>
                <option value="pz">pezzi</option>
              </select>
            </label>
            <label className="col-span-2">
              <span className="nome-campo">Dove sta</span>
              <select name="luogo" defaultValue={scorta.luogo} aria-label="Dove sta" className="campo">
                {LUOGHI.map((l) => (
                  <option key={l} value={l}>
                    {NOME_LUOGO[l]}
                  </option>
                ))}
              </select>
              {scorta.luogo !== 'freezer' ? (
                <span className="mt-1.5 block text-sm text-fumo">
                  Se la sposti in freezer, la data diventa «meglio entro tre mesi».
                </span>
              ) : null}
            </label>
            <label className="col-span-2">
              <span className="nome-campo">La data</span>
              <select
                name="tipoScadenza"
                defaultValue={scorta.tipoScadenza}
                aria-label="Che data è"
                className="campo"
              >
                <option value="entro">Scade il</option>
                <option value="preferibile">Preferibilmente entro</option>
              </select>
            </label>
            <input
              type="date"
              name="scadenza"
              defaultValue={scorta.scadenza ?? ''}
              aria-label="Data"
              className="campo cifre col-span-2"
            />
            <button type="submit" className="bottone col-span-2">
              Salva le modifiche
            </button>
          </form>

          <form action={togliScorta} className="mt-1 text-center">
            <input type="hidden" name="id" value={scorta.id} />
            <button type="submit" className="bottone-testo text-fumo">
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
    <section>
      <Titolino accanto={String(scorte.length)}>{titolo}</Titolino>
      <ul className="scheda divide-y divide-bordo overflow-hidden">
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
    <Pagina attiva="dispensa">
      <Testata
        titolo="La dispensa"
        sotto={
          tutte.length === 0
            ? null
            : `${tutte.length === 1 ? 'Una cosa' : `${tutte.length} cose`} in casa`
        }
      />

      {tutte.length === 0 ? (
        <Vuoto
          className="mt-6"
          icona="frigo"
          titolo="Apri il frigo e comincia"
          testo="Inquadra il codice a barre, scrivi la data e passa alla cosa dopo. Da lì ti dico cosa cucinare prima che scada, e la spesa salta quello che hai già."
        >
          <Link href="/dispensa/aggiungi" className="bottone bottone-lime w-full max-w-xs">
            <Icona nome="piu" strokeWidth={2.6} />
            Aggiungi
          </Link>
          <Link href="/dispensa/foto" className="bottone-testo text-bianco">
            <Icona nome="foto" />
            Fotografa scontrino o frigo
          </Link>
        </Vuoto>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-3 gap-2.5">
            {(
              [
                ['/dispensa/aggiungi', 'piu', 'Aggiungi', 'bg-linear-135 from-[#0b8a4f] to-[#075c38] text-bianco'],
                ['/dispensa/foto', 'foto', 'Fotografa', 'luce-spuntino'],
                ['/dispensa/cucina', 'pentola', 'Cosa cucino', 'luce-colazione'],
              ] as const
            ).map(([href, icona, nome, luce]) => (
              <Link
                key={href}
                href={href}
                className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-[1.5rem] text-[0.9375rem] font-bold shadow-appoggio transition-transform active:scale-95 ${luce}`}
              >
                <Icona nome={icona} className="size-7" strokeWidth={icona === 'piu' ? 2.6 : 1.8} />
                {nome}
              </Link>
            ))}
          </div>

          <nav aria-label="Dove" className="fila mt-5 py-1">
            {[null, ...LUOGHI].map((l) => (
              <Link
                key={l ?? 'tutto'}
                href={l === null ? '/dispensa' : `/dispensa?luogo=${l}`}
                aria-current={filtro === l ? 'page' : undefined}
                className="gettone"
              >
                {l === null ? null : <Icona nome={ICONA_LUOGO[l]} className="size-4.5" />}
                {l === null ? 'Tutto' : NOME_LUOGO[l]}
              </Link>
            ))}
          </nav>

          {viste.length === 0 && filtro !== null ? (
            <Avviso tono="chiaro" className="mt-5 bg-bianco!">
              Qui non c&rsquo;è niente.
            </Avviso>
          ) : null}

          <Elenco titolo="Prima questi" scorte={prima} giorno={giorno} />
          {daCucinare > 0 ? (
            <Link href="/dispensa/cucina" className="bottone-chiaro mt-3 w-full">
              <Icona nome="pentola" className="size-4.5" />
              Trova una ricetta che li usa
            </Link>
          ) : null}
          <Elenco titolo="Questa settimana" scorte={con('settimana')} giorno={giorno} />
          <Elenco titolo="Senza fretta" scorte={con('tranquillo')} giorno={giorno} />
          <Elenco titolo="Senza data" scorte={con('senza_data')} giorno={giorno} />
        </>
      )}

      {conto.finite + conto.buttate > 0 ? (
        <Riquadro className="mt-9" icona="grafico" titolo="Gli ultimi trenta giorni">
          <div className="flex h-3 gap-1 overflow-hidden rounded-full">
            {conto.finite > 0 ? (
              <div
                className="rounded-full bg-linear-to-r from-[#a9e635] to-basilico"
                style={{ flexGrow: conto.finite }}
              />
            ) : null}
            {conto.buttate > 0 ? (
              <div className="rounded-full bg-pomodoro" style={{ flexGrow: conto.buttate }} />
            ) : null}
          </div>
          <p className="cifre mt-3 flex justify-between gap-3 font-bold">
            <span className="text-basilico-scuro">{conto.finite} finite</span>
            <span className={conto.buttate > 0 ? 'text-pomodoro' : 'text-fumo'}>
              {conto.buttate} buttate{conto.buttate > 0 ? ` · ${conto.quotaButtata}%` : ''}
            </span>
          </p>
          {conto.euroButtati > 0 ? (
            <p className="cifre mt-2 text-[0.9375rem] text-fumo">
              Almeno {conto.euroButtati.toFixed(2).replace('.', ',')} € nel bidone, contando solo le
              cose di cui sai il prezzo.
            </p>
          ) : null}
        </Riquadro>
      ) : null}

      {chiuse.length > 0 ? (
        <details className="scheda group mt-4">
          <summary className="flex min-h-14 items-center justify-between gap-3 px-5 py-3 font-bold">
            Finite o buttate da poco
            <Icona nome="giu" className="size-4.5 text-fumo transition-transform group-open:rotate-180" />
          </summary>
          <ul className="divide-y divide-bordo px-5 pb-3">
            {chiuse.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block leading-snug">{s.nome}</span>
                  <span className={`text-sm ${s.stato === 'buttato' ? 'text-pomodoro' : 'text-fumo'}`}>
                    {s.stato === 'buttato' ? 'buttato' : 'finito'}
                  </span>
                </span>
                <form action={rimettiInCasa}>
                  <input type="hidden" name="id" value={s.id} />
                  <button type="submit" className="bottone-chiaro text-sm">
                    <Icona nome="annulla" className="size-4" />
                    Rimetti in casa
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </Pagina>
  )
}
