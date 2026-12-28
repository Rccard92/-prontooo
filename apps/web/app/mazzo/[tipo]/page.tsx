import { notFound } from 'next/navigation'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { prossimeCarte } from '@/lib/mazzo/archivio'
import { ePastoGrande, eTipoMazzo } from '@/lib/mazzo/etichette'

import { Sfoglia } from './sfoglia'

export const dynamic = 'force-dynamic'

export default async function PaginaMazzo({
  params,
  searchParams,
}: {
  params: Promise<{ tipo: string }>
  searchParams: Promise<{ benvenuto?: string; pasto?: string }>
}) {
  const { tipo } = await params
  const { benvenuto, pasto: chiesto } = await searchParams
  const pasto = tipo === 'piatti' && ePastoGrande(chiesto) ? chiesto : null

  if (!eTipoMazzo(tipo)) notFound()

  const utenteId = await utenteObbligatorio()
  const carte = await prossimeCarte(utenteId, tipo, [], 12, pasto)

  return <Sfoglia tipo={tipo} pasto={pasto} iniziali={carte} benvenuto={benvenuto === '1'} />
}
