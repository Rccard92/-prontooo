import { eq } from 'drizzle-orm'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { db, ricette } from '@prontooo/db'
import { eNostra } from '@prontooo/db/nostre'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { conviventi } from '@/lib/casa/archivio'
import { adattamenti, siPuoFare } from '@/lib/cucina/strumenti'
import { PREFISSO_CATALOGO, carteDi, laScelta } from '@/lib/mazzo/archivio'
import { type Etichettatura, FASCE_MAZZO, NOME_FASCIA, NOME_PORTATA, PORTATE } from '@/lib/mazzo/etichette'
import { NOME_STAGIONE, STAGIONI_ANNO } from '@/lib/mazzo/stagioni'
import { leggiAlimenti, leggiProfilo } from '@/lib/profilo/leggi'
import { vuoleDimagrire } from '@/lib/nutrizione/limiti'
import { daLasciareFuori, elenco } from '@/lib/nutrizione/gusti'
import { conservazione, difficolta } from '@/lib/ricette/conserva'
import { ingredientiDi, laVede } from '@/lib/ricette/mie'
import { porzioniVere } from '@/lib/ricette/porzioni'

import { CartaRicetta } from '../../componenti/carta-ricetta'
import { FaiSenza } from '../../componenti/gusti'
import { Icona, iconaDi } from '../../componenti/icone'
import { Invia } from '../../componenti/invia'
import { durata } from '../../componenti/navigazione'
import { FotoPiatto } from '../../componenti/piatto'
import { ComeLaFaiTu } from '../../componenti/strumenti'
import { Avviso, Bollo, Pagina, Titolino } from '../../componenti/ui'
import { scartaDallaScheda, tieniDallaScheda, togliScelta } from '../../mazzo/azioni'
import { cancellaRicetta, correggiRicetta, rileggi } from '../azioni'

export const dynamic = 'force-dynamic'

