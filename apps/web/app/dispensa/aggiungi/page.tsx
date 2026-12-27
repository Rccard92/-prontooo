import Link from 'next/link'

import { utenteConProfilo } from '@/lib/accesso/sessione'
import { luogoPerReparto } from '@/lib/dispensa/modello'
import { oggi } from '@/lib/giornata/componi'
import { leggiAlimenti } from '@/lib/profilo/leggi'

import { Navigazione } from '../../componenti/navigazione'

import { Aggiungi } from './aggiungi'

export const dynamic = 'force-dynamic'

export default async function PaginaAggiungi() {
  await utenteConProfilo()

  const vocabolario = (await leggiAlimenti()).map((a) => ({
    id: a.id,
    nome: a.nome,
    unita: a.unita,
    luogo: luogoPerReparto(a.reparto),
  }))

  return (
    <div className="min-h-dvh bg-fondo">
      <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <Link href="/dispensa" className="text-sm font-semibold text-basilico-scuro">
          Torna alla dispensa
        </Link>
        <h1 className="font-marchio mt-2 text-3xl text-inchiostro sm:text-4xl">Cosa metti via</h1>
        <Aggiungi vocabolario={vocabolario} oggi={oggi()} />
      </main>
      <Navigazione attiva="dispensa" />
    </div>
  )
}
