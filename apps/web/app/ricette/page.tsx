import Link from 'next/link'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { leggiProfilo } from '@/lib/profilo/leggi'
import { PER_PAGINA, cercaRicette } from '@/lib/ricette/cerca'
import { eRuolo } from '@/lib/ricette/mie'

import { Navigazione, durata } from '../componenti/navigazione'

export const dynamic = 'force-dynamic'

type RigaCatalogo = Awaited<ReturnType<typeof cercaRicette>>['righe'][number]

/** Ogni ruolo ha il suo colore e il suo nome, sempre gli stessi in tutta l'app. */
const stileRuolo: Record<string, { nome: string; classe: string }> = {
  primo: { nome: 'Primo', classe: 'bg-basilico-tenue text-basilico-scuro' },
  secondo: { nome: 'Secondo', classe: 'bg-pomodoro-tenue text-pomodoro' },
  piatto_unico: { nome: 'Piatto unico', classe: 'bg-basilico-tenue text-basilico-scuro' },
  dolce: { nome: 'Dolce', classe: 'bg-limone-tenue text-inchiostro' },
  lievitato: { nome: 'Lievitato', classe: 'bg-limone-tenue text-inchiostro' },
  antipasto: { nome: 'Antipasto', classe: 'bg-basilico-tenue text-basilico-scuro' },
  contorno: { nome: 'Contorno', classe: 'bg-basilico-tenue text-basilico-scuro' },
  bevanda: { nome: 'Bevanda', classe: 'bg-limone-tenue text-inchiostro' },
}

function Scheda({ riga }: { riga: RigaCatalogo }) {
  const tempo = durata(riga.minutiTotali)
  const stile = riga.ruolo ? stileRuolo[riga.ruolo] : undefined

  return (
    <Link
      href={`/ricette/${riga.id}`}
      className="scheda group block overflow-hidden transition-shadow hover:shadow-sollevata"
    >
      <div
        className={`w-full overflow-hidden bg-basilico-tenue ${riga.immagineUrl ? 'aspect-4/3' : 'h-16'}`}
      >
        {riga.immagineUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- le foto arrivano da domini arbitrari
          <img src={riga.immagineUrl} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center">
            <span className="font-marchio text-xl text-basilico-scuro">senza foto</span>
          </div>
        )}
      </div>

      <div className="p-4">
        <div className="flex flex-wrap gap-2">
          {stile ? <span className={`pillola ${stile.classe}`}>{stile.nome}</span> : null}
          {riga.tenuta ? <span className="pillola bg-basilico text-bianco">Tenuta</span> : null}
          {riga.usabile ? null : (
            <span className="pillola bg-fondo text-fumo">
              {riga.letta ? 'Solo da leggere' : 'Da leggere ancora'}
            </span>
          )}
        </div>

        <h2 className="mt-2 text-lg leading-snug font-bold text-inchiostro">{riga.titolo}</h2>

        <p className="cifre mt-1.5 text-sm text-fumo">
          {[tempo, riga.porzioni ? `${riga.porzioni} porzioni` : null, riga.fonteNome]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
    </Link>
  )
}

