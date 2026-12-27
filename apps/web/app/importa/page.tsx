import { utenteConProfilo } from '@/lib/accesso/sessione'
import { trovaIndirizzo } from '@/lib/ricette/importa'

import { Icona } from '../componenti/icone'
import { Invia } from '../componenti/invia'
import { Avviso, Pagina, Testata, Voce } from '../componenti/ui'
import { portaDentro } from '../ricette/azioni'

export const dynamic = 'force-dynamic'

export default async function Importa({
  searchParams,
}: {
  searchParams: Promise<{ errore?: string; url?: string; testo?: string; titolo?: string }>
}) {
  await utenteConProfilo()

  const { errore, ...arrivato } = await searchParams
  const testi = [arrivato.url, arrivato.testo, arrivato.titolo].filter(
    (t): t is string => typeof t === 'string',
  )
  // Chi condivide da un'altra app a volte mette il link nel testo. Si riempie
  // solo il campo: l'import parte col tocco, mai da un indirizzo aperto.
  const pronto = trovaIndirizzo(...testi)

  return (
    <Pagina attiva="ricette">
      <Testata
        titolo="Porta dentro una ricetta"
        torna={{ href: '/mazzo', nome: 'Le tue ricette' }}
        sotto="Incolla il link: foto, ingredienti e passaggi li prendo io."
      />

      {errore ? (
        <Avviso tono="rosso" className="mt-5">
          {errore}
        </Avviso>
      ) : null}

      <form action={portaDentro} className="scheda mt-5 grid gap-5 p-5">
        <label htmlFor="url">
          <span className="nome-campo">Indirizzo della ricetta</span>
          <span className="relative block">
            <Icona nome="link" className="size-5 pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-fumo" />
            <input
              id="url"
              name="url"
              type="url"
              required
              defaultValue={pronto || undefined}
              autoComplete="off"
              placeholder="https://…"
              className="campo pl-12"
            />
          </span>
        </label>
        <Invia attesa="La leggo…">Porta dentro la ricetta</Invia>
        <p className="text-[0.9375rem] text-fumo">
          Il link deve aprire la ricetta, non l&rsquo;elenco.
        </p>
      </form>

      <section className="luce-colazione mt-4 flex gap-4 rounded-[1.75rem] p-5 shadow-appoggio">
        <span className="foglia flex size-12 shrink-0 items-center justify-center bg-bosco text-lime">
          <Icona nome="cuore" className="size-6" />
        </span>
        <div>
          <h2 className="font-marchio text-lg leading-tight font-bold tracking-[-0.02em]">Più veloce, dal sito</h2>
          <p className="mt-1 text-[0.9375rem]">
            Mentre leggi una ricetta tocca Condividi e scegli èProntooo: il link arriva qui da solo.
            Serve l&rsquo;app installata sul telefono.
          </p>
        </div>
      </section>

      <div className="scheda mt-4 overflow-hidden">
        <Voce href="/ricette/nuova" icona="matita" nome="Scrivila tu" sotto="Se non sta su nessun sito" />
      </div>
    </Pagina>
  )
}
