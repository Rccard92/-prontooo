import { eq } from 'drizzle-orm'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { db, ricette } from '@prontooo/db'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { conviventi } from '@/lib/casa/archivio'
import { PREFISSO_CATALOGO, carteDi, laScelta } from '@/lib/mazzo/archivio'
import { FASCE_MAZZO, NOME_FASCIA, NOME_PORTATA, PORTATE } from '@/lib/mazzo/etichette'
import { NOME_STAGIONE, STAGIONI_ANNO } from '@/lib/mazzo/stagioni'
import { leggiAlimenti } from '@/lib/profilo/leggi'
import { conservazione, difficolta } from '@/lib/ricette/conserva'
import { ingredientiDi, laVede } from '@/lib/ricette/mie'
import { porzioniVere } from '@/lib/ricette/porzioni'

import { Navigazione, durata } from '../../componenti/navigazione'
import { scartaDallaScheda, tieniDallaScheda, togliScelta } from '../../mazzo/azioni'
import { cancellaRicetta, correggiRicetta, rileggi } from '../azioni'

export const dynamic = 'force-dynamic'

const campo =
  'rounded-controllo w-full border border-bordo bg-bianco px-3 py-2 text-base text-inchiostro outline-none focus:border-basilico'

function Casella({ nome, valore = 'si', accesa, children }: { nome: string; valore?: string; accesa: boolean; children: string }) {
  return (
    <label className="cursor-pointer">
      <input type="checkbox" name={nome} value={valore} defaultChecked={accesa} className="peer sr-only" />
      <span className="pillola bg-bianco text-fumo peer-checked:bg-basilico peer-checked:text-bianco peer-focus-visible:outline-2 peer-focus-visible:outline-basilico">
        {children}
      </span>
    </label>
  )
}

function Dato({ nome, valore }: { nome: string; valore: string }) {
  return (
    <div className="rounded-controllo bg-fondo px-4 py-3">
      <dt className="text-xs font-semibold text-fumo">{nome}</dt>
      <dd className="cifre mt-0.5 text-base font-bold text-inchiostro">{valore}</dd>
    </div>
  )
}

