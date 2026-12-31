import { config } from 'dotenv'
import { and, asc, eq, inArray, isNotNull, isNull, notInArray, sql } from 'drizzle-orm'

import { etichetteRicetta } from './alimenti/allergeni'
import { NUTRIENTI } from './alimenti/nutrienti'
import { eOccasionale } from './alimenti/occasionali'
import { mesiDi } from './alimenti/stagioni'
import { VOCABOLARIO } from './alimenti/vocabolario'
import { db } from './client'
import { ricalcolaCarte, riepilogoCarte } from './ricette/carte'
import { COTTURE, cottureDi } from './ricette/cotture'
import { stampaInventario } from './ricette/inventario'
import { FONTE_NOSTRA, NOSTRE, PREFISSO_NOSTRE, minimiDi } from './ricette/nostre'
import {
  alimenti,
  allergeni,
  dispensa,
  giornate,
  liste,
  type NuovoAllergene,
  pesi,
  profilo,
  ricettaIngredienti,
  ricette,
  spesaSpuntati,
  utenti,
} from './schema'

config({ path: ['../../.env', '.env'], quiet: true })

/**
 * Elenco chiuso degli allergeni. Idempotente: gira a ogni deploy e non duplica.
 * I codici sono la chiave stabile usata dal resto dell'app, i nomi sono per la UI.
 */
const elenco: NuovoAllergene[] = [
  { codice: 'glutine', nome: 'Glutine', note: 'Occhio a salsa di soia, dado, seitan, molti insaccati' },
  { codice: 'lattosio', nome: 'Lattosio', note: 'Presente in pesto pronto, besciamella, molti salumi cotti' },
  { codice: 'uova', nome: 'Uova', note: 'Maionese, pasta all uovo, molti dolci' },
  { codice: 'frutta_a_guscio', nome: 'Frutta a guscio', note: 'Pesto, pralinati, pesti di pistacchio' },
  { codice: 'arachidi', nome: 'Arachidi', note: 'Distinte dalla frutta a guscio: sono legumi' },
  { codice: 'pesce', nome: 'Pesce', note: 'Colatura, salsa worcestershire, molti brodi pronti' },
  { codice: 'crostacei', nome: 'Crostacei' },
  { codice: 'molluschi', nome: 'Molluschi' },
  { codice: 'soia', nome: 'Soia', note: 'Lecitina di soia in moltissimi prodotti confezionati' },
  { codice: 'sedano', nome: 'Sedano', note: 'Base di quasi tutti i soffritti e dei dadi' },
  { codice: 'senape', nome: 'Senape' },
  { codice: 'sesamo', nome: 'Sesamo', note: 'Tahina, hummus, pane ai semi' },
  { codice: 'solfiti', nome: 'Solfiti', note: 'Vino, aceto, frutta secca' },
  { codice: 'lupini', nome: 'Lupini' },
]

/**
 * pgvector serve dalla Fase 5 per il matching offerta -> ingrediente. Meglio
 * scoprire adesso, nei log di deploy, se l'immagine Postgres non ce l'ha.
 */
async function verificaPgvector() {
  const righe = await db().execute(
    sql`select installed_version from pg_available_extensions where name = 'vector'`,
  )

  console.log(
    righe.length > 0
      ? 'pgvector: disponibile sull istanza'
      : 'pgvector: NON disponibile su questa immagine Postgres, la Fase 5 non potra funzionare',
  )
}

/**
 * Il vocabolario degli alimenti. Idempotente e aggiornante: il nome e' la
 * chiave, cosi' correggere un peso o un'etichetta nel file e ridistribuire
 * basta a sistemare il database.
 */
