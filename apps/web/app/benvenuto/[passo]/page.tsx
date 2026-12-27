import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { PASSI_TOTALI, SOTTOTITOLO, TITOLO, ePasso, numeroDi } from '@/lib/benvenuto/passi'
import { esclusioniSuggeriteDa } from '@/lib/nutrizione/condizioni'
import {
  ATTIVITA,
  type DatiCorpo,
  NOME_ATTIVITA,
  NOME_OBIETTIVO,
  OBIETTIVI,
  datiCompleti,
  fabbisognoDi,
} from '@/lib/nutrizione/fabbisogno'
import { conteggio } from '@/lib/mazzo/archivio'
import { GIORNI, leggiProfilo } from '@/lib/profilo/leggi'
import { FASCE, NOME_FASCIA } from '@/lib/ricette/fasce'

import { Condizioni, CosaTogliere } from '../../componenti/salute'
import {
  preparaPrimaSettimana,
  salvaCondizioni,
  salvaCorpo,
  salvaEsclusioni,
  salvaMovimento,
  salvaPasti,
} from '../azioni'

export const dynamic = 'force-dynamic'

const campo =
  'rounded-controllo w-full border border-bordo bg-fondo px-3 py-2.5 text-base text-inchiostro outline-none focus:border-basilico'

const scelta = 'rounded-controllo flex cursor-pointer items-start gap-3 px-4 py-3'
const normale = `${scelta} bg-fondo hover:bg-basilico-tenue`
const proposto = `${scelta} bg-limone-tenue`

