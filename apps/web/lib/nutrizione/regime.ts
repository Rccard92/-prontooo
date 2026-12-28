import type { Profilo } from '@prontooo/db'
import { type Famiglia, type Meta, FAMIGLIE } from '@prontooo/db/carta'

import { categorie } from './esclusioni'
import type { DatiCorpo } from './fabbisogno'
import { vuoleDimagrire } from './limiti'

/**
 * Tutto quello che hai risposto, tradotto in regole per scegliere le ricette.
 *
 * Obiettivo, impostazione, esclusioni: ognuna toccava un pezzo diverso
 * dell'app, e chi aveva scelto "proteica" riceveva gli stessi piatti di prima
 * con un po' meno pasta. Qui diventano una cosa sola - per cosa mangi, cosa non
 * mangi, quante volte a settimana tocca a ogni cosa - e la settimana si
 * compone guardando questa.
 */
export type Dieta = 'onnivora' | 'vegetariana' | 'vegana'

export type Regime = {
  meta: Meta
  dieta: Dieta
  /** Quante volte a settimana, fra pranzi e cene. Chi manca non si mangia. */
  frequenze: Partial<Record<Famiglia, Frequenza>>
  /** Grammi di verdura che devono esserci in un pranzo o in una cena. */
  verdura: number
  /** La sera meno pane e meno pasta: l'hai chiesto tu. */
  cenaLeggera: boolean
}

export type Frequenza = { min: number; max: number }

type Risposte = Pick<Profilo, 'obiettivo' | 'impostazione' | 'esclusioni'> &
  Partial<Pick<Profilo, 'pesoKg' | 'altezza' | 'eta'>>

export function dietaDi(esclusioni: string[]): Dieta {
  if (esclusioni.includes('non_vegano')) return 'vegana'

  return esclusioni.includes('non_vegetariano') ? 'vegetariana' : 'onnivora'
}

export function metaDi(p: Risposte | null | undefined): Meta {
  if (vuoleDimagrire(p)) return 'dimagrire'
  if (p?.impostazione === 'proteica') return 'palestra'

  return p?.obiettivo === 'massa' ? 'massa' : 'equilibrata'
}

export const NOME_META: Record<Meta, string> = {
  dimagrire: 'perdere peso',
  palestra: 'la palestra',
  massa: 'mettere massa',
  equilibrata: 'tutti i giorni',
}

/**
 * Quante volte a settimana, su quattordici fra pranzi e cene.
 *
 * Sono le frequenze delle linee guida italiane, messe in fila: legumi e pesce
 * spesso, carne bianca qualche volta, rossa poco, salumi quasi mai. La soia
 * non ha un minimo per chi mangia tutto: e' un'abitudine, non un obbligo.
 */
const BASE: Record<Dieta, Partial<Record<Famiglia, Frequenza>>> = {
  onnivora: {
    pollame: { min: 2, max: 4 },
    carne_rossa: { min: 0, max: 2 },
    salumi: { min: 0, max: 1 },
    pesce_bianco: { min: 1, max: 3 },
    pesce_azzurro: { min: 1, max: 2 },
    frutti_di_mare: { min: 0, max: 2 },
    uova: { min: 1, max: 2 },
    legumi: { min: 2, max: 4 },
    soia: { min: 0, max: 1 },
    formaggi: { min: 0, max: 2 },
  },
  vegetariana: {
    uova: { min: 2, max: 4 },
    legumi: { min: 5, max: 9 },
    soia: { min: 1, max: 4 },
    formaggi: { min: 1, max: 3 },
  },
  vegana: {
    legumi: { min: 6, max: 10 },
    soia: { min: 3, max: 7 },
  },
}

/** Le etichette che tolgono una famiglia per intero: ne basta una. */
const SENZA: Partial<Record<Famiglia, string[]>> = {
  pollame: ['non_vegetariano', 'non_vegano'],
  carne_rossa: ['non_vegetariano', 'non_vegano', 'carne_rossa'],
  salumi: ['non_vegetariano', 'non_vegano'],
  pesce_bianco: ['pesce', 'non_vegetariano', 'non_vegano'],
  pesce_azzurro: ['pesce', 'non_vegetariano', 'non_vegano'],
  frutti_di_mare: ['pesce', 'non_vegetariano', 'non_vegano'],
  uova: ['uova', 'non_vegano'],
  soia: ['soia'],
  formaggi: ['latte', 'non_vegano'],
}

/** Queste non si allargano mai per riempire un buco: restano poche. */
const RESTANO_POCHE: Famiglia[] = ['carne_rossa', 'salumi', 'formaggi']

/** Quanti pasti di margine servono perche' la settimana si possa comporre. */
const MARGINE = 17

export function regimeDi(p: Risposte | null | undefined): Regime {
  const via = categorie(p?.esclusioni ?? [])
  const dieta = dietaDi(via)
  const meta = metaDi(p)
  const frequenze: Partial<Record<Famiglia, Frequenza>> = {}

  for (const f of FAMIGLIE) {
    const base = BASE[dieta][f]

    if (!base || SENZA[f]?.some((e) => via.includes(e))) continue

    frequenze[f] = { ...base }
  }

  const alza = (f: Famiglia, max: number) => {
    const sua = frequenze[f]

    if (sua) sua.max = Math.max(sua.max, max)
  }

  if (meta === 'palestra' || meta === 'massa') {
    alza('pollame', 5)
    alza('uova', 3)
  }
  if (meta === 'massa') alza('carne_rossa', 3)
  // Senza glutine la pasta e' spesso di ceci o di lenticchie: contarla come
  // legumi e poi vietarla toglierebbe i primi.
  if (via.includes('glutine')) alza('legumi', 6)

  // Tolto il pesce, quei pasti qualcuno li deve pur fare.
  const larghe = Object.entries(frequenze).filter(([f]) => !RESTANO_POCHE.includes(f as Famiglia))
  const posti = Object.values(frequenze).reduce((t, f) => t + f.max, 0)

  if (posti < MARGINE && larghe.length > 0) {
    const inPiu = Math.ceil((MARGINE - posti) / larghe.length)

    for (const [, f] of larghe) f.max += inPiu
  }

  return {
    meta,
    dieta,
    frequenze,
    verdura: p?.impostazione === 'piu_verdure' ? 220 : 120,
    cenaLeggera: p?.impostazione === 'leggera_sera',
  }
}

/** I dati del corpo come li vuole il fabbisogno, con quello che hai scelto. */
export function corpoDi(
  p:
    | (Pick<Profilo, 'esclusioni'> &
        Partial<
          Pick<
            Profilo,
            'sesso' | 'eta' | 'altezza' | 'pesoKg' | 'attivita' | 'obiettivo' | 'impostazione'
          >
        >)
    | null
    | undefined,
): Partial<DatiCorpo> {
  return {
    sesso: (p?.sesso ?? undefined) as DatiCorpo['sesso'] | undefined,
    eta: p?.eta ?? undefined,
    altezza: p?.altezza ?? undefined,
    pesoKg: p?.pesoKg == null ? undefined : Number(p.pesoKg),
    attivita: (p?.attivita ?? undefined) as DatiCorpo['attivita'] | undefined,
    obiettivo: (p?.obiettivo ?? undefined) as DatiCorpo['obiettivo'] | undefined,
    impostazione: p?.impostazione,
    dieta: dietaDi(categorie(p?.esclusioni ?? [])),
  }
}
