import { type Luogo, type Unita, luogoPerReparto } from '../dispensa/modello'
import { agganciaOfferta, eCerta } from '../offerte/aggancia'

/** Cosa si puo' fotografare. */
export const TIPI_FOTO = ['scontrino', 'frigo', 'scadenza'] as const
export type TipoFoto = (typeof TIPI_FOTO)[number]

export function eTipoFoto(v: unknown): v is TipoFoto {
  return TIPI_FOTO.includes(v as TipoFoto)
}

/** Quante foto al giorno, a testa: ognuna costa qualche centesimo. */
export const FOTO_AL_GIORNO = 30

/** Dopo il ridimensionamento sul telefono una foto sta larga sotto i 4 MB. */
export const PESO_MASSIMO = 3_500_000

/** Una cosa letta da una foto, prima che tu la confermi. */
export type CosaLetta = {
  nome: string
  /** Il nome nel vocabolario, solo quando l'aggancio e' certo. */
  alimento: string
  luogo: Luogo
  quantita: number
  unita: Unita
  prezzo: number | null
}

type RigaModello = {
  nome: string
  quantita: number | null
  unita: string | null
  prezzo: number | null
}

/**
 * Da quello che il modello ha letto a righe da confermare.
 *
 * Il modello legge, non decide: l'aggancio al vocabolario e' quello dei
 * volantini con la stessa soglia, e sotto soglia il campo resta vuoto. Una
 * quantita' che sulla foto non c'e' diventa un pezzo, non un peso inventato.
 */
export function daConfermare(
  righe: RigaModello[],
  vocabolario: { id: number; nome: string; reparto: string | null }[],
): CosaLetta[] {
  const per = new Map(vocabolario.map((v) => [v.id, v]))

  return righe
    .map((r) => ({ ...r, nome: r.nome.trim().slice(0, 120) }))
    .filter((r) => r.nome.length > 1)
    .slice(0, 60)
    .map((r) => {
      const trovato = agganciaOfferta(r.nome, vocabolario)
      const alimento =
        trovato && eCerta(trovato.confidenza) ? per.get(trovato.alimentoId) : undefined
      const pesata =
        (r.unita === 'g' || r.unita === 'ml') &&
        r.quantita !== null &&
        r.quantita > 0 &&
        r.quantita < 50_000

      return {
        nome: r.nome,
        alimento: alimento?.nome ?? '',
        luogo: luogoPerReparto(alimento?.reparto ?? null),
        quantita: pesata
          ? Math.round(r.quantita!)
          : r.unita === 'pz' && r.quantita !== null && r.quantita >= 1 && r.quantita < 100
            ? Math.round(r.quantita)
            : 1,
        unita: pesata ? (r.unita as Unita) : 'pz',
        prezzo: r.prezzo !== null && r.prezzo > 0 && r.prezzo < 1000 ? r.prezzo : null,
      }
    })
}

/**
 * La data letta e' plausibile?
 *
 * "03/01/27" letta al contrario diventa il primo marzo, e una cifra confusa
 * porta al 2077. Fuori da due mesi fa e dieci anni avanti si butta: meglio
 * scriverla a mano che fidarsi.
 */
export function dataPlausibile(data: string | null, oggi: string): boolean {
  if (data === null || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return false

  const quando = Date.parse(`${data}T00:00:00Z`)

  if (Number.isNaN(quando) || new Date(quando).toISOString().slice(0, 10) !== data) return false

  const giorni = (quando - Date.parse(`${oggi}T00:00:00Z`)) / 864e5

  return giorni >= -60 && giorni <= 3650
}
