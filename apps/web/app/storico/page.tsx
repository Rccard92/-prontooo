import Link from 'next/link'

import type { Peso } from '@prontooo/db'

import { utenteConProfilo } from '@/lib/accesso/sessione'
import { oggi as oggiARoma } from '@/lib/giornata/componi'
import { resoconto } from '@/lib/giornata/storico'
import { SOGLIE, bmi, leggiBmi } from '@/lib/nutrizione/bmi'
import { vuoleDimagrire } from '@/lib/nutrizione/limiti'
import { storiaPeso } from '@/lib/peso/archivio'
import { leggiProfilo } from '@/lib/profilo/leggi'
import { NOME_FASCIA, eFascia } from '@/lib/ricette/fasce'
import { NOME_TIPO_GIORNO, type TipoGiorno } from '@/lib/giornata/modello'

import { Bmi, LimitiBmi, PropostaBmi } from '../componenti/bmi'
import { Promemoria } from '../componenti/promemoria'
import { Icona } from '../componenti/icone'
import {
  Avviso,
  Barra,
  Bollo,
  Nervature,
  Pagina,
  Riquadro,
  Testata,
  Titolino,
  Voce,
  Vuoto,
  luceDi,
} from '../componenti/ui'

import { segnaPeso, togliPeso } from './azioni'

export const dynamic = 'force-dynamic'