async function seedAlimenti() {
  const senzaNutrienti: string[] = []

  const righe = VOCABOLARIO.map((v) => {
    const n = NUTRIENTI.get(v.nome)

    if (!n) senzaNutrienti.push(v.nome)

    return {
      nome: v.nome,
      gruppo: v.gruppo,
      ruoli: v.ruoli as string[],
      fasce: v.fasce as string[],
      quantita: v.quantita,
      unita: v.unita,
      etichette: (v.etichette ?? []) as string[],
      kcal: n ? String(n.kcal) : null,
      proteine: n ? String(n.proteine) : null,
      carboidrati: n ? String(n.carboidrati) : null,
      grassi: n ? String(n.grassi) : null,
      fibre: n ? String(n.fibre) : null,
      reparto: n?.reparto ?? null,
      mesiStagione: mesiDi(v.nome),
      occasionale: eOccasionale(v.nome),
      // Una voce scritta a mano non e' piu' una stima, anche se era nata cosi'.
      stimato: false,
    }
  })

  // Rete di sicurezza: un nome ripetuto farebbe fallire l'insert - Postgres
  // rifiuta un ON CONFLICT che tocca la stessa riga due volte - e con esso il
  // pre-deploy. C'e' un test che lo impedisce a monte; qui si tiene la prima
  // e si urla, perche' un doppione non deve mai far cadere un rilascio.
  const per = new Map(righe.map((r) => [r.nome, r]))
  const ripetuti = righe.length - per.size

  if (ripetuti > 0) {
    console.warn(
      `alimenti: ${ripetuti} nomi ripetuti nel vocabolario, tengo la prima occorrenza.` +
        ' Vanno tolti: vedi vocabolario.test.ts',
    )
  }

  await db()
    .insert(alimenti)
    .values([...per.values()])
    .onConflictDoUpdate({
      target: alimenti.nome,
      set: {
        gruppo: sql`excluded.gruppo`,
        ruoli: sql`excluded.ruoli`,
        fasce: sql`excluded.fasce`,
        quantita: sql`excluded.quantita`,
        unita: sql`excluded.unita`,
        etichette: sql`excluded.etichette`,
        kcal: sql`excluded.kcal`,
        proteine: sql`excluded.proteine`,
        carboidrati: sql`excluded.carboidrati`,
        grassi: sql`excluded.grassi`,
        fibre: sql`excluded.fibre`,
        reparto: sql`excluded.reparto`,
        mesiStagione: sql`excluded.mesi_stagione`,
        occasionale: sql`excluded.occasionale`,
        stimato: sql`excluded.stimato`,
      },
    })

  // Una bevanda stimata non regge nessun posto del piatto: le prime erano
  // entrate come latticini.
  await db()
    .update(alimenti)
    .set({ ruoli: [] })
    .where(and(eq(alimenti.stimato, true), eq(alimenti.gruppo, 'bevanda')))

  console.log(
    senzaNutrienti.length === 0
      ? `alimenti: ${per.size} voci allineate, tutte con i valori nutrizionali`
      : `alimenti: ${per.size} voci allineate, ${senzaNutrienti.length} SENZA valori nutrizionali: ${senzaNutrienti.join(', ')}`,
  )
}


/**
 * Le ricette scritte da noi, allineate al file.
 *
 * L'indirizzo finto e' la chiave: chi ne ha tenuta una nel mazzo la ritrova
 * con lo stesso id anche dopo che l'abbiamo corretta. Una tolta dal file non
 * si cancella - puo' stare nel mazzo o nella giornata di qualcuno - ma esce
 * dalle proposte.
 */