function Casella({ nome, accesa, children }: { nome: string; accesa: boolean; children: string }) {
  return (
    <label className="gettone">
      <input type="checkbox" name={nome} value="si" defaultChecked={accesa} className="sr-only" />
      {children}
    </label>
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

  const [[ricetta], ingredienti, scelta, [carta], casa, suo] = await Promise.all([
    db().select().from(ricette).where(eq(ricette.id, numero)).limit(1),
    ingredientiDi(numero),
    laScelta(utenteId, PREFISSO_CATALOGO + numero),
    carteDi([numero]),
    conviventi(utenteId),
    leggiProfilo(utenteId),
  ])

  if (!ricetta || !carta) notFound()

  const usabile = ricetta.posti.length > 0
  const diCasa = ricetta.creataDa !== null && casa.includes(ricetta.creataDa)
  const daCorreggere = diCasa && ricetta.normalizzataIl !== null
  const vocabolario = daCorreggere ? await leggiAlimenti() : []
  const tieni = scelta?.voluta === true
  const etichette = tieni
    ? ({ fasce: scelta.fasce, portata: scelta.portata, lavoro: scelta.lavoro, stagioni: scelta.stagioni } as Etichettatura)
    : carta.proposta
  const kcalTotali = Number(ricetta.kcal ?? 0)
  const porzioni = porzioniVere(ricetta.porzioni, kcalTotali, ricetta.ruolo)
  const aPorzione = (v: string | null) => (v === null ? null : Math.round(Number(v) / porzioni))
  const dura = conservazione(
    ricetta.titolo,
    ingredienti.map((i) => i.gruppo).filter((g): g is string => g !== null),
  )

  // Quello che non ti piace: se fa il piatto la ricetta non si propone, se
  // insaporisce e basta si lascia fuori.
  const nonPiace = suo?.daEvitare ?? []
  const nelPiatto = [
    ...new Set(ingredienti.map((i) => i.alimento).filter((n) => n !== null && nonPiace.includes(n))),
  ].map((n) => n!.toLowerCase())
  const senza = daLasciareFuori(
    ingredienti.filter((i) => i.alimentoId === null).map((i) => i.rigaGrezza),
    nonPiace,
  )

  const gruppi = [...new Set(ingredienti.map((i) => i.gruppo).filter((g): g is string => g !== null))]
  const minuti = [
    ricetta.minutiPreparazione ? `${durata(ricetta.minutiPreparazione)} per preparare` : null,
    ricetta.minutiCottura ? `${durata(ricetta.minutiCottura)} di cottura` : null,
  ].filter(Boolean)

  // Attese comprese: il sito scrive venti minuti e poi la marinatura di due ore.
  const minutiInTutto = ricetta.minutiVeri ?? ricetta.minutiTotali

  const dati = [
    minutiInTutto ? { nome: 'in tutto', valore: durata(minutiInTutto)! } : null,
    ricetta.passaggi.length > 0
      ? {
          nome: 'difficoltà',
          valore: difficolta(minutiInTutto, ingredienti.length, ricetta.passaggi.length),
        }
      : null,
    // Di un fritto non si sa: l'olio scritto e' quello della padella.
    kcalTotali > 0 && usabile && !ricetta.cotture?.includes('fritto')
      ? { nome: 'kcal a porzione', valore: `${aPorzione(ricetta.kcal)}` }
      : null,
    kcalTotali > 0 && usabile && ricetta.proteine !== null
      ? { nome: 'proteine a porzione', valore: `${aPorzione(ricetta.proteine)} g` }
      : null,
    usabile ? { nome: 'dura in frigo', valore: dura.giorni === 1 ? '1 giorno' : `${dura.giorni} giorni` } : null,
    ricetta.porzioni ? { nome: 'porzioni', valore: String(ricetta.porzioni) } : null,
  ].filter((voce) => voce !== null)

  return (
    <Pagina attiva="ricette">
      <div className="relative -mx-5 -mt-[calc(1.5rem+env(safe-area-inset-top))] sm:mx-0 sm:mt-0 sm:overflow-hidden sm:rounded-[2rem]">
        <FotoPiatto src={ricetta.immagineUrl} gruppi={gruppi} className="h-[clamp(17rem,46dvh,26rem)]" subito />
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-28 bg-linear-to-b from-bosco/40 to-transparent" />
        <Link
          href="/ricette"
          aria-label="Tutte le ricette"
          className="tondo absolute top-[calc(1rem+env(safe-area-inset-top))] left-5"
        >
          <Icona nome="indietro" strokeWidth={2.4} />
        </Link>
      </div>

      <div className="relative -mx-5 -mt-9 rounded-t-[2.25rem] bg-fondo px-5 pt-7 sm:mx-0 sm:mt-0 sm:px-1">
        {tieni ? (
          <span className="pillola mb-3 bg-lime text-bosco">
            <Icona nome="cuore" className="size-4" strokeWidth={2.4} />È fra le tue
          </span>
        ) : null}
        <h1 className="font-marchio text-[2.125rem] leading-[1.05] font-extrabold tracking-[-0.035em] text-balance">
          {ricetta.titolo}
        </h1>
        {diCasa ? null : eNostra(ricetta.fonteUrl) ? (
          <p className="mt-2 text-[0.9375rem] text-fumo">Scritta da èProntooo</p>
        ) : (
          <p className="mt-2 text-[0.9375rem] text-fumo">
            Da{' '}
            <a href={ricetta.fonteUrl} className="font-bold text-basilico-scuro underline underline-offset-4">
              {ricetta.fonteNome}
            </a>
          </p>
        )}
        {ricetta.descrizione ? <p className="mt-3 text-base text-fumo">{ricetta.descrizione}</p> : null}

        {dati.length > 0 ? (
          <dl className="mt-5 grid grid-cols-3 gap-2">
            {dati.map((d) => (
              <div key={d.nome} className="flex flex-col-reverse justify-end rounded-controllo bg-bianco px-3 py-3 shadow-appoggio">
                <dt className="text-sm leading-tight text-fumo">{d.nome}</dt>
                <dd className="cifre font-marchio text-lg leading-tight font-bold tracking-[-0.02em]">{d.valore}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {minuti.length > 0 || usabile ? (
          <p className="cifre mt-3 text-sm text-fumo">
            {minuti.length > 0 ? `${minuti.join(' e ')}. ` : ''}
            {usabile ? 'Calorie, difficoltà e durata le stimo io dagli ingredienti.' : ''}
            {usabile && dura.congela ? ' Si congela bene.' : ''}
            {usabile && dura.primaEmeglio ? ' Si può fare il giorno prima.' : ''}
          </p>
        ) : null}

        {ricetta.carta && usabile ? <CartaRicetta carta={ricetta.carta} ruolo={ricetta.ruolo} dimagrire={vuoleDimagrire(suo)} /> : null}

        {tenuta === '1' ? (
          <Avviso tono="verde" className="mt-5">
            Tenuta. Da adesso può uscire nei tuoi pasti.
          </Avviso>
        ) : null}
        {manca === '1' ? (
          <Avviso tono="rosso" className="mt-5">
            Dimmi almeno un pasto in cui la mangeresti.
          </Avviso>
        ) : null}

        {usabile ? (
          <section className="scheda mt-5 p-5">
            <form action={tieniDallaScheda}>
              <input type="hidden" name="ricetta" value={ricetta.id} />
              {/* Tenerla costa un tocco: la proposta e' gia' pronta, e si apre
                  solo se c'e' da correggerla. */}
              <details open={manca === '1'} className="group">
                <summary className="flex min-h-11 items-center gap-3.5">
                  <Bollo icona="cuore" luce={tieni ? 'luce-colazione' : undefined} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-marchio text-xl leading-tight font-bold tracking-[-0.02em]">
                      {tieni ? 'Quando ti va' : 'Tienila nel piano'}
                    </span>
                    <span className="block text-[0.9375rem] text-fumo group-open:hidden">
                      {[
                        etichette.fasce.map((f) => NOME_FASCIA[f]).join(', '),
                        etichette.stagioni.length === 0 || etichette.stagioni.length === 4
                          ? 'tutto l’anno'
                          : etichette.stagioni.map((x) => NOME_STAGIONE[x].toLowerCase()).join(', '),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <Icona nome="giu" className="size-4.5 text-fumo transition-transform group-open:rotate-180" strokeWidth={2.2} />
                </summary>
                <div className="grid gap-5 pt-5 pb-1">
                  <fieldset>
                    <legend className="nome-campo">Quando la mangi</legend>
                    <div className="flex flex-wrap gap-2">
                      {FASCE_MAZZO.map((f) => (
                        <Casella key={f} nome={`fascia-${f}`} accesa={etichette.fasce.includes(f)}>
                          {NOME_FASCIA[f]}
                        </Casella>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend className="nome-campo">In che stagione</legend>
                    <div className="flex flex-wrap gap-2">
                      {STAGIONI_ANNO.map((s) => (
                        <Casella
                          key={s}
                          nome={`stagione-${s}`}
                          accesa={etichette.stagioni.length === 0 || etichette.stagioni.includes(s)}
                        >
                          {NOME_STAGIONE[s]}
                        </Casella>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend className="nome-campo">Fuori casa</legend>
                    <Casella nome="lavoro" accesa={etichette.lavoro}>
                      Si porta in ufficio
                    </Casella>
                  </fieldset>
                  <label>
                    <span className="nome-campo">Cos&rsquo;è</span>
                    <select name="portata" defaultValue={etichette.portata ?? ''} className="campo">
                      {PORTATE.map((p) => (
                        <option key={p} value={p}>
                          {NOME_PORTATA[p]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </details>
              <button type="submit" className={`mt-4 w-full ${tieni ? 'bottone-chiaro min-h-13' : 'bottone'}`}>
                {tieni ? 'Salva' : 'Tienila'}
              </button>
            </form>

            {scelta === null ? (
              <form action={scartaDallaScheda} className="mt-1 text-center">
                <input type="hidden" name="ricetta" value={ricetta.id} />
                <button type="submit" className="bottone-testo text-fumo">
                  Non propormela mai
                </button>
              </form>
            ) : (
              <form action={togliScelta} className="mt-1 text-center">
                <input type="hidden" name="chiave" value={PREFISSO_CATALOGO + ricetta.id} />
                <button type="submit" className="bottone-testo text-pomodoro">
                  {tieni ? 'Toglila dalle mie' : 'L’avevi scartata: rimettila nel mazzo'}
                </button>
              </form>
            )}
          </section>
        ) : null}

        <Titolino accanto={ingredienti.length > 0 ? String(ingredienti.length) : undefined}>Ingredienti</Titolino>

        {ricetta.normalizzataIl === null ? (
          <Avviso tono="rosso" className="mb-3">
            <p>
              Gli ingredienti non li ho ancora letti: di questa ricetta non so gli allergeni. Non
              fidarti di questa pagina per decidere se puoi mangiarla.
            </p>
            <form action={rileggi} className="mt-3">
              <input type="hidden" name="ricetta" value={ricetta.id} />
              <Invia attesa="La leggo…" className="bottone-chiaro bg-bianco text-pomodoro">
                Leggila adesso
              </Invia>
            </form>
            {letta === 'no' ? <p className="mt-2 font-bold">Non ci sono riuscito. Riprova fra poco.</p> : null}
          </Avviso>
        ) : usabile ? null : (
          <Avviso className="mb-3">
            Questa non la metto nel piano: qualche ingrediente non l&rsquo;ho capito, o sono troppo
            pochi per farne un pasto. Gli allergeni qui non li garantisco.
            {diCasa ? ' Correggilo qui sotto e ci entra.' : ' Puoi cucinarla lo stesso da qui.'}
          </Avviso>
        )}

        {nelPiatto.length > 0 ? (
          <Avviso className="mb-3">
            Non ti piace: <strong>{elenco(nelPiatto)}</strong>. Per questo nel piano non la metto.
          </Avviso>
        ) : null}
        <FaiSenza nomi={senza} className="mb-3" />

        <ul className="scheda divide-y divide-bordo px-4">
          {ingredienti.map((riga) => (
            <li key={riga.id} className="flex min-h-14 items-center gap-3.5 py-2.5">
              <Bollo icona={iconaDi(riga.gruppo)} className="size-9" />
              <span className="cifre min-w-0 flex-1 leading-snug">{riga.rigaGrezza}</span>
            </li>
          ))}
        </ul>

        {daCorreggere ? (
          <details className="scheda group mt-3" open={!usabile}>
            <summary className="flex min-h-15 items-center gap-3 px-4 font-bold">
              <Icona nome="matita" className="size-5 text-basilico" />
              <span className="flex-1">Correggi quello che ho capito</span>
              <Icona nome="giu" className="size-4.5 text-fumo transition-transform group-open:rotate-180" strokeWidth={2.2} />
            </summary>
            <datalist id="vocabolario-ricetta">
              {vocabolario.map((a) => (
                <option key={a.id} value={a.nome} />
              ))}
            </datalist>
            <form action={correggiRicetta} className="grid gap-4 px-4 pt-1 pb-5">
              <input type="hidden" name="ricetta" value={ricetta.id} />
              {ingredienti.map((i) => (
                <div key={i.id}>
                  <p className="cifre mb-1.5 text-[0.9375rem] text-fumo">{i.rigaGrezza}</p>
                  <div className="flex gap-2">
                    <input
                      name={`alimento-${i.id}`}
                      defaultValue={i.alimento ?? ''}
                      list="vocabolario-ricetta"
                      placeholder="non conta"
                      aria-label={`Alimento per ${i.rigaGrezza}`}
                      className="campo min-w-0 flex-1"
                    />
                    <input
                      name={`grammi-${i.id}`}
                      defaultValue={i.grammi === null ? '' : Math.round(Number(i.grammi))}
                      inputMode="decimal"
                      placeholder="g"
                      aria-label={`Grammi per ${i.rigaGrezza}`}
                      className="campo cifre w-22 shrink-0 text-right"
                    />
                  </div>
                </div>
              ))}
              <p className="text-sm text-fumo">
                Una riga lasciata vuota vale come sale o acqua: non entra negli allergeni. Lasciala
                vuota solo se è così.
              </p>
              <button type="submit" className="bottone w-full">
                Salva le correzioni
              </button>
            </form>
          </details>
        ) : null}

        <Titolino>Come si fa</Titolino>
        {siPuoFare(ricetta.cotture, suo?.strumenti) ? null : (
          <Avviso className="mb-3">
            Per questa ti manca uno strumento, quindi nel piano non la metto. Se ce l&rsquo;hai,{' '}
            <Link href="/profilo?apri=cucina#cucina" className="font-bold underline underline-offset-4">
              dimmelo nel profilo
            </Link>
            .
          </Avviso>
        )}
        <ComeLaFaiTu voci={adattamenti(ricetta.cotture, suo?.strumenti)} className="mb-3" />
        {ricetta.passaggi.length === 0 ? (
          <Avviso tono="chiaro" className="bg-bianco">
            La fonte non pubblica i passaggi in modo leggibile. Aprila sul sito.
          </Avviso>
        ) : (
          <ol className="scheda flex flex-col gap-6 p-5">
            {ricetta.passaggi.map((passo, indice) => (
              <li key={indice} className="flex gap-4">
                <span className="cifre foglia flex size-10 shrink-0 items-center justify-center bg-basilico-tenue font-marchio text-lg font-bold text-basilico-scuro">
                  {indice + 1}
                </span>
                <p className="min-w-0 flex-1 pt-1.5 text-[1.0625rem] leading-relaxed">{passo}</p>
              </li>
            ))}
          </ol>
        )}

        {diCasa ? (
          <div className="mt-6 px-1 text-center">
            <p className="text-[0.9375rem] text-fumo">Scritta in casa: la vede solo chi abita con te.</p>
            {ricetta.creataDa === utenteId ? (
              <form action={cancellaRicetta}>
                <input type="hidden" name="ricetta" value={ricetta.id} />
                <button type="submit" className="bottone-testo text-pomodoro">
                  Cancella la ricetta
                </button>
              </form>
            ) : null}
          </div>
        ) : null}
      </div>
    </Pagina>
  )
}
