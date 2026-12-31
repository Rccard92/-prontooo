import { and, asc, eq, gte, inArray, sql } from 'drizzle-orm'

import { alimenti, db, giornataPasti, giornate, ricette, sceltePiatti } from '@prontooo/db'

import type { Etichettatura } from '../mazzo/etichette'
import { vuoleDimagrire } from '../nutrizione/limiti'
import { leggiProfilo } from '../profilo/leggi'
import { tempoPerPasto } from '../ricette/proponibili'

import { cambiaPiatto } from './cambia'
import { oggi } from './componi'
import { numeroDiRicetta } from './daRicetta'
import { CAMPI_RICETTA, comePiatti } from './dalMazzo'
import { adattoAlPeso, ciStaNelTempo } from './piatti-scelti'

/**
 * I pasti gia' pronti, riguardati con le regole di adesso.
 *
 * Una settimana si prepara una volta e poi le cose cambiano: dici che una
 * ricetta la vuoi solo a pranzo, metti "perdere peso", una regola si corregge.
 * I pasti di prima non se ne accorgono da soli. Qui si trovano, e chi mangia
 * decide se cambiarli.
 */
export type DaSistemare = {
  id: number
  data: string
  fascia: string
  titolo: string
  motivo: 'pasto' | 'peso' | 'tempo'
}

/** I pranzi e le cene da oggi in poi che si possono ancora cambiare. */
async function inArrivo(utenteId: number) {
  return db()
    .select({
      id: giornataPasti.id,
      data: giornate.data,
      fascia: giornataPasti.fascia,
      chiave: giornataPasti.ricettaLibro,
    })
    .from(giornataPasti)
    .innerJoin(giornate, eq(giornate.id, giornataPasti.giornataId))
    .where(
      and(
        eq(giornate.utenteId, utenteId),
        gte(giornate.data, oggi()),
        inArray(giornataPasti.fascia, ['pranzo', 'cena']),
        eq(giornataPasti.stato, 'previsto'),
        eq(giornataPasti.bloccato, false),
        sql`${giornataPasti.ricettaLibro} like 'catalogo-%'`,
      ),
    )
    .orderBy(asc(giornate.data), asc(giornataPasti.id))
}

export async function daSistemare(utenteId: number): Promise<DaSistemare[]> {
  const pasti = await inArrivo(utenteId)
  const ids = [...new Set(pasti.map((p) => numeroDiRicetta(p.chiave)).filter((n): n is number => n !== null))]

  if (ids.length === 0) return []

  const [p, tutti, decise, righe] = await Promise.all([
    leggiProfilo(utenteId),
    db().select().from(alimenti),
    db()
      .select()
      .from(sceltePiatti)
      .where(
        and(
          eq(sceltePiatti.utenteId, utenteId),
          inArray(
            sceltePiatti.chiave,
            ids.map((id) => `catalogo-${id}`),
          ),
        ),
      ),
    // La pizza c'e' perche' l'hai chiesta: non e' un piatto fuori posto.
    db().select(CAMPI_RICETTA).from(ricette).where(and(inArray(ricette.id, ids), sql`${ricette.ruolo} is distinct from 'pizza'`)),
  ])
  const scelte = new Map(
    decise.map((d) => [
      d.chiave,
      {
        voluta: d.voluta,
        etichette: {
          fasce: d.fasce,
          portata: d.portata,
          lavoro: d.lavoro,
          stagioni: d.stagioni,
        } as Etichettatura,
      },
    ]),
  )
  const piatti = new Map(
    (await comePiatti(righe, scelte, new Map(tutti.map((a) => [a.id, a])), (a) => a)).map((x) => [x.chiave, x]),
  )
  const dimagrire = vuoleDimagrire(p)
  const minuti = tempoPerPasto(p)

  return pasti.flatMap((pasto): DaSistemare[] => {
    const piatto = piatti.get(pasto.chiave ?? '')

    if (!piatto) return []

    const voce = { id: pasto.id, data: pasto.data, fascia: pasto.fascia, titolo: piatto.titolo }

    // Di una proposta mia conta solo la cena: un secondo a pranzo si mangia.
    if (
      (piatto.tuo || pasto.fascia === 'cena') &&
      !(piatto.etichette.fasce as string[]).includes(pasto.fascia)
    ) {
      return [{ ...voce, motivo: 'pasto' }]
    }

    // Hai detto quanto tempo hai: un piatto piu' lungo non e' da quel giorno.
    if (piatto.minuti !== null && !ciStaNelTempo(piatto, pasto.fascia, { minuti })) {
      return [{ ...voce, motivo: 'tempo' }]
    }

    return dimagrire && !adattoAlPeso(piatto, pasto.fascia, { strumenti: p?.strumenti })
      ? [{ ...voce, motivo: 'peso' }]
      : []
  })
}

/**
 * Dopo aver corretto una ricetta: la toglie dai pasti in cui non va piu'.
 *
 * `resta` = in questo pasto va ancora bene. `ferma` = non va, ma non c'era
 * niente da mettere al suo posto.
 */
export async function togliFuoriPosto(
  utenteId: number,
  pastoId: number,
): Promise<'resta' | 'cambiato' | 'ferma'> {
  const [riga] = await db()
    .select({ fascia: giornataPasti.fascia, chiave: giornataPasti.ricettaLibro })
    .from(giornataPasti)
    .innerJoin(giornate, eq(giornate.id, giornataPasti.giornataId))
    .where(and(eq(giornataPasti.id, pastoId), eq(giornate.utenteId, utenteId)))
    .limit(1)

  if (!riga?.chiave) return 'resta'

  const [scelta] = await db()
    .select()
    .from(sceltePiatti)
    .where(and(eq(sceltePiatti.utenteId, utenteId), eq(sceltePiatti.chiave, riga.chiave)))
    .limit(1)

  if (!scelta) return 'resta'

  // Un contorno sta accanto, un dolce non e' una cena: da soli non restano.
  const daSolo = !['contorno', 'dolce'].includes(scelta.portata ?? '')
  const va = (fascia: string) => daSolo && scelta.fasce.includes(fascia)
  const qui = va(riga.fascia) ? 'resta' : (await cambiaPiatto(utenteId, pastoId)) ? 'cambiato' : 'ferma'

  for (const p of await inArrivo(utenteId)) {
    if (p.id !== pastoId && p.chiave === riga.chiave && !va(p.fascia)) await cambiaPiatto(utenteId, p.id)
  }

  return qui
}
