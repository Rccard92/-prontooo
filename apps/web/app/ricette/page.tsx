import Link from 'next/link'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { nonMangia } from '@/lib/nutrizione/esclusioni'
import { leggiProfilo } from '@/lib/profilo/leggi'
import { PER_PAGINA, cercaRicette } from '@/lib/ricette/cerca'
import { eRuolo } from '@/lib/ricette/mie'

import { Icona } from '../componenti/icone'
import { durata } from '../componenti/navigazione'
import { FotoPiatto } from '../componenti/piatto'
import { Pagina, Testata, Vuoto } from '../componenti/ui'

export const dynamic = 'force-dynamic'

type RigaCatalogo = Awaited<ReturnType<typeof cercaRicette>>['righe'][number]

const NOME_RUOLO: Record<string, string> = {
  primo: 'Primo',
  secondo: 'Secondo',
  piatto_unico: 'Piatto unico',
  dolce: 'Dolce',
  lievitato: 'Lievitato',
  antipasto: 'Antipasto',
  contorno: 'Contorno',
  bevanda: 'Bevanda',
}

/** La luce dietro al piatto disegnato, quando la foto non c'e'. */
const LUCE_RUOLO: Record<string, string> = {
  dolce: 'colazione',
  lievitato: 'colazione',
  bevanda: 'merenda',
  contorno: 'spuntino',
  secondo: 'merenda',
}

