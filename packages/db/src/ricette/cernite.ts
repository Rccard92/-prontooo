import { and, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm'

import { db } from '../client'
import { alimenti, ricettaIngredienti, ricette } from '../schema'

import { type RicettaCernita, type VoceCernita, ePreparazione, firmaDelPiatto, titoliVicini } from './cernita'
import { NON_SONO_PIATTI, PASTA_FATTA_IN_CASA, STESSO_PIATTO } from './letti-a-mano'
import { PREFISSO_NOSTRE } from './nostre'
import { porzioniVere } from './porzioni'
import { minutiVeri } from './tempo'

/**
 * Le ricette lette dal modello prima di questo momento le abbiamo guardate a
 * mano: se non stanno in un gruppo e' perche' non ci vanno, e le regole
 * automatiche non ci rimettono le mani.
 */
const LETTE_A_MANO_FINO_A = Date.parse('2026-12-31T13:00:00Z')

/** Quanto ci vuole davvero, ricalcolato dal procedimento. Scrive solo quelle che cambiano. */
export async function ricalcolaMinuti(ids?: number[]): Promise<number> {
  if (ids?.length === 0) return 0

  const righe = await db()
    .select({
      id: ricette.id,
      minutiPreparazione: ricette.minutiPreparazione,
      minutiCottura: ricette.minutiCottura,
      minutiTotali: ricette.minutiTotali,
      minutiVeri: ricette.minutiVeri,
      passaggi: ricette.passaggi,
      creataDa: ricette.creataDa,
    })
    .from(ricette)
    .where(ids ? inArray(ricette.id, ids) : undefined)

  const cambiate = righe.flatMap((r) => {
    // Chi scrive una ricetta sua sa quanto ci mette: non lo correggiamo.
    const minuti = r.creataDa !== null && r.minutiTotali ? r.minutiTotali : minutiVeri(r)

    return minuti === r.minutiVeri ? [] : [{ id: r.id, minuti }]
  })

  for (let i = 0; i < cambiate.length; i += 500) {
    const blocco = JSON.stringify(cambiate.slice(i, i + 500))

    await db().execute(sql`
      update ricette set minuti_veri = nuove.minuti
      from jsonb_to_recordset(${blocco}::jsonb) as nuove(id int, minuti int)
      where ricette.id = nuove.id`)
  }

  return cambiate.length
}

/** I piatti del catalogo coi loro ingredienti, com'e' comodo confrontarli. */
async function leggiPiatti(ids?: number[]) {
  const [righe, voci] = await Promise.all([
    db()
      .select({
        id: ricette.id,
        titolo: ricette.titolo,
        ruolo: ricette.ruolo,
        porzioni: ricette.porzioni,
        kcal: ricette.kcal,
      })
      .from(ricette)
      .where(and(isNull(ricette.creataDa), isNotNull(ricette.normalizzataIl), ids ? inArray(ricette.id, ids) : undefined)),
    db()
      .select({
        id: ricettaIngredienti.ricettaId,
        nome: alimenti.nome,
        gruppo: alimenti.gruppo,
        grammi: ricettaIngredienti.grammi,
      })
      .from(ricettaIngredienti)
      .innerJoin(alimenti, eq(alimenti.id, ricettaIngredienti.alimentoId))
      .where(ids ? inArray(ricettaIngredienti.ricettaId, ids) : undefined),
  ])
  const per = new Map<number, VoceCernita[]>()

  for (const { id, grammi, ...voce } of voci) {
    per.set(id, [...(per.get(id) ?? []), { ...voce, grammi: Number(grammi ?? 0) }])
  }

  return new Map<number, RicettaCernita>(
    righe.map((r) => [
      r.id,
      {
        titolo: r.titolo,
        ruolo: r.ruolo,
        porzioni: porzioniVere(r.porzioni, Number(r.kcal ?? 0), r.ruolo),
        voci: per.get(r.id) ?? [],
      },
    ]),
  )
}

/**
 * Segna quali ricette non si propongono e quali sono lo stesso piatto.
 *
 * Prima quello che abbiamo letto a mano, poi le regole sulle ricette arrivate
 * dopo. Si rifa' da capo ogni volta: togliere una riga da `letti-a-mano.ts`
 * basta a rimetterla in gioco. Torna le righe da scrivere nei log.
 */
export async function aggiornaCernita(): Promise<string[]> {
  const righe = await db()
    .select({
      id: ricette.id,
      fonteUrl: ricette.fonteUrl,
      titolo: ricette.titolo,
      normalizzataIl: ricette.normalizzataIl,
      scarto: ricette.scarto,
      piatto: ricette.piatto,
      ordine: ricette.ordine,
    })
    .from(ricette)
    .where(isNull(ricette.creataDa))
    .orderBy(ricette.id)

  const idDi = new Map(righe.map((r) => [r.fonteUrl, r.id]))
  const presenti = (urls: string[]) => urls.map((u) => idDi.get(u)).filter((i): i is number => i !== undefined)
  const scarto = new Map([...presenti(NON_SONO_PIATTI), ...presenti(PASTA_FATTA_IN_CASA)].map((id) => [id, 'preparazione']))
  const gruppi = STESSO_PIATTO.map(presenti).filter((g) => g.length > 0)
  const gruppoDi = new Map(gruppi.flatMap((g) => g.map((id) => [id, g] as const)))

  // Quelle arrivate dopo: le guardano le regole.
  const nuove = righe.filter(
    (r) =>
      r.normalizzataIl !== null &&
      r.normalizzataIl.getTime() > LETTE_A_MANO_FINO_A &&
      !r.fonteUrl.startsWith(PREFISSO_NOSTRE) &&
      !scarto.has(r.id) &&
      !gruppoDi.has(r.id),
  )
  const daSole: string[] = []
  const agganciate: string[] = []

  if (nuove.length > 0) {
    const piatti = await leggiPiatti()
    const daGuardare = new Set(nuove.map((r) => r.id))
    const perFirma = new Map<string, number[]>()

    for (const r of nuove) {
      const piatto = piatti.get(r.id)

      if (!piatto || !ePreparazione(piatto)) continue

      scarto.set(r.id, 'preparazione')
      daSole.push(r.titolo)
    }

    const metti = (id: number, firma: string) => perFirma.set(firma, [...(perFirma.get(firma) ?? []), id])

    for (const [id, piatto] of piatti) {
      const firma = daGuardare.has(id) || scarto.has(id) ? null : firmaDelPiatto(piatto)

      if (firma) metti(id, firma)
    }
    for (const r of nuove) {
      const piatto = scarto.has(r.id) ? undefined : piatti.get(r.id)
      const firma = piatto ? firmaDelPiatto(piatto) : null

      if (!piatto || !firma) continue

      const uguale = perFirma.get(firma)?.find((id) => titoliVicini(piatti.get(id)!.titolo, piatto.titolo))

      metti(r.id, firma)

      if (uguale === undefined) continue

      let gruppo = gruppoDi.get(uguale)

      if (!gruppo) {
        gruppo = [uguale]
        gruppi.push(gruppo)
        gruppoDi.set(uguale, gruppo)
      }

      gruppo.push(r.id)
      gruppoDi.set(r.id, gruppo)
      agganciate.push(`${r.titolo} = ${piatti.get(uguale)!.titolo}`)
    }
  }

  const cambiate = righe.flatMap((r) => {
    const gruppo = scarto.has(r.id) ? undefined : gruppoDi.get(r.id)
    const nuova = {
      id: r.id,
      scarto: scarto.get(r.id) ?? null,
      piatto: gruppo && gruppo.length > 1 ? Math.min(...gruppo) : null,
      ordine: gruppo && gruppo.length > 1 ? gruppo.indexOf(r.id) : null,
    }

    return nuova.scarto === r.scarto && nuova.piatto === r.piatto && nuova.ordine === r.ordine ? [] : [nuova]
  })

  for (let i = 0; i < cambiate.length; i += 500) {
    const blocco = JSON.stringify(cambiate.slice(i, i + 500))

    await db().execute(sql`
      update ricette set scarto = nuove.scarto, piatto = nuove.piatto, ordine = nuove.ordine
      from jsonb_to_recordset(${blocco}::jsonb) as nuove(id int, scarto text, piatto int, ordine int)
      where ricette.id = nuove.id`)
  }

  const veri = gruppi.filter((g) => g.length > 1)

  return [
    `cernita: ${cambiate.length} aggiornate. ${veri.length} piatti con piu' ricette, ` +
      `${veri.reduce((t, g) => t + g.length - 1, 0)} ripetizioni, ${scarto.size} preparazioni fuori dal piano`,
    ...(daSole.length > 0 ? [`  preparazioni trovate da sole: ${daSole.slice(-20).join(' | ')}`] : []),
    ...(agganciate.length > 0 ? [`  uguali trovate da sole: ${agganciate.slice(-20).join(' | ')}`] : []),
  ]
}