function Avviso({
  titolo,
  testo,
  invito,
  tono = 'sereno',
}: {
  titolo: string
  testo: string
  invito?: string
  tono?: 'sereno' | 'rotto'
}) {
  return (
    <div className="scheda px-6 py-12 text-center sm:px-12">
      <h2
        className={`font-marchio text-3xl ${tono === 'rotto' ? 'text-pomodoro' : 'text-inchiostro'}`}
      >
        {titolo}
      </h2>
      <p className="mx-auto mt-3 max-w-md text-base text-fumo">{testo}</p>
      {invito ? (
        <Link href="/importa" className="bottone mt-8 hover:bg-basilico-scuro">
          {invito}
        </Link>
      ) : null}
    </div>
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
    <Link
      href={href}
      aria-current={attivo ? 'true' : undefined}
      className={`pillola shrink-0 ${attivo ? 'bg-basilico text-bianco' : 'bg-bianco text-fumo'}`}
    >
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
    esclusioni = (await leggiProfilo(utenteId))?.esclusioni ?? []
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

  return (
    <div className="min-h-dvh bg-fondo">
      <main className="mx-auto w-full max-w-5xl px-4 pt-8 pb-28 sm:px-6 sm:pt-12">
        <Link href="/mazzo" className="text-sm font-semibold text-basilico-scuro">
          Le tue ricette
        </Link>
        <h1 className="font-marchio mt-2 text-3xl text-inchiostro sm:text-4xl">Cerca una ricetta</h1>

        <form action="/ricette" className="mt-4 flex gap-2">
          <input
            type="search"
            name="q"
            defaultValue={cerca.q}
            placeholder="Pollo zucchine"
            aria-label="Cerca per nome o ingrediente"
            className="rounded-controllo min-w-0 flex-1 border border-bordo bg-bianco px-4 py-3 text-base text-inchiostro outline-none placeholder:text-fumo/60 focus:border-basilico"
          />
          {(['ruolo', 'entro', 'solo', 'tutte'] as const).map((k) =>
            cerca[k] ? <input key={k} type="hidden" name={k} value={cerca[k]} /> : null,
          )}
          <button type="submit" className="bottone hover:bg-basilico-scuro">
            Cerca
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {FILTRI_RUOLO.map((r) => (
            <Filtro
              key={r.id}
              attivo={cerca.ruolo === r.id}
              href={indirizzo(cerca, { ruolo: cerca.ruolo === r.id ? undefined : r.id })}
            >
              {r.nome}
            </Filtro>
          ))}
          <Filtro
            attivo={cerca.entro === '30'}
            href={indirizzo(cerca, { entro: cerca.entro === '30' ? undefined : '30' })}
          >
            {'In mezz’ora'}
          </Filtro>
          <Filtro
            attivo={cerca.solo === 'tenute'}
            href={indirizzo(cerca, { solo: cerca.solo === 'tenute' ? undefined : 'tenute' })}
          >
            Tenute
          </Filtro>
          <Filtro
            attivo={cerca.solo === 'casa'}
            href={indirizzo(cerca, { solo: cerca.solo === 'casa' ? undefined : 'casa' })}
          >
            Di casa
          </Filtro>
        </div>

        {esclusioni.length > 0 ? (
          <p className="mt-3 text-sm text-fumo">
            {cerca.tutte
              ? 'Qui ci sono anche quelle con dentro cose che hai tolto. '
              : 'Mostro solo quelle senza le cose che hai tolto. '}
            <Link
              href={indirizzo(cerca, { tutte: cerca.tutte ? undefined : '1' })}
              className="font-semibold text-basilico-scuro underline underline-offset-4"
            >
              {cerca.tutte ? 'Nascondile' : 'Mostrale tutte'}
            </Link>
          </p>
        ) : null}

        <div className="mt-6">
          {esito === null ? (
            <Avviso
              tono="rotto"
              titolo="Il database non risponde"
              testo="Le ricette non sono leggibili in questo momento. Riprova fra poco."
            />
          ) : esito.righe.length === 0 ? (
            <Avviso
              titolo={filtrata ? 'Niente con questi filtri' : 'Ancora nessuna ricetta'}
              testo={
                filtrata
                  ? 'Togline uno, o cerca una parola sola. Se la ricetta sta su un sito, portala dentro col link.'
                  : 'Portane dentro una col link, o scrivila tu.'
              }
              invito="Porta dentro una ricetta"
            />
          ) : (
            <>
              <p className="cifre text-sm text-fumo">
                {esito.totale} {esito.totale === 1 ? 'ricetta' : 'ricette'}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {esito.righe.map((riga) => (
                  <Scheda key={riga.id} riga={riga} />
                ))}
              </div>
              <div className="mt-6 flex justify-between gap-3">
                {pagina > 1 ? (
                  <Link
                    href={indirizzo(cerca, { pagina: String(pagina - 1) })}
                    className="bottone-chiaro"
                  >
                    Indietro
                  </Link>
                ) : (
                  <span />
                )}
                {pagina * PER_PAGINA < esito.totale ? (
                  <Link
                    href={indirizzo(cerca, { pagina: String(pagina + 1) })}
                    className="bottone-chiaro"
                  >
                    Altre ricette
                  </Link>
                ) : null}
              </div>
            </>
          )}
        </div>
      </main>
      <Navigazione attiva="ricette" />
    </div>
  )
}
