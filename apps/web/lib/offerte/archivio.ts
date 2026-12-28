import { and, asc, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm'

import { type Supermercato, alimenti, db, offerte, profilo, volantini } from '@prontooo/db'

import { testoDelPdf } from '../lista/importa'

import { SOGLIA_CERTA, agganciaOfferta, eCerta } from './aggancia'
import { type Fonte, eTuo, fontiDa } from './insegne'
import { type Pagina, leggiPagine } from './leggi-pagine'
import { dataDiVolantino, daLettura } from './lettura'
import { leggiVolantino } from './volantino'

export type DatiVolantino = {
  insegna: string
  puntoVendita: string | null
  validoDal: string | null
  validoAl: string | null
  nomeFile: string | null
  fonte?: string | null
  chiave?: string | null
}

/** Dove fai la spesa. Vuoto = non l'hai ancora detto. */
export async function supermercatiDi(utenteId: number): Promise<Supermercato[]> {
  const [riga] = await db()
    .select({ supermercati: profilo.supermercati })
    .from(profilo)
    .where(eq(profilo.utenteId, utenteId))
    .limit(1)

  return riga?.supermercati ?? []
}

/** Le pagine da guardare per tutti: solo i negozi che qualcuno ha scelto. */
export async function fontiDaGuardare(): Promise<Fonte[]> {
  const righe = await db().select({ supermercati: profilo.supermercati }).from(profilo)

  return fontiDa(righe.map((r) => r.supermercati))
}

/**
 * Legge qualche pagina di un volantino e ne aggiunge le offerte.
 *
 * Il volantino arriva a pezzi, tre o quattro pagine per volta, e i pezzi si
 * riconoscono da `fonte` e `chiave`: il primo crea la riga, gli altri ci
 * scrivono dentro. La copertina porta le date, e le date valgono per tutti.
 */
export async function importaPagine(
  pagine: Pagina[],
  meta: DatiVolantino & { fonte: string | null; chiave: string },
) {
  const oggi = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date())
  const vocabolario = await db()
    .select({ id: alimenti.id, nome: alimenti.nome })
    .from(alimenti)
    .orderBy(asc(alimenti.nome))
  const lette = await leggiPagine(
    pagine,
    vocabolario.map((a) => a.nome),
    oggi,
  )

  const [gia] = await db()
    .select()
    .from(volantini)
    .where(
      and(
        eq(volantini.chiave, meta.chiave),
        meta.fonte === null ? isNull(volantini.fonte) : eq(volantini.fonte, meta.fonte),
      ),
    )
    .limit(1)

  const validoDal = gia?.validoDal ?? meta.validoDal ?? dataDiVolantino(lette.validoDal, oggi)
  const validoAl = gia?.validoAl ?? meta.validoAl ?? dataDiVolantino(lette.validoAl, oggi)
  let volantinoId = gia?.id

  if (volantinoId === undefined) {
    const [nuovo] = await db()
      .insert(volantini)
      .values({ ...meta, validoDal, validoAl })
      .returning({ id: volantini.id })

    volantinoId = nuovo!.id
  } else {
    await db()
      .update(volantini)
      .set({ validoDal, validoAl, caricatoIl: new Date() })
      .where(eq(volantini.id, volantinoId))
  }

  // Lo stesso prodotto sta in copertina e poi di nuovo dentro: si tiene una
  // volta sola, anche quando le due pagine arrivano in blocchi diversi.
  const stessa = (nome: string, prezzo: number) => `${nome.toLowerCase()}|${prezzo.toFixed(2)}`
  const viste = new Set(
    gia
      ? (
          await db()
            .select({ nome: offerte.nomeGrezzo, prezzo: offerte.prezzo })
            .from(offerte)
            .where(eq(offerte.volantinoId, gia.id))
        ).map((o) => stessa(o.nome, Number(o.prezzo)))
      : [],
  )

  const perNome = new Map(vocabolario.map((a) => [a.nome.toLowerCase(), a]))
  const daSalvare = lette.offerte.flatMap((letta) => {
    const o = daLettura(letta, perNome)
    const nuova = o !== null && !viste.has(stessa(o.nomeGrezzo, o.prezzo))

    if (nuova) viste.add(stessa(o.nomeGrezzo, o.prezzo))

    return nuova
      ? [
          {
            ...o,
            volantinoId,
            rigaGrezza: [letta.marca, letta.nome, letta.formato].filter(Boolean).join(' '),
            prezzo: o.prezzo.toFixed(2),
            prezzoPieno: o.prezzoPieno?.toFixed(2) ?? null,
            prezzoUnitario: o.prezzoUnitario?.toFixed(2) ?? null,
            confidenza: o.confidenza.toFixed(2),
          },
        ]
      : []
  })

  if (daSalvare.length > 0) await db().insert(offerte).values(daSalvare)

  return {
    volantinoId,
    quante: daSalvare.length,
    certe: daSalvare.filter((o) => Number(o.confidenza) >= SOGLIA_CERTA).length,
  }
}

