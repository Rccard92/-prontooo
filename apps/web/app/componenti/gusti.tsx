import { and, eq, isNull, sql } from 'drizzle-orm'

import { alimenti, db, ricettaIngredienti, ricette } from '@prontooo/db'

import { ammesso } from '@/lib/nutrizione/esclusioni'
import { SI_TOLGONO, TOLTI_SPESSO, elenco } from '@/lib/nutrizione/gusti'
import { siPropone } from '@/lib/ricette/proponibili'

import { iconaDi } from './icone'
import { SceltaGusti } from './scelta-gusti'
import { Avviso } from './ui'

const GRUPPI: [string, string][] = [
  ['verdura', 'Verdure'],
  ['frutta', 'Frutta'],
  ['carne', 'Carne e salumi'],
  ['pesce', 'Pesce'],
  ['latticino', 'Latte e formaggi'],
  ['uova', 'Uova'],
  ['legume', 'Legumi e tofu'],
  ['cereale', 'Pasta, riso e cereali'],
  ['tubero', 'Patate'],
  ['pane', 'Pane e simili'],
  ['grasso', 'Condimenti'],
  ['aroma', 'Aromi e spezie'],
  ['frutta_secca', 'Frutta secca e semi'],
  ['dolce', 'Dolci'],
  ['bevanda', 'Bevande'],
]

/** In quante ricette del piano sta ogni alimento, e quante sono in tutto. */
async function quanteRicette(): Promise<{ per: Map<string, number>; tutte: number }> {
  const buone = and(siPropone, isNull(ricette.creataDa), sql`jsonb_array_length(${ricette.posti}) > 0`)
  const [righe, [conto]] = await Promise.all([
    db()
      .select({
        nome: alimenti.nome,
        n: sql<number>`count(distinct ${ricettaIngredienti.ricettaId})::int`,
      })
      .from(ricettaIngredienti)
      .innerJoin(alimenti, eq(alimenti.id, ricettaIngredienti.alimentoId))
      .innerJoin(ricette, eq(ricette.id, ricettaIngredienti.ricettaId))
      .where(buone)
      .groupBy(alimenti.nome),
    db().select({ n: sql<number>`count(*)::int` }).from(ricette).where(buone),
  ])

  return { per: new Map(righe.map((r) => [r.nome, r.n])), tutte: conto?.n ?? 0 }
}

/** Cosa non ti piace, uguale nel benvenuto e nel profilo. */
export async function NonMiPiace({
  daEvitare,
  esclusioni,
}: {
  daEvitare: string[]
  esclusioni: string[]
}) {
  const [{ per, tutte }, aggiunti] = await Promise.all([
    quanteRicette(),
    db()
      .select({ nome: alimenti.nome, gruppo: alimenti.gruppo, etichette: alimenti.etichette })
      .from(alimenti)
      .where(eq(alimenti.stimato, true)),
  ])
  // Chi ha gia' tolto il pesce non deve togliere anche il merluzzo.
  const voci = [...SI_TOLGONO, ...aggiunti]
    .filter((v) => ammesso(v, esclusioni))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'it'))
  const nomi = new Set(voci.map((v) => v.nome))

  return (
    <SceltaGusti
      scelti={daEvitare}
      insieme={TOLTI_SPESSO.map((t) => ({ ...t, dentro: t.dentro.filter((n) => nomi.has(n)) })).filter(
        (t) => t.dentro.length > 0,
      )}
      gruppi={GRUPPI.map(([id, nome]) => ({
        id,
        nome,
        icona: id === 'aroma' ? ('oggi' as const) : iconaDi(id),
        voci: voci.filter((v) => v.gruppo === id).map((v) => v.nome),
      })).filter((g) => g.voci.length > 0)}
      // Solo quelli che pesano: togliere i pomodori si sente, i topinambur no.
      pesanti={voci.flatMap((v) => {
        const n = per.get(v.nome) ?? 0

        return tutte > 0 && n / tutte >= 0.08 ? [{ nome: v.nome, n }] : []
      })}
      tutte={tutte}
    />
  )
}

/** Gli aromi che non ti piacciono, in una ricetta che regge anche senza. */
export function FaiSenza({ nomi, className = '' }: { nomi: string[]; className?: string }) {
  if (nomi.length === 0) return null

  return (
    <Avviso tono="verde" icona="vietato" className={className}>
      <strong>Fai senza {elenco(nomi)}.</strong> So che non ti va, e qui dà solo sapore: il piatto regge lo
      stesso.
    </Avviso>
  )
}
