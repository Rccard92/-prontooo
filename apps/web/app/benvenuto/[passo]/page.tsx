import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { PASSI, PASSI_TOTALI, type Passo, SOTTOTITOLO, TITOLO, ePasso, numeroDi } from '@/lib/benvenuto/passi'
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
import { NOME_FASCIA_BMI, leggiBmi } from '@/lib/nutrizione/bmi'
import { conteggio } from '@/lib/mazzo/archivio'
import { leggiProfilo } from '@/lib/profilo/leggi'
import { FASCE, NOME_FASCIA } from '@/lib/ricette/fasce'

import { Contatore } from '../../componenti/contatore'
import { NonMiPiace } from '../../componenti/gusti'
import { Icona, type NomeIcona } from '../../componenti/icone'
import { Invia } from '../../componenti/invia'
import { Marchio } from '../../componenti/marchio'
import { Misura, Sesso } from '../../componenti/misure'
import { Condizioni, CosaTogliere } from '../../componenti/salute'
import { GiorniFuori } from '../../componenti/settimana'
import { PranziECene } from '../../componenti/pranzi-cene'
import { SceltaStrumenti } from '../../componenti/strumenti'
import { SceltaSupermercati } from '../../componenti/supermercati'
import { Avviso, Barra, Bollo, luceDi } from '../../componenti/ui'
import {
  preparaPrimaSettimana,
  salvaCondizioni,
  salvaCorpo,
  salvaCucina,
  salvaEsclusioni,
  salvaMovimento,
  salvaNonMiPiace,
  salvaPasti,
  salvaSpesa,
} from '../azioni'

export const dynamic = 'force-dynamic'