/**
 * Legge il PDF, aggancia le offerte al vocabolario e salva tutto.
 *
 * Qui si salva subito, al contrario della dieta: un volantino non ha grammi
 * che finiscono nel tuo piatto, e le offerte agganciate male sono gia'
 * segnate "da verificare" - si correggono dopo, guardando l'elenco.
 */
export async function importaVolantino(dati: ArrayBuffer, meta: DatiVolantino) {
  const testo = await testoDelPdf(dati)
  const righe = leggiVolantino(testo)

  if (righe.length === 0) {
    // Il volantino si registra lo stesso, con zero offerte. Due motivi: si
    // vede che l'abbiamo preso e non e' saltato, e il worker non torna a
    // riscaricarlo ogni giro - un PDF da decine di MB ogni dieci minuti.
    const [vuoto] = await db()
      .insert(volantini)
      .values({
        insegna: meta.insegna,
        puntoVendita: meta.puntoVendita,
        validoDal: meta.validoDal,
        validoAl: meta.validoAl,
        nomeFile: meta.nomeFile,
        fonte: meta.fonte,
        chiave: meta.chiave,
      })
      .returning({ id: volantini.id })

    // Serve a capire **perche'**: un volantino tutto immagini da un testo
    // vuoto, uno impaginato male da' testo a pezzi. Sono due problemi diversi
    // e dai log si distinguono.
    console.warn(
      `volantino ${meta.insegna}: nessuna offerta letta.` +
        ` Testo estratto: ${testo.length} caratteri.` +
        ` Assaggio: ${JSON.stringify(testo.replace(/\s+/g, ' ').slice(0, 500))}`,
    )

    return { volantinoId: vuoto?.id ?? null, quante: 0, certe: 0 }
  }

  const vocabolario = await db()
    .select({ id: alimenti.id, nome: alimenti.nome })
    .from(alimenti)
    .orderBy(asc(alimenti.nome))

  const [volantino] = await db()
    .insert(volantini)
    .values({
      insegna: meta.insegna,
      puntoVendita: meta.puntoVendita,
      validoDal: meta.validoDal,
      validoAl: meta.validoAl,
      nomeFile: meta.nomeFile,
      fonte: meta.fonte,
      chiave: meta.chiave,
    })
    .returning({ id: volantini.id })

  if (!volantino) return { volantinoId: null, quante: 0, certe: 0 }

  const daSalvare = righe.map((riga) => {
    const aggancio = agganciaOfferta(riga.nomeGrezzo, vocabolario)

    return {
      volantinoId: volantino.id,
      rigaGrezza: riga.rigaGrezza,
      nomeGrezzo: riga.nomeGrezzo,
      marca: riga.marca,
      formato: riga.formato,
      prezzo: riga.prezzo.toFixed(2),
      prezzoUnitario: riga.prezzoUnitario?.toFixed(2) ?? null,
      unitaPrezzo: riga.unitaPrezzo,
      alimentoId: aggancio?.alimentoId ?? null,
      confidenza: (aggancio?.confidenza ?? 0).toFixed(2),
    }
  })

  // A blocchi: un volantino di sessanta pagine fa centinaia di righe.
  for (let i = 0; i < daSalvare.length; i += 200) {
    await db().insert(offerte).values(daSalvare.slice(i, i + 200))
  }

  return {
    volantinoId: volantino.id,
    quante: daSalvare.length,
    certe: daSalvare.filter((o) => Number(o.confidenza) >= SOGLIA_CERTA).length,
  }
}