const giornoBreve = new Intl.DateTimeFormat('it-IT', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

function etichetta(data: string): string {
  const [a, m, g] = data.split('-').map(Number)

  return giornoBreve.format(new Date(Date.UTC(a ?? 2026, (m ?? 1) - 1, g ?? 1)))
}

const stileStato: Record<string, string> = {
  mangiato: 'bg-basilico text-bianco',
  saltato: 'bg-pomodoro text-bianco',
  fuori_piano: 'bg-limone text-inchiostro',
  previsto: 'bg-bordo text-fumo',
}

const nomeStato: Record<string, string> = {
  mangiato: 'mangiato',
  saltato: 'saltato',
  fuori_piano: 'fuori',
  previsto: 'non registrato',
}

export default async function Storico({
  searchParams,
}: {
  searchParams: Promise<{ segnato?: string; errore?: string }>
}) {
  let dati: Awaited<ReturnType<typeof resoconto>> | null = null
  let misure: Peso[] = []
  let partenza: Peso | null = null
  let p: Awaited<ReturnType<typeof leggiProfilo>> = null

  const { segnato, errore: sbagliato } = await searchParams

  const utenteId = await utenteConProfilo()

  try {
    dati = await resoconto(utenteId, 30)
    ;({ misure, partenza } = await storiaPeso(utenteId))
    p = await leggiProfilo(utenteId)
  } catch (errore) {
    console.error('lettura dello storico fallita:', errore)
  }

  const oggi = oggiARoma()
  const ultimo = misure[0]
  const precedente = misure[1]
  const scarto = ultimo && precedente ? Number(ultimo.kg) - Number(precedente.kg) : null
  const adessoKg = Number(ultimo?.kg ?? p?.pesoKg ?? 0)
  const lettura = leggiBmi(p ? { ...p, pesoKg: adessoKg } : null)
  const inizioKg = partenza && partenza.id !== ultimo?.id ? Number(partenza.kg) : null

  return (
    <Pagina attiva="profilo">
      <Testata
        titolo="Storico"
        torna={{ href: '/profilo', nome: 'Profilo' }}
        sotto="Cosa hai mangiato davvero negli ultimi trenta giorni."
      />

      {!dati || dati.giorniSeguiti === 0 ? (
        <Vuoto
          icona="grafico"
          titolo="Ancora niente da mostrare"
          testo="Si riempie da solo quando segni i pasti. Bastano pochi giorni perché dica qualcosa."
          className="mt-5"
        >
          <Link href="/" className="bottone bottone-lime">
            Segna i pasti di oggi
          </Link>
        </Vuoto>
      ) : (
        <>
          <section className="bosco relative mt-5 overflow-hidden rounded-[2rem] p-5 shadow-sollevata">
            <Nervature className="-top-14 -right-20 size-60 text-bianco/8" />
            <div className="relative flex items-end justify-between gap-4">
              <p>
                <span className="cifre font-marchio text-[3.25rem] leading-none font-extrabold tracking-[-0.05em] text-lime">
                  {dati.aderenza}%
                </span>
                <span className="mt-1 block font-semibold text-bianco/85">dei pasti seguiti</span>
              </p>
              <p className="text-right">
                <span className="cifre block font-marchio text-2xl leading-tight font-bold tracking-[-0.03em]">
                  {dati.mediaKcal}
                </span>
                <span className="block text-sm text-bianco/80">kcal al giorno</span>
              </p>
            </div>
            <Barra quota={dati.aderenza} className="relative mt-4 h-3 bg-bianco/18" />
            <p className="cifre relative mt-3 text-sm text-bianco/75">
              Su {dati.giorniSeguiti} {dati.giorniSeguiti === 1 ? 'giorno registrato' : 'giorni registrati'}
            </p>
          </section>

          <Riquadro titolo="Pasto per pasto" icona="oggi" className="mt-4">
            <ul className="grid gap-4">
              {dati.perFascia.map((r) => (
                <li key={r.fascia} className="flex items-center gap-3.5">
                  <Bollo icona={eFascia(r.fascia) ? r.fascia : 'oggi'} luce={luceDi(r.fascia)} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-baseline justify-between gap-2">
                      <span className="font-bold">{eFascia(r.fascia) ? NOME_FASCIA[r.fascia] : r.fascia}</span>
                      <span className="cifre font-bold">{r.aderenza}%</span>
                    </p>
                    <Barra quota={r.aderenza} className="mt-1.5 h-2" />
                    {r.saltati + r.fuori > 0 ? (
                      <p className="cifre mt-1 text-sm text-fumo">
                        {[
                          r.saltati > 0 ? `${r.saltati} ${r.saltati === 1 ? 'saltato' : 'saltati'}` : null,
                          r.fuori > 0 ? `${r.fuori} fuori dal piano` : null,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
            {dati.puntoDebole ? (
              <Avviso className="mt-5">
                Dove caschi più spesso:{' '}
                <strong>{eFascia(dati.puntoDebole) ? NOME_FASCIA[dati.puntoDebole] : dati.puntoDebole}</strong>.
                Se succede sempre, lì è sbagliato il piano, non tu.
              </Avviso>
            ) : null}
          </Riquadro>
        </>
      )}

      {lettura && p?.altezza && p.eta ? (
        <Riquadro titolo="A che punto sei" icona="corpo" className="mt-4">
          <Bmi lettura={lettura} altezza={p.altezza} partenza={inizioKg} adessoKg={adessoKg} />
          <PropostaBmi
            lettura={lettura}
            dimagrire={vuoleDimagrire(p)}
            eraSopra={inizioKg !== null && bmi(inizioKg, p.altezza) >= SOGLIE.sovrappeso}
          />
          <LimitiBmi eta={p.eta} />
        </Riquadro>
      ) : null}

      <div id="peso" className="scroll-mt-4" />
      <Riquadro titolo="Il peso" icona="peso" className="mt-4">
        {segnato ? (
          <Avviso tono="verde" className="mb-4">
            Segnato. Le porzioni dei prossimi giorni che prepari seguono questo peso.
          </Avviso>
        ) : null}
        {sbagliato ? (
          <Avviso tono="rosso" className="mb-4">
            Non l&rsquo;ho segnato: serve un peso fra 30 e 300 kg, e una data che non sia nel futuro.
          </Avviso>
        ) : null}
        {ultimo ? (
          <p className="cifre mb-4 flex items-baseline gap-2.5">
            <span className="font-marchio text-[2.25rem] leading-none font-extrabold tracking-[-0.04em]">
              {kg(ultimo.kg)}
            </span>
            {scarto !== null && Math.abs(scarto) >= 0.1 ? (
              <span className="pillola bg-basilico-tenue text-basilico-scuro">
                {scarto > 0 ? '+' : ''}
                {scarto.toFixed(1).replace('.', ',')} dall&rsquo;ultima volta
              </span>
            ) : null}
          </p>
        ) : null}

        {misure.length > 1 ? <Andamento misure={misure} soglia={lettura?.norma.a} /> : null}

        <form action={segnaPeso} className="grid grid-cols-2 gap-3">
          <label>
            <span className="nome-campo">Quanto pesi, in kg</span>
            <input type="text" name="kg" inputMode="decimal" placeholder="78,4" required className="campo cifre" />
          </label>
          <label>
            <span className="nome-campo">Quando</span>
            <input type="date" name="data" defaultValue={oggi} max={oggi} className="campo cifre" />
          </label>
          <button type="submit" className="bottone col-span-2">
            Segna il peso
          </button>
        </form>

        {misure.length > 0 ? (
          <details className="mt-3">
            <summary className="flex min-h-11 items-center justify-center font-bold text-basilico-scuro">
              Le misure segnate
            </summary>
            <ul className="divide-y divide-bordo">
              {misure.map((m) => (
                <li key={m.id} className="flex items-center gap-3">
                  <span className="cifre min-w-0 flex-1 text-fumo first-letter:uppercase">{etichetta(m.data)}</span>
                  <span className="cifre font-bold">{kg(m.kg)}</span>
                  <form action={togliPeso}>
                    <input type="hidden" name="peso" value={m.id} />
                    <button
                      type="submit"
                      aria-label={`Togli la misura di ${etichetta(m.data)}`}
                      className="-mr-2 flex size-11 items-center justify-center rounded-full text-fumo active:bg-pomodoro-tenue active:text-pomodoro"
                    >
                      <Icona nome="cestino" className="size-4.5" />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </details>
        ) : (
          <p className="mt-3 text-sm text-fumo">Una volta a settimana basta: la stessa mattina, prima di colazione.</p>
        )}
      </Riquadro>

      <div className="scheda mt-4 overflow-hidden">
        <Voce
          href="/resoconto"
          icona="documento"
          nome="Il resoconto per la visita"
          sotto="Da stampare o salvare in PDF"
        />
      </div>
      <div className="mt-4">
        <Promemoria chiavePubblica={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ''} />
      </div>

      {dati && dati.giorni.length > 0 ? (
        <>
          <Titolino>Giorno per giorno</Titolino>
          <ul className="scheda divide-y divide-bordo px-4">
            {dati.giorni.map((g) => (
              <li key={g.data} className="py-3.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-bold first-letter:uppercase">{etichetta(g.data)}</span>
                  <span className="cifre text-sm text-fumo">
                    {g.consumato.kcal > 0
                      ? `${Math.round(g.consumato.kcal)}${g.obiettivo ? ` di ${Math.round(g.obiettivo.kcal)}` : ''} kcal`
                      : (NOME_TIPO_GIORNO[g.tipoGiorno as TipoGiorno] ?? '')}
                  </span>
                </div>
                <ul className="mt-2 flex gap-2">
                  {g.pasti.map((p, i) => {
                    const nome = eFascia(p.fascia) ? NOME_FASCIA[p.fascia] : p.fascia

                    return (
                      <li
                        key={i}
                        title={`${nome}: ${nomeStato[p.stato] ?? p.stato}`}
                        className={`foglia flex size-9 items-center justify-center ${stileStato[p.stato] ?? stileStato.previsto}`}
                      >
                        <span className="sr-only">
                          {nome}: {nomeStato[p.stato] ?? p.stato}
                        </span>
                        <Icona nome={eFascia(p.fascia) ? p.fascia : 'oggi'} className="size-4.5" />
                      </li>
                    )
                  })}
                </ul>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 px-1 text-sm text-fumo">
            {Object.entries(nomeStato).map(([stato, nome]) => (
              <span key={stato} className="flex items-center gap-1.5">
                <span className={`foglia size-3.5 ${stileStato[stato]}`} />
                {nome}
              </span>
            ))}
          </p>
        </>
      ) : null}
    </Pagina>
  )
}

function kg(valore: string): string {
  return `${Number(valore).toFixed(1).replace('.', ',')} kg`
}

/** La linea del peso: i giorni contano per quanto sono lontani fra loro. */
function Andamento({ misure, soglia }: { misure: { data: string; kg: string }[]; soglia?: number }) {
  const punti = [...misure].reverse().map((m) => ({ t: Date.parse(m.data), kg: Number(m.kg) }))
  const t0 = punti[0]!.t
  const largo = Math.max(1, punti[punti.length - 1]!.t - t0)
  const basso = Math.min(...punti.map((p) => p.kg))
  const cima = Math.max(...punti.map((p) => p.kg))
  // La riga della norma si disegna quando e' a tiro: da lontano schiaccerebbe
  // la linea, e quanto manca lo dice gia' la scala.
  const norma = soglia && soglia < cima && soglia >= basso - Math.max(1, cima - basso) ? soglia : null
  const min = Math.min(basso, norma ?? basso)
  const alto = Math.max(0.5, cima - min)
  const yNorma = norma === null ? 0 : 80 - ((norma - min) / alto) * 64
  const xy = punti.map((p) => [8 + ((p.t - t0) / largo) * 304, 80 - ((p.kg - min) / alto) * 64] as const)
  const linea = xy.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
  const [ux, uy] = xy[xy.length - 1]!

  return (
    <figure className="mb-5">
      <svg viewBox="0 0 320 96" className="w-full" role="img" aria-label={`Il peso, da ${punti[0]!.kg} a ${punti[punti.length - 1]!.kg} kg`}>
        <defs>
          <linearGradient id="sotto-il-peso" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#5fdc8f" stopOpacity="0.45" />
            <stop offset="1" stopColor="#5fdc8f" stopOpacity="0" />
          </linearGradient>
        </defs>
        {norma !== null ? (
          <line x1="8" x2="312" y1={yNorma} y2={yNorma} stroke="#4f6b5c" strokeWidth="1.5" strokeDasharray="5 5" />
        ) : null}
        <path d={`${linea}L${ux.toFixed(1)} 96L8 96Z`} fill="url(#sotto-il-peso)" />
        <path d={linea} fill="none" stroke="#0a7d48" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={ux} cy={uy} r="6" fill="#c8f25c" stroke="#0a7d48" strokeWidth="3" />
      </svg>
      <figcaption className="cifre mt-1 flex justify-between text-sm text-fumo">
        <span>{etichetta(misure[misure.length - 1]!.data)}</span>
        <span>{etichetta(misure[0]!.data)}</span>
      </figcaption>
      {norma !== null ? (
        <p className="cifre mt-1 text-sm text-fumo">
          Sotto la riga tratteggiata, {kg(String(norma))}, sei nella norma.
        </p>
      ) : null}
    </figure>
  )
}
