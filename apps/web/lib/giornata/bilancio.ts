import type { Alimento } from '@prontooo/db'
import { type Famiglia, famiglieDi, verduraIn } from '@prontooo/db/carta'

import type { Regime } from '../nutrizione/regime'

import { eLaPizza } from './abitudini'
import type { Componente } from './modello'
import { eLeggera } from './piatti-scelti'
import { nutrientiComponenti, vociDi } from './servi'

/**
 * La settimana riletta: i giorni tornano? quante volte si mangia ogni cosa?
 *
 * Sono gli stessi conti con cui i pasti si compongono, rifatti su quello che
 * c'e' davvero in tavola. Un piano che si dichiara giusto da solo non serve:
 * qui si vede dove non torna.
 */
export type PastoLetto = { fascia: string; stato: string; previsti: Componente[] }

export type GiornoLetto = {
  data: string
  kcal: number
  proteine: number
  /** Quante ne servono quel giorno. Nullo = del corpo non sappiamo niente. */
  servono: number | null
  proteineOk: boolean
  /** I pranzi e le cene senza abbastanza verdura. */
  senzaVerdura: string[]
}

export type VolteAllaSettimana = { famiglia: Famiglia; volte: number; min: number; max: number }

export type Bilancio = { giorni: GiornoLetto[]; famiglie: VolteAllaSettimana[]; pastiGrandi: number }

/** Sotto questa quota le proteine del giorno non tornano. Sopra, e' un'oscillazione. */
export const PROTEINE_BASTANO = 0.88
/** Un filo sotto il mezzo piatto che si cerca componendo: un dito di zucchine non cambia un giudizio. */
const VERDURA_BASTA = 100

export function leggiGiorno(
  g: { data: string; pasti: PastoLetto[]; servono: number | null },
  per: Map<number, Alimento>,
): GiornoLetto {
  const n = nutrientiComponenti(
    g.pasti.flatMap((p) => p.previsti),
    per,
  )

  return {
    data: g.data,
    kcal: Math.round(n.kcal),
    proteine: Math.round(n.proteine),
    servono: g.servono,
    proteineOk: g.servono === null || n.proteine >= g.servono * PROTEINE_BASTANO,
    senzaVerdura: g.pasti
      // Alla pizza la verdura non si chiede.
      .filter((p) => !eLeggera(p.fascia) && !eLaPizza(p.previsti) && verduraIn(vociDi(p.previsti, per)) < VERDURA_BASTA)
      .map((p) => p.fascia),
  }
}

/** Saltati e mangiati fuori non contano: del piano non dicono niente. */
export function bilancioDi(
  giorni: { data: string; pasti: PastoLetto[]; servono: number | null }[],
  regime: Regime,
  per: Map<number, Alimento>,
): Bilancio {
  const conto = new Map<Famiglia, number>()
  let pastiGrandi = 0

  for (const p of giorni.flatMap((g) => g.pasti)) {
    if (p.stato !== 'previsto' && p.stato !== 'mangiato') continue

    const famiglie = famiglieDi(vociDi(p.previsti, per))

    // A colazione e merenda si contano solo i salumi, come quando si compone.
    if (!eLeggera(p.fascia)) pastiGrandi += 1
    for (const f of eLeggera(p.fascia) ? famiglie.filter((x) => x === 'salumi') : famiglie) {
      conto.set(f, (conto.get(f) ?? 0) + 1)
    }
  }

  return {
    pastiGrandi,
    giorni: giorni.filter((g) => g.pasti.length > 0).map((g) => leggiGiorno(g, per)),
    famiglie: (Object.entries(regime.frequenze) as [Famiglia, { min: number; max: number }][])
      .map(([famiglia, f]) => ({ famiglia, volte: conto.get(famiglia) ?? 0, ...f }))
      .filter((f) => f.volte > 0 || f.min > 0),
  }
}

export type Esito = 'giusto' | 'poco' | 'troppo'

/** Una settimana iniziata di mercoledi' ha meno pasti: del poco non si parla. */
export function esitoDi(f: VolteAllaSettimana, pastiGrandi: number): Esito {
  if (f.volte > f.max) return 'troppo'

  return pastiGrandi >= 12 && f.volte < f.min ? 'poco' : 'giusto'
}
