/**
 * Il BMI: dove sta il tuo peso rispetto all'altezza.
 *
 * Non decide ne' ricette ne' grammi - quelli escono dal fabbisogno, che di te
 * sa molto di piu'. Serve a due cose: far vedere quanto manca alla norma mentre
 * il peso cambia, e fermare "perdere peso" a chi e' gia' sotto.
 *
 * Le soglie sono quelle dell'OMS per gli adulti. Sotto i 18 anni si usano le
 * curve di crescita, che qui non ci sono: allora non si dice niente, perche' la
 * soglia sbagliata detta a un ragazzo e' peggio di nessuna soglia.
 */
export type FasciaBmi = 'sottopeso' | 'norma' | 'sovrappeso' | 'obesita'

export const NOME_FASCIA_BMI: Record<FasciaBmi, string> = {
  sottopeso: 'Sottopeso',
  norma: 'Nella norma',
  sovrappeso: 'Sovrappeso',
  obesita: 'Obesità',
}

export const ETA_MINIMA = 18

/** Dove comincia ogni fascia. */
export const SOGLIE = { norma: 18.5, sovrappeso: 25, obesita: 30 } as const

/** Con un decimale, ed e' su quello che si decide: cosi' "25,0" non e' mai "nella norma". */
export function bmi(kg: number, altezza: number): number {
  return Math.round((kg / (altezza / 100) ** 2) * 10) / 10
}

export function fasciaDi(valore: number): FasciaBmi {
  if (valore < SOGLIE.norma) return 'sottopeso'
  if (valore < SOGLIE.sovrappeso) return 'norma'
  if (valore < SOGLIE.obesita) return 'sovrappeso'

  return 'obesita'
}

export type LetturaBmi = {
  valore: number
  fascia: FasciaBmi
  /** Il peso normale per questa altezza, in kg. */
  norma: { da: number; a: number }
  /** Quanti kg mancano alla norma, in su o in giu'. Zero se ci sei. */
  manca: number
  /** Da lontano la norma scoraggia: la tappa prima e' uscire dall'obesita'. */
  tappa: { kg: number; manca: number } | null
}

const unDecimale = (n: number) => Math.round(n * 10) / 10

/** I dati arrivano dal profilo, dove il peso e' una stringa. */
type Corpo = {
  pesoKg?: number | string | null
  altezza?: number | null
  eta?: number | null
}

export function leggiBmi(c: Corpo | null | undefined): LetturaBmi | null {
  const kg = Number(c?.pesoKg ?? 0)

  if (!c?.altezza || !c.eta || c.eta < ETA_MINIMA || !(kg > 0)) return null

  const quadrato = (c.altezza / 100) ** 2
  // Il decimale piu' vicino che sta ancora dentro: arrotondare come viene
  // darebbe un traguardo raggiunto con l'app che dice ancora "sovrappeso".
  const da = Math.ceil(SOGLIE.norma * quadrato * 10) / 10
  const sotto = (soglia: number) => Math.floor((soglia - 0.1) * quadrato * 10) / 10
  const a = sotto(SOGLIE.sovrappeso)
  const valore = bmi(kg, c.altezza)
  const fascia = fasciaDi(valore)

  return {
    valore,
    fascia,
    norma: { da, a },
    manca: fascia === 'norma' ? 0 : unDecimale(fascia === 'sottopeso' ? da - kg : kg - a),
    tappa:
      fascia === 'obesita'
        ? { kg: sotto(SOGLIE.obesita), manca: unDecimale(kg - sotto(SOGLIE.obesita)) }
        : null,
  }
}

/** Chi e' gia' sotto non puo' essere messo a dieta da qui. */
export function eSottopeso(c: Corpo | null | undefined): boolean {
  return leggiBmi(c)?.fascia === 'sottopeso'
}
