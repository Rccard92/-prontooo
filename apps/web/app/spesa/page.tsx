import Link from 'next/link'

import { utenteConProfilo } from '@/lib/accesso/sessione'
import { laCasa } from '@/lib/casa/archivio'
import { oggi } from '@/lib/giornata/componi'
import { sposta } from '@/lib/giornata/settimana'
import { leggiProfilo } from '@/lib/profilo/leggi'
import { NOME_REPARTO, type Reparto } from '@prontooo/db/alimenti'
import { lunediDi } from '@/lib/spesa/calcola'
import { type PrezzoAlChilo, costoDi, inEuro } from '@/lib/spesa/costo'
import { type VoceLibera, vociLibere } from '@/lib/spesa/libere'
import { costoVoce } from '@/lib/spesa/negozi'
import { type SpesaDivisa, type VoceConOfferte, spesaConOfferte } from '@/lib/spesa/offerte'

import { Icona, iconaDi } from '../componenti/icone'
import { Insegna } from '../componenti/insegna'
import { Invia } from '../componenti/invia'
import { Avviso, Barra, Bollo, Nervature, Pagina, Riquadro, Testata, Vuoto } from '../componenti/ui'
import {
  aggiungiInDispensa,
  mettiViaLaSpesa,
  preparaSettimana,
  salvaTetto,
  scriviVoce,
  segnaPrezzo,
  settimanaConLeOfferte,
  spunta,
  spuntaVoceLibera,
  togliVoceLibera,
} from './azioni'

export const dynamic = 'force-dynamic'