async function seedNostre() {
  const voci = await db().select().from(alimenti)
  const perNome = new Map(voci.map((v) => [v.nome, v]))
  const adesso = new Date()
  const righe = NOSTRE.map((r) => {
    const ingredienti = r.ingredienti.map((i) => ({ alimento: perNome.get(i.nome)!, grammi: i.grammi }))

    if (ingredienti.some((i) => !i.alimento)) throw new Error(`ricetta ${r.id}: un alimento non esiste`)

    const somma = (campo: 'kcal' | 'proteine' | 'carboidrati' | 'grassi') =>
      String(
        Math.round(
          ingredienti.reduce((t, i) => t + (Number(i.alimento[campo] ?? 0) * i.grammi) / 100, 0) * 10,
        ) / 10,
      )

    return {
      titolo: r.titolo,
      fonteUrl: PREFISSO_NOSTRE + r.id,
      fonteNome: FONTE_NOSTRA,
      minutiTotali: r.minuti,
      porzioni: 1,
      ruolo: r.ruolo as string,
      // La pizza la mette solo la sera scelta nel profilo: nessun altro la pesca.
      fasce: r.ruolo === 'pizza' ? [] : ['pranzo', 'cena'],
      passaggi: r.passaggi,
      posti: minimiDi(ingredienti),
      etichette: etichetteRicetta(ingredienti.map((i) => i.alimento.etichette), r.libere),
      kcal: somma('kcal'),
      proteine: somma('proteine'),
      carboidrati: somma('carboidrati'),
      grassi: somma('grassi'),
      normalizzataIl: adesso,
    }
  })

  const salvate = await db()
    .insert(ricette)
    .values(righe)
    .onConflictDoUpdate({
      target: ricette.fonteUrl,
      set: {
        titolo: sql`excluded.titolo`,
        minutiTotali: sql`excluded.minuti_totali`,
        porzioni: sql`excluded.porzioni`,
        ruolo: sql`excluded.ruolo`,
        fasce: sql`excluded.fasce`,
        passaggi: sql`excluded.passaggi`,
        posti: sql`excluded.posti`,
        etichette: sql`excluded.etichette`,
        kcal: sql`excluded.kcal`,
        proteine: sql`excluded.proteine`,
        carboidrati: sql`excluded.carboidrati`,
        grassi: sql`excluded.grassi`,
        normalizzataIl: sql`excluded.normalizzata_il`,
      },
    })
    .returning({ id: ricette.id, fonteUrl: ricette.fonteUrl })
  const idDi = new Map(salvate.map((r) => [r.fonteUrl, r.id]))
  const ids = salvate.map((r) => r.id)
  const vecchie = new Map<number, string>()

  for (const i of await db()
    .select({
      id: ricettaIngredienti.ricettaId,
      riga: ricettaIngredienti.rigaGrezza,
      alimento: ricettaIngredienti.alimentoId,
      grammi: ricettaIngredienti.grammi,
    })
    .from(ricettaIngredienti)
    .where(inArray(ricettaIngredienti.ricettaId, ids))
    .orderBy(asc(ricettaIngredienti.posizione))) {
    vecchie.set(i.id, `${vecchie.get(i.id) ?? ''}${i.riga}|${i.alimento}|${Number(i.grammi ?? 0)};`)
  }

  const daScrivere = NOSTRE.flatMap((r) => {
    const id = idDi.get(PREFISSO_NOSTRE + r.id)!
    const nuove = [
      ...r.ingredienti.map((i) => ({
        rigaGrezza: `${i.grammi} g di ${i.nome.toLowerCase()}`,
        alimentoId: perNome.get(i.nome)!.id as number | null,
        grammi: String(i.grammi) as string | null,
      })),
      ...r.libere.map((l) => ({
        rigaGrezza: l[0]!.toUpperCase() + l.slice(1),
        alimentoId: null,
        grammi: null,
      })),
    ].map((x, posizione) => ({ ...x, ricettaId: id, posizione }))
    const firma = nuove.map((x) => `${x.rigaGrezza}|${x.alimentoId}|${Number(x.grammi ?? 0)};`).join('')

    return firma === vecchie.get(id) ? [] : [{ id, nuove }]
  })

  if (daScrivere.length > 0) {
    await db().transaction(async (tx) => {
      await tx.delete(ricettaIngredienti).where(
        inArray(
          ricettaIngredienti.ricettaId,
          daScrivere.map((r) => r.id),
        ),
      )
      await tx.insert(ricettaIngredienti).values(daScrivere.flatMap((r) => r.nuove))
    })
  }

  const tolte = await db()
    .update(ricette)
    .set({ posti: [] })
    .where(and(sql`${ricette.fonteUrl} like ${`${PREFISSO_NOSTRE}%`}`, notInArray(ricette.id, ids)))
    .returning({ id: ricette.id })

  console.log(`ricette nostre: ${NOSTRE.length}, ${daScrivere.length} aggiornate, ${tolte.length} ritirate`)
}

