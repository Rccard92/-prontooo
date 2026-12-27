import { eq } from 'drizzle-orm'

import {
  db,
  dispensa,
  giornate,
  iscrizioniPush,
  liste,
  pesi,
  prezzi,
  profilo,
  promemoriaMandati,
  ricette,
  sceltePiatti,
  spesaSpuntati,
} from '@prontooo/db'

import { esciDiCasa } from '../casa/archivio'

/**
 * Cancella tutto quello che e' di **una** persona e la riporta al primo avvio.
 *
 * Restano l'accesso - email e password - e quello che e' di tutti: il
 * catalogo, il vocabolario, i volantini, i codici a barre. Chi abita con altri
 * esce di casa, e la dispensa comune resta a chi ci abita.
 *
 * Le letture delle foto non si azzerano: sono il freno alla spesa, e un freno
 * che si riarma da solo non e' un freno.
 */
export async function ricomincia(utenteId: number): Promise<void> {
  await esciDiCasa(utenteId)

  await db().transaction(async (tx) => {
    for (const tabella of [
      dispensa,
      giornate,
      iscrizioniPush,
      liste,
      pesi,
      prezzi,
      promemoriaMandati,
      sceltePiatti,
      spesaSpuntati,
      profilo,
    ] as const) {
      await tx.delete(tabella).where(eq(tabella.utenteId, utenteId))
    }

    await tx.delete(ricette).where(eq(ricette.creataDa, utenteId))
  })
}
