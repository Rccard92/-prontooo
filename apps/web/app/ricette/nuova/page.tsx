import Link from 'next/link'

import { utenteConProfilo } from '@/lib/accesso/sessione'
import { NOME_PORTATA, PORTATE } from '@/lib/mazzo/etichette'

import { Invia } from '../../componenti/invia'
import { Navigazione } from '../../componenti/navigazione'
import { scriviLaMia } from '../azioni'

export const dynamic = 'force-dynamic'

const campo =
  'rounded-controllo mt-1.5 w-full border border-bordo bg-fondo px-4 py-3 text-base text-inchiostro outline-none placeholder:text-fumo/60 focus:border-basilico'

export default async function Nuova({ searchParams }: { searchParams: Promise<{ errore?: string }> }) {
  await utenteConProfilo()

  const { errore } = await searchParams

  return (
    <div className="min-h-dvh bg-fondo">
      <main className="mx-auto w-full max-w-2xl px-4 pt-8 pb-28 sm:px-6">
        <Link href="/mazzo" className="text-sm font-semibold text-basilico-scuro">
          Le tue ricette
        </Link>
        <h1 className="font-marchio mt-2 text-3xl text-inchiostro">Scrivi una ricetta tua</h1>
        <p className="mt-2 text-base text-fumo">
          Come la detteresti a qualcuno. Gli ingredienti li capisco io, e poi li ricontrolli.
        </p>

        {errore ? (
          <p role="alert" className="rounded-controllo mt-4 bg-pomodoro-tenue px-4 py-3 text-pomodoro">
            Servono almeno il nome e un ingrediente.
          </p>
        ) : null}

        <form action={scriviLaMia} className="scheda mt-5 flex flex-col gap-5 p-5">
          <label className="text-sm font-semibold text-inchiostro">
            Come si chiama
            <input name="titolo" required maxLength={140} className={campo} />
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label className="text-sm font-semibold text-inchiostro">
              Cos&rsquo;è
              <select name="ruolo" defaultValue="piatto_unico" className={`${campo} px-2`}>
                {PORTATE.map((p) => (
                  <option key={p} value={p}>
                    {NOME_PORTATA[p]}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold text-inchiostro">
              Porzioni
              <input name="porzioni" type="number" min={1} max={20} defaultValue={2} className={`${campo} cifre`} />
            </label>
            <label className="text-sm font-semibold text-inchiostro">
              Minuti
              <input name="minuti" type="number" min={1} max={1440} className={`${campo} cifre`} />
            </label>
          </div>
          <label className="text-sm font-semibold text-inchiostro">
            Ingredienti, uno per riga
            <textarea
              name="ingredienti"
              required
              rows={7}
              placeholder={'200 g di ceci\n1 cipolla\n2 cucchiai di olio'}
              className={campo}
            />
          </label>
          <label className="text-sm font-semibold text-inchiostro">
            Come si fa, un passo per riga
            <textarea name="passaggi" rows={6} className={campo} />
          </label>
          <Invia attesa="Leggo gli ingredienti…">Salva la ricetta</Invia>
        </form>
      </main>
      <Navigazione attiva="ricette" />
    </div>
  )
}