/**
 * Un volantino e' valido finche' non scade.
 *
 * Senza data vale dieci giorni da quando l'abbiamo visto pubblicato l'ultima
 * volta: uno nuovo esce ogni settimana, e un prezzo di un mese fa non e' un
 * prezzo.
 */
function ancoraValido() {
  return or(
    sql`${volantini.validoAl} >= (now() at time zone 'Europe/Rome')::date`,
    and(isNull(volantini.validoAl), sql`${volantini.caricatoIl} > now() - interval '10 days'`),
  )
}

/** Gli alimenti in offerta adesso, con certezza, dove fai la spesa tu. */
export async function alimentiInOfferta(utenteId: number): Promise<Set<number>> {
  const [scelti, righe] = await Promise.all([
    supermercatiDi(utenteId),
    db()
      .selectDistinct({
        alimentoId: offerte.alimentoId,
        insegna: volantini.insegna,
        fonte: volantini.fonte,
      })
      .from(offerte)
      .innerJoin(volantini, eq(volantini.id, offerte.volantinoId))
      .where(
        and(
          sql`${offerte.alimentoId} is not null`,
          sql`(${offerte.confermato} or ${offerte.confidenza} >= ${SOGLIA_CERTA})`,
          ancoraValido(),
        ),
      ),
  ])

  return new Set(righe.filter((r) => eTuo(r, scelti)).map((r) => r.alimentoId!))
}

export type OffertaPerAlimento = {
  id: number
  insegna: string
  puntoVendita: string | null
  nomeGrezzo: string
  marca: string | null
  formato: string | null
  prezzo: number
  prezzoPieno: number | null
  prezzoUnitario: number | null
  unitaPrezzo: string | null
  confidenza: number
  certa: boolean
  validoAl: string | null
}

/**
 * Le offerte valide per un elenco di alimenti, la piu' conveniente per prima.
 *
 * Si confronta sul prezzo al kg quando c'e', perche' due formati diversi non
 * si confrontano sul prezzo pieno. Quando manca, si confronta sul prezzo e si
 * accetta che sia un confronto zoppo.
 */
