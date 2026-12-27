import { NextResponse } from 'next/server'

import { fontiDaGuardare } from '@/lib/offerte/archivio'
import { leggePagine } from '@/lib/offerte/leggi-pagine'

export const dynamic = 'force-dynamic'

/**
 * Dice al worker quali volantini servono: solo quelli dei negozi che qualcuno
 * ha scelto. Se nessuno ha scelto niente l'elenco e' vuoto, e non si scarica
 * e non si spende niente.
 */
export async function GET(richiesta: Request) {
  const atteso = process.env.SEGRETO_INTERNO

  if (!atteso) {
    return NextResponse.json({ ok: false, motivo: 'rotta non configurata' }, { status: 503 })
  }

  if (richiesta.headers.get('x-segreto-interno') !== atteso) {
    return NextResponse.json({ ok: false, motivo: 'non autorizzato' }, { status: 401 })
  }

  return NextResponse.json({ ok: true, lettura: leggePagine(), fonti: await fontiDaGuardare() })
}
