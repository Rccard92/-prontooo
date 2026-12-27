/**
 * Quanto costa, coi prezzi che si sanno davvero.
 *
 * Due fonti e nessun'altra: le offerte certe dei volantini e quello che hai
 * pagato tu. Dove non c'e' ne' l'una ne' l'altra il prezzo **manca**, e si
 * dice: zero farebbe sembrare gratis quello che non sappiamo, e una media
 * presa da qualche parte sarebbe il prezzo di un negozio dove non vai.
 */
export type PrezzoAlChilo = { alChilo: number; da: 'offerta' | 'pagato'; insegna?: string }

type Offerta = {
  certa: boolean
  prezzoUnitario: number | null
  unitaPrezzo: string | null
  insegna: string
}

/** Un prezzo al chilo fuori da qui e' quasi sempre una virgola sbagliata. */
export const PREZZO_MIN = 0.1
export const PREZZO_MAX = 500

export function credibile(alChilo: number): boolean {
  return Number.isFinite(alChilo) && alChilo >= PREZZO_MIN && alChilo <= PREZZO_MAX
}

/** Dal prezzo di una confezione al prezzo al chilo, o niente se non torna. */
export function alChiloDa(
  prezzo: number | null | undefined,
  quantita: number,
  unita: string,
): number | null {
  if (prezzo == null || prezzo <= 0 || quantita <= 0 || unita === 'pz') return null

  const valore = Math.round((prezzo / quantita) * 1000 * 100) / 100

  return credibile(valore) ? valore : null
}

/** Il piu' basso fra l'offerta certa e quello che paghi di solito. */
export function prezzoMigliore(
  offerte: Offerta[],
  pagato: number | undefined,
): PrezzoAlChilo | null {
  const certe = offerte
    .filter(
      (o) =>
        o.certa &&
        o.prezzoUnitario !== null &&
        credibile(o.prezzoUnitario) &&
        (o.unitaPrezzo === null || /kg|\bl\b|lt|litro/i.test(o.unitaPrezzo)),
    )
    .sort((a, b) => a.prezzoUnitario! - b.prezzoUnitario!)
  const offerta = certe[0]

  if (offerta && (pagato === undefined || offerta.prezzoUnitario! <= pagato)) {
    return { alChilo: offerta.prezzoUnitario!, da: 'offerta', insegna: offerta.insegna }
  }

  return pagato === undefined ? null : { alChilo: pagato, da: 'pagato' }
}

export type Costo = {
  euro: number
  /** Quante cose hanno un prezzo, su quante. */
  coperte: number
  totali: number
}

export function costoDi(
  voci: { alimentoId: number | null; quantita: number }[],
  prezzi: Map<number, PrezzoAlChilo>,
): Costo {
  let euro = 0
  let coperte = 0
  const contano = voci.filter((v) => v.alimentoId !== null && v.quantita > 0)

  for (const v of contano) {
    const prezzo = prezzi.get(v.alimentoId!)

    if (!prezzo) continue

    euro += (prezzo.alChilo * v.quantita) / 1000
    coperte += 1
  }

  return { euro: Math.round(euro * 100) / 100, coperte, totali: contano.length }
}

export function inEuro(valore: number): string {
  return `${valore.toFixed(2).replace('.', ',')} €`
}
