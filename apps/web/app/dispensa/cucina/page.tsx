import Link from 'next/link'

import { utenteConProfilo } from '@/lib/accesso/sessione'
import { cosaCucino } from '@/lib/dispensa/cucina'
import { oggi } from '@/lib/giornata/componi'

import { Navigazione, durata } from '../../componenti/navigazione'
import { mettiInLista } from '../azioni'

export const dynamic = 'force-dynamic'

export default async function CosaCucino() {
  const { scorte, proposte } = await cosaCucino(await utenteConProfilo(), oggi())

  return (
    <div className="min-h-dvh bg-fondo">
      <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <Link href="/dispensa" className="text-sm font-semibold text-basilico-scuro">
          Torna alla dispensa
        </Link>
        <h1 className="font-marchio mt-2 text-3xl text-inchiostro sm:text-4xl">Cosa cucino</h1>
        <p className="mt-1 text-sm text-fumo">
          Con quello che hai in casa, partendo da quello che scade. Olio e aceto li do per presenti.
        </p>

        {proposte.length === 0 ? (
          <div className="scheda mt-6 px-6 py-12 text-center">
            <h2 className="font-marchio text-2xl text-inchiostro">
              {scorte.length === 0 ? 'Non so cosa hai in casa' : 'Con questo non esce niente'}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-base text-fumo">
              {scorte.length === 0
                ? 'Aggiungi qualche cosa collegandola a un alimento, e qui arrivano le ricette.'
                : 'A tutte le ricette mancano più di quattro cose. Aggiungi quello che hai dimenticato.'}
            </p>
            <Link href="/dispensa/aggiungi" className="bottone mt-6 hover:bg-basilico-scuro">
              Aggiungi alla dispensa
            </Link>
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-5">
            {proposte.map((p) => (
              <article key={p.id} className="scheda overflow-hidden">
                <Link href={`/ricette/${p.id}`} className="block">
                  {p.immagineUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- le foto arrivano da domini arbitrari
                    <img
                      src={p.immagineUrl}
                      alt=""
                      loading="lazy"
                      className="aspect-16/9 w-full object-cover"
                    />
                  ) : null}
                  <div className="px-5 pt-5">
                    <h2 className="font-marchio text-xl leading-snug text-inchiostro">{p.titolo}</h2>
                    <p className="cifre mt-1 text-sm text-fumo">
                      {[durata(p.minuti), p.tua ? 'nel tuo mazzo' : null].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </Link>

                <div className="px-5 pb-5">
                  {p.scadono.length > 0 ? (
                    <p className="rounded-controllo mt-3 bg-limone-tenue px-3 py-2 text-sm text-inchiostro">
                      Salva dalla scadenza: <strong>{p.scadono.join(', ')}</strong>
                    </p>
                  ) : null}
                  <p className="mt-3 text-sm text-inchiostro">
                    <span className="font-semibold">Hai</span> {p.hai.join(', ')}
                  </p>
                  {p.manca.length === 0 ? (
                    <p className="mt-1 text-sm font-semibold text-basilico-scuro">Non ti manca niente</p>
                  ) : (
                    <form action={mettiInLista}>
                      <p className="mt-1 text-sm text-inchiostro">
                        <span className="font-semibold">Manca</span> {p.manca.join(', ')}
                      </p>
                      {p.manca.map((nome) => (
                        <input key={nome} type="hidden" name="nome" value={nome} />
                      ))}
                      <button type="submit" className="bottone-chiaro mt-3 w-full">
                        Metti in lista quello che manca
                      </button>
                    </form>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        <p className="mt-6 text-sm text-fumo">
          Guardo che gli ingredienti ci siano, non che bastino: i grammi controllali sulla ricetta.
        </p>
      </main>
      <Navigazione attiva="dispensa" />
    </div>
  )
}
