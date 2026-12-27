import Link from 'next/link'

import { utenteConProfilo } from '@/lib/accesso/sessione'
import { cosaCucino } from '@/lib/dispensa/cucina'
import { oggi } from '@/lib/giornata/componi'

import { gruppiDi } from '@/lib/cibo'

import { Icona } from '../../componenti/icone'
import { durata } from '../../componenti/navigazione'
import { FotoPiatto } from '../../componenti/piatto'
import { Avviso, Pagina, Testata, Vuoto } from '../../componenti/ui'
import { mettiInLista } from '../azioni'

export const dynamic = 'force-dynamic'

export default async function CosaCucino() {
  const { scorte, proposte } = await cosaCucino(await utenteConProfilo(), oggi())

  return (
    <Pagina attiva="dispensa">
      <Testata
        torna={{ href: '/dispensa', nome: 'Torna alla dispensa' }}
        titolo="Cosa cucino"
        sotto="Con quello che hai in casa, partendo da quello che scade. Olio e aceto li do per presenti."
      />

      {proposte.length === 0 ? (
        <Vuoto
          className="mt-6"
          icona={scorte.length === 0 ? 'dispensa' : 'pentola'}
          titolo={scorte.length === 0 ? 'Non so cosa hai in casa' : 'Con questo non esce niente'}
          testo={
            scorte.length === 0
              ? 'Aggiungi qualche cosa collegandola a un alimento, e qui arrivano le ricette.'
              : 'A tutte le ricette mancano più di quattro cose. Aggiungi quello che hai dimenticato.'
          }
        >
          <Link href="/dispensa/aggiungi" className="bottone bottone-lime">
            Aggiungi alla dispensa
          </Link>
        </Vuoto>
      ) : (
        <div className="mt-6 flex flex-col gap-4">
          {proposte.map((p) => (
            <article key={p.id} className="scheda overflow-hidden">
              <Link href={`/ricette/${p.id}`} className="block">
                <div className="relative">
                  <FotoPiatto
                    src={p.immagineUrl}
                    gruppi={gruppiDi(p.hai)}
                    className={p.immagineUrl ? 'aspect-16/10' : 'aspect-[2/1]'}
                  />
                  {p.manca.length === 0 ? (
                    <span className="pillola absolute bottom-3 left-3 bg-lime py-1.5 text-bosco shadow-appoggio">
                      <Icona nome="spunta" className="size-4" strokeWidth={2.8} />
                      Non ti manca niente
                    </span>
                  ) : null}
                </div>
                <div className="px-5 pt-5">
                  <h2 className="font-marchio text-[1.375rem] leading-[1.15] font-bold tracking-[-0.025em]">
                    {p.titolo}
                  </h2>
                  <p className="cifre mt-2 flex flex-wrap gap-x-3.5 gap-y-1 text-sm font-medium text-fumo">
                    {durata(p.minuti) ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Icona nome="orologio" className="size-4" />
                        {durata(p.minuti)}
                      </span>
                    ) : null}
                    {p.tua ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Icona nome="cuore" className="size-4" />
                        fra le tue
                      </span>
                    ) : null}
                  </p>
                </div>
              </Link>

              <div className="px-5 pt-4 pb-5">
                {p.scadono.length > 0 ? (
                  <Avviso icona="orologio" className="mb-4">
                    Salva dalla scadenza: <strong>{p.scadono.join(', ')}</strong>
                  </Avviso>
                ) : null}
                <p>
                  <strong className="text-basilico-scuro">Hai</strong> {p.hai.join(', ')}
                </p>
                {p.manca.length > 0 ? (
                  <form action={mettiInLista}>
                    <p className="mt-1.5">
                      <strong className="text-pomodoro">Manca</strong> {p.manca.join(', ')}
                    </p>
                    {p.manca.map((nome) => (
                      <input key={nome} type="hidden" name="nome" value={nome} />
                    ))}
                    <button type="submit" className="bottone-chiaro mt-4 w-full">
                      <Icona nome="spesa" className="size-4.5" />
                      Metti in lista quello che manca
                    </button>
                  </form>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="mt-6 px-1 text-sm text-fumo">
        Guardo che gli ingredienti ci siano, non che bastino: i grammi controllali sulla ricetta.
      </p>
    </Pagina>
  )
}
