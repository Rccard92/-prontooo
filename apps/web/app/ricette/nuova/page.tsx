import { utenteConProfilo } from '@/lib/accesso/sessione'
import { NOME_PORTATA, PORTATE } from '@/lib/mazzo/etichette'

import { Contatore } from '../../componenti/contatore'
import { Invia } from '../../componenti/invia'
import { Avviso, Pagina, Testata } from '../../componenti/ui'
import { scriviLaMia } from '../azioni'

export const dynamic = 'force-dynamic'

export default async function Nuova({ searchParams }: { searchParams: Promise<{ errore?: string }> }) {
  await utenteConProfilo()

  const { errore } = await searchParams

  return (
    <Pagina attiva="ricette">
      <Testata
        titolo="Scrivi una ricetta tua"
        torna={{ href: '/mazzo', nome: 'Le tue ricette' }}
        sotto="Come la detteresti a qualcuno. Gli ingredienti li capisco io, e poi li ricontrolli."
      />

      {errore ? (
        <Avviso tono="rosso" className="mt-5">
          Servono almeno il nome e un ingrediente.
        </Avviso>
      ) : null}

      <form action={scriviLaMia} className="scheda mt-5 grid gap-5 p-5">
        <label>
          <span className="nome-campo">Come si chiama</span>
          <input name="titolo" required maxLength={140} placeholder="Pasta e ceci della nonna" className="campo" />
        </label>
        <fieldset>
          <legend className="nome-campo">Cos&rsquo;è</legend>
          <div className="flex flex-wrap gap-2">
            {PORTATE.map((p) => (
              <label key={p} className="gettone">
                <input
                  type="radio"
                  name="ruolo"
                  value={p}
                  defaultChecked={p === 'piatto_unico'}
                  className="sr-only"
                />
                {NOME_PORTATA[p]}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-1 rounded-[1.25rem] bg-fondo px-4 py-2">
          <div className="flex min-h-14 items-center justify-between gap-3">
            <span className="font-bold">Porzioni</span>
            <Contatore nome="porzioni" etichetta="Porzioni" valore={2} min={1} max={20} />
          </div>
          <div className="flex min-h-14 items-center justify-between gap-3">
            <span className="font-bold">In quanto si fa</span>
            <Contatore nome="minuti" etichetta="Minuti" unita="min" valore={30} min={5} max={1440} passo={5} />
          </div>
        </div>
        <label>
          <span className="nome-campo">Ingredienti, uno per riga</span>
          <textarea
            name="ingredienti"
            required
            rows={7}
            placeholder={'200 g di ceci\n1 cipolla\n2 cucchiai di olio'}
            className="campo"
          />
        </label>
        <label>
          <span className="nome-campo">Come si fa, un passo per riga</span>
          <textarea name="passaggi" rows={6} className="campo" />
        </label>
        <Invia attesa="Leggo gli ingredienti…">Salva la ricetta</Invia>
      </form>
    </Pagina>
  )
}
