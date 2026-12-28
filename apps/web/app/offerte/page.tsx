import { utenteConProfilo } from '@/lib/accesso/sessione'
import { statoChiave } from '@/lib/chiave'
import { avanzamento } from '@/lib/offerte/a-mano'
import { daVerificare, supermercatiDi, volantiniCaricati } from '@/lib/offerte/archivio'
import { INSEGNE, insegnaDi } from '@/lib/offerte/insegne'
import { inEuro } from '@/lib/spesa/costo'

import Link from 'next/link'

import { Icona } from '../componenti/icone'
import { Insegna } from '../componenti/insegna'
import { Invia } from '../componenti/invia'
import { Avviso, Barra, Pagina, Riquadro, Testata, Titolino, Vuoto } from '../componenti/ui'
import { Aggiorna } from './aggiorna'
import { CampoVolantino } from './carica'
import { cancellaVolantino, caricaVolantino, confermaAggancio, scollegaOfferta } from './azioni'

export const dynamic = 'force-dynamic'

const giorno = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long' })

function data(valore: string | null): string | null {
  if (!valore) return null

  const [a, m, g] = valore.split('-').map(Number)

  return giorno.format(new Date(Date.UTC(a ?? 2026, (m ?? 1) - 1, g ?? 1)))
}

/** A che punto e' il volantino di un negozio che hai scelto. */
type Stato = { insegna: string; negozio: string | null; dice: string; tono: 'bene' | 'attesa' | 'manca' }

