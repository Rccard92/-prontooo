import { notFound } from 'next/navigation'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { prossimeCarte } from '@/lib/mazzo/archivio'
import { eTipoMazzo } from '@/lib/mazzo/etichette'

import { Sfoglia } from './sfoglia'

export const dynamic = 'force-dynamic'

export default async function PaginaMazzo({ params }: { params: Promise<{ tipo: string }> }) {
  const { tipo } = await params

  if (!eTipoMazzo(tipo)) notFound()

  const utenteId = await utenteObbligatorio()
  const carte = await prossimeCarte(utenteId, tipo, [], 12)

  return <Sfoglia tipo={tipo} iniziali={carte} />
}