const dataBreve = new Intl.DateTimeFormat('it-IT', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

function etichetta(data: string, piu = 0): string {
  const [a, m, g] = data.split('-').map(Number)

  return dataBreve.format(new Date(Date.UTC(a ?? 2026, (m ?? 1) - 1, (g ?? 1) + piu)))
}

const NIENTE: SpesaDivisa = {
  voci: [],
  fermate: [],
  resto: [],
  risparmio: 0,
  risparmioNoto: 0,
  altre: [],
}

export default async function Spesa({
  searchParams,
}: {
  searchParams: Promise<{ settimana?: string; vista?: string; fatta?: string }>
}) {
  const { settimana: quale, vista, fatta } = await searchParams
  const prossima = quale === 'prossima'
  const settimana = prossima ? sposta(lunediDi(), 7) : lunediDi()
  const utenteId = await utenteConProfilo()

  let spesa = NIENTE
  let libere: VoceLibera[] = []

  try {
    ;[spesa, libere] = await Promise.all([
      spesaConOfferte(utenteId, settimana),
      vociLibere(utenteId, settimana),
    ])
  } catch (errore) {
    console.error('calcolo della lista fallito:', errore)
  }

  const [casa, suo] = await Promise.all([laCasa(utenteId), leggiProfilo(utenteId)])
  const { voci, fermate, resto } = spesa
  const costo = costoDi(
    voci.map((v) => ({ alimentoId: v.alimentoId, quantita: v.daComprare })),
    new Map(
      voci.flatMap((v): [number, PrezzoAlChilo][] => (v.prezzo ? [[v.alimentoId, v.prezzo]] : [])),
    ),
  )
  const tetto = suo?.tettoSpesa == null ? null : Number(suo.tettoSpesa)
  const senzaPrezzo = costo.totali - costo.coperte
  const oltre = tetto !== null && costo.euro > tetto
  const totale = voci.length + libere.length
  const presi = voci.filter((v) => v.spuntato).length + libere.filter((v) => v.spuntato).length
  const senzaNegozi = (suo?.supermercati ?? []).length === 0
  const perNegozio = fermate.length > 0 && vista !== 'reparto'
  const qui = (altro: string) =>
    `/spesa?${[prossima ? 'settimana=prossima' : '', altro].filter(Boolean).join('&')}`
  const reparti = [...new Set(voci.map((v) => v.reparto))]

  return (
    <Pagina attiva="spesa">
      <Testata
        titolo="La spesa"
        sotto={
          <>
            <span className="cifre">
              Dal {etichetta(settimana)} al {etichetta(settimana, 6)}
            </span>
            {casa && casa.persone.length > 1
              ? `, per ${casa.nome}: ${casa.persone.map((p) => p.nome).join(' e ')}`
              : ''}
          </>
        }
      />

      <Segmenti
        nome="Settimana"
        voci={[
          { href: '/spesa', nome: 'Questa', attiva: !prossima },
          { href: '/spesa?settimana=prossima', nome: 'La prossima', attiva: prossima },
        ]}
      />

      {fatta ? (
        <Avviso tono="verde" className="mt-4">
          Settimana rifatta sulle offerte. I pasti già segnati e quelli tenuti fermi non li ho
          toccati.
        </Avviso>
      ) : null}

      {totale > 0 ? (
        <section className="bosco relative mt-4 overflow-hidden rounded-[2rem] p-5 shadow-sollevata">
          <Nervature className="-top-14 -right-20 size-60 text-bianco/8" />
          <div className="relative flex items-end justify-between gap-4">
            <p>
              <span className="cifre font-marchio text-[3.25rem] leading-none font-extrabold tracking-[-0.05em] text-lime">
                {presi}
              </span>
              <span className="cifre ml-1.5 text-base font-semibold text-bianco/80">
                su {totale} {presi === 1 ? 'presa' : 'prese'}
              </span>
            </p>
            {costo.coperte > 0 ? (
              <p className="text-right">
                <span className="block text-sm text-bianco/75">{senzaPrezzo > 0 ? 'almeno' : 'circa'}</span>
                <span className="cifre block font-marchio text-2xl leading-tight font-bold tracking-[-0.03em]">
                  {inEuro(costo.euro)}
                </span>
              </p>
            ) : null}
          </div>
          <Barra quota={(presi / totale) * 100} className="relative mt-4 h-3 bg-bianco/18" />

          {spesa.risparmio >= 0.5 ? (
            <p className="cifre relative mt-4 flex items-center gap-2 text-[0.9375rem] font-bold text-lime">
              <Icona nome="offerta" className="size-5" />
              Con le offerte risparmi circa {inEuro(spesa.risparmio)}
            </p>
          ) : null}

          {presi > 0 ? (
            <form action={mettiViaLaSpesa} className="relative mt-5">
              <input type="hidden" name="settimana" value={settimana} />
              <Invia attesa="Metto via…" className="bottone bottone-lime w-full">
                <Icona nome="dispensa" />
                {presi === 1 ? 'Metti in dispensa la cosa presa' : `Metti in dispensa le ${presi} cose prese`}
              </Invia>
            </form>
          ) : null}
        </section>
      ) : null}

      <section className="scheda mt-4 p-4">
        <form action={scriviVoce} key={libere.length} className="flex gap-2">
          <input
            name="nome"
            autoComplete="off"
            maxLength={80}
            placeholder="Caffè, carta forno…"
            aria-label="Aggiungi alla lista"
            className="campo min-w-0 flex-1"
          />
          <button type="submit" className="bottone min-h-13 w-13 shrink-0 px-0" aria-label="Aggiungi" title="Aggiungi">
            <Icona nome="piu" className="size-6" strokeWidth={2.6} />
          </button>
        </form>

        {libere.length > 0 ? (
          <ul className="mt-2 divide-y divide-bordo">
            {libere.map((v) => (
              <li key={v.id} className="flex items-center gap-1">
                <form action={spuntaVoceLibera} className="min-w-0 flex-1">
                  <input type="hidden" name="id" value={v.id} />
                  <input type="hidden" name="spuntato" value={v.spuntato ? 'si' : 'no'} />
                  <button type="submit" className="flex min-h-13 w-full items-center gap-3 text-left">
                    <Segno preso={v.spuntato} />
                    <span className={`min-w-0 flex-1 font-semibold ${v.spuntato ? 'text-fumo line-through' : ''}`}>
                      {v.nome}
                    </span>
                  </button>
                </form>
                <form action={togliVoceLibera}>
                  <input type="hidden" name="id" value={v.id} />
                  <button
                    type="submit"
                    aria-label={`Togli ${v.nome}`}
                    className="flex size-11 items-center justify-center rounded-full text-fumo active:bg-pomodoro-tenue active:text-pomodoro"
                  >
                    <Icona nome="croce" />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {senzaNegozi ? (
        <Link
          href="/profilo?apri=supermercati#supermercati"
          className="luce-colazione mt-4 flex items-center gap-4 rounded-[1.75rem] p-4 shadow-appoggio active:scale-[0.99]"
        >
          <span className="foglia flex size-13 shrink-0 items-center justify-center bg-bosco text-lime">
            <Icona nome="negozio" className="size-7" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-marchio text-lg leading-tight font-bold tracking-[-0.02em]">
              Dove fai la spesa?
            </span>
            <span className="mt-0.5 block text-[0.9375rem] leading-snug">
              Scegli i supermercati e ti dico cosa è in offerta e dove.
            </span>
          </span>
          <Icona nome="avanti" className="size-4" strokeWidth={2.4} />
        </Link>
      ) : null}

      {voci.length === 0 ? (
        <Vuoto
          icona="spesa"
          titolo="Dal piano non serve niente"
          testo="La lista nasce dai pasti della settimana. Preparo i giorni che mancano ed esce da sola."
          className="mt-4"
        >
          <form action={preparaSettimana}>
            <input type="hidden" name="settimana" value={settimana} />
            <Invia attesa="Preparo i pasti…" className="bottone bottone-lime">
              Prepara la settimana
            </Invia>
          </form>
        </Vuoto>
      ) : (
        <>
          {fermate.length > 0 ? (
            <Segmenti
              nome="Come la vedi"
              className="mt-7"
              voci={[
                { href: qui(''), nome: 'Per negozio', attiva: perNegozio },
                { href: qui('vista=reparto'), nome: 'Per reparto', attiva: !perNegozio },
              ]}
            />
          ) : null}

          <div className={`flex flex-col gap-4 ${fermate.length > 0 ? 'mt-4' : 'mt-7'}`}>
            {perNegozio ? (
              <>
                {fermate.map((f, i) => (
                  <Gruppo
                    key={f.chiave}
                    bollo={<Insegna nome={f.insegna} className="size-12" />}
                    titolo={f.insegna}
                    sotto={[
                      f.puntoVendita,
                      `${f.voci.length} ${f.voci.length === 1 ? 'cosa' : 'cose'} in offerta`,
                      i > 0 ? 'vale il viaggio' : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    voci={f.voci}
                    settimana={settimana}
                  />
                ))}
                {resto.length > 0 ? (
                  <Gruppo
                    bollo={<Bollo icona="spesa" className="size-12" />}
                    titolo="Tutto il resto"
                    sotto={`Non è in offerta: prendilo da ${fermate[0]!.insegna}, o dove ti trovi`}
                    voci={resto}
                    settimana={settimana}
                  />
                ) : null}
                {spesa.altre.length > 0 ? (
                  <p className="px-1 text-[0.9375rem] text-fumo">
                    {spesa.altre.map((a) => `${a.nome} ha ${a.quante} ${a.quante === 1 ? 'cosa' : 'cose'} in offerta`).join(', ')}
                    , ma non rende il giro in più.
                  </p>
                ) : null}
              </>
            ) : (
              reparti.map((r) => (
                <Gruppo
                  key={r}
                  bollo={<Bollo icona={iconaDi(r)} className="size-12" />}
                  titolo={NOME_REPARTO[r as Reparto] ?? r}
                  sotto={`${voci.filter((v) => v.reparto === r).length} da prendere`}
                  voci={voci.filter((v) => v.reparto === r)}
                  settimana={settimana}
                />
              ))
            )}
          </div>

          {!senzaNegozi && sposta(settimana, 6) >= oggi() ? (
            <section className="luce-colazione mt-7 rounded-[2rem] p-5 shadow-appoggio">
              <div className="flex items-center gap-3">
                <span className="foglia flex size-12 shrink-0 items-center justify-center bg-bosco text-lime">
                  <Icona nome="offerta" className="size-6" />
                </span>
                <h2 className="font-marchio text-xl leading-tight font-bold tracking-[-0.025em]">
                  Fammi la settimana con le offerte
                </h2>
              </div>
              {spesa.voci.some((v) => v.offerte.length > 0) || fermate.length > 0 ? null : (
                <p className="mt-3 text-[0.9375rem] font-semibold">
                  Su questa lista non ho ancora offerte. I volantini li leggo da solo, qualche ora dopo
                  che scegli i negozi.
                </p>
              )}
              <p className="mt-3 text-[0.9375rem]">
                Rifaccio i pasti che non hai ancora mangiato, scegliendo prima i piatti con dentro
                quello che costa meno. Gusti ed esclusioni restano i tuoi.
              </p>
              <form action={settimanaConLeOfferte} className="mt-4">
                <input type="hidden" name="settimana" value={settimana} />
                <Invia attesa="Scelgo i piatti…">Rifai i pasti sulle offerte</Invia>
              </form>
            </section>
          ) : null}

          <Riquadro titolo="Quanto spendi" icona="euro" className="mt-4">
            {costo.coperte > 0 ? (
              <p className={`cifre font-marchio text-[2rem] leading-none font-extrabold tracking-[-0.04em] ${oltre ? 'text-pomodoro' : ''}`}>
                {senzaPrezzo > 0 ? 'almeno ' : 'circa '}
                {inEuro(costo.euro)}
              </p>
            ) : null}
            {tetto !== null && tetto > 0 && costo.coperte > 0 ? (
              <Barra quota={(costo.euro / tetto) * 100} oltre={oltre} className="mt-3 h-3" />
            ) : null}
            <p className="cifre mt-3 text-[0.9375rem] text-fumo">
              {oltre ? `Sei ${inEuro(costo.euro - tetto!)} sopra il tuo tetto. ` : ''}
              {senzaPrezzo > 0
                ? `Di ${senzaPrezzo} cose su ${costo.totali} non so il prezzo, e non lo invento. Aprile e scrivi quanto le paghi: la volta dopo le so.`
                : 'Coi prezzi delle offerte certe e di quello che hai pagato tu.'}
            </p>
            <form action={salvaTetto} className="mt-4 flex items-end gap-2">
              <label className="min-w-0 flex-1">
                <span className="nome-campo">Tetto a settimana, in euro</span>
                <input
                  key={tetto ?? 0}
                  name="tetto"
                  inputMode="decimal"
                  defaultValue={tetto ?? ''}
                  placeholder="Nessuno"
                  className="campo cifre"
                />
              </label>
              <button type="submit" className="bottone-chiaro min-h-13">
                Salva
              </button>
            </form>
          </Riquadro>

          <form action={preparaSettimana} className="mt-4">
            <input type="hidden" name="settimana" value={settimana} />
            <Invia attesa="Preparo i pasti…" className="bottone-chiaro min-h-13 w-full">
              <Icona nome="calendario" />
              Prepara i giorni che mancano
            </Invia>
          </form>
        </>
      )}
    </Pagina>
  )
}

/** Due strade, una accesa: un solo pezzo diviso in due. */
function Segmenti({
  nome,
  voci,
  className = 'mt-5',
}: {
  nome: string
  voci: { href: string; nome: string; attiva: boolean }[]
  className?: string
}) {
  return (
    <nav aria-label={nome} className={`flex rounded-full bg-basilico-tenue p-1 ${className}`}>
      {voci.map((v) => (
        <Link
          key={v.href}
          href={v.href}
          scroll={false}
          aria-current={v.attiva ? 'page' : undefined}
          className={`flex min-h-11 flex-1 items-center justify-center rounded-full text-[0.9375rem] font-bold ${
            v.attiva ? 'bg-bianco text-inchiostro shadow-appoggio' : 'text-basilico-scuro'
          }`}
        >
          {v.nome}
        </Link>
      ))}
    </nav>
  )
}

function Segno({ preso }: { preso: boolean }) {
  return (
    <span
      className={`foglia flex size-7 shrink-0 items-center justify-center ${
        preso ? 'bg-basilico text-bianco' : 'bg-bianco inset-ring-2 inset-ring-[#a9c4b3]'
      }`}
    >
      {preso ? <Icona nome="spunta" className="size-4.5" strokeWidth={3} /> : null}
    </span>
  )
}

function Gruppo({
  bollo,
  titolo,
  sotto,
  voci,
  settimana,
}: {
  bollo: React.ReactNode
  titolo: string
  sotto: string
  voci: VoceConOfferte[]
  settimana: string
}) {
  return (
    <section className="scheda overflow-hidden">
      <div className="flex items-center gap-3.5 px-4 pt-4 pb-2">
        {bollo}
        <div className="min-w-0">
          <h2 className="font-marchio text-xl leading-tight font-bold tracking-[-0.02em]">{titolo}</h2>
          <p className="cifre text-sm text-fumo">{sotto}</p>
        </div>
      </div>
      {/* Le prese scendono in fondo: sopra resta quello che manca. */}
      <ul className="divide-y divide-bordo px-4">
        {[...voci]
          .sort((a, b) => Number(a.spuntato) - Number(b.spuntato))
          .map((v) => (
            <Riga key={v.alimentoId} voce={v} settimana={settimana} />
          ))}
      </ul>
    </section>
  )
}

function Riga({ voce, settimana }: { voce: VoceConOfferte; settimana: string }) {
  const { scelta, prezzo } = voce
  const dubbia = scelta ? undefined : voce.offerte.find((o) => !o.certa)
  const euro = scelta
    ? costoVoce(scelta, voce)
    : prezzo
      ? (prezzo.alChilo * voce.daComprare) / 1000
      : null

  return (
    <li className="relative py-1.5">
      <form action={spunta} className="pr-11">
        <input type="hidden" name="alimento" value={voce.alimentoId} />
        <input type="hidden" name="settimana" value={settimana} />
        <input type="hidden" name="spuntato" value={voce.spuntato ? 'si' : 'no'} />
        <button
          type="submit"
          className={`flex min-h-13 w-full items-center gap-3 text-left ${voce.spuntato ? 'opacity-55' : ''}`}
          aria-label={`${voce.spuntato ? 'Togli dal carrello' : 'Metti nel carrello'}: ${voce.nome}`}
        >
          <Segno preso={voce.spuntato} />
          <span className="min-w-0 flex-1">
            <span className={`block leading-snug font-bold ${voce.spuntato ? 'line-through' : ''}`}>
              {voce.nome}
            </span>
            {scelta && !voce.spuntato ? (
              <span className="cifre mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fumo">
                <span className="pillola bg-lime text-bosco">
                  {inEuro(scelta.prezzo)}
                  {scelta.prezzoPieno ? (
                    <s className="font-semibold opacity-65">{inEuro(scelta.prezzoPieno)}</s>
                  ) : null}
                </span>
                {[scelta.marca, scelta.formato].filter(Boolean).join(' · ')}
              </span>
            ) : dubbia && !voce.spuntato ? (
              <span className="pillola mt-1 bg-limone-tenue">
                {inEuro(dubbia.prezzo)} · da verificare
              </span>
            ) : null}
          </span>
          <span className="cifre shrink-0 text-right">
            <span className="block font-bold">
              {voce.daComprare} {voce.unita}
            </span>
            {euro !== null ? <span className="block text-sm text-fumo">circa {inEuro(euro)}</span> : null}
          </span>
        </button>
      </form>

      <details className="group">
        <summary
          aria-label={`Prezzo e scorte: ${voce.nome}`}
          className="absolute top-3 -right-2.5 flex size-11 items-center justify-center rounded-full text-fumo"
        >
          <Icona nome="giu" className="size-4.5 transition-transform group-open:rotate-180" strokeWidth={2.2} />
        </summary>
        <div className="mt-1 mb-3 grid gap-4 rounded-[1.25rem] bg-fondo p-4">
          {voce.offerte.length > 0 ? (
            <ul className="space-y-2.5">
              {voce.offerte.slice(0, 4).map((o) => (
                <li key={o.id} className="flex items-center gap-3 text-[0.9375rem]">
                  <Insegna nome={o.insegna} className="size-8 text-sm" />
                  <span className="min-w-0 flex-1 leading-snug">
                    {[o.nomeGrezzo, o.marca, o.formato].filter(Boolean).join(', ')}
                    {o.certa ? null : <span className="block text-sm text-fumo">Da verificare</span>}
                  </span>
                  <span className="cifre shrink-0 text-right font-bold">
                    {inEuro(o.prezzo)}
                    {o.prezzoUnitario !== null ? (
                      <span className="block text-sm font-normal text-fumo">
                        {inEuro(o.prezzoUnitario)}/{o.unitaPrezzo ?? 'kg'}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}

          {voce.inDispensa > 0 ? (
            <p className="cifre text-[0.9375rem] text-fumo">
              In casa ne hai già {voce.inDispensa} {voce.unita}: qui c&rsquo;è solo quello che manca.
            </p>
          ) : null}

          <form action={segnaPrezzo} className="flex items-end gap-2">
            <input type="hidden" name="alimento" value={voce.alimentoId} />
            <label className="min-w-0 flex-1">
              <span className="nome-campo text-sm">
                Quanto lo paghi, al {voce.unita === 'ml' ? 'litro' : 'chilo'}
              </span>
              <input
                key={prezzo?.alChilo ?? 0}
                name="alChilo"
                inputMode="decimal"
                placeholder="€"
                defaultValue={prezzo ? prezzo.alChilo.toFixed(2).replace('.', ',') : ''}
                className="campo cifre"
              />
            </label>
            <button type="submit" className="bottone-chiaro min-h-13">
              Ricorda
            </button>
          </form>

          <form action={aggiungiInDispensa} className="flex items-end gap-2">
            <input type="hidden" name="alimento" value={voce.alimentoId} />
            <label className="min-w-0 flex-1">
              <span className="nome-campo text-sm">Ce l&rsquo;hai già? Quanto, in {voce.unita}</span>
              <input
                key={voce.daComprare}
                name="quantita"
                inputMode="decimal"
                defaultValue={voce.daComprare}
                className="campo cifre"
              />
            </label>
            <button type="submit" className="bottone-chiaro min-h-13">
              Ce l&rsquo;ho
            </button>
          </form>
        </div>
      </details>
    </li>
  )
}
