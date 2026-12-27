import Link from 'next/link'
import { redirect } from 'next/navigation'

import { utenteConProfilo, utenteCorrente } from '@/lib/accesso/sessione'
import { GRUPPI_FUORI, PIATTI_FUORI } from '@/lib/giornata/piatti'
import {
  type Scoperta,
  kcalDeiPasti,
  leggiGiornata,
  oggi,
  scopertePerUtente,
  settimana,
} from '@/lib/giornata/componi'
import { chiaviTenute } from '@/lib/giornata/dalMazzo'
import { eData, quando, settimanaDi } from '@/lib/giornata/settimana'
import { NOME_TIPO_GIORNO, TIPI_GIORNO, type TipoGiorno } from '@/lib/giornata/modello'
import { NOME_FASCIA, eFascia } from '@/lib/ricette/fasce'
import { NOME_LIVELLO } from '@/lib/ricettario/modello'
import { type RicettaDelPasto, ricetteDeiPasti } from '@/lib/ricettario/scelta'

import {
  annullaRegistrazione,
  cambiaRicetta,
  cambiaTipoGiorno,
  generaGiorno,
  registraFuori,
  saltaPasto,
  scartaPiatto,
  spuntaPasto,
  tieniPiatto,
} from './azioni-giornata'
import { Calendario } from './componenti/calendario'
import { Navigazione, durata } from './componenti/navigazione'

export const dynamic = 'force-dynamic'

const stileFascia: Record<string, string> = {
  colazione: 'bg-limone-tenue text-inchiostro',
  spuntino: 'bg-limone-tenue text-inchiostro',
  merenda: 'bg-limone-tenue text-inchiostro',
  pranzo: 'bg-basilico-tenue text-basilico-scuro',
  cena: 'bg-pomodoro-tenue text-pomodoro',
}

type Pasto = NonNullable<Awaited<ReturnType<typeof leggiGiornata>>>['pasti'][number]

const stileLivello: Record<string, string> = {
  calza: 'bg-basilico-tenue text-basilico-scuro',
  vicina: 'bg-limone-tenue text-inchiostro',
  adattabile: 'bg-limone-tenue text-inchiostro',
}

function Barra({ nome, valore, obiettivo, colore }: { nome: string; valore: number; obiettivo: number; colore: string }) {
  const percentuale = obiettivo > 0 ? Math.min(100, Math.round((valore / obiettivo) * 100)) : 0
  const oltre = obiettivo > 0 && valore > obiettivo

  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-semibold text-inchiostro">{nome}</span>
        <span className={`cifre ${oltre ? 'text-pomodoro' : 'text-fumo'}`}>
          {Math.round(valore)} / {Math.round(obiettivo)}
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-fondo">
        <div
          className={`h-full rounded-full ${oltre ? 'bg-pomodoro' : colore}`}
          style={{ width: `${percentuale}%` }}
        />
      </div>
    </div>
  )
}

/**
 * Gli attrezzi nell'angolo della scheda: cambia ricetta, e il resto.
 *
 * Stanno qui e non fra i pulsanti in basso perche' sono due cose diverse.
 * Sotto ci sono le azioni del **pasto** - l'ho mangiato, ho mangiato fuori -
 * e quelle le tocchi ogni giorno. Qui ci sono le cose che fai **alla scheda**
 * quando la proposta non ti va: cambiarla, rifarla, saltarla. Confonderle
 * voleva dire sei pulsanti uguali su tre righe, e quello di ogni giorno in
 * mezzo agli altri.
 */
