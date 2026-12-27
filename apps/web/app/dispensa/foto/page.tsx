import Link from 'next/link'

import { utenteConProfilo } from '@/lib/accesso/sessione'
import { leggiAlimenti } from '@/lib/profilo/leggi'

import { Navigazione } from '../../componenti/navigazione'

import { LeggiFoto } from './leggi'

export const dynamic = 'force-dynamic'

export default async function PaginaFoto() {
  await utenteConProfilo()

  return (
    <div className="min-h-dvh bg-fondo">
      <main className="mx-auto w-full max-w-2xl px-4 pt-8 pb-28 sm:px-6 sm:pt-10">
        <Link href="/dispensa" className="text-sm font-semibold text-basilico-scuro">
          Torna alla dispensa
        </Link>
        <h1 className="font-marchio mt-2 text-3xl text-inchiostro sm:text-4xl">Fotografa</h1>
        <p className="mt-2 text-base text-fumo">
          Una foto e leggo cosa c&rsquo;è. Niente entra in dispensa finché non lo confermi.
        </p>
        <LeggiFoto vocabolario={(await leggiAlimenti()).map((a) => a.nome)} />
      </main>
      <Navigazione attiva="dispensa" />
    </div>
  )
}
