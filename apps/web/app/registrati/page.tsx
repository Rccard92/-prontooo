import Link from 'next/link'
import { redirect } from 'next/navigation'

import { servelInvito, utenteCorrenteId } from '@/lib/accesso/sessione'

import { Invia } from '../componenti/invia'
import { Porta } from '../componenti/porta'
import { iscriviti } from '../entra/azioni'

export const dynamic = 'force-dynamic'

export default async function Registrati({
  searchParams,
}: {
  searchParams: Promise<{ errore?: string }>
}) {
  if ((await utenteCorrenteId()) !== null) redirect('/')

  const { errore } = await searchParams
  const invitoNecessario = await servelInvito()

  return (
    <Porta
      titolo="Il tuo pannello"
      sotto={
        invitoNecessario
          ? 'La tua dieta, i tuoi giorni, il tuo peso: separati da quelli degli altri.'
          : 'Si comincia da te. Da qui nasce tutto il resto.'
      }
      errore={errore}
    >
      <form action={iscriviti} className="mt-6 grid gap-4">
        <label>
          <span className="nome-campo">Come ti chiami</span>
          <input name="nome" type="text" required autoComplete="name" className="campo" />
        </label>
        <label>
          <span className="nome-campo">Email</span>
          <input name="email" type="email" required autoComplete="email" className="campo" />
        </label>
        <label>
          <span className="nome-campo">Password</span>
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="campo"
          />
          <span className="mt-1.5 block text-sm text-fumo">Almeno otto caratteri.</span>
        </label>
        {invitoNecessario ? (
          <label>
            <span className="nome-campo">Codice invito</span>
            <input name="invito" type="text" required autoCapitalize="none" autoComplete="off" className="campo" />
            <span className="mt-1.5 block text-sm text-fumo">
              Te lo dà chi usa già l&rsquo;app: lo trova nel suo profilo.
            </span>
          </label>
        ) : null}
        <Invia attesa="Creo il pannello…" className="bottone mt-2 w-full">
          Crea il pannello
        </Invia>
      </form>
      <p className="mt-5 text-center text-fumo">
        Ce l&rsquo;hai già?{' '}
        <Link href="/entra" className="inline-block py-2 font-bold text-basilico-scuro underline underline-offset-4">
          Entra
        </Link>
      </p>
    </Porta>
  )
}