const ASPETTO: Record<Passo, { icona: NomeIcona; luce: string }> = {
  corpo: { icona: 'corpo', luce: 'luce-colazione' },
  movimento: { icona: 'corsa', luce: 'luce-spuntino' },
  salute: { icona: 'salute', luce: 'luce-merenda' },
  togliere: { icona: 'vietato', luce: 'luce-pranzo' },
  gusti: { icona: 'verdura', luce: 'luce-colazione' },
  cucina: { icona: 'pentola', luce: 'luce-merenda' },
  pasti: { icona: 'oggi', luce: 'luce-colazione' },
  spesa: { icona: 'negozio', luce: 'luce-cena' },
  ricette: { icona: 'ricette', luce: 'luce-pranzo' },
}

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

  const lettura = leggiBmi(p)
  const conto = datiCompleti(corpo) ? fabbisognoDi(corpo) : null

  // Il passo prima ha appena chiesto come stai: se quello che hai acceso
  // propone un'esclusione, la proposta compare qui, accanto alla sua casella.
  // Proposta, non spunta: il divieto lo decidi tu.
  const suggerite = esclusioniSuggeriteDa(p?.condizioni ?? [])

  const mazzi =
    passo === 'ricette'
      ? await Promise.all([conteggio(utenteId, 'leggeri'), conteggio(utenteId, 'piatti')])
      : null

  const indice = PASSI.indexOf(passo)
  const prima = PASSI[indice - 1]

  return (
    <div className="relative min-h-dvh">
      <div
        aria-hidden="true"
        className="alba pointer-events-none absolute inset-x-0 top-0 h-96 [mask-image:linear-gradient(#000,transparent)]"
      />

      <header className="relative mx-auto max-w-xl px-5 pt-[calc(1.25rem+env(safe-area-inset-top))]">
        <div className="flex h-11 items-center justify-between gap-4">
          {prima ? (
            <Link href={`/benvenuto/${prima}`} className="tondo" aria-label="Torna indietro">
              <Icona nome="indietro" strokeWidth={2.4} />
            </Link>
          ) : (
            <Marchio className="text-[1.625rem]" />
          )}
          <span className="cifre text-[0.9375rem] font-semibold text-fumo">
            {numeroDi(passo)} di {PASSI_TOTALI}
          </span>
        </div>

        <div className="mt-4 flex gap-1.5" aria-hidden="true">
          {PASSI.map((p, i) => (
            <span
              key={p}
              className={`h-2 flex-1 rounded-full ${
                i < indice ? 'bg-basilico' : i === indice ? 'bg-linear-to-r from-basilico to-lime' : 'bg-bosco/10'
              }`}
            />
          ))}
        </div>
      </header>

      <main className="relative mx-auto max-w-xl px-5 pt-8 pb-10">
        <span className={`foglia flex size-16 items-center justify-center shadow-appoggio ${ASPETTO[passo].luce}`}>
          <Icona nome={ASPETTO[passo].icona} className="size-9" />
        </span>
        <h1 className="mt-5 font-marchio text-[2.25rem] leading-[1.03] font-extrabold tracking-[-0.04em]">
          {TITOLO[passo]}
        </h1>
        <p className="mt-2.5 text-base text-fumo">{SOTTOTITOLO[passo]}</p>

        {errore ? (
          <Avviso tono="rosso" className="mt-5">
            {errore}
          </Avviso>
        ) : null}

        {passo === 'corpo' ? (
          <form action={salvaCorpo} className="mt-7 grid gap-5">
            <Sesso scelto={corpo.sesso} />
            <Misura nome="eta" etichetta="Quanti anni hai" unita="anni" min={14} max={100} valore={corpo.eta} />
            <div className="grid grid-cols-2 gap-3">
              <Misura nome="altezza" etichetta="Altezza" unita="cm" min={120} max={230} valore={corpo.altezza} />
              <Misura nome="peso" etichetta="Peso" unita="kg" valore={corpo.pesoKg} />
            </div>
            <Avanti />
          </form>
        ) : null}

        {passo === 'movimento' ? (
          <form action={salvaMovimento} className="mt-7 grid gap-7">
            <fieldset>
              <legend className="nome-campo">In una settimana</legend>
              <div className="grid gap-2">
                {ATTIVITA.map((a) => (
                  <label key={a} className="scelta">
                    <span className="flex-1 font-semibold">{NOME_ATTIVITA[a]}</span>
                    <input
                      type="radio"
                      name="attivita"
                      value={a}
                      defaultChecked={(corpo.attivita ?? 'moderato') === a}
                      className="spunta"
                    />
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="nome-campo">Cosa vuoi ottenere</legend>
              {lettura ? (
                <p className="cifre mb-3 text-[0.9375rem] text-fumo">
                  Il tuo BMI è {lettura.valore.toFixed(1).replace('.', ',')},{' '}
                  {NOME_FASCIA_BMI[lettura.fascia].toLowerCase()}. Per la tua altezza il peso normale va da{' '}
                  {Math.ceil(lettura.norma.da)} a {Math.floor(lettura.norma.a)} kg.
                  {lettura.fascia === 'sottopeso' ? ' «Perdere peso» non si può scegliere.' : ''}
                </p>
              ) : null}
              <div className="grid gap-2">
                {OBIETTIVI.map((o) => (
                  <label key={o} className="scelta">
                    <span className="flex-1 font-semibold">{NOME_OBIETTIVO[o]}</span>
                    <input
                      type="radio"
                      name="obiettivo"
                      value={o}
                      disabled={o === 'dimagrire' && lettura?.fascia === 'sottopeso'}
                      defaultChecked={(corpo.obiettivo ?? 'mantenere') === o}
                      className="spunta"
                    />
                  </label>
                ))}
              </div>
            </fieldset>
            <Avanti />
          </form>
        ) : null}

        {passo === 'salute' ? (
          <form action={salvaCondizioni} className="mt-7 grid gap-4">
            <Condizioni accese={p?.condizioni ?? []} regoleSpente={p?.regoleSpente ?? []} />
            <p className="text-[0.9375rem] text-fumo">
              Nessuna di queste toglie un alimento per sempre: spostano quanto spesso esce. Se stai bene
              così, vai avanti.
            </p>
            <Avanti />
          </form>
        ) : null}

        {passo === 'togliere' ? (
          <form action={salvaEsclusioni} className="mt-7 grid gap-4">
            {conto ? (
              <div className="bosco flex items-center gap-4 rounded-[1.75rem] p-5">
                <p className="cifre font-marchio text-[2.5rem] leading-none font-extrabold tracking-[-0.045em] text-lime">
                  {conto.giornaliero}
                </p>
                <p className="text-[0.9375rem] leading-snug text-bianco/85">
                  kcal al giorno, con {conto.proteine} g di proteine. Da qui escono i grammi dei pasti.
                </p>
              </div>
            ) : null}
            <CosaTogliere
              esclusioni={p?.esclusioni ?? []}
              attenuazioni={p?.attenuazioni ?? []}
              suggerite={suggerite}
            />
            <p className="text-[0.9375rem] text-fumo">
              {suggerite.length > 0
                ? 'Quella in giallo te la propone una condizione che hai appena acceso: è un suggerimento, non l’ho spuntata io. Se non devi togliere niente, vai avanti così.'
                : 'Se non devi togliere niente, vai avanti così.'}
            </p>
            <Avanti />
          </form>
        ) : null}

        {passo === 'gusti' ? (
          <form action={salvaNonMiPiace} className="mt-7">
            <NonMiPiace daEvitare={p?.daEvitare ?? []} esclusioni={p?.esclusioni ?? []} />
            <p className="mt-6 text-[0.9375rem] text-fumo">
              Mangi di tutto? Vai avanti così. Si cambia quando vuoi dal profilo.
            </p>
            <Avanti />
          </form>
        ) : null}

        {passo === 'cucina' ? (
          <form action={salvaCucina} className="mt-7 grid gap-5">
            <SceltaStrumenti scelti={p?.strumenti ?? ['forno', 'frullatore']} />
            <p className="text-[0.9375rem] text-fumo">
              Con la friggitrice ad aria i fritti te li propongo da fare lì, con un cucchiaino
              d&rsquo;olio.
            </p>
            <Avanti />
          </form>
        ) : null}

        {passo === 'pasti' ? (
          <form action={salvaPasti} className="mt-7 grid gap-7">
            <fieldset>
              <legend className="nome-campo">Quali pasti preparo</legend>
              <div className="grid gap-2">
                {FASCE.map((f) => (
                  <label key={f} className="scelta">
                    <Bollo icona={f} luce={luceDi(f)} className="size-10" />
                    <span className="flex-1 font-bold">{NOME_FASCIA[f]}</span>
                    <input
                      type="checkbox"
                      name={`fascia-${f}`}
                      value="si"
                      defaultChecked={!p || p.fasceAttive.length === 0 || p.fasceAttive.includes(f)}
                      className="spunta"
                    />
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="scheda grid gap-1 px-4 py-2">
              <RigaNumero nome="persone" etichetta="Per quante persone cucini" valore={p?.persone ?? 1} min={1} max={8} />
              <RigaNumero nome="minuti-pranzo" etichetta="Tempo per il pranzo" unita="min" valore={p?.minutiMassimi.pranzo ?? 45} min={5} max={240} passo={5} />
              <RigaNumero nome="minuti-cena" etichetta="Tempo per la cena" unita="min" valore={p?.minutiMassimi.cena ?? 40} min={5} max={240} passo={5} />
            </div>

            <fieldset>
              <legend className="nome-campo">Quando porti il pranzo con te</legend>
              <GiorniFuori scelti={p?.giorniFuoriPranzo ?? []} />
              <p className="mt-2.5 text-[0.9375rem] text-fumo">
                In quei giorni pesco prima fra i piatti che segni per l&rsquo;ufficio.
              </p>
            </fieldset>
            <Avanti />
          </form>
        ) : null}

        {passo === 'spesa' ? (
          <form action={salvaSpesa} className="mt-7 grid gap-5">
            <SceltaSupermercati scelti={p?.supermercati ?? []} />
            <p className="text-[0.9375rem] text-fumo">
              Non li vuoi scegliere adesso? Vai avanti: si fa anche dal profilo.
            </p>
            <Avanti />
          </form>
        ) : null}

        {mazzi ? (
          <div className="mt-7 grid gap-3">
            <section className="scheda p-4">
              <Link href="/mazzo/leggeri?benvenuto=1" className="block">
                <span className="flex items-center gap-3.5">
                  <Bollo icona="colazione" luce={luceDi('colazione')} className="size-12" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-marchio text-lg leading-tight font-bold tracking-[-0.02em]">
                      Colazioni e merende
                    </span>
                    <span className="block text-[0.9375rem] leading-snug text-fumo">
                      Dolci e salate, da due minuti
                    </span>
                  </span>
                  <span className="cifre text-[0.9375rem] font-bold text-basilico-scuro">
                    {mazzi[0].volute < 6 ? `${mazzi[0].volute} di 6` : mazzi[0].volute}
                  </span>
                  <Icona nome="avanti" className="size-4.5 text-fumo" strokeWidth={2.2} />
                </span>
                <Barra quota={(mazzi[0].volute / 6) * 100} className="mt-3.5 h-2.5" />
              </Link>
            </section>
            <PranziECene
              benvenuto
              tenute={mazzi[1].perFascia}
              fasce={(['pranzo', 'cena'] as const).filter(
                (f) => !p || p.fasceAttive.length === 0 || p.fasceAttive.includes(f),
              )}
            />

            <form action={preparaPrimaSettimana} className="mt-3">
              <Invia
                attesa="Preparo i pasti…"
                className={
                  mazzi[0].volute + mazzi[1].volute > 0 ? 'bottone w-full' : 'bottone-chiaro min-h-13 w-full'
                }
              >
                Prepara i miei pasti
              </Invia>
            </form>
            <p className="text-[0.9375rem] text-fumo">
              Puoi farlo anche subito: dove le tue ricette non bastano ci metto io una proposta, e te
              lo scrivo sopra.
            </p>
          </div>
        ) : null}
      </main>
    </div>
  )
}

/** Il pulsante resta sempre sotto il dito, anche a meta' di un elenco lungo. */
function Avanti() {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 bg-linear-to-t from-fondo from-65% to-transparent px-5 pt-6 pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <button type="submit" className="bottone w-full">
        Avanti
      </button>
    </div>
  )
}

function RigaNumero({
  nome,
  etichetta,
  ...resto
}: {
  nome: string
  etichetta: string
  valore: number
  min: number
  max: number
  passo?: number
  unita?: string
}) {
  return (
    <div className="flex min-h-15 items-center justify-between gap-3 border-b border-bordo last:border-0">
      <span className="leading-snug font-bold">{etichetta}</span>
      <Contatore nome={nome} etichetta={etichetta} {...resto} />
    </div>
  )
}