export default async function Offerte({
  searchParams,
}: {
  searchParams: Promise<{ caricato?: string; errore?: string }>
}) {
  const { caricato, errore: sbaglio } = await searchParams
  const utenteId = await utenteConProfilo()

  let volantini: Awaited<ReturnType<typeof volantiniCaricati>> = []
  let incerte: Awaited<ReturnType<typeof daVerificare>> = []
  let scelti: Awaited<ReturnType<typeof supermercatiDi>> = []

  try {
    ;[volantini, incerte, scelti] = await Promise.all([
      volantiniCaricati(utenteId),
      daVerificare(utenteId),
      supermercatiDi(utenteId),
    ])
  } catch (errore) {
    console.error('lettura dei volantini fallita:', errore)
  }

  const letturaFerma = (await statoChiave()) !== 'buona'
  const letti = volantini.filter((v) => v.quante > 0)
  const aMano = volantini.map((v) => ({ ...v, stato: avanzamento(v) }))
  const inLettura = aMano.filter((v) => v.stato === 'leggo')
  // Finito, ma senza niente dentro: va detto, senno' sembra sparito.
  const andatiMale = aMano.filter(
    (v) => v.fonte === null && v.blocchi !== null && v.stato !== 'leggo' && (v.stato === 'fermo' || v.quante === 0),
  )
  const stati: Stato[] = scelti.map((s) => {
    const suoi = volantini.filter((v) => v.insegna === s.insegna)
    const buono = suoi.find((v) => v.valido && v.quante > 0)
    const base = { insegna: s.insegna, negozio: s.negozio }

    if (buono) {
      return {
        ...base,
        tono: 'bene',
        dice: `${buono.agganciate} offerte utili${buono.validoAl ? `, fino al ${data(buono.validoAl)}` : ''}`,
      }
    }
    if (inLettura.some((v) => v.insegna === s.insegna)) {
      return { ...base, tono: 'attesa', dice: 'Lo sto leggendo' }
    }
    if (insegnaDi(s.insegna)?.perNegozio && !s.url) {
      return { ...base, tono: 'manca', dice: 'Manca il link del tuo negozio' }
    }

    return suoi.some((v) => v.fonte !== null)
      ? {
          ...base,
          tono: 'manca',
          dice: letturaFerma
            ? 'Aspetta che la lettura riparta'
            : 'Il sito non me lo fa leggere: caricalo tu qui sotto',
        }
      : { ...base, tono: 'attesa', dice: 'Lo cerco adesso: ci vuole qualche minuto' }
  })

  const aspetto = inLettura.length > 0 || (!letturaFerma && stati.some((s) => s.tono === 'attesa'))

  return (
    <Pagina attiva="offerte">
      {aspetto ? <Aggiorna ogni={inLettura.length > 0 ? 10 : 30} /> : null}
      <Testata
        titolo="Le offerte"
        torna={{ href: '/spesa', nome: 'Torna alla spesa' }}
        sotto="Leggo i volantini dei tuoi supermercati e metto i prezzi accanto alla lista."
      />

      {sbaglio ? (
        <Avviso tono="rosso" className="mt-5">
          {sbaglio}
        </Avviso>
      ) : null}
      {caricato && caricato !== 'dopo' ? (
        <Avviso tono="verde" className="mt-5">
          Fatto: {caricato} offerte lette.
        </Avviso>
      ) : null}

      {inLettura.map((v) => (
        <div key={v.id} role="status" className="scheda mt-5 p-4">
          <div className="flex items-center gap-3.5">
            <Insegna nome={v.insegna} className="size-12" />
            <div className="min-w-0 flex-1">
              <p className="leading-snug font-bold">Leggo il volantino {v.insegna}</p>
              <p className="cifre text-[0.9375rem] leading-snug text-fumo">
                {v.quante > 0 ? `${v.quante} offerte finora. ` : ''}Ci vuole qualche minuto, puoi chiudere.
              </p>
            </div>
          </div>
          <Barra quota={Math.max(4, ((v.blocchiLetti ?? 0) / (v.blocchi || 1)) * 100)} className="mt-3.5 h-2.5" />
        </div>
      ))}
      {andatiMale.map((v) => (
        <Avviso key={v.id} tono="rosso" className="mt-5">
          <p>
            <strong>Volantino {v.insegna}.</strong>{' '}
            {v.problema ??
              (v.stato === 'fermo'
                ? 'La lettura si è interrotta a metà. Caricalo di nuovo.'
                : 'Dentro non ho trovato offerte di cibo.')}
          </p>
          <form action={cancellaVolantino}>
            <input type="hidden" name="volantino" value={v.id} />
            <button type="submit" className="bottone-testo -mb-2 px-0 text-pomodoro">
              Ho capito, toglilo
            </button>
          </form>
        </Avviso>
      ))}

      {letturaFerma ? (
        <Avviso tono="giallo" className="mt-5">
          La lettura dei volantini è ferma: la chiave Anthropic non funziona. Va rinnovata fra le
          variabili di Railway, poi riparte da sola.
        </Avviso>
      ) : null}

      {scelti.length === 0 ? (
        <Vuoto
          icona="negozio"
          titolo="Dove fai la spesa?"
          testo="Scegli i supermercati dove vai davvero: leggo solo i loro volantini."
          className="mt-5"
        >
          <Link href="/profilo?apri=supermercati#supermercati" className="bottone bottone-lime">
            Scegli i supermercati
          </Link>
        </Vuoto>
      ) : (
        <section className="scheda mt-5 overflow-hidden">
          <ul className="divide-y divide-bordo">
            {stati.map((s) => (
              <li key={s.insegna} className="flex min-h-18 items-center gap-3.5 px-4 py-3">
                <Insegna nome={s.insegna} className="size-12" />
                <div className="min-w-0 flex-1">
                  <p className="leading-snug font-bold">
                    {s.insegna}
                    {s.negozio ? <span className="font-medium text-fumo"> · {s.negozio}</span> : null}
                  </p>
                  <p className="cifre text-[0.9375rem] leading-snug text-fumo">{s.dice}</p>
                </div>
                <span
                  className={`foglia flex size-8 shrink-0 items-center justify-center ${
                    s.tono === 'bene'
                      ? 'bg-basilico text-bianco'
                      : s.tono === 'attesa'
                        ? 'bg-basilico-tenue text-basilico-scuro'
                        : 'bg-limone text-inchiostro'
                  }`}
                >
                  <Icona
                    nome={s.tono === 'bene' ? 'spunta' : s.tono === 'attesa' ? 'orologio' : 'attenzione'}
                    className="size-4.5"
                    strokeWidth={2.4}
                  />
                </span>
              </li>
            ))}
          </ul>
          <Link
            href="/profilo?apri=supermercati#supermercati"
            className="flex min-h-13 items-center justify-center gap-2 border-t border-bordo font-bold text-basilico-scuro active:bg-fondo"
          >
            Cambia supermercati
          </Link>
        </section>
      )}

      {incerte.length > 0 ? (
        <>
          <Titolino accanto={String(incerte.length)}>Da verificare</Titolino>
          <p className="-mt-1 mb-3 px-1 text-[0.9375rem] text-fumo">
            Su queste non ci metto la mano sul fuoco. Finché non confermi non entrano nei conti.
          </p>
          <ul className="flex flex-col gap-3">
            {incerte.map((o) => (
              <li key={o.id} className="scheda p-4">
                <div className="flex items-start gap-3.5">
                  <Insegna nome={o.insegna} />
                  <div className="min-w-0 flex-1">
                    <p className="leading-snug font-bold">{o.nomeGrezzo}</p>
                    {o.formato ? <p className="cifre text-sm text-fumo">{o.formato}</p> : null}
                  </div>
                  <p className="cifre font-marchio text-xl font-bold tracking-[-0.02em]">
                    {inEuro(Number(o.prezzo))}
                  </p>
                </div>
                <p className="mt-3 rounded-[1rem] bg-limone-tenue px-3.5 py-2.5 text-[0.9375rem]">
                  Per me è <strong>{o.alimentoNome ?? 'niente'}</strong>, e il prezzo è questo.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <form action={scollegaOfferta}>
                    <input type="hidden" name="offerta" value={o.id} />
                    <button type="submit" className="bottone-chiaro w-full bg-pomodoro-tenue text-pomodoro">
                      <Icona nome="croce" className="size-4.5" strokeWidth={2.4} />
                      Non c&rsquo;entra
                    </button>
                  </form>
                  <form action={confermaAggancio}>
                    <input type="hidden" name="offerta" value={o.id} />
                    <button type="submit" className="bottone-chiaro w-full">
                      <Icona nome="spunta" className="size-4.5" strokeWidth={2.4} />È giusto
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <Riquadro
        titolo="Caricane uno a mano"
        spiega="Per quando un sito non si lascia leggere. Va bene il PDF, oppure le foto delle pagine."
        icona="documento"
        className="mt-9"
      >
        <form action={caricaVolantino} className="grid gap-4">
          <CampoVolantino />
          <div className="grid grid-cols-2 gap-3">
            <label>
              <span className="nome-campo">Supermercato</span>
              <select name="insegna" className="campo" defaultValue={scelti[0]?.insegna}>
                {INSEGNE.map((i) => (
                  <option key={i.id} value={i.nome}>
                    {i.nome}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="nome-campo">Vale fino al</span>
              <input type="date" name="validoAl" className="campo cifre" />
            </label>
          </div>
          <Invia attesa="Lo mando…">Leggi il volantino</Invia>
        </form>
      </Riquadro>

      {letti.length > 0 ? (
        <>
          <Titolino>Volantini letti</Titolino>
          <ul className="scheda divide-y divide-bordo overflow-hidden">
            {letti.map((v) => (
              <li key={v.id} className={`flex items-center gap-3.5 py-3 pr-2 pl-4 ${v.valido ? '' : 'opacity-60'}`}>
                <Insegna nome={v.insegna} />
                <div className="min-w-0 flex-1">
                  <p className="leading-snug font-bold">
                    {v.insegna}
                    {v.puntoVendita ? <span className="font-medium text-fumo"> · {v.puntoVendita}</span> : null}
                  </p>
                  <p className="cifre text-sm text-fumo">
                    {v.agganciate} utili su {v.quante}
                    {v.validoAl ? ` · ${v.valido ? 'fino al' : 'scaduto il'} ${data(v.validoAl)}` : ''}
                  </p>
                </div>
                <form action={cancellaVolantino}>
                  <input type="hidden" name="volantino" value={v.id} />
                  <button
                    type="submit"
                    aria-label={`Togli il volantino ${v.insegna}`}
                    className="flex size-11 items-center justify-center rounded-full text-fumo active:bg-pomodoro-tenue active:text-pomodoro"
                  >
                    <Icona nome="cestino" />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </Pagina>
  )
}