export default async function PaginaRicetta({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ manca?: string; tenuta?: string; letta?: string }>
}) {
  const utenteId = await utenteObbligatorio()
  const { id } = await params
  const { manca, tenuta, letta } = await searchParams
  const numero = Number(id)

  if (!Number.isInteger(numero) || numero <= 0) notFound()

  if (!(await laVede(utenteId, numero))) notFound()

  const [[ricetta], ingredienti, scelta, [carta], casa] = await Promise.all([
    db().select().from(ricette).where(eq(ricette.id, numero)).limit(1),
    ingredientiDi(numero),
    laScelta(utenteId, PREFISSO_CATALOGO + numero),
    carteDi([numero]),
    conviventi(utenteId),
  ])

  if (!ricetta || !carta) notFound()

  const usabile = ricetta.posti.length > 0
  const diCasa = ricetta.creataDa !== null && casa.includes(ricetta.creataDa)
  const daCorreggere = diCasa && ricetta.normalizzataIl !== null
  const vocabolario = daCorreggere ? await leggiAlimenti() : []
  const tieni = scelta?.voluta === true
  const etichette = tieni
    ? { fasce: scelta.fasce, portata: scelta.portata, lavoro: scelta.lavoro, stagioni: scelta.stagioni }
    : carta.proposta
  const kcalTotali = Number(ricetta.kcal ?? 0)
  const porzioni = porzioniVere(ricetta.porzioni, kcalTotali, ricetta.ruolo)
  const aPorzione = (v: string | null) => (v === null ? null : Math.round(Number(v) / porzioni))
  const dura = conservazione(
    ricetta.titolo,
    ingredienti.map((i) => i.gruppo).filter((g): g is string => g !== null),
  )

  const dati = [
    ricetta.minutiTotali ? { nome: 'In tutto', valore: durata(ricetta.minutiTotali)! } : null,
    ricetta.minutiPreparazione
      ? { nome: 'Preparazione', valore: durata(ricetta.minutiPreparazione)! }
      : null,
    ricetta.minutiCottura ? { nome: 'Cottura', valore: durata(ricetta.minutiCottura)! } : null,
    ricetta.porzioni ? { nome: 'Porzioni', valore: String(ricetta.porzioni) } : null,
    kcalTotali > 0 && usabile ? { nome: 'Kcal a porzione', valore: `${aPorzione(ricetta.kcal)}` } : null,
    kcalTotali > 0 && usabile && ricetta.proteine !== null
      ? { nome: 'Proteine', valore: `${aPorzione(ricetta.proteine)} g` }
      : null,
    ricetta.passaggi.length > 0
      ? {
          nome: 'Difficoltà',
          valore: difficolta(ricetta.minutiTotali, ingredienti.length, ricetta.passaggi.length),
        }
      : null,
    usabile
      ? { nome: 'In frigo', valore: dura.giorni === 1 ? 'un giorno' : `${dura.giorni} giorni` }
      : null,
  ].filter((voce) => voce !== null)

  return (
    <div className="min-h-dvh bg-fondo">
      <main className="mx-auto w-full max-w-4xl px-4 pt-6 pb-28 sm:px-6 sm:pt-10">
        <Link href="/ricette" className="text-sm font-semibold text-basilico-scuro">
          Tutte le ricette
        </Link>
        <article className="scheda mt-3 overflow-hidden">
          {ricetta.immagineUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- le foto arrivano da domini arbitrari
            <img
              src={ricetta.immagineUrl}
              alt=""
              className="h-[clamp(12rem,34vw,22rem)] w-full object-cover"
            />
          ) : null}

          <div className="p-6 sm:p-10">
            <h1 className="font-marchio text-[clamp(1.9rem,5vw,3rem)] leading-tight text-inchiostro">
              {ricetta.titolo}
            </h1>

            {ricetta.descrizione ? (
              <p className="mt-3 max-w-2xl text-base text-fumo">{ricetta.descrizione}</p>
            ) : null}

            {dati.length > 0 ? (
              <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {dati.map((voce) => (
                  <Dato key={voce.nome} nome={voce.nome} valore={voce.valore} />
                ))}
              </dl>
            ) : null}

            {usabile ? (
              <>
                <p className="mt-3 text-sm text-fumo">
                  Calorie, difficoltà e durata le stimo io dagli ingredienti
                  {dura.congela ? '. Si congela bene' : ''}
                  {dura.primaEmeglio ? '. Si può fare il giorno prima' : ''}.
                </p>

                <section className="rounded-scheda mt-6 bg-fondo p-5">
                  <h2 className="font-marchio text-xl text-inchiostro">
                    {tieni ? 'È fra le tue' : 'Tienila nel piano'}
                  </h2>
                  {tenuta === '1' ? (
                    <p role="status" className="mt-2 text-sm font-semibold text-basilico-scuro">
                      Tenuta. Da adesso può uscire nei tuoi pasti.
                    </p>
                  ) : null}
                  {manca === '1' ? (
                    <p role="alert" className="mt-2 text-sm font-semibold text-pomodoro">
                      Dimmi almeno un pasto in cui la mangeresti.
                    </p>
                  ) : null}

                  <form action={tieniDallaScheda} className="mt-4 flex flex-col gap-4">
                    <input type="hidden" name="ricetta" value={ricetta.id} />
                    <fieldset>
                      <legend className="text-sm font-semibold text-inchiostro">Quando la mangi</legend>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {FASCE_MAZZO.map((f) => (
                          <Casella key={f} nome={`fascia-${f}`} accesa={etichette.fasce.includes(f)}>
                            {NOME_FASCIA[f]}
                          </Casella>
                        ))}
                      </div>
                    </fieldset>
                    <fieldset>
                      <legend className="text-sm font-semibold text-inchiostro">In che stagione</legend>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {STAGIONI_ANNO.map((s) => (
                          <Casella
                            key={s}
                            nome={`stagione-${s}`}
                            accesa={etichette.stagioni.length === 0 || etichette.stagioni.includes(s)}
                          >
                            {NOME_STAGIONE[s]}
                          </Casella>
                        ))}
                        <Casella nome="lavoro" accesa={etichette.lavoro}>
                          Si porta in ufficio
                        </Casella>
                      </div>
                    </fieldset>
                    <label className="block text-sm font-semibold text-inchiostro">
                      Cos&rsquo;è
                      <select name="portata" defaultValue={etichette.portata ?? ''} className={`${campo} mt-1.5`}>
                        {PORTATE.map((p) => (
                          <option key={p} value={p}>
                            {NOME_PORTATA[p]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button type="submit" className="bottone hover:bg-basilico-scuro">
                      {tieni ? 'Salva' : 'Tienila'}
                    </button>
                  </form>

                  {scelta === null ? (
                    <form action={scartaDallaScheda} className="mt-3">
                      <input type="hidden" name="ricetta" value={ricetta.id} />
                      <button type="submit" className="text-sm font-semibold text-fumo">
                        Non propormela mai
                      </button>
                    </form>
                  ) : (
                    <form action={togliScelta} className="mt-3">
                      <input type="hidden" name="chiave" value={PREFISSO_CATALOGO + ricetta.id} />
                      <button type="submit" className="text-sm font-semibold text-pomodoro">
                        {tieni ? 'Toglila dalle mie' : 'L’avevi scartata: rimettila nel mazzo'}
                      </button>
                    </form>
                  )}
                </section>
              </>
            ) : null}

            <div className="mt-10 lg:grid lg:grid-cols-[20rem_1fr] lg:gap-12">
              <section>
                <h2 className="font-marchio text-2xl text-inchiostro">Ingredienti</h2>

                <ul className="mt-4 flex flex-col gap-1">
                  {ingredienti.map((riga) => (
                    <li
                      key={riga.id}
                      className="rounded-controllo bg-fondo px-4 py-2.5 text-base text-inchiostro"
                    >
                      {riga.rigaGrezza}
                    </li>
                  ))}
                </ul>

                {ricetta.normalizzataIl === null ? (
                  <div className="rounded-controllo bg-pomodoro-tenue mt-4 px-4 py-3 text-sm text-pomodoro">
                    <p>
                      Gli ingredienti non li ho ancora letti: di questa ricetta non so gli allergeni.
                      Non fidarti di questa pagina per decidere se puoi mangiarla.
                    </p>
                    <form action={rileggi} className="mt-2">
                      <input type="hidden" name="ricetta" value={ricetta.id} />
                      <button type="submit" className="font-semibold underline underline-offset-4">
                        Leggila adesso
                      </button>
                    </form>
                    {letta === 'no' ? (
                      <p role="alert" className="mt-2 font-semibold">
                        Non ci sono riuscito. Riprova fra poco.
                      </p>
                    ) : null}
                  </div>
                ) : usabile ? null : (
                  <p className="rounded-controllo bg-limone-tenue mt-4 px-4 py-3 text-sm text-inchiostro">
                    Questa non la metto nel piano: qualche ingrediente non l&rsquo;ho capito, o sono
                    troppo pochi per farne un pasto. Gli allergeni qui non li garantisco.
                    {diCasa ? ' Correggilo qui sotto e ci entra.' : ' Puoi cucinarla lo stesso da qui.'}
                  </p>
                )}

                {daCorreggere ? (
                  <details className="mt-4" open={!usabile}>
                    <summary className="cursor-pointer text-sm font-semibold text-basilico-scuro">
                      Correggi quello che ho capito
                    </summary>
                    <datalist id="vocabolario-ricetta">
                      {vocabolario.map((a) => (
                        <option key={a.id} value={a.nome} />
                      ))}
                    </datalist>
                    <form action={correggiRicetta} className="mt-3 flex flex-col gap-3">
                      <input type="hidden" name="ricetta" value={ricetta.id} />
                      {ingredienti.map((i) => (
                        <div key={i.id} className="rounded-controllo bg-fondo p-3">
                          <p className="text-sm text-fumo">{i.rigaGrezza}</p>
                          <div className="mt-2 flex gap-2">
                            <input
                              name={`alimento-${i.id}`}
                              defaultValue={i.alimento ?? ''}
                              list="vocabolario-ricetta"
                              placeholder="non conta"
                              aria-label={`Alimento per ${i.rigaGrezza}`}
                              className={campo}
                            />
                            <input
                              name={`grammi-${i.id}`}
                              defaultValue={i.grammi === null ? '' : Math.round(Number(i.grammi))}
                              inputMode="decimal"
                              placeholder="g"
                              aria-label={`Grammi per ${i.rigaGrezza}`}
                              className={`${campo} cifre max-w-20 text-right`}
                            />
                          </div>
                        </div>
                      ))}
                      <p className="text-sm text-fumo">
                        Una riga lasciata vuota vale come sale o acqua: non entra negli allergeni.
                        Lasciala vuota solo se è così.
                      </p>
                      <button type="submit" className="bottone-chiaro">
                        Salva le correzioni
                      </button>
                    </form>
                  </details>
                ) : null}
              </section>

              <section className="mt-10 lg:mt-0">
                <h2 className="font-marchio text-2xl text-inchiostro">Come si fa</h2>

                {ricetta.passaggi.length === 0 ? (
                  <p className="mt-4 text-base text-fumo">
                    La fonte non pubblica i passaggi in modo leggibile. Aprila sul sito.
                  </p>
                ) : (
                  <ol className="mt-4 flex flex-col gap-5">
                    {ricetta.passaggi.map((passo, indice) => (
                      <li key={indice} className="flex gap-4">
                        <span className="cifre bg-basilico-tenue text-basilico-scuro flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold">
                          {indice + 1}
                        </span>
                        <p className="pt-1 text-base leading-relaxed text-inchiostro">{passo}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>

            {diCasa ? (
              <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-bordo pt-5 text-sm text-fumo">
                <p>Scritta in casa: la vede solo chi abita con te.</p>
                {ricetta.creataDa === utenteId ? (
                  <form action={cancellaRicetta}>
                    <input type="hidden" name="ricetta" value={ricetta.id} />
                    <button type="submit" className="font-semibold text-pomodoro">
                      Cancella la ricetta
                    </button>
                  </form>
                ) : null}
              </div>
            ) : (
                <p className="mt-10 border-t border-bordo pt-5 text-sm text-fumo">
                  Da{' '}
                  <a
                    href={ricetta.fonteUrl}
                    className="text-basilico-scuro font-semibold underline underline-offset-4"
                  >
                    {ricetta.fonteNome}
                  </a>
                </p>
            )}
          </div>
        </article>
      </main>
      <Navigazione attiva="ricette" />
    </div>
  )
}
