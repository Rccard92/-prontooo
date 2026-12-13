import { mesiDi } from '@prontooo/db/alimenti'

/**
 * In che stagioni ha senso una ricetta.
 *
 * Non e' la stessa cosa della stagione degli ingredienti, ed e' il motivo per
 * cui sta sulla carta e non si calcola e basta. La granita non ha un
 * ingrediente di stagione - ghiaccio, zucchero, limone - eppure la domenica di
 * dicembre non si propone. La zuppa di lenticchie si potrebbe fare ad agosto,
 * e nessuno la vuole. E' un'abitudine, e le abitudini le sa chi mangia.
 *
 * Quindi qui si fa solo la **proposta**, con due fonti:
 *
 * 1. gli ingredienti: frutta e verdura hanno i loro mesi in
 *    `packages/db/src/alimenti/stagioni.ts`, e una ricetta vale nei mesi in
 *    cui ci sono tutti i suoi
 * 2. il titolo: zuppe, vellutate e bolliti sono piatti caldi, insalate di
 *    riso e piatti freddi sono d'estate, granita e gelato solo d'estate
 *
 * Chi sfoglia conferma o corregge, e nel piano vale quello che ha confermato.
 */
export const STAGIONI_ANNO = ['primavera', 'estate', 'autunno', 'inverno'] as const
export type Stagione = (typeof STAGIONI_ANNO)[number]

export const NOME_STAGIONE: Record<Stagione, string> = {
  primavera: 'Primavera',
  estate: 'Estate',
  autunno: 'Autunno',
  inverno: 'Inverno',
}

/** Le stagioni del calendario, come si dicono qui: l'estate e' giugno, luglio e agosto. */
export const MESI_STAGIONE: Record<Stagione, number[]> = {
  primavera: [3, 4, 5],
  estate: [6, 7, 8],
  autunno: [9, 10, 11],
  inverno: [12, 1, 2],
}

export function stagioneDel(mese: number): Stagione {
  return STAGIONI_ANNO.find((s) => MESI_STAGIONE[s].includes(mese)) ?? 'inverno'
}

/** Una ricetta segnata per queste stagioni si puo' proporre in questo mese? */
export function vaBeneNel(stagioni: string[], mese: number): boolean {
  // Una scelta salvata senza stagioni vale tutto l'anno: e' come la
  // consideravamo prima che le stagioni esistessero.
  return stagioni.length === 0 || stagioni.includes(stagioneDel(mese))
}

const SOLO_ESTATE = /granit|gelat|ghiaccioli|sorbett/i
const PIATTI_CALDI =
  /zupp|minestr|vellutat|brodo|bollit|polenta|stufat|spezzatin|brasat|\blesso|ribollita|cassoeula|cotechino|zampone|gulasch|goulash/i
const PIATTI_FRESCHI =
  /fredd[aoie]|insalat[ae] di (riso|pasta|farro|orzo|cous|quinoa)|caprese|gazpacho|panzanella|vitello tonnato|caponata/i

function daTitolo(titolo: string): Stagione[] | null {
  if (SOLO_ESTATE.test(titolo)) return ['estate']
  if (PIATTI_CALDI.test(titolo)) return ['autunno', 'inverno']
  if (PIATTI_FRESCHI.test(titolo)) return ['primavera', 'estate']

  return null
}

/**
 * Le stagioni in cui ci sono tutti gli ingredienti.
 *
 * Una stagione conta se almeno due dei suoi tre mesi vanno bene: le pesche
 * arrivano a giugno e finiscono a settembre, e dire "anche autunno" per un
 * settembre solo sarebbe tirato.
 */
function daIngredienti(nomi: string[]): Stagione[] {
  let mesi = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])

  for (const nome of nomi) {
    const suoi = mesiDi(nome)

    if (suoi.length === 0) continue

    mesi = new Set([...mesi].filter((m) => suoi.includes(m)))
  }

  // Ingredienti che non stanno mai insieme - zucca e zucchine - vogliono
  // dire che la ricetta la sa chi la fa, non la tabella: tutto l'anno, e
  // decide chi sfoglia.
  if (mesi.size === 0) return [...STAGIONI_ANNO]

  return STAGIONI_ANNO.filter((s) => MESI_STAGIONE[s].filter((m) => mesi.has(m)).length >= 2)
}

export function propostaStagioni(titolo: string, alimenti: string[]): Stagione[] {
  const dagliIngredienti = daIngredienti(alimenti)
  const dalTitolo = daTitolo(titolo)

  if (dalTitolo === null) {
    return dagliIngredienti.length > 0 ? dagliIngredienti : [...STAGIONI_ANNO]
  }

  // Il titolo dice il carattere del piatto, gli ingredienti lo stringono:
  // un'insalata di riso con i pomodori e' d'estate, non anche di primavera.
  const insieme = dalTitolo.filter((s) => dagliIngredienti.includes(s))

  return insieme.length > 0 ? insieme : dalTitolo
}
