import Link from 'next/link'
import { asc, eq } from 'drizzle-orm'

import { alimenti as tabellaAlimenti, db } from '@prontooo/db'

import { diStagione, meseCorrente } from '@prontooo/db/alimenti'

import { utenteConProfilo } from '@/lib/accesso/sessione'
import { CATEGORIE } from '@/lib/lista/gusti'
import { ammessi, nonMangia } from '@/lib/nutrizione/esclusioni'
import { leggiProfilo } from '@/lib/profilo/leggi'
import { NOME_FASCIA, eFascia } from '@/lib/ricette/fasce'

import { iconaDi } from '../../componenti/icone'
import { Invia } from '../../componenti/invia'
import { Avviso, Cassetto, Pagina, Testata } from '../../componenti/ui'
import { salvaGusti } from '../azioni'

export const dynamic = 'force-dynamic'

const NOMI_MESI = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre',
]

/** Il primo mese buono a partire da adesso: "torna a ottobre". */
function primoMese(mesi: number[]): string {
  const oggi = meseCorrente()

  for (let avanti = 1; avanti <= 12; avanti += 1) {
    const mese = ((oggi - 1 + avanti) % 12) + 1

    if (mesi.includes(mese)) return NOMI_MESI[mese - 1]!
  }

  return 'mai'
}

/** "pranzo, cena" scritto come lo leggi, non come sta nel database. */
function doveFinisce(fasce: string[]): string {
  const nomi = fasce.filter(eFascia).map((f) => NOME_FASCIA[f].toLowerCase())

  return nomi.length === 0 ? 'nessun pasto' : nomi.join(', ')
}

export default async function Gusti({
  searchParams,
}: {
  searchParams: Promise<{ errore?: string; benvenuto?: string }>
}) {
  const utenteId = await utenteConProfilo()
  const { errore, benvenuto } = await searchParams

  const [tuttiGliAlimenti, profilo] = await Promise.all([
    db()
      .select({
        id: tabellaAlimenti.id,
        nome: tabellaAlimenti.nome,
        gruppo: tabellaAlimenti.gruppo,
        fasce: tabellaAlimenti.fasce,
        quantita: tabellaAlimenti.quantita,
        unita: tabellaAlimenti.unita,
        mesiStagione: tabellaAlimenti.mesiStagione,
        etichette: tabellaAlimenti.etichette,
        occasionale: tabellaAlimenti.occasionale,
      })
      .from(tabellaAlimenti)
      // Quelli aggiunti da soli stanno solo dentro le ricette.
      .where(eq(tabellaAlimenti.stimato, false))
      .orderBy(asc(tabellaAlimenti.nome)),
    leggiProfilo(utenteId),
  ])

  // Chi ha tolto il pesce non deve vederselo fra le caselle da spuntare: la
  // scelta fatta nel profilo si propaga qui, altrimenti che senso avrebbe.
  const esclusioni = nonMangia(profilo)
  const vocabolario = ammessi(tuttiGliAlimenti, esclusioni, (a) => a)
  const nascosti = tuttiGliAlimenti.length - vocabolario.length

  const gia = new Set(profilo?.alimentiScelti ?? [])
  const mese = meseCorrente()

  return (
    <Pagina attiva="profilo">
      <Testata
        titolo="Cosa ti piace mangiare"
        torna={{ href: '/ingredienti', nome: 'La tua lista' }}
        sotto="Tocca quello che mangi volentieri: con questi costruisco i pasti, e quello che non tocchi non compare."
      />
      <Avviso tono="chiaro" icona="calendario" className="mt-5 bg-bianco shadow-appoggio">
        Scegli anche quello che adesso non si trova: frutta e verdura seguono l&rsquo;anno, e ognuna
        torna nel suo mese.
        {nascosti > 0 ? (
          <>
            {' '}
            {nascosti} alimenti non li vedi perché li hai tolti:{' '}
            <Link
              href="/profilo?apri=togliere#togliere"
              className="font-bold text-basilico-scuro underline underline-offset-4"
            >
              cambia cosa togliere
            </Link>
            .
          </>
        ) : null}
      </Avviso>

      {errore ? (
        <Avviso tono="rosso" className="mt-4">
          {errore}
        </Avviso>
      ) : null}

      <form action={salvaGusti}>
        {benvenuto ? <input type="hidden" name="poi" value="oggi" /> : null}

        {CATEGORIE.map((categoria) => {
          const suoi = vocabolario.filter((a) => a.gruppo === categoria.gruppo)

          if (suoi.length === 0) return null

          const spuntati = suoi.filter((a) => gia.has(a.id)).length

          return (
            <Cassetto
              key={categoria.gruppo}
              titolo={categoria.nome}
              icona={iconaDi(categoria.gruppo)}
              sotto={spuntati > 0 ? `${spuntati} scelti su ${suoi.length}` : categoria.spiega}
            >
              <div className="grid gap-2 sm:grid-cols-2">
                {suoi.map((a) => {
                  const fuori = a.mesiStagione.length > 0 && !diStagione(a.mesiStagione, mese)

                  return (
                    <label key={a.id} className="scelta">
                      <span className="min-w-0 flex-1">
                        <span className="block leading-snug font-bold">{a.nome}</span>
                        <span className="cifre mt-0.5 block text-sm leading-snug text-fumo">
                          {a.quantita} {a.unita} · {doveFinisce(a.fasce)}
                          {a.occasionale ? ' · ogni tanto' : ''}
                        </span>
                        {fuori ? (
                          <span className="pillola mt-1.5 bg-limone-tenue">Torna a {primoMese(a.mesiStagione)}</span>
                        ) : null}
                      </span>
                      <input
                        type="checkbox"
                        name="alimento"
                        value={a.id}
                        defaultChecked={gia.has(a.id)}
                        className="spunta"
                      />
                    </label>
                  )
                })}
              </div>
            </Cassetto>
          )
        })}

        <div className="sticky bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-10 mt-5">
          <Invia attesa="Costruisco i pasti…" className="bottone w-full shadow-sollevata">
            Salva e costruisci i pasti
          </Invia>
        </div>
        <p className="mt-4 text-center text-sm text-fumo">
          Sostituisce la lista che usi adesso. I grammi li correggi dopo.
        </p>
      </form>
    </Pagina>
  )
}