export async function offertePerAlimenti(
  utenteId: number,
  ids: number[],
): Promise<Map<number, OffertaPerAlimento[]>> {
  const unici = [...new Set(ids)]

  if (unici.length === 0) return new Map()

  const scelti = await supermercatiDi(utenteId)

  const righe = await db()
    .select({
      id: offerte.id,
      alimentoId: offerte.alimentoId,
      nomeGrezzo: offerte.nomeGrezzo,
      marca: offerte.marca,
      formato: offerte.formato,
      prezzo: offerte.prezzo,
      prezzoPieno: offerte.prezzoPieno,
      prezzoUnitario: offerte.prezzoUnitario,
      unitaPrezzo: offerte.unitaPrezzo,
      confidenza: offerte.confidenza,
      confermato: offerte.confermato,
      insegna: volantini.insegna,
      puntoVendita: volantini.puntoVendita,
      fonte: volantini.fonte,
      validoAl: volantini.validoAl,
    })
    .from(offerte)
    .innerJoin(volantini, eq(volantini.id, offerte.volantinoId))
    .where(and(inArray(offerte.alimentoId, unici), ancoraValido()))

  const per = new Map<number, OffertaPerAlimento[]>()

  for (const r of righe) {
    if (r.alimentoId === null || !eTuo(r, scelti)) continue

    const voce: OffertaPerAlimento = {
      id: r.id,
      insegna: r.insegna,
      puntoVendita: r.puntoVendita,
      nomeGrezzo: r.nomeGrezzo,
      marca: r.marca,
      formato: r.formato,
      prezzo: Number(r.prezzo),
      prezzoPieno: r.prezzoPieno === null ? null : Number(r.prezzoPieno),
      prezzoUnitario: r.prezzoUnitario === null ? null : Number(r.prezzoUnitario),
      unitaPrezzo: r.unitaPrezzo,
      confidenza: Number(r.confidenza),
      certa: eCerta(Number(r.confidenza), r.confermato),
      validoAl: r.validoAl,
    }

    per.set(r.alimentoId, [...(per.get(r.alimentoId) ?? []), voce])
  }

  for (const [id, voci] of per) {
    per.set(
      id,
      voci.sort((a, b) => {
        // Le certe prima: un'offerta da verificare non deve vincere il
        // confronto solo perche' costa meno di una che sappiamo giusta.
        if (a.certa !== b.certa) return a.certa ? -1 : 1

        return (a.prezzoUnitario ?? a.prezzo * 100) - (b.prezzoUnitario ?? b.prezzo * 100)
      }),
    )
  }

  return per
}

/** I volantini dei tuoi supermercati, dal piu' recente. */
export async function volantiniCaricati(utenteId: number) {
  const [scelti, righe] = await Promise.all([
    supermercatiDi(utenteId),
    db()
      .select({
        id: volantini.id,
        insegna: volantini.insegna,
        puntoVendita: volantini.puntoVendita,
        fonte: volantini.fonte,
        validoDal: volantini.validoDal,
        validoAl: volantini.validoAl,
        caricatoIl: volantini.caricatoIl,
        blocchi: volantini.blocchi,
        blocchiLetti: volantini.blocchiLetti,
        problema: volantini.problema,
        valido: sql<boolean>`${ancoraValido()}`,
        quante: sql<number>`count(${offerte.id})::int`,
        agganciate: sql<number>`count(${offerte.alimentoId})::int`,
      })
      .from(volantini)
      .leftJoin(offerte, eq(offerte.volantinoId, volantini.id))
      .groupBy(volantini.id)
      .orderBy(desc(volantini.caricatoIl)),
  ])

  return righe.filter((r) => eTuo(r, scelti))
}

/** Le offerte da verificare: agganciate ma sotto soglia, o non agganciate. */
export async function daVerificare(utenteId: number, limite = 40) {
  const scelti = await supermercatiDi(utenteId)
  const righe = await db()
    .select({
      id: offerte.id,
      nomeGrezzo: offerte.nomeGrezzo,
      formato: offerte.formato,
      prezzo: offerte.prezzo,
      confidenza: offerte.confidenza,
      alimentoId: offerte.alimentoId,
      alimentoNome: alimenti.nome,
      insegna: volantini.insegna,
      fonte: volantini.fonte,
    })
    .from(offerte)
    .innerJoin(volantini, eq(volantini.id, offerte.volantinoId))
    .leftJoin(alimenti, eq(alimenti.id, offerte.alimentoId))
    .where(
      and(
        eq(offerte.confermato, false),
        sql`${offerte.confidenza} < ${SOGLIA_CERTA}`,
        sql`${offerte.alimentoId} is not null`,
        ancoraValido(),
      ),
    )
    .orderBy(desc(offerte.confidenza), asc(offerte.id))

  return righe.filter((r) => eTuo(r, scelti)).slice(0, limite)
}