/**
 * Come si cuoce ogni ricetta del catalogo.
 *
 * Si rifa' tutto a ogni deploy, perche' la tabella delle parole si corregge
 * nel tempo, ma si scrivono solo le righe che cambiano.
 */
async function seedCotture() {
  const [tutte, righe] = await Promise.all([
    db()
      .select({
        id: ricette.id,
        titolo: ricette.titolo,
        passaggi: ricette.passaggi,
        cotture: ricette.cotture,
      })
      .from(ricette),
    db()
      .select({ id: ricettaIngredienti.ricettaId, riga: ricettaIngredienti.rigaGrezza })
      .from(ricettaIngredienti)
      .where(sql`${ricettaIngredienti.rigaGrezza} ~* 'fri[gt]'`),
  ])

  const per = new Map<number, string[]>()

  for (const r of righe) per.set(r.id, [...(per.get(r.id) ?? []), r.riga])

  const conto = new Map<string, number>()
  const fritte: string[] = []
  const cambiate: { id: number; cotture: string[] }[] = []

  for (const r of tutte) {
    const cotture = cottureDi(r.titolo, r.passaggi, per.get(r.id))

    for (const c of cotture) conto.set(c, (conto.get(c) ?? 0) + 1)
    if (cotture.includes('fritto')) fritte.push(r.titolo)
    if (r.cotture === null || r.cotture.join() !== cotture.join()) cambiate.push({ id: r.id, cotture })
  }

  for (let i = 0; i < cambiate.length; i += 500) {
    const blocco = JSON.stringify(cambiate.slice(i, i + 500))

    await db().execute(sql`
      update ricette set cotture = nuove.cotture
      from jsonb_to_recordset(${blocco}::jsonb) as nuove(id int, cotture jsonb)
      where ricette.id = nuove.id`)
  }

  console.log(
    `cotture: ${tutte.length} ricette, ${cambiate.length} aggiornate. ` +
      COTTURE.map((c) => `${c} ${conto.get(c) ?? 0}`).join(', '),
  )
  // Un assaggio a passo largo: a occhio si vede subito se la tabella sbaglia.
  if (cambiate.length > 0 && fritte.length > 0) {
    const passo = Math.max(1, Math.floor(fritte.length / 40))

    console.log(`cotture fritte, per esempio: ${fritte.filter((_, i) => i % passo === 0).slice(0, 40).join(' | ')}`)
  }
}

/**
 * Gli allergeni di ogni ricetta, risommati.
 *
 * Stanno scritti sulla riga della ricetta, e si scrivevano solo alla lettura:
 * un'etichetta nuova - i crostacei, la soia - non sarebbe mai arrivata sulle
 * ricette gia' lette, e chi la esclude se le sarebbe ritrovate nel piatto.
 */
