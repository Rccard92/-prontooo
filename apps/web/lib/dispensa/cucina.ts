import { and, eq, inArray, isNull, or, sql } from 'drizzle-orm'

import { alimenti, db, ricettaIngredienti, ricette, sceltePiatti } from '@prontooo/db'

import { conviventi } from '@/lib/casa/archivio'
import { PREFISSO_CATALOGO, conQuestiStrumenti, perIlPeso } from '@/lib/mazzo/archivio'
import { ammesso, nonMangia } from '@/lib/nutrizione/esclusioni'
import { vuoleDimagrire } from '@/lib/nutrizione/limiti'
import { leggiProfilo } from '@/lib/profilo/leggi'
import { entroIlTempo, minutiDavvero, numeroPiatto, siPropone, tempoPerPasto } from '@/lib/ricette/proponibili'

import { type Scorta, inCasa } from './archivio'
import { urgenzaDi } from './modello'

/**
 * Cosa si cucina con quello che c'e', partendo da quello che scade.
 *
 * Le ricette sono quelle del catalogo con **tutti** gli ingredienti capiti:
 * solo di quelle sappiamo dire cosa ti manca, e solo su quelle le esclusioni
 * reggono davvero.
 */
export type PropostaCucina = {
  id: number
  titolo: string
  immagineUrl: string | null
  minuti: number | null
  /** L'hai tenuta nel mazzo. */
  tua: boolean
  hai: string[]
  scadono: string[]
  manca: string[]
}

/** In casa ci sono sempre: non contano fra quello che manca. */
export const SEMPRE_IN_CASA = ['Olio extravergine di oliva', 'Aceto balsamico']

/** Oltre quattro cose da comprare non e' piu' "con quello che hai". */
const MANCANTI_MASSIMI = 4

export type Candidata = Omit<PropostaCucina, 'hai' | 'scadono' | 'manca'> & {
  ingredienti: { id: number; nome: string }[]
}

/**
 * Prima quello che salva piu' cose dalla scadenza, poi quello per cui manca
 * meno, poi le ricette che hai gia' detto di volere.
 */
export function ordina(
  candidate: Candidata[],
  presenti: Set<number>,
  urgenti: Set<number>,
  quante: number,
): PropostaCucina[] {
  return candidate
    .map(({ ingredienti, ...r }) => {
      const contano = ingredienti.filter((i) => !SEMPRE_IN_CASA.includes(i.nome))
      const nomi = (lista: typeof contano) => [...new Set(lista.map((i) => i.nome))]

      return {
        ...r,
        hai: nomi(contano.filter((i) => presenti.has(i.id))),
        scadono: nomi(contano.filter((i) => urgenti.has(i.id))),
        manca: nomi(contano.filter((i) => !presenti.has(i.id))),
      }
    })
    .filter((r) => r.hai.length > 0 && r.manca.length <= MANCANTI_MASSIMI)
    .sort(
      (a, b) =>
        b.scadono.length - a.scadono.length ||
        a.manca.length - b.manca.length ||
        Number(b.tua) - Number(a.tua) ||
        b.hai.length - a.hai.length ||
        a.id - b.id,
    )
    .slice(0, quante)
}

export async function cosaCucino(
  utenteId: number,
  oggi: string,
  quante = 20,
): Promise<{ scorte: Scorta[]; proposte: PropostaCucina[] }> {
  const buone = (await inCasa(utenteId)).filter(
    (s) => s.alimentoId !== null && urgenzaDi(s.scadenza, s.tipoScadenza, oggi) !== 'scaduto',
  )

  if (buone.length === 0) return { scorte: [], proposte: [] }

  const presenti = new Set(buone.map((s) => s.alimentoId!))
  const urgenti = new Set(
    buone
      .filter((s) => ['presto', 'controlla'].includes(urgenzaDi(s.scadenza, s.tipoScadenza, oggi)))
      .map((s) => s.alimentoId!),
  )

  const suo = await leggiProfilo(utenteId)
  const esclusioni = nonMangia(suo)
  const tempo = tempoPerPasto(suo)

  const righe = await db()
    .select({
      id: ricette.id,
      titolo: ricette.titolo,
      immagineUrl: ricette.immagineUrl,
      minuti: minutiDavvero,
      piatto: numeroPiatto,
      etichetteRicetta: ricette.etichette,
      alimentoId: alimenti.id,
      alimento: alimenti.nome,
      etichette: alimenti.etichette,
      voluta: sceltePiatti.voluta,
    })
    .from(ricette)
    .innerJoin(ricettaIngredienti, eq(ricettaIngredienti.ricettaId, ricette.id))
    .innerJoin(alimenti, eq(alimenti.id, ricettaIngredienti.alimentoId))
    .leftJoin(
      sceltePiatti,
      and(
        eq(sceltePiatti.utenteId, utenteId),
        eq(sceltePiatti.chiave, sql`${PREFISSO_CATALOGO} || ${ricette.id}`),
      ),
    )
    .where(
      and(
        siPropone,
        // Qui il pasto non c'e': vale il piu' lungo dei due.
        entroIlTempo(Math.max(tempo.pranzo!, tempo.cena!)),
        sql`jsonb_array_length(${ricette.posti}) > 0`,
        inArray(ricette.ruolo, ['primo', 'secondo', 'piatto_unico', 'contorno']),
        or(isNull(ricette.creataDa), inArray(ricette.creataDa, await conviventi(utenteId))),
        ...conQuestiStrumenti(suo?.strumenti),
        ...(vuoleDimagrire(suo) ? perIlPeso(suo?.strumenti) : []),
        // Una scartata nel mazzo non torna dalla finestra.
        sql`${sceltePiatti.voluta} is distinct from false`,
        inArray(
          ricette.id,
          db()
            .select({ id: ricettaIngredienti.ricettaId })
            .from(ricettaIngredienti)
            .where(inArray(ricettaIngredienti.alimentoId, [...presenti])),
        ),
      ),
    )

  const per = new Map<number, Candidata>()
  const vietate = new Set<number>()
  const numeri = new Map<number, number>()

  for (const r of righe) {
    const inTutto = { nome: r.alimento, etichette: [...r.etichetteRicetta, ...r.etichette] }

    if (!ammesso(inTutto, esclusioni)) vietate.add(r.id)

    const ricetta = per.get(r.id) ?? {
      id: r.id,
      titolo: r.titolo,
      immagineUrl: r.immagineUrl,
      minuti: r.minuti,
      tua: r.voluta === true,
      ingredienti: [],
    }

    ricetta.ingredienti.push({ id: r.alimentoId, nome: r.alimento })
    per.set(r.id, ricetta)
    numeri.set(r.id, r.piatto)
  }

  const ammesse = [...per.values()].filter((r) => !vietate.has(r.id))

  // Dello stesso piatto si mostra la ricetta per cui hai piu' cose in casa.
  const visti = new Set<number>()
  const proposte = ordina(ammesse, presenti, urgenti, ammesse.length)
    .filter((r) => !visti.has(numeri.get(r.id)!) && visti.add(numeri.get(r.id)!))
    .slice(0, quante)

  return { scorte: buone, proposte }
}
