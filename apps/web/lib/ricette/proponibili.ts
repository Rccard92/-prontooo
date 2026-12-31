import { type SQL, isNull, sql } from 'drizzle-orm'

import { ricette, sceltePiatti } from '@prontooo/db'

import { PREFISSO_CATALOGO } from '../mazzo/chiavi'

/**
 * Le ricette che si possono proporre: niente impasti, brodi e pasta fatta in
 * casa.
 *
 * Chi sceglie o elenca ricette passa di qui. Chi ne apre una per id no: puo'
 * essere gia' nella giornata di qualcuno, e si deve aprire.
 */
export const siPropone = isNull(ricette.scarto)

/** Il numero del piatto: uguale per tutte le ricette che lo fanno. */
export const numeroPiatto = sql<number>`coalesce(${ricette.piatto}, ${ricette.id})`

/**
 * Una ricetta sola per piatto, fra quelle che passano queste condizioni.
 *
 * Le condizioni devono esserci **tutte**, qui dentro: si sceglie la migliore
 * fra quelle che vanno bene a chi mangia. Chi non mangia glutine ha gamberi e
 * zucchine col riso, chi ha poco tempo quella che ci sta. Filtrare dopo
 * vorrebbe dire perdere il piatto intero.
 */
export function unaPerPiatto(...condizioni: (SQL | undefined)[]): SQL {
  const dove = condizioni.filter((c): c is SQL => c !== undefined)

  return sql`${ricette.id} in (
    select distinct on (${numeroPiatto}) ${ricette.id} from ${ricette}
    where ${dove.length > 0 ? sql.join(dove, sql` and `) : sql`true`}
    order by ${numeroPiatto}, ${ricette.ordine}
  )`
}

/**
 * I piatti su cui non hai ancora detto niente.
 *
 * Vale per il piatto e non per la ricetta: se hai tenuto o scartato le
 * linguine zucchine e gamberetti, il risotto con le stesse cose non torna.
 */
export function maiDeciso(utenteId: number): SQL {
  return sql`${numeroPiatto} not in (
    select coalesce(decisa.piatto, decisa.id) from ${sceltePiatti}
    join ${ricette} as decisa
      on decisa.id = substring(${sceltePiatti.chiave} from ${`^${PREFISSO_CATALOGO}([0-9]+)$`})::int
    where ${sceltePiatti.utenteId} = ${utenteId}
  )`
}

/** Quanto ci vuole davvero, attese comprese. Nullo solo se non c'e' modo di saperlo. */
export const minutiDavvero = sql<number | null>`coalesce(${ricette.minutiVeri}, ${ricette.minutiTotali})`.mapWith(
  (n) => (n === null ? null : Number(n)),
)

/** Quanto tempo c'e' quando uno non l'ha detto. */
const DI_SOLITO: Record<string, number> = { pranzo: 45, cena: 40 }

/** Il tempo che hai per ogni pasto. */
export function tempoPerPasto(p: { minutiMassimi: Record<string, number> } | null | undefined): Record<string, number> {
  return { ...DI_SOLITO, ...(p?.minutiMassimi ?? {}) }
}

/**
 * Solo quelle che ci stanno nel tempo che hai.
 *
 * Una che il tempo non lo dice, e da cui non si riesce a ricavarlo, resta
 * fuori: "non lo so" non puo' voler dire "si'". La tua si', l'hai scritta tu.
 */
export function entroIlTempo(minuti: number) {
  return sql`(coalesce(${ricette.minutiVeri}, ${ricette.minutiTotali}) between 1 and ${minuti}
    or (${ricette.creataDa} is not null and coalesce(${ricette.minutiVeri}, ${ricette.minutiTotali}, 0) = 0))`
}
