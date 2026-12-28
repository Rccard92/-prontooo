import type { Profilo } from '@prontooo/db'

import { eSottopeso } from './bmi'

/**
 * Quanto puo' pesare una porzione, per chi la mangia.
 *
 * Il tetto di `dosi.ts` era lo stesso per tutti e serviva a fermare le
 * ricette fuori scala: due volte e mezzo la porzione, cioe' duecento grammi
 * di pasta. Giusto per un errore di trascrizione, abnorme in un piatto. Qui il
 * tetto segue il fabbisogno: chi consuma 1600 kcal e chi ne consuma 2800 non
 * hanno davanti lo stesso piatto, e chi vuole perdere peso ha meno base, un
 * solo giro d'olio e piu' spazio per verdura e proteina.
 */
export type Limiti = {
  /** Per gruppo, quante porzioni del vocabolario al massimo. */
  gruppi: Record<string, number>
  /** Per i gruppi che non sono in elenco. */
  altri: number
  /** Grammi di condimento grasso in tutto il piatto, sommati. */
  condimento?: number
}

/** Le porzioni del vocabolario sono quelle di chi mangia circa cosi'. */
const RIFERIMENTO = 2200

const SEGUONO_IL_CORPO = ['cereale', 'pane', 'tubero', 'carne', 'pesce', 'uova', 'legume']

const NORMALI: Record<string, number> = {
  cereale: 1.5,
  pane: 1.6,
  tubero: 1.75,
  carne: 1.6,
  pesce: 1.6,
  uova: 1.5,
  legume: 2,
  latticino: 1.5,
  verdura: 2.5,
  frutta: 1.8,
  grasso: 1.5,
  dolce: 1.5,
  frutta_secca: 1.5,
}

const PER_DIMAGRIRE: Record<string, number> = {
  cereale: 1.15,
  pane: 1,
  tubero: 1.2,
  carne: 1.4,
  pesce: 1.4,
  uova: 1.4,
  legume: 1.7,
  latticino: 1,
  verdura: 2.2,
  frutta: 1.3,
  grasso: 1,
  dolce: 0.7,
  frutta_secca: 0.7,
}

export function limitiPer(giornaliero: number, dimagrire: boolean): Limiti {
  const scala = Math.min(1.35, Math.max(0.75, giornaliero / RIFERIMENTO))
  const base = dimagrire ? PER_DIMAGRIRE : NORMALI

  return {
    gruppi: Object.fromEntries(
      Object.entries(base).map(([g, v]) => [g, SEGUONO_IL_CORPO.includes(g) ? v * scala : v]),
    ),
    altri: 1.5,
    ...(dimagrire ? { condimento: 10 } : {}),
  }
}

/** Lo dice l'obiettivo o l'impostazione: basta una delle due. Mai a chi e' gia' sottopeso. */
export function vuoleDimagrire(
  p:
    | (Pick<Profilo, 'obiettivo' | 'impostazione'> & Partial<Pick<Profilo, 'pesoKg' | 'altezza' | 'eta'>>)
    | null
    | undefined,
): boolean {
  return (p?.obiettivo === 'dimagrire' || p?.impostazione === 'dimagrire') && !eSottopeso(p)
}

/** Oltre questa quota di calorie dai grassi il piatto e' condimento. */
export const QUOTA_GRASSI = 0.42

/**
 * Sotto questi due numeri il piatto passa comunque: un salmone al forno e' per
 * meta' grasso ed e' una cena giusta, perche' e' piccola e il resto le sta
 * accanto.
 */
export const PORZIONE_LEGGERA = { kcal: 500, grassi: 25 }

export function troppoGrasso(n: { kcal: number; grassi: number }): boolean {
  if (n.kcal <= 0) return false
  if ((n.grassi * 9) / n.kcal <= QUOTA_GRASSI) return false

  return n.kcal > PORZIONE_LEGGERA.kcal || n.grassi > PORZIONE_LEGGERA.grassi
}

/**
 * Quello che rende pesante un piatto senza farsi vedere nella quota.
 *
 * Una pasta con la panna ha tanta pasta, quindi in percentuale i grassi
 * sembrano normali: una carbonara da 650 calorie passava. Olio e burro non
 * sono in elenco perche' al momento di servire hanno gia' il loro tetto.
 */
export const PESANTI =
  '^(panna|mascarpone|besciamella|gorgonzola|brie|pancetta|guanciale|salsiccia|mortadella|salame|cotechino|nduja|pasta (sfoglia|bris))'

/** Grammi di grassi a porzione che possono arrivare da li'. */
export const GRASSI_PESANTI = 10

export function troppoPesante(
  ingredienti: { alimento: { nome: string; grassi: string | null }; grammi: number }[],
): boolean {
  const pesante = new RegExp(PESANTI, 'i')
  const grassi = ingredienti
    .filter((i) => pesante.test(i.alimento.nome))
    .reduce((t, i) => t + (Number(i.alimento.grassi ?? 0) * i.grammi) / 100, 0)

  return grassi > GRASSI_PESANTI
}