async function seedEtichetteRicette() {
  const [tutte, righe] = await Promise.all([
    db()
      .select({ id: ricette.id, etichette: ricette.etichette })
      .from(ricette)
      .where(isNotNull(ricette.normalizzataIl)),
    db()
      .select({
        id: ricettaIngredienti.ricettaId,
        riga: ricettaIngredienti.rigaGrezza,
        etichette: alimenti.etichette,
      })
      .from(ricettaIngredienti)
      .leftJoin(alimenti, eq(alimenti.id, ricettaIngredienti.alimentoId)),
  ])

  const per = new Map<number, { alimenti: string[][]; libere: string[] }>()

  for (const r of righe) {
    const sua = per.get(r.id) ?? { alimenti: [], libere: [] }

    if (r.etichette === null) sua.libere.push(r.riga)
    else sua.alimenti.push(r.etichette)

    per.set(r.id, sua)
  }

  const conto = new Map<string, number>()
  const cambiate: { id: number; etichette: string[] }[] = []

  for (const r of tutte) {
    const sua = per.get(r.id)
    const etichette = etichetteRicetta(sua?.alimenti ?? [], sua?.libere ?? [])

    for (const e of etichette) conto.set(e, (conto.get(e) ?? 0) + 1)
    if ([...r.etichette].sort().join() !== etichette.join()) cambiate.push({ id: r.id, etichette })
  }

  for (let i = 0; i < cambiate.length; i += 500) {
    const blocco = JSON.stringify(cambiate.slice(i, i + 500))

    await db().execute(sql`
      update ricette set etichette = nuove.etichette
      from jsonb_to_recordset(${blocco}::jsonb) as nuove(id int, etichette jsonb)
      where ricette.id = nuove.id`)
  }

  console.log(
    `etichette: ${tutte.length} ricette lette, ${cambiate.length} aggiornate. ` +
      [...conto.entries()].sort((a, b) => b[1] - a[1]).map(([e, n]) => `${e} ${n}`).join(', '),
  )
}

/**
 * Adotta le righe rimaste senza proprietario.
 *
 * Prima del login c'era un utente solo e le sue righe non avevano
 * `utente_id`. Qui si assegnano al primo utente registrato. Se non c'e'
 * ancora nessuno non si fa niente: appena qualcuno si iscrive, il deploy
 * successivo le adotta. Se le righe orfane non ci sono - il caso normale
 * dopo la prima volta - questa funzione costa cinque conteggi e basta.
 */
async function adottaOrfane() {
  const connessione = db()

  const [primo] = await connessione
    .select({ id: utenti.id })
    .from(utenti)
    .orderBy(asc(utenti.id))
    .limit(1)

  if (!primo) return

  const tabelle = [
    ['liste', liste],
    ['giornate', giornate],
    ['dispensa', dispensa],
    ['spesa_spuntati', spesaSpuntati],
    ['pesi', pesi],
    ['profilo', profilo],
  ] as const

  let adottate = 0

  for (const [nome, tabella] of tabelle) {
    const righe = await connessione
      .update(tabella)
      .set({ utenteId: primo.id })
      .where(isNull(tabella.utenteId))
      .returning({ id: tabella.id })

    if (righe.length > 0) {
      console.log(`${nome}: ${righe.length} righe senza proprietario assegnate all utente ${primo.id}`)
      adottate += righe.length
    }
  }

  if (adottate === 0) return

  console.log(`adozione: ${adottate} righe in tutto`)
}

async function seed() {
  const inseriti = await db()
    .insert(allergeni)
    .values(elenco)
    .onConflictDoNothing({ target: allergeni.codice })
    .returning({ codice: allergeni.codice })

  await verificaPgvector()
  await seedAlimenti()
  await adottaOrfane()
  await seedNostre()
  await seedCotture()
  await seedEtichetteRicette()
  console.log(`carte: ${await ricalcolaCarte()} aggiornate`)
  for (const riga of await riepilogoCarte()) console.log(riga)
  // Serve una volta, per il controllo a mano dei doppioni. Non deve fermare un rilascio.
  await stampaInventario().catch((errore) => console.error('inventario fallito:', errore))

  console.log(
    inseriti.length === 0
      ? `allergeni: gia presenti tutti e ${elenco.length}`
      : `allergeni: inseriti ${inseriti.length} su ${elenco.length}`,
  )
}

seed()
  .then(() => process.exit(0))
  .catch((errore) => {
    console.error('seed allergeni fallito:', errore)
    process.exit(1)
  })
