import Link from 'next/link'
import { redirect } from 'next/navigation'

import { utenteConProfilo, utenteCorrente } from '@/lib/accesso/sessione'
import { gruppiDi } from '@/lib/cibo'
import { GRUPPI_FUORI, PIATTI_FUORI } from '@/lib/giornata/piatti'
import {
  type Scoperta,
  kcalDeiPasti,
  leggiGiornata,
  oggi,
  scopertePerUtente,
  settimana,
} from '@/lib/giornata/componi'
import { eLaPizza } from '@/lib/giornata/abitudini'
import { accantoA } from '@/lib/giornata/accanto'
import type { Bilancio } from '@/lib/giornata/bilancio'
import { type Contorno, bilancioSettimana, contorniDei } from '@/lib/giornata/leggi-bilancio'
import { regimeDi } from '@/lib/nutrizione/regime'
import { chiaviTenute } from '@/lib/giornata/dalMazzo'
import { type DaSistemare, daSistemare } from '@/lib/giornata/controllo'
import { proposteInArrivo } from '@/lib/giornata/preparati'
import { type Domanda, domandeAperte, titoliDi } from '@/lib/gusti/archivio'
import { listaAttiva } from '@/lib/lista/archivio'
import { carteDi, conteggio, laScelta } from '@/lib/mazzo/archivio'
import { PREFISSO_CATALOGO } from '@/lib/mazzo/chiavi'
import { PER_COMINCIARE, type PastoGrande } from '@/lib/mazzo/etichette'
import { eData, giornoPerEsteso, quando, settimanaDi } from '@/lib/giornata/settimana'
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
  sistemaPasti,
  spostaPiatto,
  spuntaPasto,
  tieniPiatto,
} from './azioni-giornata'
import { GiornoTorna, SettimanaTorna } from './componenti/bilancio'
import { Calendario } from './componenti/calendario'
import { Contatore } from './componenti/contatore'
import { PranziECene } from './componenti/pranzi-cene'
import { TiPiace } from './componenti/ti-piace'
import { rifaiDaOggi } from './profilo/azioni'
import { Fiore } from './componenti/fiore'
import { Icona, type NomeIcona, eIcona } from './componenti/icone'
import { Invia } from './componenti/invia'
import { Marchio } from './componenti/marchio'
import { durata } from './componenti/navigazione'
import { FotoPiatto } from './componenti/piatto'
import { leggiProfilo } from '@/lib/profilo/leggi'

import { Avviso, Bollo, Nervature, Pagina, Titolino, Vuoto } from './componenti/ui'

export const dynamic = 'force-dynamic'

type Pasto = NonNullable<Awaited<ReturnType<typeof leggiGiornata>>>['pasti'][number]

const stileLivello: Record<string, string> = {
  calza: 'bg-basilico-tenue text-basilico-scuro',
  vicina: 'bg-limone-tenue text-inchiostro',
  adattabile: 'bg-limone-tenue text-inchiostro',
}

const ICONA_GIORNO: Record<TipoGiorno, NomeIcona> = {
  standard: 'colazione',
  on: 'corsa',
  off: 'cena',
}

/** Sul bosco i nomi stanno corti: quello lungo resta per chi ascolta. */
const CORTO_GIORNO: Record<TipoGiorno, string> = {
  standard: 'Normale',
  on: 'Mi alleno',
  off: 'Riposo',
}