function Scheda({ riga }: { riga: RigaCatalogo }) {
  return (
    <Link
      href={`/ricette/${riga.id}`}
      className="scheda block overflow-hidden transition-transform active:scale-[0.99]"
    >
      <div className="relative">
        <FotoPiatto src={riga.immagineUrl} gruppi={riga.gruppi} fascia={LUCE_RUOLO[riga.ruolo ?? ''] ?? 'pranzo'} />
        {riga.tenuta ? (
          <span className="pillola absolute top-3 right-3 bg-lime text-bosco shadow-appoggio">
            <Icona nome="cuore" className="size-4" strokeWidth={2.4} />
            Tenuta
          </span>
        ) : null}
      </div>

      <div className="p-4 pb-5">
        <h2 className="font-marchio text-[1.3125rem] leading-tight font-bold tracking-[-0.025em]">
          {riga.titolo}
        </h2>
        <p className="cifre mt-1.5 text-[0.9375rem] text-fumo">
          {[
            riga.ruolo ? NOME_RUOLO[riga.ruolo] : null,
            durata(riga.minutiTotali),
            riga.fonteNome,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {riga.usabile ? null : (
          <span className="pillola mt-3 bg-limone-tenue">
            {riga.letta ? 'Solo da leggere' : 'Ingredienti ancora da leggere'}
          </span>
        )}
      </div>
    </Link>
  )
}

const FILTRI_RUOLO = [
  { id: 'primo', nome: 'Primi' },
  { id: 'secondo', nome: 'Secondi' },
  { id: 'piatto_unico', nome: 'Piatti unici' },
  { id: 'contorno', nome: 'Contorni' },
]

type Cerca = {
  q?: string
  ruolo?: string
  entro?: string
  solo?: string
  tutte?: string
  pagina?: string
}

/** Lo stesso indirizzo con una cosa cambiata: i filtri si sommano. */
function indirizzo(ora: Cerca, cambia: Partial<Cerca>): string {
  const nuovi = new URLSearchParams()

  for (const [k, v] of Object.entries({ ...ora, pagina: undefined, ...cambia })) {
    if (v) nuovi.set(k, v)
  }

  const testo = nuovi.toString()

  return testo ? `/ricette?${testo}` : '/ricette'
}

function Filtro({ href, attivo, children }: { href: string; attivo: boolean; children: string }) {
  return (
    <Link href={href} scroll={false} aria-current={attivo ? 'true' : undefined} className="gettone shrink-0">
      {children}
    </Link>
  )
}

export default async function Catalogo({ searchParams }: { searchParams: Promise<Cerca> }) {
  const utenteId = await utenteObbligatorio()
  const grezzi = await searchParams
  const una = (v: unknown) => (typeof v === 'string' ? v : undefined)
  const cerca: Cerca = {
    q: una(grezzi.q)?.trim().slice(0, 80) || undefined,
    ruolo: eRuolo(grezzi.ruolo) ? grezzi.ruolo : undefined,
    entro: grezzi.entro === '30' || grezzi.entro === '60' ? grezzi.entro : undefined,
    solo: grezzi.solo === 'tenute' || grezzi.solo === 'casa' ? grezzi.solo : undefined,
    tutte: grezzi.tutte === '1' ? '1' : undefined,
  }
  const pagina = Math.min(500, Math.max(1, Math.floor(Number(grezzi.pagina)) || 1))

  let esito: Awaited<ReturnType<typeof cercaRicette>> | null = null
  let esclusioni: string[] = []

  try {
    esclusioni = nonMangia(await leggiProfilo(utenteId))
    esito = await cercaRicette(utenteId, {
      testo: cerca.q ?? '',
      ruolo: cerca.ruolo ?? null,
      entro: cerca.entro ? Number(cerca.entro) : null,
      tenute: cerca.solo === 'tenute',
      diCasa: cerca.solo === 'casa',
      esclusioni: cerca.tutte ? [] : esclusioni,
      pagina,
    })
  } catch (errore) {
    console.error('lettura catalogo fallita:', errore)
  }

  const filtrata = Object.values(cerca).some(Boolean)

  const cambia = (chiave: 'ruolo' | 'entro' | 'solo', valore: string) => ({
    attivo: cerca[chiave] === valore,
    href: indirizzo(cerca, { [chiave]: cerca[chiave] === valore ? undefined : valore }),
  })

  return (
    <Pagina attiva="ricette" larga>
      <Testata titolo="Cerca una ricetta" torna={{ href: '/mazzo', nome: 'Le tue ricette' }} />

      <form action="/ricette" className="relative mt-5">
        <Icona nome="cerca" className="size-5 pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-fumo" />
        <input
          type="search"
          name="q"
          defaultValue={cerca.q}
          placeholder="Pollo e zucchine"
          aria-label="Cerca per nome o ingrediente"
          enterKeyHint="search"
          className="campo min-h-15 rounded-full pr-28 pl-12 shadow-appoggio"
        />
        {(['ruolo', 'entro', 'solo', 'tutte'] as const).map((k) =>
          cerca[k] ? <input key={k} type="hidden" name={k} value={cerca[k]} /> : null,
        )}
        <button type="submit" className="bottone absolute top-1.5 right-1.5 min-h-12 px-5">
          Cerca
        </button>
      </form>

      <div className="fila mt-4" aria-label="Filtri">
        <Filtro {...cambia('solo', 'tenute')}>Tenute</Filtro>
        {FILTRI_RUOLO.map((r) => (
          <Filtro key={r.id} {...cambia('ruolo', r.id)}>
            {r.nome}
          </Filtro>
        ))}
        <Filtro {...cambia('entro', '30')}>In mezz’ora</Filtro>
        <Filtro {...cambia('solo', 'casa')}>Di casa</Filtro>
      </div>

      {esito === null ? (
        <Vuoto
          icona="attenzione"
          titolo="Il database non risponde"
          testo="Le ricette non sono leggibili in questo momento. Riprova fra poco."
          className="mt-5"
        />
      ) : esito.righe.length === 0 ? (
        <Vuoto
          icona="cerca"
          titolo={filtrata ? 'Niente con questi filtri' : 'Ancora nessuna ricetta'}
          testo={
            filtrata
              ? 'Togline uno, o cerca una parola sola. Se la ricetta sta su un sito, portala dentro col link.'
              : 'Portane dentro una col link, o scrivila tu.'
          }
          className="mt-5"
        >
          <Link href="/importa" className="bottone bottone-lime">
            Porta dentro una ricetta
          </Link>
          {filtrata ? (
            <Link href="/ricette" className="bottone-testo text-bianco">
              Togli i filtri
            </Link>
          ) : null}
        </Vuoto>
      ) : (
        <>
          <p className="cifre mt-4 px-1 text-[0.9375rem] text-fumo">
            {esito.totale.toLocaleString('it-IT')} {esito.totale === 1 ? 'ricetta' : 'ricette'}
            {esclusioni.length > 0 ? (
              <>
                {cerca.tutte ? ', anche con le cose che hai tolto. ' : ', senza le cose che hai tolto. '}
                <Link
                  href={indirizzo(cerca, { tutte: cerca.tutte ? undefined : '1' })}
                  className="font-bold text-basilico-scuro underline underline-offset-4"
                >
                  {cerca.tutte ? 'Nascondile' : 'Mostrale tutte'}
                </Link>
              </>
            ) : null}
          </p>
          <div className="mt-3 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {esito.righe.map((riga) => (
              <Scheda key={riga.id} riga={riga} />
            ))}
          </div>
          <div className="mt-7 flex gap-3">
            {pagina > 1 ? (
              <Link href={indirizzo(cerca, { pagina: String(pagina - 1) })} className="bottone-chiaro min-h-13 flex-1">
                Indietro
              </Link>
            ) : null}
            {pagina * PER_PAGINA < esito.totale ? (
              <Link href={indirizzo(cerca, { pagina: String(pagina + 1) })} className="bottone-chiaro min-h-13 flex-1">
                Altre ricette
              </Link>
            ) : null}
          </div>
        </>
      )}
    </Pagina>
  )
}
