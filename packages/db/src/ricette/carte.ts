import { and, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm'

import { db } from '../client'
import { alimenti, ricettaIngredienti, ricette } from '../schema'

import { type Carta, type VoceCarta, FAMIGLIE, METE, NOME_FAMIGLIA, cartaDi } from './carta'

/** Due carte uguali, qualunque sia l'ordine in cui Postgres rende le chiavi. */
function firma(c: Carta | null): string {
  return c === null ? '' : JSON.stringify(Object.entries(c).sort(([a], [b]) => (a < b ? -1 : 1)))
}

/**
 * Rifa' la carta d'identita' delle ricette gia' lette, e scrive solo quelle
 * che cambiano. Senza `ids` le rifa' tutte: e' quello che fa il seed.
 */
export async function ricalcolaCarte(ids?: number[]): Promise<number> {
  if (ids?.length === 0) return 0

  const [tutte, righe] = await Promise.all([
    db()
      .select({
        id: ricette.id,
        titolo: ricette.titolo,
        ruolo: ricette.ruolo,
        porzioni: ricette.porzioni,
        cotture: ricette.cotture,
        carta: ricette.carta,
      })
      .from(ricette)
      .where(and(isNotNull(ricette.normalizzataIl), ids ? inArray(ricette.id, ids) : undefined)),
    db()
      .select({
        id: ricettaIngredienti.ricettaId,
        grammi: ricettaIngredienti.grammi,
        nome: alimenti.nome,
        gruppo: alimenti.gruppo,
        ruoli: alimenti.ruoli,
        kcal: alimenti.kcal,
        proteine: alimenti.proteine,
        carboidrati: alimenti.carboidrati,
        grassi: alimenti.grassi,
        fibre: alimenti.fibre,
      })
      .from(ricettaIngredienti)
      .innerJoin(alimenti, eq(alimenti.id, ricettaIngredienti.alimentoId))
      .where(ids ? inArray(ricettaIngredienti.ricettaId, ids) : undefined),
  ])

  const per = new Map<number, VoceCarta[]>()

  for (const { id, grammi, ...alimento } of righe) {
    const sue = per.get(id)
    const voce = { alimento, grammi: Number(grammi ?? 0) }

    if (sue) sue.push(voce)
    else per.set(id, [voce])
  }

  const cambiate = tutte.flatMap((r) => {
    const carta = cartaDi({ ...r, voci: per.get(r.id) ?? [] })

    return firma(carta) === firma(r.carta) ? [] : [{ id: r.id, carta }]
  })

  for (let i = 0; i < cambiate.length; i += 500) {
    const blocco = JSON.stringify(cambiate.slice(i, i + 500))

    await db().execute(sql`
      update ricette set carta = nullif(nuove.carta, 'null'::jsonb)
      from jsonb_to_recordset(${blocco}::jsonb) as nuove(id int, carta jsonb)
      where ricette.id = nuove.id`)
  }

  return cambiate.length
}

/**
 * Il catalogo che il piano sa usare, contato per obiettivo e per famiglia.
 *
 * E' la risposta a "ci sono abbastanza ricette?": il totale non dice niente,
 * conta quanti secondi di pesce ha davanti chi vuole perdere peso.
 */
export async function riepilogoCarte(): Promise<string[]> {
  const righe = await db()
    .select({ ruolo: ricette.ruolo, carta: ricette.carta, titolo: ricette.titolo, minuti: sql<number>`coalesce(${ricette.minutiVeri}, ${ricette.minutiTotali}, 999)`.mapWith(Number), etichette: ricette.etichette })
    .from(ricette)
    .where(
      and(
        isNotNull(ricette.carta),
        sql`jsonb_array_length(${ricette.posti}) > 0`,
        // Piatti, non ricette: cinque risotti alla zucca sono uno.
        isNull(ricette.scarto),
        sql`coalesce(${ricette.ordine}, 0) = 0`,
      ),
    )
  const uscita: string[] = []

  for (const ruolo of ['primo', 'secondo', 'piatto_unico', 'contorno']) {
    const sue = righe.filter((r) => r.ruolo === ruolo)
    const mete = METE.map((m) => `${m} ${sue.filter((r) => r.carta!.adatta.includes(m)).length}`).join(', ')

    uscita.push(`carte ${ruolo}: ${sue.length} nel piano. Vanno bene per: ${mete}`)

    // Dove si resta corti: e' da qui che si decide quali scriverne noi.
    const senza = (nome: string, no: string) => `${nome} ${sue.filter((r) => !r.etichette.includes(no)).length}`

    uscita.push(
      `  ${ruolo}: ${[
        senza('senza glutine', 'glutine'),
        senza('senza lattosio', 'lattosio'),
        senza('vegetariane', 'non_vegetariano'),
        senza('vegane', 'non_vegano'),
      ].join(', ')}`,
    )

    if (ruolo === 'contorno') continue

    const buone = sue.filter((r) => r.carta!.adatta.includes('dimagrire') && r.minuti <= 45)
    const famiglie = FAMIGLIE.map((f) => {
      const n = buone.filter((r) => r.carta!.famiglie[0] === f).length

      return `${NOME_FAMIGLIA[f].toLowerCase()} ${n}`
    })

    uscita.push(`  per perdere peso, entro 45 minuti: ${buone.length} (${famiglie.join(', ')})`)
  }

  const motivi = new Map<string, string[]>()

  for (const r of righe) {
    const contro = r.carta!.contro

    if (contro) motivi.set(contro, [...(motivi.get(contro) ?? []), r.titolo])
  }
  for (const [motivo, titoli] of motivi) {
    const passo = Math.max(1, Math.floor(titoli.length / 12))
    const esempi = titoli.filter((_, i) => i % passo === 0).slice(0, 12)

    uscita.push(`carte non per perdere peso, ${motivo}: ${titoli.length}. ${esempi.join(' | ')}`)
  }

  return uscita
}
