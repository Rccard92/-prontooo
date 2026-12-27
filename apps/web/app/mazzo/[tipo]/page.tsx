import { notFound } from 'next/navigation'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { prossimeCarte } from '@/lib/mazzo/archivio'
import { eTipoMazzo } from '@/lib/mazzo/etichette'

import { Sfoglia } from './sfoglia'

export const dynamic = 'force-dynamic'

export default async function PaginaMazzo({
  params,
  searchParams,
}: {
  params: Promise<{ tipo: string }>
  searchParams: Promise<{ benvenuto?: string }>
}) {
  const { tipo } = await params
  const benvenuto = (await searchParams).benvenuto === '1'

  if (!eTipoMazzo(tipo)) notFound()

  const utenteId = await utenteObbligatorio()
  const carte = await prossimeCarte(utenteId, tipo, [], 12)

  return <Sfoglia tipo={tipo} iniziali={carte} benvenuto={benvenuto} />
}