/** Un macro sul bosco: quanto ne hai preso, e quanto manca alla fine. */
function Macro({ nome, valore, obiettivo }: { nome: string; valore: number; obiettivo: number }) {
  const oltre = obiettivo > 0 && valore > obiettivo

  return (
    <div>
      <p className="flex items-baseline justify-between gap-2">
        <span className="text-sm text-bianco/80">{nome}</span>
        <span className="cifre text-sm font-bold whitespace-nowrap">
          {Math.round(valore)}
          <span className="font-normal text-bianco/75"> / {Math.round(obiettivo)} g</span>
        </span>
      </p>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-bianco/18">
        <div
          className={`h-full rounded-full ${oltre ? 'bg-limone' : 'bg-linear-to-r from-menta to-lime'}`}
          style={{ width: `${obiettivo > 0 ? Math.min(100, (valore / obiettivo) * 100) : 0}%` }}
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
  const pizza = eLaPizza(pasto.previsti)
  const altroPasto =
    pizza || !ricetta.id.startsWith(PREFISSO_CATALOGO) || !ricetta.stessa
      ? null
      : pasto.fascia === 'cena'
        ? 'pranzo'
        : pasto.fascia === 'pranzo'
          ? 'cena'
          : null
  const voce =
    'flex min-h-12 w-full items-center gap-3 rounded-[1rem] px-3 text-left text-[0.9375rem] font-semibold text-inchiostro active:bg-fondo'

  return (
    <div className="absolute top-3 right-3 z-10 flex items-start gap-2">
      {ricetta.cambiabile ? (
        <form action={cambiaRicetta}>
          <input type="hidden" name="pasto" value={pasto.id} />
          <button type="submit" className="tondo" aria-label="Cambia ricetta" title="Cambia ricetta">
            <Icona nome="cambia" />
          </button>
        </form>
      ) : null}

      <details className="group relative">
        <summary aria-label="Altre opzioni" className="tondo">
          <Icona nome="altro" className="size-5 group-open:hidden" />
          <Icona nome="croce" className="hidden size-5 group-open:block" />
        </summary>

        <div className="absolute right-0 z-10 mt-2 w-64 rounded-[1.4rem] bg-bianco p-1.5 shadow-sollevata ring-1 ring-bosco/5">
          {altroPasto ? (
            <form action={spostaPiatto}>
              <input type="hidden" name="pasto" value={pasto.id} />
              <input type="hidden" name="quando" value={altroPasto} />
              <button type="submit" className={voce}>
                <Icona nome={altroPasto} className="size-5 text-basilico" />
                Mettila solo a {altroPasto}
              </button>
            </form>
          ) : null}
          {ricetta.stessa && !pizza ? (
            <>
              {tenuta ? null : (
                <form action={tieniPiatto}>
                  <input type="hidden" name="pasto" value={pasto.id} />
                  <button type="submit" className={voce}>
                    <Icona nome="cuore" className="size-5 text-basilico" />
                    Tienila fra le mie
                  </button>
                </form>
              )}
              <form action={scartaPiatto}>
                <input type="hidden" name="pasto" value={pasto.id} />
                <button type="submit" className={voce}>
                  <Icona nome="vietato" className="size-5 text-pomodoro" />
                  Non propormela più
                </button>
              </form>
            </>
          ) : null}

          <form action={saltaPasto}>
            <input type="hidden" name="pasto" value={pasto.id} />
            <button type="submit" className={voce}>
              <Icona nome="avanti" className="size-5 text-fumo" />
              Questo pasto lo salto
            </button>
          </form>
        </div>
      </details>
    </div>
  )
}

/** Un pasto gia' registrato si fa piccolo: il piatto e' fatto, resta il conto. */
function PastoFatto({ pasto, nome }: { pasto: Pasto; nome: string }) {
  const kcal = pasto.consumati.reduce((t, c) => t + c.kcal, 0)
  const saltato = pasto.stato === 'saltato'

  return (
    <article
      id={`pasto-${pasto.id}`}
      className={`flex items-center gap-3.5 rounded-[1.5rem] p-3.5 ${
        saltato ? 'border-2 border-dashed border-bordo' : 'bg-basilico-tenue'
      }`}
    >
      <Bollo
        icona={saltato ? 'vietato' : 'spunta'}
        luce={saltato ? 'bg-bordo text-fumo' : 'bg-basilico text-bianco'}
        className="size-12"
      />
      <div className="min-w-0 flex-1">
        <h3 className="cifre flex items-baseline justify-between gap-2 font-bold text-inchiostro">
          {nome}
          <span className="text-sm">{saltato ? 'saltato' : `${kcal} kcal`}</span>
        </h3>
        {pasto.consumati.length > 0 ? (
          <p className="cifre line-clamp-2 text-sm text-fumo">
            {pasto.consumati.map((c) => `${c.nome} ${c.quantita} ${c.unita}`).join(', ')}
          </p>
        ) : null}
      </div>
      <form action={annullaRegistrazione}>
        <input type="hidden" name="pasto" value={pasto.id} />
        <button type="submit" className="tondo" aria-label={`Annulla: ${nome}`} title="Annulla">
          <Icona nome="annulla" />
        </button>
      </form>
    </article>
  )
}

type Spostata = { pasto: number; ricetta: number; titolo: string; fasce: string[]; ferma: boolean }

function SchedaPasto({
  pasto,
  ricetta,
  kcal,
  tenuta,
  spostata,
  contorni,
}: {
  pasto: Pasto
  ricetta?: RicettaDelPasto
  kcal: number
  tenuta: boolean
  /** La ricetta che stava qui fino a un attimo fa, e cos'e' successo. */
  spostata: Spostata | null
  contorni: Map<string, Contorno>
}) {
  const nome = eFascia(pasto.fascia) ? NOME_FASCIA[pasto.fascia] : pasto.fascia

  if (pasto.stato !== 'previsto') return <PastoFatto pasto={pasto} nome={nome} />

  const accanto = accantoA(pasto.previsti, contorni)
  const icona = eIcona(pasto.fascia) ? pasto.fascia : 'pranzo'

  return (
    <article id={`pasto-${pasto.id}`} className="scheda relative">
      {/* La foto sta sopra e sta grande: e' la ricetta, non una decorazione. */}
      <Link href={`/cucina/${pasto.id}`} className="block overflow-hidden rounded-t-scheda">
        <div className="relative">
          <FotoPiatto
            src={ricetta?.immagineUrl}
            gruppi={gruppiDi(pasto.previsti.map((c) => c.nome))}
            fascia={pasto.fascia}
            className={ricetta?.immagineUrl ? 'aspect-16/10' : 'aspect-[2/1]'}
          />
          <span className="pillola absolute bottom-3 left-3 bg-bianco/92 py-1.5 text-bosco shadow-appoggio">
            <Icona nome={icona} className="size-4" />
            {nome}
          </span>
        </div>
      </Link>

      {/* Cambiare ricetta e' una cosa che fai **a** questa scheda, non
          un'azione del pasto: il posto e' l'angolo. */}
      {ricetta ? <Attrezzi pasto={pasto} ricetta={ricetta} tenuta={tenuta} /> : null}

      <div className="p-5">
        {spostata ? (
          <Avviso tono={spostata.ferma ? undefined : 'verde'} className="mb-4">
            <strong>{spostata.titolo}</strong>{' '}
            {spostata.fasce.length === 1 ? `adesso è solo a ${spostata.fasce[0]}.` : 'non fa più un pasto da sola.'}{' '}
            {spostata.ferma
              ? 'Qui però non ho trovato altro da metterci: tieni qualche ricetta in più e riprova.'
              : 'Al suo posto c’è questa.'}{' '}
            <Link href={`/ricette/${spostata.ricetta}`} className="font-bold underline underline-offset-4">
              Ci ho ripensato
            </Link>
          </Avviso>
        ) : null}
        <Link href={`/cucina/${pasto.id}`} className="block">
          <h3 className="font-marchio text-[1.375rem] leading-[1.15] font-bold tracking-[-0.025em] text-inchiostro">
            {ricetta?.titolo ?? pasto.previsti.map((c) => c.nome).join(', ')}
          </h3>
          <p className="cifre mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-sm font-medium text-fumo">
            {kcal > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <Icona nome="fiamma" className="size-4" />
                {kcal} kcal
              </span>
            ) : null}
            {ricetta && durata(ricetta.minuti) ? (
              <span className="inline-flex items-center gap-1.5">
                <Icona nome="orologio" className="size-4" />
                {durata(ricetta.minuti)}
              </span>
            ) : null}
            {pasto.bloccato ? (
              <span className="inline-flex items-center gap-1.5">
                <Icona nome="pentola" className="size-4" />
                già cucinato
              </span>
            ) : null}
            {ricetta && !ricetta.stessa ? (
              <span className={`pillola ${stileLivello[ricetta.livello]}`}>{NOME_LIVELLO[ricetta.livello]}</span>
            ) : null}
            {eLaPizza(pasto.previsti) ? (
              <span className="pillola bg-lime-tenue text-inchiostro">La sera della pizza</span>
            ) : ricetta?.stessa && !tenuta ? (
              <span className="pillola bg-limone-tenue text-inchiostro">Te la propongo io</span>
            ) : null}
          </p>
          {accanto.length > 0 ? (
            <p className="mt-2 text-base leading-snug font-semibold text-basilico-scuro">Con {accanto.join(', ')}</p>
          ) : null}
        </Link>

        {/* Due pulsanti, e sono le due cose che fai ogni giorno: l'ho
            mangiato, oppure ho mangiato altro. */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <form action={spuntaPasto}>
            <input type="hidden" name="pasto" value={pasto.id} />
            <button type="submit" className="bottone w-full px-3 whitespace-nowrap">
              <Icona nome="spunta" className="size-4.5" strokeWidth={2.6} />
              L&rsquo;ho mangiato
            </button>
          </form>

          {/* Casella nascosta ed etichetta: il pannello si apre senza una riga
              di JavaScript, a tutta larghezza sotto i pulsanti. */}
          <label
            htmlFor={`fuori-${pasto.id}`}
            className="bottone-chiaro min-h-13 px-3 whitespace-nowrap select-none"
          >
            <Icona nome="ristorante" className="size-4.5" />
            Ero fuori
          </label>

          <input type="checkbox" id={`fuori-${pasto.id}`} className="peer sr-only" />

          <div className="col-span-2 hidden rounded-[1.4rem] bg-fondo p-4 peer-checked:block">
            <form action={registraFuori} className="flex flex-col gap-3">
              <input type="hidden" name="pasto" value={pasto.id} />
              <div>
                <label htmlFor={`piatto-${pasto.id}`} className="nome-campo">
                  Cosa hai mangiato
                </label>
                <select name="piatto" id={`piatto-${pasto.id}`} className="campo">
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
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold">Porzioni</span>
                <Contatore nome="porzioni" id={`porzioni-${pasto.id}`} etichetta="Porzioni" valore={1} min={0.5} max={4} passo={0.5} />
              </div>
              <button type="submit" className="bottone">
                Registra
              </button>
            </form>
            <p className="mt-3 text-sm text-fumo">
              Sono stime: una pizza cambia di duecento calorie fra un posto e l&rsquo;altro.
            </p>
          </div>
        </div>
      </div>
    </article>
  )
}

/** Quello che e' appena successo, letto dall'indirizzo e ricontrollato. */
async function appenaSpostata(
  utenteId: number,
  p: { spostata?: string; ferma?: string; pasto?: string },
): Promise<Spostata | null> {
  const ricetta = Number(p.spostata ?? p.ferma)
  const pasto = Number(p.pasto)

  if (!Number.isInteger(ricetta) || ricetta <= 0 || !Number.isInteger(pasto)) return null

  const scelta = await laScelta(utenteId, PREFISSO_CATALOGO + ricetta)

  // Senza una scelta sua non e' successo niente: l'indirizzo l'ha scritto altri.
  if (!scelta?.voluta) return null

  const [carta] = await carteDi([ricetta])

  return carta
    ? { pasto, ricetta, titolo: carta.titolo, fasce: scelta.fasce, ferma: p.ferma !== undefined }
    : null
}

/** I pasti in arrivo che non tornano piu', detti per nome e cambiati in un tocco. */
function Sistema({ pasti }: { pasti: DaSistemare[] }) {
  const motivi = new Set(pasti.map((p) => p.motivo))
  const perche = [
    motivi.has('tempo') && 'ci vuole più tempo di quello che hai',
    motivi.has('pasto') && 'non sono ricette per quel pasto',
    motivi.has('peso') && 'hanno troppi grassi per perdere peso',
  ].filter((x) => x !== false)

  return (
    <form action={sistemaPasti} className="scheda mt-5 p-5">
      <h2 className="font-marchio text-xl leading-tight font-bold tracking-[-0.02em]">
        {pasti.length === 1 ? 'Un pasto è da cambiare' : `${pasti.length} pasti sono da cambiare`}
      </h2>
      <p className="mt-1 text-[0.9375rem] text-fumo">
        {perche.length === 1 ? 'Il motivo: ' : 'I motivi: '}
        {perche.join(', oppure ')}. Se uno lo vuoi lo stesso, lascialo.
      </p>
      <ul className="my-3 divide-y divide-bordo">
        {pasti.map((p) => (
          <li key={p.id}>
            <Link href={`/cucina/${p.id}`} className="flex min-h-12 items-center justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <span className="block leading-snug font-bold">{p.titolo}</span>
                <span className="block text-sm text-fumo first-letter:uppercase">
                  {giornoPerEsteso(p.data)}, {p.fascia}
                </span>
              </span>
              <span className="pillola shrink-0 bg-limone-tenue text-inchiostro">
                {p.motivo === 'peso' ? 'Troppo grasso' : p.motivo === 'tempo' ? 'Troppo lungo' : `Non da ${p.fascia}`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Invia attesa="Cambio i pasti…" className="bottone w-full">
        {pasti.length === 1 ? 'Cambialo' : 'Cambiali tutti'}
      </Invia>
    </form>
  )
}

export default async function Oggi({
  searchParams,
}: {
  searchParams: Promise<{ giorno?: string; spostata?: string; ferma?: string; pasto?: string }>
}) {
  // Il giorno guardato sta nell'indirizzo, cosi' e' un link che si condivide e
  // che il tasto indietro riporta indietro. Senza, e' oggi - ed e' giusto che
  // sia oggi: domani questa stessa pagina mostra domani da sola.
  const parametri = await searchParams
  const chiesto = parametri.giorno
  const data = eData(chiesto) ? chiesto : oggi()
  const eOggi = data === oggi()

  let giorno = null
  let giorniSettimana: Awaited<ReturnType<typeof settimana>> = []

  let ricette = new Map<number, RicettaDelPasto>()
  let scoperte: Scoperta[] = []
  let kcal = new Map<number, number>()
  let tenute = new Set<string>()
  let senzaStrumenti = false
  let domande: Domanda[] = []
  let titoli = new Map<number, string>()
  let fuoriPosto: DaSistemare[] = []
  let spostata: Spostata | null = null
  let contorni = new Map<string, Contorno>()
  let bilancio: Bilancio | null = null
  let regime = regimeDi(null)
  let mazzo: { tenute: Record<string, number>; mancano: PastoGrande[]; daRifare: boolean } | null = null

  const utente = await utenteCorrente()

  if (!utente) redirect('/entra')

  const utenteId = await utenteConProfilo()

  try {
    giorno = await leggiGiornata(utenteId, data)
    const [p, lista] = await Promise.all([leggiProfilo(utenteId), listaAttiva(utenteId)])

    senzaStrumenti = !p?.strumenti
    ;[giorniSettimana, domande] = await Promise.all([
      settimana(utenteId, settimanaDi(data)),
      domandeAperte(utenteId),
    ])
    titoli = await titoliDi(domande.slice(0, 1).map((d) => d.pasto))

    // Chi segue la dieta del nutrizionista non pesca dal mazzo.
    if (lista?.origine !== 'pdf') {
      const attive = (['pranzo', 'cena'] as const).filter(
        (f) => !p || p.fasceAttive.length === 0 || p.fasceAttive.includes(f),
      )
      const tenute = (await conteggio(utenteId, 'piatti')).perFascia
      const mancano = attive.filter((f) => (tenute[f] ?? 0) < PER_COMINCIARE[f])

      mazzo = {
        tenute,
        mancano,
        daRifare: mancano.length === 0 && (await proposteInArrivo(utenteId)) >= 3,
      }
      regime = regimeDi(p)
      ;[fuoriPosto, bilancio] = await Promise.all([
        daSistemare(utenteId),
        bilancioSettimana(utenteId, settimanaDi(data)),
      ])
      spostata = await appenaSpostata(utenteId, parametri)
    }

    if (giorno) {
      const previsti = giorno.pasti.filter((p) => p.stato === 'previsto')

      scoperte = await scopertePerUtente(utenteId)
      ;[ricette, kcal, tenute, contorni] = await Promise.all([
        ricetteDeiPasti(utenteId, previsti),
        kcalDeiPasti(previsti),
        chiaviTenute(utenteId),
        contorniDei(previsti),
      ])
    }
  } catch (errore) {
    console.error('lettura della giornata fallita:', errore)

    return (
      <Pagina attiva="oggi">
        <Vuoto icona="attenzione" titolo="Il database non risponde" testo="Il dettaglio sta nei log del deploy." />
      </Pagina>
    )
  }

  const passato = quando(data, oggi()) === 'passato'
  const questoGiorno = bilancio?.giorni.find((g) => g.data === data)

  const proposte = [...ricette.entries()].filter(
    ([, r]) => r.stessa && !tenute.has(r.id),
  ).length

  const obiettivo = giorno?.giornata.obiettivo
  const consumato = giorno?.consumato
  const sforato = obiettivo && consumato ? Math.round(consumato.kcal - obiettivo.kcal) : 0

  const tipoOra = (giorno?.giornata.tipoGiorno ?? 'standard') as TipoGiorno
  const restano = obiettivo && consumato ? Math.round(obiettivo.kcal - consumato.kcal) : 0

  return (
    <Pagina attiva="oggi">
      <header className="mb-5 flex items-center justify-between gap-3">
        <h1>
          <Marchio className="text-[1.75rem]" />
        </h1>
        <div className="flex gap-2">
          <Link href="/storico" className="tondo" aria-label="Com’è andata" title="Com’è andata">
            <Icona nome="grafico" />
          </Link>
          <Link href="/resoconto" className="tondo" aria-label="Il resoconto" title="Il resoconto">
            <Icona nome="documento" />
          </Link>
        </div>
      </header>

      <Calendario giorni={giorniSettimana} scelto={data} oggi={oggi()} />

      {giorno && obiettivo && consumato && giorno.pasti.length > 0 ? (
        <section className="bosco animate-sali relative mt-5 overflow-hidden rounded-[2rem] p-5 shadow-sollevata">
          <Nervature className="-right-16 -bottom-14 size-64 text-bianco/8" />

          <h2 className="relative font-marchio text-xl leading-tight font-bold tracking-[-0.02em] first-letter:uppercase">
            {eOggi ? 'Oggi' : giornoPerEsteso(data)}
          </h2>

          <div className="relative mt-3 grid grid-cols-[minmax(0,10.5rem)_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-8">
            <Fiore
              className="-ml-2 aspect-square w-[calc(100%+0.75rem)]"
              petali={giorno.pasti.map((p) => ({
                id: p.id,
                fascia: p.fascia,
                nome: eFascia(p.fascia) ? NOME_FASCIA[p.fascia] : p.fascia,
                stato: p.stato,
              }))}
              kcal={consumato.kcal}
              obiettivo={obiettivo.kcal}
            />
            <div className="flex flex-col gap-3.5">
              <Macro nome="Proteine" valore={consumato.proteine} obiettivo={obiettivo.proteine} />
              <Macro nome="Carbo" valore={consumato.carboidrati} obiettivo={obiettivo.carboidrati} />
              <Macro nome="Grassi" valore={consumato.grassi} obiettivo={obiettivo.grassi} />
            </div>
          </div>

          <p className="cifre relative mt-4 text-[0.9375rem] text-bianco/85">
            {sforato > 60
              ? `Sei a +${sforato} kcal. Ho ridotto i pasti che restano dove potevo; domani si riparte dall’obiettivo pieno, non si recupera.`
              : restano > 0
                ? `Restano ${restano} kcal. Tocca un petalo per andare al pasto.`
                : 'Giornata a posto.'}
          </p>

          <form action={cambiaTipoGiorno} className="relative mt-4 grid grid-cols-3 gap-1 rounded-full bg-bosco/55 p-1">
            <input type="hidden" name="data" value={data} />
            {TIPI_GIORNO.map((tipo) => (
              <button
                key={tipo}
                type="submit"
                name="tipo"
                value={tipo}
                aria-pressed={tipoOra === tipo}
                aria-label={NOME_TIPO_GIORNO[tipo]}
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-full text-sm font-bold whitespace-nowrap ${
                  tipoOra === tipo ? 'bg-lime text-bosco' : 'text-bianco/85'
                }`}
              >
                <Icona nome={ICONA_GIORNO[tipo]} className="size-4" />
                {CORTO_GIORNO[tipo]}
              </button>
            ))}
          </form>
        </section>
      ) : null}

      {questoGiorno && !passato ? <GiornoTorna g={questoGiorno} /> : null}
      {bilancio && bilancio.giorni.length > 1 ? (
        <SettimanaTorna b={bilancio} regime={regime} data={data} rifare={settimanaDi(data).at(-1)! >= oggi()} />
      ) : null}

      {/* Chi si e' iscritto prima che glielo chiedessimo. */}
      {senzaStrumenti ? (
        <Link href="/profilo?apri=cucina#cucina" className="scheda mt-5 flex items-center gap-3.5 p-4">
          <Bollo icona="friggitrice" luce="luce-colazione" />
          <span className="min-w-0 flex-1">
            <span className="block leading-snug font-bold">Dimmi con cosa cucini</span>
            <span className="block text-[0.9375rem] text-fumo">
              Forno, friggitrice ad aria: ti propongo solo quello che puoi fare.
            </span>
          </span>
          <Icona nome="avanti" className="size-4.5 text-fumo" strokeWidth={2.2} />
        </Link>
      ) : null}

      {domande[0] ? (
        <TiPiace className="mt-5" nome={domande[0].nome} altre={domande.length - 1}>
          Sta in{' '}
          <Link href={`/cucina/${domande[0].pasto}`} className="font-bold underline underline-offset-4">
            {titoli.get(domande[0].pasto) ?? 'un piatto che ti ho preparato'}
          </Link>
          , {domande[0].data === oggi() ? 'oggi' : giornoPerEsteso(domande[0].data).toLowerCase()} a{' '}
          {eFascia(domande[0].fascia) ? NOME_FASCIA[domande[0].fascia].toLowerCase() : domande[0].fascia}. Non
          te l&rsquo;ho mai chiesto: se è no, lo cambio adesso.
        </TiPiace>
      ) : null}

      {mazzo && mazzo.mancano.length > 0 && !passato ? (
        <section className="mt-5">
          <h2 className="font-marchio text-xl leading-tight font-bold tracking-[-0.02em]">
            {mazzo.mancano.length === 2
              ? 'Mancano i tuoi pranzi e le tue cene'
              : mazzo.mancano[0] === 'pranzo'
                ? 'Mancano i tuoi pranzi'
                : 'Mancano le tue cene'}
          </h2>
          <p className="mt-1 mb-3 text-[0.9375rem] text-fumo">
            Con otto a testa la settimana gira sulle tue ricette. Finché non ci sono, i buchi li riempio io
            e te lo scrivo sopra.
          </p>
          <PranziECene tenute={mazzo.tenute} fasce={mazzo.mancano} />
        </section>
      ) : null}

      {mazzo?.daRifare && !passato ? (
        <form action={rifaiDaOggi} className="scheda mt-5 p-5">
          <h2 className="font-marchio text-xl leading-tight font-bold tracking-[-0.02em]">
            Adesso le tue ricette bastano
          </h2>
          <p className="mt-1 mb-4 text-[0.9375rem] text-fumo">
            Nei giorni già pronti ci sono ancora piatti scelti da me. Li rifaccio con i tuoi: quello che hai
            mangiato non si tocca.
          </p>
          <Invia attesa="Rifaccio i pasti…" className="bottone w-full">
            Metti le mie ricette
          </Invia>
        </form>
      ) : null}

      {fuoriPosto.length > 0 && !passato && !mazzo?.daRifare ? <Sistema pasti={fuoriPosto} /> : null}

      {scoperte.length > 0 ? (
        <Avviso className="mt-5" icona="calendario">
          <strong>Questo mese ti manca qualcosa.</strong>{' '}
          {scoperte
            .map((s) => `${eFascia(s.fascia) ? NOME_FASCIA[s.fascia] : s.fascia} senza ${s.posto}`)
            .filter((nome, i, tutti) => tutti.indexOf(nome) === i)
            .join(', ')}
          : quello che avevi spuntato adesso è fuori stagione.{' '}
          <Link href="/ingredienti/gusti" className="font-bold underline underline-offset-4">
            Spunta qualcosa di questo periodo
          </Link>
        </Avviso>
      ) : null}

      {!giorno || giorno.pasti.length === 0 ? (
        passato ? (
          // Un giorno passato si guarda, non si compone: un menu per
          // martedi' scorso non vuol dire niente, e un pulsante che lo
          // offre e' un invito a sporcare lo storico.
          <Vuoto
            className="mt-6"
            icona="calendario"
            titolo="Quel giorno non c’era niente"
            testo="Non hai preparato la giornata e non hai registrato nulla."
          />
        ) : (
          <Vuoto
            className="mt-6"
            icona="oggi"
            titolo={eOggi ? 'Non c’è ancora la giornata' : 'Questo giorno è da preparare'}
            testo="Pesco fra le ricette che hai tenuto, parto da quello che scade in dispensa e metto i tuoi grammi."
          >
            <form action={generaGiorno} className="w-full max-w-xs">
              <input type="hidden" name="data" value={data} />
              <Invia attesa="Preparo la giornata…" className="bottone bottone-lime w-full">
                Prepara la giornata
              </Invia>
            </form>
          </Vuoto>
        )
      ) : (
        <>
          <Titolino accanto={`${giorno.pasti.length} pasti`}>{eOggi ? 'I pasti di oggi' : 'I pasti'}</Titolino>

          {proposte > 0 && !passato && (mazzo?.mancano.length ?? 0) === 0 && !mazzo?.daRifare ? (
            // Si dichiara: "nel piano entra solo quello che hai tenuto" e' la
            // promessa, e finche' il mazzo e' corto non si puo' mantenere da
            // sola.
            <Avviso className="mb-4" icona="ricette">
              {proposte === 1
                ? 'Un piatto l’ho scelto io'
                : `${proposte} piatti li ho scelti io`}
              : fra le tue ricette non ce n&rsquo;erano abbastanza.{' '}
              <Link href="/mazzo" className="font-bold underline underline-offset-4">
                Sfoglia e tieni quelle che ti piacciono
              </Link>
            </Avviso>
          ) : null}

          <div className="flex flex-col gap-4">
            {giorno.pasti.map((pasto) => (
              <SchedaPasto
                key={pasto.id}
                pasto={pasto}
                ricetta={ricette.get(pasto.id)}
                kcal={kcal.get(pasto.id) ?? 0}
                tenuta={pasto.ricettaLibro !== null && tenute.has(pasto.ricettaLibro)}
                spostata={spostata?.pasto === pasto.id ? spostata : null}
                contorni={contorni}
              />
            ))}
          </div>

          {passato ? null : (
            <form action={generaGiorno} className="mt-6">
              <input type="hidden" name="data" value={data} />
              <Invia attesa="Rifaccio la giornata…" className="bottone-chiaro w-full">
                <Icona nome="cambia" className="size-4.5" />
                Rifai la giornata
              </Invia>
            </form>
          )}
        </>
      )}
    </Pagina>
  )
}
