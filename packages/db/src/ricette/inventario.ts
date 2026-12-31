import { and, asc, eq, isNotNull, isNull, sql } from 'drizzle-orm'

import { db } from '../client'
import { alimenti, ricettaIngredienti, ricette } from '../schema'

/** Dove il procedimento parla di tempo, con due parole intorno. */
const TEMPI = /.{0,28}\b(?:\d+(?:[.,]\d+)?(?:\s*(?:-|\/|o|a)\s*\d+)?|un|una|due|tre|quattro|mezz'?|mezza|qualche)\s*(?:minut\w+|min\b|or[ae]\b|nott\w+|giorn\w+).{0,14}|.{0,20}tutta la notte/gi

/**
 * Il catalogo nei log, compresso, per riguardarlo a mano.
 *
 * Solo le ricette di tutti: quelle scritte in casa sono di chi le ha scritte.
 */
export async function stampaInventario(): Promise<void> {
  const [tutte, righe] = await Promise.all([
    db()
      .select({
        id: ricette.id,
        url: ricette.fonteUrl,
        titolo: ricette.titolo,
        ruolo: ricette.ruolo,
        p: ricette.minutiPreparazione,
        c: ricette.minutiCottura,
        t: ricette.minutiTotali,
        porzioni: ricette.porzioni,
        foto: sql<boolean>`${ricette.immagineUrl} is not null`,
        kcal: ricette.kcal,
        passaggi: ricette.passaggi,
      })
      .from(ricette)
      .where(
        and(isNull(ricette.creataDa), isNotNull(ricette.normalizzataIl), sql`jsonb_array_length(${ricette.posti}) > 0`),
      )
      .orderBy(asc(ricette.id)),
    db()
      .select({ id: ricettaIngredienti.ricettaId, nome: alimenti.nome, grammi: ricettaIngredienti.grammi, riga: ricettaIngredienti.rigaGrezza })
      .from(ricettaIngredienti)
      .leftJoin(alimenti, eq(alimenti.id, ricettaIngredienti.alimentoId))
      .orderBy(asc(ricettaIngredienti.posizione)),
  ])
  const per = new Map<number, string[]>()

  for (const r of righe) {
    const voce = r.nome ? `${r.nome}:${Math.round(Number(r.grammi ?? 0))}` : `~${r.riga.slice(0, 24)}`

    per.set(r.id, [...(per.get(r.id) ?? []), voce])
  }

  const voci = tutte.map((r) => {
    const testo = r.passaggi.join(' ')

    return [
      r.id, r.url, r.titolo, r.ruolo, r.p, r.c, r.t, r.porzioni, r.foto ? 1 : 0, Math.round(Number(r.kcal ?? 0)),
      per.get(r.id) ?? [], testo.length, (testo.match(TEMPI) ?? []).slice(0, 9).map((x) => x.trim()), testo.slice(0, 90),
    ]
  })

  for (let i = 0; i < voci.length; i += 4) {
    console.log(`inventario ${i / 4} ${JSON.stringify(voci.slice(i, i + 4))}`)
    if (i % 80 === 0) await new Promise((fatto) => setTimeout(fatto, 120))
  }
  console.log(`inventario fine: ${voci.length} ricette`)
}
