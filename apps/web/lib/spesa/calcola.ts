import { and, eq, gte, inArray, lte } from 'drizzle-orm'

import {
  type Alimento,
  alimenti,
  db,
  giornataPasti,
  giornate,
  profilo,
  spesaSpuntati,
} from '@prontooo/db'
import { NOME_REPARTO, type Reparto } from '@prontooo/db/alimenti'

import { conviventi } from '../casa/archivio'
import { quantitaInCasa } from '../dispensa/archivio'
import { eUnaPizza } from '../giornata/abitudini'

/**
 * La lista della spesa e' **derivata**, non salvata.
 *
 * Cambi un pasto e la lista cambia da sola: non c'e' nessun pulsante
 * "aggiorna" da ricordarsi di premere. Si salva soltanto cosa hai gia' messo
 * nel carrello.
 */
export type VoceSpesa = {
  alimentoId: number
  nome: string
  reparto: Reparto
  quantita: number
  unita: string
  inDispensa: number
  daComprare: number
  spuntato: boolean
}

export type GruppoSpesa = {
  reparto: Reparto
  nome: string
  voci: VoceSpesa[]
}

/** L'ordine in cui si cammina nel supermercato. */
const ORDINE_REPARTI: Reparto[] = [
  'ortofrutta',
  'macelleria',
  'pescheria',
  'frigo',
  'panetteria',
  'surgelati',
  'dispensa',
]

/** Il lunedi' della settimana di una data. */
export function lunediDi(data = new Date()): string {
  const romana = new Date(data.toLocaleString('en-US', { timeZone: 'Europe/Rome' }))
  const giorno = (romana.getDay() + 6) % 7

  romana.setDate(romana.getDate() - giorno)

  return `${romana.getFullYear()}-${String(romana.getMonth() + 1).padStart(2, '0')}-${String(romana.getDate()).padStart(2, '0')}`
}

/** Oggi a Roma. `en-CA` scrive le date come le vuole il database. */
function oggiARoma(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date())
}

function piuGiorni(data: string, quanti: number): string {
  const [a, m, g] = data.split('-').map(Number)
  const d = new Date(Date.UTC(a ?? 2026, (m ?? 1) - 1, (g ?? 1) + quanti))

  return d.toISOString().slice(0, 10)
}

/**
 * Arrotonda al formato di vendita: 330g di petto di pollo diventano una
 * confezione. Non e' preciso e non deve esserlo - serve a non farti comprare
 * "330 grammi" al banco.
 */
function arrotondaAllaConfezione(quantita: number, reparto: Reparto): number {
  if (reparto === 'ortofrutta') return Math.ceil(quantita / 50) * 50
  if (reparto === 'macelleria' || reparto === 'pescheria') return Math.ceil(quantita / 50) * 50

  return Math.ceil(quantita / 10) * 10
}

/** La lista della spesa di una settimana, gia' raggruppata per reparto. */
export async function listaSpesa(
  utenteId: number,
  settimana = lunediDi(),
): Promise<GruppoSpesa[]> {
  const connessione = db()
  const fine = piuGiorni(settimana, 6)
  const casa = await conviventi(utenteId)
  const oggi = oggiARoma()

  const pasti = await connessione
    .select({
      data: giornate.data,
      previsti: giornataPasti.previsti,
      stato: giornataPasti.stato,
      persone: profilo.persone,
    })
    .from(giornataPasti)
    .innerJoin(giornate, eq(giornate.id, giornataPasti.giornataId))
    .leftJoin(profilo, eq(profilo.utenteId, giornate.utenteId))
    .where(
      and(
        // Chi abita insieme fa una spesa sola: si sommano i piani di tutti.
        inArray(giornate.utenteId, casa),
        // Da oggi: per la cena di lunedi' che non hai registrato non si fa la
        // spesa di giovedi'.
        gte(giornate.data, oggi),
        lte(giornate.data, fine),
      ),
    )

  // Quello che hai gia' mangiato non si compra piu'.
  const daCucinare = pasti.filter((p) => p.stato === 'previsto')
  const componenti = daCucinare
    .filter((p) => p.data >= settimana)
    .flatMap((p) => p.previsti.map((c) => ({ ...c, quantita: c.quantita * (p.persone ?? 1) })))
    // La pizza si ordina o si fa in casa: trecento grammi di pizza in lista no.
    .filter((c) => c.alimentoId !== null && c.quantita > 0 && !eUnaPizza(c.nome))

  if (componenti.length === 0) return []

  const ids = [...new Set(componenti.map((c) => c.alimentoId!))]

  const [voci, inCasa, spuntati] = await Promise.all([
    connessione.select().from(alimenti).where(inArray(alimenti.id, ids)),
    quantitaInCasa(utenteId, oggi),
    connessione
      .select()
      .from(spesaSpuntati)
      .where(
        and(inArray(spesaSpuntati.utenteId, casa), eq(spesaSpuntati.settimana, settimana)),
      ),
  ])

  const perId = new Map<number, Alimento>(voci.map((a) => [a.id, a]))
  // Basta che uno l'abbia messo nel carrello.
  const spuntatoPer = new Map(
    spuntati.filter((s) => s.alimentoId !== null && s.spuntato).map((s) => [s.alimentoId!, true]),
  )

  // Per la settimana prossima, quello che mangi da qui a domenica non e' piu'
  // in casa: contarlo vorrebbe dire comprarne meno del dovuto.
  for (const p of daCucinare) {
    if (p.data >= settimana) continue
    for (const c of p.previsti) {
      const resta = c.alimentoId === null ? undefined : inCasa.get(c.alimentoId)

      if (resta !== undefined) {
        inCasa.set(c.alimentoId!, Math.max(0, resta - c.quantita * (p.persone ?? 1)))
      }
    }
  }

  const totali = new Map<number, number>()

  for (const c of componenti) {
    totali.set(c.alimentoId!, (totali.get(c.alimentoId!) ?? 0) + c.quantita)
  }

  const risultato: VoceSpesa[] = []

  for (const [alimentoId, quantita] of totali) {
    const alimento = perId.get(alimentoId)

    if (!alimento) continue

    const reparto = (alimento.reparto as Reparto) ?? 'dispensa'
    const inDispensa = inCasa.get(alimentoId) ?? 0
    const netto = Math.max(0, quantita - inDispensa)

    if (netto === 0) continue

    risultato.push({
      alimentoId,
      nome: alimento.nome,
      reparto,
      quantita,
      unita: alimento.unita,
      inDispensa,
      daComprare: arrotondaAllaConfezione(netto, reparto),
      spuntato: spuntatoPer.get(alimentoId) ?? false,
    })
  }

  return ORDINE_REPARTI.map((reparto) => ({
    reparto,
    nome: NOME_REPARTO[reparto],
    voci: risultato
      .filter((v) => v.reparto === reparto)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'it')),
  })).filter((g) => g.voci.length > 0)
}