function Attrezzi({
  pasto,
  ricetta,
  tenuta,
}: {
  pasto: Pasto
  ricetta: RicettaDelPasto
  tenuta: boolean
}) {
  const tondo =
    'flex size-9 items-center justify-center rounded-full bg-bianco/90 text-inchiostro shadow-appoggio backdrop-blur'

  return (
    <div className="absolute top-3 right-3 z-10 flex items-start gap-2">
      {ricetta.cambiabile ? (
        <form action={cambiaRicetta}>
          <input type="hidden" name="pasto" value={pasto.id} />
          <button type="submit" className={tondo} aria-label="Cambia ricetta" title="Cambia ricetta">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
              <path d="M21 12a9 9 0 1 1-2.6-6.4" />
              <path d="M21 3v6h-6" />
            </svg>
          </button>
        </form>
      ) : null}

      <details className="relative">
        <summary
          aria-label="Altre opzioni"
          className={`${tondo} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="size-4" aria-hidden="true">
            <circle cx="5" cy="12" r="1.8" />
            <circle cx="12" cy="12" r="1.8" />
            <circle cx="19" cy="12" r="1.8" />
          </svg>
        </summary>

        <div className="rounded-scheda absolute right-0 z-10 mt-2 w-52 border border-bordo bg-bianco p-1 shadow-sollevata">
          {ricetta.stessa ? (
            <>
              {tenuta ? null : (
                <form action={tieniPiatto}>
                  <input type="hidden" name="pasto" value={pasto.id} />
                  <button type="submit" className="rounded-controllo w-full px-3 py-2 text-left text-sm text-inchiostro hover:bg-fondo">
                    Mi piace, tienila fra le mie
                  </button>
                </form>
              )}
              <form action={scartaPiatto}>
                <input type="hidden" name="pasto" value={pasto.id} />
                <button type="submit" className="rounded-controllo w-full px-3 py-2 text-left text-sm text-inchiostro hover:bg-fondo">
                  Non propormela più
                </button>
              </form>
            </>
          ) : null}

          <form action={saltaPasto}>
            <input type="hidden" name="pasto" value={pasto.id} />
            <button type="submit" className="rounded-controllo w-full px-3 py-2 text-left text-sm text-inchiostro hover:bg-fondo">
              Saltato
            </button>
          </form>
        </div>
      </details>
    </div>
  )
}

function SchedaPasto({
  pasto,
  ricetta,
  kcal,
  tenuta,
}: {
  pasto: Pasto
  ricetta?: RicettaDelPasto
  kcal: number
  tenuta: boolean
}) {
  const nome = eFascia(pasto.fascia) ? NOME_FASCIA[pasto.fascia] : pasto.fascia
  const registrato = pasto.stato !== 'previsto'
  const kcalConsumate = pasto.consumati.reduce((t, c) => t + c.kcal, 0)

  const stile = stileFascia[pasto.fascia] ?? 'bg-basilico-tenue text-basilico-scuro'
  const accanto = [
    ...new Set(pasto.previsti.filter((c) => c.da && c.ruolo !== 'grasso').map((c) => c.nome.toLowerCase())),
  ]

  return (
    <article className={`scheda relative overflow-hidden ${registrato ? 'opacity-70' : ''}`}>
      {/* La foto sta sopra e sta grande: e' la ricetta, non una decorazione.
          Un pasto gia' registrato non la porta - li' il piatto e' fatto, e
          quello che serve e' il conto di cosa hai mangiato. */}
      {ricetta && !registrato ? (
        <Link href={`/cucina/${pasto.id}`} className="group block">
          <div className={`relative w-full overflow-hidden ${ricetta.immagineUrl ? 'aspect-16/9' : 'aspect-[5/2] pt-6'} ${stile}`}>
            {ricetta.immagineUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- le foto arrivano da domini arbitrari
              <img
                src={ricetta.immagineUrl}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-transform group-hover:scale-105"
              />
            ) : (
              // Senza foto non si mette un rettangolo grigio con scritto
              // "senza foto": si mette il colore della fascia e quello che
              // c'e' nel piatto: il nome sta gia' scritto sotto.
              <div className="flex size-full items-center justify-center px-6">
                <span className="font-marchio text-center text-2xl leading-tight">
                  {pasto.previsti
                    .slice(0, 4)
                    .map((c) => c.nome)
                    .join(' · ')}
                </span>
              </div>
            )}

            <span className={`pillola absolute top-3 left-3 shadow-appoggio ${stile}`}>{nome}</span>
          </div>
        </Link>
      ) : null}

      {/* Gli attrezzi stanno sull'angolo della foto, non in mezzo ai pulsanti
          sotto. Cambiare ricetta e' una cosa che fai **a** questa scheda, non
          un'azione del pasto: il posto e' l'angolo, come su una scheda di
          carta si gira l'orecchio. */}
      {ricetta && !registrato ? <Attrezzi pasto={pasto} ricetta={ricetta} tenuta={tenuta} /> : null}

      <div className="p-4">
        {!ricetta || registrato ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`pillola ${stile}`}>{nome}</span>
            {registrato ? (
              <span className="cifre text-sm font-bold text-inchiostro">
                {pasto.stato === 'saltato' ? 'saltato' : `${kcalConsumate} kcal`}
              </span>
            ) : null}
          </div>
        ) : null}

        {ricetta && !registrato ? (
          <Link href={`/cucina/${pasto.id}`} className="block">
            <h3 className="font-marchio text-xl leading-snug text-inchiostro">{ricetta.titolo}</h3>
            <p className="cifre mt-1 flex flex-wrap items-center gap-x-2 text-xs text-fumo">
              {ricetta.stessa ? (
                tenuta ? null : (
                  <span className="pillola bg-limone-tenue text-inchiostro">Te la propongo io</span>
                )
              ) : (
                <span className={`pillola ${stileLivello[ricetta.livello]}`}>
                  {NOME_LIVELLO[ricetta.livello]}
                </span>
              )}
              {kcal > 0 ? <span className="font-semibold text-inchiostro">{kcal} kcal</span> : null}
              <span>{durata(ricetta.minuti)}</span>
              {pasto.bloccato ? <span>già cucinato</span> : null}
              {ricetta.fonte ? <span>{ricetta.fonte.nome}</span> : null}
            </p>
            {accanto.length > 0 ? (
              <p className="mt-2 text-sm text-fumo">Accanto: {accanto.join(', ')}</p>
            ) : null}
          </Link>
        ) : null}

        {registrato ? (
          <ul className="mt-2 flex flex-col gap-1">
            {pasto.consumati.length === 0 ? (
              <li className="text-sm text-fumo">Niente.</li>
            ) : (
              pasto.consumati.map((c, i) => (
                <li key={i} className="cifre text-sm text-inchiostro">
                  {c.nome} · {c.quantita} {c.unita}
                </li>
              ))
            )}
          </ul>
        ) : null}


        {registrato ? (
          <form action={annullaRegistrazione} className="mt-3">
            <input type="hidden" name="pasto" value={pasto.id} />
            <button type="submit" className="pillola bg-fondo text-fumo">
              Annulla
            </button>
          </form>
        ) : (
          // Due pulsanti, e sono le due cose che fai ogni giorno: l'ho
          // mangiato, oppure ho mangiato altro. Cambiare ricetta, cambiare
          // gli alimenti e saltare sono passati negli attrezzi d'angolo:
          // quelle si fanno alla scheda, queste al pasto.
          <div className="mt-4 flex flex-col gap-2">
            <div className="flex items-stretch gap-2">
              <form action={spuntaPasto} className="flex-1">
                <input type="hidden" name="pasto" value={pasto.id} />
                <button
                  type="submit"
                  className="bottone w-full px-3 whitespace-nowrap hover:bg-basilico-scuro"
                >
                  L&rsquo;ho mangiato
                </button>
              </form>

              {/* Casella nascosta ed etichetta: e' il modo di aprire un
                  pannello senza una riga di JavaScript, lo stesso delle
                  fisarmoniche delle condizioni. Il pulsante sta nella riga,
                  il pannello si apre sotto a tutta larghezza - dentro meta'
                  scheda il menu dei piatti non ci starebbe. */}
              <label
                htmlFor={`fuori-${pasto.id}`}
                className="bottone-chiaro flex flex-1 cursor-pointer items-center justify-center px-3 text-center whitespace-nowrap"
              >
                Ho mangiato fuori
              </label>
            </div>

            <input type="checkbox" id={`fuori-${pasto.id}`} className="peer sr-only" />

            <div className="rounded-controllo hidden bg-fondo p-3 peer-checked:block">
              <form action={registraFuori} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="pasto" value={pasto.id} />
                <select
                  name="piatto"
                  id={`piatto-${pasto.id}`}
                  className="rounded-controllo flex-1 border border-bordo bg-bianco px-3 py-2 text-sm text-inchiostro outline-none focus:border-basilico"
                >
                  {GRUPPI_FUORI.map((gruppo) => (
                    <optgroup key={gruppo} label={gruppo}>
                      {PIATTI_FUORI.filter((p) => p.gruppo === gruppo).map((p) => (
                        <option key={p.nome} value={p.nome}>
                          {p.nome} · {p.kcal} kcal
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <input
                  type="number"
                  name="porzioni"
                  id={`porzioni-${pasto.id}`}
                  min={0.5}
                  max={4}
                  step={0.5}
                  defaultValue={1}
                  className="cifre rounded-controllo w-16 border border-bordo bg-bianco px-2 py-2 text-right text-sm text-inchiostro outline-none focus:border-basilico"
                />
                <button type="submit" className="bottone-chiaro">
                  Registra
                </button>
              </form>
              <p className="mt-2 text-xs text-fumo">
                Sono stime: una pizza cambia di duecento calorie fra un posto e l&rsquo;altro.
              </p>
            </div>
          </div>
        )}
      </div>
    </article>
  )
}

export default async function Oggi({
  searchParams,
}: {
  searchParams: Promise<{ giorno?: string }>
}) {
  // Il giorno guardato sta nell'indirizzo, cosi' e' un link che si condivide e
  // che il tasto indietro riporta indietro. Senza, e' oggi - ed e' giusto che
  // sia oggi: domani questa stessa pagina mostra domani da sola.
  const chiesto = (await searchParams).giorno
  const data = eData(chiesto) ? chiesto : oggi()
  const eOggi = data === oggi()

  let giorno = null
  let giorniSettimana: Awaited<ReturnType<typeof settimana>> = []

  let ricette = new Map<number, RicettaDelPasto>()
  let scoperte: Scoperta[] = []
  let kcal = new Map<number, number>()
  let tenute = new Set<string>()

  const utente = await utenteCorrente()

  if (!utente) redirect('/entra')

  const utenteId = await utenteConProfilo()

  try {
    giorno = await leggiGiornata(utenteId, data)
    giorniSettimana = await settimana(utenteId, settimanaDi(data))

    if (giorno) {
      const previsti = giorno.pasti.filter((p) => p.stato === 'previsto')

      scoperte = await scopertePerUtente(utenteId)
      ;[ricette, kcal, tenute] = await Promise.all([
        ricetteDeiPasti(previsti),
        kcalDeiPasti(previsti),
        chiaviTenute(utenteId),
      ])
    }
  } catch (errore) {
    console.error('lettura della giornata fallita:', errore)

    return (
      <div className="min-h-dvh bg-fondo">
        <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
          <div className="scheda px-6 py-12 text-center">
            <h1 className="font-marchio text-2xl text-pomodoro">Il database non risponde</h1>
            <p className="mt-2 text-base text-fumo">Il dettaglio sta nei log del deploy.</p>
          </div>
        </main>
        <Navigazione attiva="oggi" />
      </div>
    )
  }

  const passato = quando(data, oggi()) === 'passato'

  const proposte = [...ricette.entries()].filter(
    ([, r]) => r.stessa && !tenute.has(r.id),
  ).length

  const obiettivo = giorno?.giornata.obiettivo
  const consumato = giorno?.consumato
  const sforato = obiettivo && consumato ? Math.round(consumato.kcal - obiettivo.kcal) : 0

  return (
    <div className="min-h-dvh bg-fondo">
      <main className="mx-auto w-full max-w-2xl px-4 py-4 sm:px-6 sm:py-6">
        <>
            <Calendario giorni={giorniSettimana} scelto={data} oggi={oggi()} />

            <form action={cambiaTipoGiorno} className="scheda mt-5 flex flex-wrap items-center gap-2 p-4">
              <input type="hidden" name="data" value={data} />
              {TIPI_GIORNO.map((tipo) => {
                const attivo = (giorno?.giornata.tipoGiorno ?? 'standard') === tipo

                return (
                  <button
                    key={tipo}
                    type="submit"
                    name="tipo"
                    value={tipo}
                    className={`pillola ${attivo ? 'bg-basilico text-bianco' : 'bg-fondo text-fumo'}`}
                  >
                    {NOME_TIPO_GIORNO[tipo as TipoGiorno]}
                  </button>
                )
              })}
            </form>

            {scoperte.length > 0 ? (
              <div className="rounded-scheda mt-5 bg-limone-tenue px-5 py-4">
                <p className="font-semibold text-inchiostro">Questo mese ti manca qualcosa</p>
                <p className="mt-1 text-sm text-inchiostro">
                  {scoperte
                    .map(
                      (s) =>
                        `${eFascia(s.fascia) ? NOME_FASCIA[s.fascia] : s.fascia} senza ${s.posto}`,
                    )
                    .filter((nome, i, tutti) => tutti.indexOf(nome) === i)
                    .join(', ')}
                  : quello che avevi spuntato lì adesso è fuori stagione, quindi l&rsquo;ho
                  lasciato fuori invece di proportelo a dispetto del calendario.{' '}
                  <Link
                    href="/ingredienti/gusti"
                    className="font-semibold underline underline-offset-4"
                  >
                    Spunta qualcosa di questo periodo
                  </Link>
                  .
                </p>
              </div>
            ) : null}

            {giorno && obiettivo && consumato ? (
              <div className="scheda mt-5 p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-base font-bold text-inchiostro">Come va la giornata</h2>
                  {sforato > 60 ? (
                    <span className="cifre pillola bg-pomodoro-tenue text-pomodoro">
                      sei a +{sforato} kcal
                    </span>
                  ) : null}
                </div>

                <div className="mt-4 flex flex-col gap-3">
                  <Barra nome="Calorie" valore={consumato.kcal} obiettivo={obiettivo.kcal} colore="bg-basilico" />
                  <Barra nome="Proteine" valore={consumato.proteine} obiettivo={obiettivo.proteine} colore="bg-basilico" />
                  <Barra nome="Carboidrati" valore={consumato.carboidrati} obiettivo={obiettivo.carboidrati} colore="bg-limone" />
                  <Barra nome="Grassi" valore={consumato.grassi} obiettivo={obiettivo.grassi} colore="bg-limone" />
                </div>

                {sforato > 60 ? (
                  <p className="mt-4 text-sm text-fumo">
                    Ho ridotto i pasti che restano dove potevo. Domani si riparte dall&rsquo;obiettivo
                    pieno: non si recupera.
                  </p>
                ) : null}
              </div>
            ) : null}

            {!giorno || giorno.pasti.length === 0 ? (
              passato ? (
                // Un giorno passato si guarda, non si compone: un menu per
                // martedi' scorso non vuol dire niente, e un pulsante che lo
                // offre e' un invito a sporcare lo storico.
                <div className="scheda mt-5 px-6 py-12 text-center">
                  <h2 className="font-marchio text-2xl text-inchiostro">Quel giorno non c&rsquo;era niente</h2>
                  <p className="mx-auto mt-2 max-w-md text-base text-fumo">
                    Non hai preparato la giornata e non hai registrato nulla.
                  </p>
                </div>
              ) : (
                <form action={generaGiorno} className="scheda mt-5 px-6 py-12 text-center">
                  <input type="hidden" name="data" value={data} />
                  <h2 className="font-marchio text-2xl text-inchiostro">
                    {eOggi ? 'Non c’è ancora la giornata' : 'Questo giorno è da preparare'}
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-base text-fumo">
                    Pesco fra le ricette che hai tenuto, parto da quello che scade in dispensa e
                    metto i tuoi grammi.
                  </p>
                  <button type="submit" className="bottone mt-6 hover:bg-basilico-scuro">
                    Prepara la giornata
                  </button>
                </form>
              )
            ) : (
              <>
                {proposte > 0 && !passato ? (
                  // Si dichiara: "nel piano entra solo quello che hai tenuto"
                  // e' la promessa, e finche' il mazzo e' corto non si puo'
                  // mantenere da sola.
                  <div className="rounded-scheda mt-5 bg-limone-tenue px-5 py-4">
                    <p className="text-sm text-inchiostro">
                      {proposte === 1
                        ? 'Un piatto di oggi l’ho scelto io'
                        : `${proposte} piatti di questo giorno li ho scelti io`}
                      : fra le tue ricette non ce n&rsquo;erano abbastanza.{' '}
                      <Link href="/mazzo" className="font-semibold underline underline-offset-4">
                        Sfoglia e tieni quelle che ti piacciono
                      </Link>
                      .
                    </p>
                  </div>
                ) : null}

                <div className="mt-6 flex flex-col gap-4">
                  {giorno.pasti.map((pasto) => (
                    <SchedaPasto
                      key={pasto.id}
                      pasto={pasto}
                      ricetta={ricette.get(pasto.id)}
                      kcal={kcal.get(pasto.id) ?? 0}
                      tenuta={pasto.ricettaLibro !== null && tenute.has(pasto.ricettaLibro)}
                    />
                  ))}
                </div>

                {passato ? null : (
                  <form action={generaGiorno} className="mt-6">
                    <input type="hidden" name="data" value={data} />
                    <button type="submit" className="bottone-chiaro w-full hover:bg-basilico hover:text-bianco">
                      Rifai la giornata
                    </button>
                  </form>
                )}
              </>
            )}
        </>
      </main>
      <Navigazione attiva="oggi" />
    </div>
  )
}
