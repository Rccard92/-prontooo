import { type OffertaPerAlimento, offertePerAlimenti } from '../offerte/archivio'

import { type GruppoSpesa, listaSpesa, lunediDi } from './calcola'
import { type PrezzoAlChilo, prezzoMigliore } from './costo'
import { type Divisione, dividi } from './negozi'
import { prezziPagati } from './prezzi'

/**
 * La lista della spesa con sopra le offerte dei tuoi supermercati.
 *
 * Le offerte non cambiano la lista: la lista viene dal piano. Le offerte
 * dicono solo **dove** e **quanto**. Un'offerta sotto soglia si mostra come da
 * verificare, mai come prezzo certo.
 */
export type VoceConOfferte = GruppoSpesa['voci'][number] & {
  offerte: OffertaPerAlimento[]
  /** L'offerta da prendere, nella fermata consigliata. */
  scelta: OffertaPerAlimento | null
  prezzo: PrezzoAlChilo | null
}

export type SpesaDivisa = Omit<Divisione, 'fermate' | 'resto'> & {
  voci: VoceConOfferte[]
  fermate: { chiave: string; insegna: string; puntoVendita: string | null; voci: VoceConOfferte[] }[]
  resto: VoceConOfferte[]
}

export async function spesaConOfferte(
  utenteId: number,
  settimana = lunediDi(),
): Promise<SpesaDivisa> {
  const lista = (await listaSpesa(utenteId, settimana)).flatMap((g) => g.voci)
  const [per, pagati] = await Promise.all([
    offertePerAlimenti(
      utenteId,
      lista.map((v) => v.alimentoId),
    ),
    prezziPagati(utenteId),
  ])
  const divisa = dividi(
    lista.map((v) => ({ ...v, offerte: per.get(v.alimentoId) ?? [] })),
    pagati,
  )
  const scelte = new Map(divisa.fermate.flatMap((f) => [...f.prendi]))
  const voci: VoceConOfferte[] = lista.map((v) => {
    const scelta = scelte.get(v.alimentoId) ?? null

    return {
      ...v,
      offerte: per.get(v.alimentoId) ?? [],
      scelta,
      // Il conto si fa sul prezzo di dove ti mando, non sul piu' basso in
      // assoluto: se non ti ci mando, quel prezzo non lo paghi.
      prezzo: prezzoMigliore(scelta ? [scelta] : [], pagati.get(v.alimentoId)),
    }
  })

  return {
    ...divisa,
    voci,
    fermate: divisa.fermate.map((f) => ({
      chiave: f.chiave,
      insegna: f.insegna,
      puntoVendita: f.puntoVendita,
      voci: voci.filter((v) => f.prendi.has(v.alimentoId)),
    })),
    resto: voci.filter((v) => divisa.resto.includes(v.alimentoId)),
  }
}