export default async function Benvenuto({
  params,
  searchParams,
}: {
  params: Promise<{ passo: string }>
  searchParams: Promise<{ errore?: string }>
}) {
  const { passo } = await params

  if (!ePasso(passo)) notFound()

  const { errore } = await searchParams
  const utenteId = await utenteObbligatorio()
  const p = await leggiProfilo(utenteId)

  // Non si salta avanti: senza i dati del corpo gli altri passi non hanno
  // niente su cui appoggiarsi.
  if (passo !== 'corpo' && (p?.eta === null || p?.eta === undefined)) redirect('/benvenuto/corpo')

  const corpo: Partial<DatiCorpo> = {
    sesso: (p?.sesso ?? undefined) as DatiCorpo['sesso'] | undefined,
    eta: p?.eta ?? undefined,
    altezza: p?.altezza ?? undefined,
    pesoKg: p?.pesoKg === null || p?.pesoKg === undefined ? undefined : Number(p.pesoKg),
    attivita: (p?.attivita ?? undefined) as DatiCorpo['attivita'] | undefined,
    obiettivo: (p?.obiettivo ?? undefined) as DatiCorpo['obiettivo'] | undefined,
  }

  const conto = datiCompleti(corpo) ? fabbisognoDi(corpo) : null

  // Il passo prima ha appena chiesto come stai: se quello che hai acceso
  // propone un'esclusione, la proposta compare qui, accanto alla sua casella.
  // Proposta, non spunta: il divieto lo decidi tu.
  const suggerite = esclusioniSuggeriteDa(p?.condizioni ?? [])

  const mazzi =
    passo === 'ricette'
      ? await Promise.all([conteggio(utenteId, 'leggeri'), conteggio(utenteId, 'piatti')])
      : null

  return (
    <div className="flex min-h-dvh flex-col bg-fondo">
      <header className="border-b border-bordo bg-bianco/90 px-4 py-4 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
          <span className="font-marchio text-2xl leading-none text-inchiostro">èProntooo</span>
          <span className="cifre text-sm text-fumo">
            {numeroDi(passo)} di {PASSI_TOTALI}
          </span>
        </div>

        <div className="mx-auto mt-3 flex max-w-xl gap-1">
          {Array.from({ length: PASSI_TOTALI }, (_, i) => (
            <span
              key={i}
              className={`h-1 flex-1 rounded-full ${i < numeroDi(passo) ? 'bg-basilico' : 'bg-fondo'}`}
            />
          ))}
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="font-marchio text-3xl text-inchiostro">{TITOLO[passo]}</h1>
        <p className="mt-2 text-base text-fumo">{SOTTOTITOLO[passo]}</p>

        {errore ? (
          <p className="rounded-controllo mt-5 bg-pomodoro-tenue px-4 py-3 text-sm text-pomodoro">
            {errore}
          </p>
        ) : null}

        {passo === 'corpo' ? (
          <form action={salvaCorpo} className="mt-6 flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-sm font-semibold text-inchiostro">Sesso</span>
                <select name="sesso" defaultValue={corpo.sesso ?? 'uomo'} className={`${campo} mt-1.5`}>
                  <option value="uomo">Uomo</option>
                  <option value="donna">Donna</option>
                </select>
              </label>
              <label className="block">
                <span className="block text-sm font-semibold text-inchiostro">Età</span>
                <input
                  type="number"
                  name="eta"
                  min={14}
                  max={100}
                  required
                  defaultValue={corpo.eta ?? ''}
                  className={`${campo} cifre mt-1.5`}
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-sm font-semibold text-inchiostro">Altezza in cm</span>
                <input
                  type="number"
                  name="altezza"
                  min={120}
                  max={230}
                  required
                  defaultValue={corpo.altezza ?? ''}
                  className={`${campo} cifre mt-1.5`}
                />
              </label>
              <label className="block">
                <span className="block text-sm font-semibold text-inchiostro">Peso in kg</span>
                <input
                  type="text"
                  name="peso"
                  inputMode="decimal"
                  required
                  defaultValue={corpo.pesoKg ?? ''}
                  className={`${campo} cifre mt-1.5`}
                />
              </label>
            </div>

            <button type="submit" className="bottone mt-2 w-full hover:bg-basilico-scuro">
              Avanti
            </button>
          </form>
        ) : null}

        {passo === 'movimento' ? (
          <form action={salvaMovimento} className="mt-6 flex flex-col gap-5">
            <fieldset>
              <legend className="text-sm font-semibold text-inchiostro">In una settimana</legend>
              <div className="mt-2 flex flex-col gap-2">
                {ATTIVITA.map((a) => (
                  <label key={a} className={normale}>
                    <input
                      type="radio"
                      name="attivita"
                      value={a}
                      defaultChecked={(corpo.attivita ?? 'moderato') === a}
                      className="mt-0.5 size-5 shrink-0 accent-basilico"
                    />
                    <span className="text-base text-inchiostro">{NOME_ATTIVITA[a]}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-sm font-semibold text-inchiostro">Cosa vuoi ottenere</legend>
              <div className="mt-2 flex flex-col gap-2">
                {OBIETTIVI.map((o) => (
                  <label key={o} className={normale}>
                    <input
                      type="radio"
                      name="obiettivo"
                      value={o}
                      defaultChecked={(corpo.obiettivo ?? 'mantenere') === o}
                      className="mt-0.5 size-5 shrink-0 accent-basilico"
                    />
                    <span className="text-base text-inchiostro">{NOME_OBIETTIVO[o]}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <button type="submit" className="bottone w-full hover:bg-basilico-scuro">
              Avanti
            </button>
          </form>
        ) : null}

        {passo === 'togliere' ? (
          <form action={salvaEsclusioni} className="mt-6 flex flex-col gap-4">
            {conto ? (
              <p className="rounded-controllo bg-basilico-tenue px-4 py-3 text-sm text-basilico-scuro">
                Coi tuoi numeri vengono <strong className="cifre">{conto.giornaliero} kcal</strong> al
                giorno, con {conto.proteine} g di proteine. Da qui escono i grammi dei pasti.
              </p>
            ) : null}

            <CosaTogliere
              esclusioni={p?.esclusioni ?? []}
              attenuazioni={p?.attenuazioni ?? []}
              suggerite={suggerite}
            />

            <p className="text-sm text-fumo">
              {suggerite.length > 0
                ? 'Quella in giallo te la propone una condizione che hai appena acceso: è un suggerimento, non l’ho spuntata io. Se non devi togliere niente, vai avanti così.'
                : 'Se non devi togliere niente, vai avanti così.'}
            </p>

            <button type="submit" className="bottone w-full hover:bg-basilico-scuro">
              Avanti
            </button>
          </form>
        ) : null}

        {passo === 'salute' ? (
          <form action={salvaCondizioni} className="mt-6 flex flex-col gap-4">
            <Condizioni accese={p?.condizioni ?? []} regoleSpente={p?.regoleSpente ?? []} />

            <p className="rounded-controllo bg-limone-tenue px-4 py-3 text-sm text-inchiostro">
              Nessuna di queste toglie un alimento per sempre: spostano quanto spesso esce. E si
              cambiano quando vuoi dal profilo.
            </p>

            <button type="submit" className="bottone w-full hover:bg-basilico-scuro">
              Avanti
            </button>
          </form>
        ) : null}

        {passo === 'pasti' ? (
          <form action={salvaPasti} className="mt-6 flex flex-col gap-6">
            <fieldset>
              <legend className="text-sm font-semibold text-inchiostro">Quali pasti preparo</legend>
              <div className="mt-2 flex flex-col gap-2">
                {FASCE.map((f) => (
                  <label key={f} className={normale}>
                    <input
                      type="checkbox"
                      name={`fascia-${f}`}
                      value="si"
                      defaultChecked={!p || p.fasceAttive.length === 0 || p.fasceAttive.includes(f)}
                      className="mt-0.5 size-5 shrink-0 accent-basilico"
                    />
                    <span className="text-base text-inchiostro">{NOME_FASCIA[f]}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-sm font-semibold text-inchiostro">
                Quando porti il pranzo con te
              </legend>
              <p className="mt-1 text-sm text-fumo">
                In quei giorni pesco prima fra i piatti che segni per l&rsquo;ufficio.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {GIORNI.map((g, i) => (
                  <label key={g} className="cursor-pointer">
                    <input
                      type="checkbox"
                      name={`fuori-${i}`}
                      value="si"
                      defaultChecked={p?.giorniFuoriPranzo.includes(i) ?? false}
                      className="peer sr-only"
                    />
                    <span className="pillola bg-bianco text-fumo peer-checked:bg-basilico peer-checked:text-bianco peer-focus-visible:outline-2 peer-focus-visible:outline-basilico">
                      {g.slice(0, 3)}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="block">
              <span className="block text-sm font-semibold text-inchiostro">
                Per quante persone cucini
              </span>
              <span className="mt-1 block text-sm text-fumo">
                Conta te e chi mangia le stesse cose. Le calorie restano le tue: si moltiplicano la
                spesa e quello che va in pentola.
              </span>
              <input
                type="number"
                name="persone"
                min={1}
                max={8}
                defaultValue={p?.persone ?? 1}
                className={`${campo} cifre mt-2`}
              />
            </label>

            <div className="grid grid-cols-2 gap-4">
              {(['pranzo', 'cena'] as const).map((f) => (
                <label key={f} className="block">
                  <span className="block text-sm font-semibold text-inchiostro">
                    Minuti per {f === 'pranzo' ? 'il pranzo' : 'la cena'}
                  </span>
                  <input
                    type="number"
                    name={`minuti-${f}`}
                    min={5}
                    max={240}
                    step={5}
                    defaultValue={p?.minutiMassimi[f] ?? (f === 'pranzo' ? 45 : 40)}
                    className={`${campo} cifre mt-1.5`}
                  />
                </label>
              ))}
            </div>

            <button type="submit" className="bottone w-full hover:bg-basilico-scuro">
              Avanti
            </button>
          </form>
        ) : null}

        {mazzi ? (
          <div className="mt-6 flex flex-col gap-4">
            {(
              [
                ['leggeri', 'Colazioni e merende', 6, mazzi[0]],
                ['piatti', 'Pranzi e cene', 15, mazzi[1]],
              ] as const
            ).map(([tipo, nome, bastano, conto]) => (
              <section key={tipo} className="scheda p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-marchio text-xl text-inchiostro">{nome}</h2>
                  <p className="cifre text-sm text-fumo">
                    {conto.volute} {conto.volute === 1 ? 'tenuta' : 'tenute'}
                  </p>
                </div>
                <p className="mt-1 text-sm text-fumo">
                  {conto.volute >= bastano
                    ? 'Bastano per cominciare. Più ne tieni, meno si ripetono.'
                    : `Con ${bastano} si comincia bene.`}
                </p>
                <Link
                  href={`/mazzo/${tipo}?benvenuto=1`}
                  className={`${conto.volute >= bastano ? 'bottone-chiaro' : 'bottone hover:bg-basilico-scuro'} mt-4 w-full`}
                >
                  {conto.viste === 0 ? 'Inizia a sfogliare' : 'Continua a sfogliare'}
                </Link>
              </section>
            ))}

            <form action={preparaPrimaSettimana} className="mt-2">
              <button
                type="submit"
                className={`${mazzi[0].volute + mazzi[1].volute > 0 ? 'bottone hover:bg-basilico-scuro' : 'bottone-chiaro'} w-full`}
              >
                Prepara i miei pasti
              </button>
            </form>
            <p className="text-sm text-fumo">
              Puoi farlo anche subito: dove le tue ricette non bastano ci metto io una proposta, e
              te lo scrivo sopra. Le altre le sfogli quando vuoi da Ricette.
            </p>
          </div>
        ) : null}
      </main>
    </div>
  )
}
