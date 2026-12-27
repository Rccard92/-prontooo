import type { OffertaPerAlimento } from '../offerte/archivio'

/**
 * Dove prendere cosa.
 *
 * Senza database: entrano le voci con le loro offerte, esce la lista divisa
 * per fermata. Si ragiona solo sulle offerte certe - mandarti in giro per un
 * prezzo che non sappiamo giusto e' peggio che non dire niente - e la seconda
 * fermata si consiglia solo se rende: costa tempo e benzina.
 */
export type VoceDaPrendere = {
  alimentoId: number
  daComprare: number
  unita: string
  offerte: OffertaPerAlimento[]
}

export type Fermata = {
  chiave: string
  insegna: string
  puntoVendita: string | null
  /** Quale offerta prendere, per ogni alimento da comprare qui. */
  prendi: Map<number, OffertaPerAlimento>
}

export type Divisione = {
  fermate: Fermata[]
  /** Quello che non e' in offerta da nessuna parte: si prende alla prima. */
  resto: number[]
  /** Euro risparmiati, solo dove si sa il prezzo di prima. */
  risparmio: number
  /** Su quante cose in offerta il risparmio si sa. */
  risparmioNoto: number
  /** Le altre insegne che hanno qualcosa, e che non vale la pena girare. */
  altre: { nome: string; quante: number }[]
}

/** Quanto deve rendere la seconda fermata per valere il viaggio. */
export const EURO_SECONDA = 3
export const COSE_SECONDA = 4

function siPesa(unita: string): boolean {
  return unita !== 'pz'
}

/** Quello che spendi per una voce: al chilo se si sa, sennò la confezione. */
export function costoVoce(o: OffertaPerAlimento, v: { daComprare: number; unita: string }): number {
  return o.prezzoUnitario !== null && siPesa(v.unita)
    ? (o.prezzoUnitario * v.daComprare) / 1000
    : o.prezzo
}

/** Quanto risparmi: contro quello che paghi tu, sennò contro il prezzo pieno. */
export function risparmioVoce(
  o: OffertaPerAlimento,
  v: { daComprare: number; unita: string },
  pagato: number | undefined,
): number | null {
  if (pagato !== undefined && o.prezzoUnitario !== null && siPesa(v.unita)) {
    return Math.max(0, ((pagato - o.prezzoUnitario) * v.daComprare) / 1000)
  }
  if (o.prezzoPieno !== null && o.prezzoPieno > o.prezzo) {
    return costoVoce(o, v) * (o.prezzoPieno / o.prezzo - 1)
  }

  return null
}

function arrotonda(n: number): number {
  return Math.round(n * 100) / 100
}

export function chiaveNegozio(o: { insegna: string; puntoVendita: string | null }): string {
  return o.puntoVendita ? `${o.insegna} · ${o.puntoVendita}` : o.insegna
}

export function dividi(voci: VoceDaPrendere[], pagati: Map<number, number>): Divisione {
  const negozi = new Map<string, Fermata>()

  for (const v of voci) {
    for (const o of v.offerte) {
      if (!o.certa) continue

      const chiave = chiaveNegozio(o)
      const negozio = negozi.get(chiave) ?? {
        chiave,
        insegna: o.insegna,
        puntoVendita: o.puntoVendita,
        prendi: new Map<number, OffertaPerAlimento>(),
      }
      const gia = negozio.prendi.get(v.alimentoId)

      if (!gia || costoVoce(o, v) < costoVoce(gia, v)) negozio.prendi.set(v.alimentoId, o)

      negozi.set(chiave, negozio)
    }
  }

  const perId = new Map(voci.map((v) => [v.alimentoId, v]))
  const spesa = (f: Fermata) =>
    [...f.prendi].reduce((t, [id, o]) => t + costoVoce(o, perId.get(id)!), 0)
  const ordinati = [...negozi.values()].sort(
    (a, b) => b.prendi.size - a.prendi.size || spesa(a) - spesa(b),
  )
  const prima = ordinati[0]

  if (!prima) {
    return { fermate: [], resto: voci.map((v) => v.alimentoId), risparmio: 0, risparmioNoto: 0, altre: [] }
  }

  // La seconda e' quella che aggiunge di piu' alla prima, non la seconda per
  // numero di offerte: due negozi che scontano le stesse cose sono uno solo.
  const utili = ordinati
    .slice(1)
    .map((f) => {
      const prendi = new Map(
        [...f.prendi].filter(([id, o]) => {
          const li = prima.prendi.get(id)

          return !li || costoVoce(o, perId.get(id)!) < costoVoce(li, perId.get(id)!) - 0.05
        }),
      )
      let euro = 0
      let nuove = 0

      for (const [id, o] of prendi) {
        const li = prima.prendi.get(id)

        if (li) euro += costoVoce(li, perId.get(id)!) - costoVoce(o, perId.get(id)!)
        else nuove += 1
      }

      return { fermata: { ...f, prendi }, euro, nuove }
    })
    .filter((x) => x.euro >= EURO_SECONDA || x.nuove >= COSE_SECONDA)
    .sort((a, b) => b.euro + b.nuove - (a.euro + a.nuove))
  const seconda = utili[0]?.fermata

  const fermate = seconda
    ? [
        { ...prima, prendi: new Map([...prima.prendi].filter(([id]) => !seconda.prendi.has(id))) },
        seconda,
      ]
    : [prima]

  const presi = new Set(fermate.flatMap((f) => [...f.prendi.keys()]))
  let risparmio = 0
  let risparmioNoto = 0

  for (const f of fermate) {
    for (const [id, o] of f.prendi) {
      const quanto = risparmioVoce(o, perId.get(id)!, pagati.get(id))

      if (quanto === null) continue

      risparmio += quanto
      risparmioNoto += 1
    }
  }

  return {
    fermate: fermate.filter((f) => f.prendi.size > 0),
    resto: voci.map((v) => v.alimentoId).filter((id) => !presi.has(id)),
    risparmio: arrotonda(risparmio),
    risparmioNoto,
    altre: ordinati
      .filter((n) => !fermate.some((f) => f.chiave === n.chiave))
      .map((n) => ({ nome: n.chiave, quante: n.prendi.size })),
  }
}
