import Link from 'next/link'
import { redirect } from 'next/navigation'

import { quantiUtenti, utenteCorrenteId } from '@/lib/accesso/sessione'

import { Invia } from '../componenti/invia'
import { Porta } from '../componenti/porta'
import { entra } from './azioni'

export const dynamic = 'force-dynamic'

export default async function Entra({
  searchParams,
}: {
  searchParams: Promise<{ errore?: string }>
}) {
  if ((await utenteCorrenteId()) !== null) redirect('/')

  // Nessun utente: non c'e' niente in cui entrare, si comincia iscrivendosi.
  if ((await quantiUtenti()) === 0) redirect('/registrati')

  const { errore } = await searchParams

  return (
    <Porta titolo="Ciao, entra" sotto="Qui dentro c’è cosa mangi. Entra nel tuo pannello." errore={errore}>
      <form action={entra} className="mt-6 grid gap-4">
        <label>
          <span className="nome-campo">Email</span>
          <input name="email" type="email" required autoComplete="email" className="campo" />
        </label>
        <label>
          <span className="nome-campo">Password</span>
          <input name="password" type="password" required autoComplete="current-password" className="campo" />
        </label>
        <Invia attesa="Entro…" className="bottone mt-2 w-full">
          Entra
        </Invia>
      </form>
      <p className="mt-5 text-center text-fumo">
        Ti serve un pannello tuo?{' '}
        <Link href="/registrati" className="inline-block py-2 font-bold text-basilico-scuro underline underline-offset-4">
          Iscriviti
        </Link>
      </p>
    </Porta>
  )
}
