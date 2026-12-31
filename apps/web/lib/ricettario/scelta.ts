import { and, asc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm'

import { alimenti, db, ricettaIngredienti, ricette } from '@prontooo/db'
import { eNostra } from '@prontooo/db/nostre'

import type { Componente } from '../giornata/modello'
import { numeroDiRicetta } from '../giornata/daRicetta'
import { PREFISSO_COMBO, combinazioneDa } from '../mazzo/combinazioni'
import { leggiProfilo } from '../profilo/leggi'
import { eFascia } from '../ricette/fasce'
import { entroIlTempo, minutiDavvero, siPropone, tempoPerPasto, unaPerPiatto } from '../ricette/proponibili'

import { LIBRO } from './libro'
import {
  type Abbinamento,
  type ComponenteAbbinabile,
  type RicettaComponibile,
  abbina,
  occorrente,
  passiDi,
  scrivi,
} from './modello'

type DatiAlimento = { gruppo: string; etichette: string[] }

/** Gruppo ed etichette degli alimenti citati, in una sola lettura. */
async function leggiAlimenti(ids: number[]): Promise<Map<number, DatiAlimento>> {
  const unici = [...new Set(ids)]

  if (unici.length === 0) return new Map()

  const righe = await db()
    .select({ id: alimenti.id, gruppo: alimenti.gruppo, etichette: alimenti.etichette })
    .from(alimenti)
    .where(inArray(alimenti.id, unici))

  return new Map(righe.map((r) => [r.id, { gruppo: r.gruppo, etichette: r.etichette }]))
}

function unisci(componenti: Componente[], dati: Map<number, DatiAlimento>): ComponenteAbbinabile[] {
  return componenti.map((c) => {
    const alimento = c.alimentoId === null ? null : (dati.get(c.alimentoId) ?? null)

    return { ...c, gruppo: alimento?.gruppo ?? null, etichette: alimento?.etichette ?? [] }
  })
}

/** Aggiunge ai componenti il gruppo e le etichette, che stanno sull'alimento. */
export async function arricchisci(componenti: Componente[]): Promise<ComponenteAbbinabile[]> {
  const ids = componenti.map((c) => c.alimentoId).filter((i): i is number => i !== null)

  return unisci(componenti, await leggiAlimenti(ids))
}

/** Il pasto e' gia' una ricetta precisa: del catalogo, o una combinazione. */
export function eStessa(id: string | null | undefined): id is string {
  return id != null && (id.startsWith(DAL_CATALOGO) || id.startsWith(PREFISSO_COMBO))
}

/** Le ricette del catalogo che sono diventate componibili, senza i passi. */
export const DAL_CATALOGO = 'catalogo-'

/**
 * Le ricette del catalogo che la normalizzazione ha convertito.
 *
 * Solo quelle con dei posti: una ricetta con `posti` vuoto o non e' ancora
 * stata letta, o l'abbiamo letta e c'era dentro una riga che non abbiamo
 * capito. In tutti e due i casi non entra nel piano - resta sfogliabile su
 * `/ricette`, che e' quello per cui il catalogo e' nato.
 *
 * I passi non si leggono qui. Sono il campo piu' pesante della riga e servono
 * a **una** ricetta - quella scelta - non a tutte le candidate: caricarli per
 * duecento ricette a ogni apertura della pagina di oggi sarebbe mezzo mega
 * per niente.
 */
export async function catalogoComponibile(utenteId: number): Promise<RicettaComponibile[]> {
  const tempo = tempoPerPasto(await leggiProfilo(utenteId))
  // Dove non ci sta nel tempo che hai, quella ricetta non c'e'.
  const ciSta = (fascia: string, minuti: number | null) =>
    tempo[fascia] === undefined || (minuti !== null && minuti > 0 && minuti <= tempo[fascia])
  const righe = await db()
    .select({
      id: ricette.id,
      titolo: ricette.titolo,
      fasce: ricette.fasce,
      minuti: minutiDavvero,
      posti: ricette.posti,
      immagineUrl: ricette.immagineUrl,
      fonteNome: ricette.fonteNome,
      fonteUrl: ricette.fonteUrl,
    })
    .from(ricette)
    .where(
      unaPerPiatto(
        siPropone,
        isNotNull(ricette.normalizzataIl),
        isNull(ricette.creataDa),
        sql`jsonb_array_length(${ricette.posti}) > 0`,
        entroIlTempo(Math.max(...Object.values(tempo))),
      ),
    )

  return righe.map((r) => ({
    // Il prefisso tiene separati i due mondi: `giornata_pasti.ricetta_libro`
    // salva questa stringa, e senza prefisso l'id 12 del catalogo e l'id 12
    // del libro sarebbero la stessa cosa.
    id: `${DAL_CATALOGO}${r.id}`,
    titolo: r.titolo,
    fasce: r.fasce.filter(eFascia).filter((f) => ciSta(f, r.minuti)),
    minuti: r.minuti ?? 0,
    posti: r.posti,
    passi: [],
    immagineUrl: r.immagineUrl,
    fonte: eNostra(r.fonteUrl) ? null : { nome: r.fonteNome, url: r.fonteUrl },
  }))
}

/**
 * Le righe di una ricetta del catalogo che non si pesano.
 *
 * Sono quelle che la normalizzazione ha segnato come libere: sale, aglio,
 * erbe. Non hanno un alimento collegato, e si mostrano com'erano scritte -
 * "Sale q.b." e' gia' la frase giusta, riscriverla non la migliora.
 */
async function liberiDalCatalogo(ricettaId: number): Promise<string[]> {
  const righe = await db()
    .select({ riga: ricettaIngredienti.rigaGrezza })
    .from(ricettaIngredienti)
    .where(and(eq(ricettaIngredienti.ricettaId, ricettaId), isNull(ricettaIngredienti.alimentoId)))
    .orderBy(asc(ricettaIngredienti.posizione))

  return righe.map((r) => r.riga)
}

/** I passi di una ricetta del catalogo: si leggono solo per quella scelta. */
async function passiDalCatalogo(id: string): Promise<string[]> {
  const numero = numeroDiRicetta(id)

  if (numero === null) return []

  const [riga] = await db()
    .select({ passaggi: ricette.passaggi })
    .from(ricette)
    .where(inArray(ricette.id, [numero]))
    .limit(1)

  return riga?.passaggi ?? []
}

/**
 * Le ricette che si possono fare con questo pasto, in ordine.
 *
 * Prima quelle che calzano, poi le vicine, poi quelle a cui manca un pezzo.
 * A parita' di livello vince chi usa piu' componenti e ne lascia meno fuori.
 *
 * `catalogo` sono le ricette raccolte dai siti che la normalizzazione ha
 * convertito in ricette a posti: arrivano da fuori ma qui dentro valgono
 * quanto quelle scritte a mano, perche' ormai parlano la stessa lingua.
 */
export function proposte(
  fascia: string,
  componenti: ComponenteAbbinabile[],
  catalogo: RicettaComponibile[] = [],
): Abbinamento[] {
  if (!eFascia(fascia)) return []

  const ordine = { calza: 0, vicina: 1, adattabile: 2 }

  return [...LIBRO, ...catalogo]
    .filter((r) => r.fasce.includes(fascia))
    .map((r) => abbina(r, componenti))
    .filter((a): a is Abbinamento => a !== null)
    .sort(
      (a, b) =>
        ordine[a.livello] - ordine[b.livello] ||
        b.punteggio - a.punteggio ||
        concretezza(b.ricetta) - concretezza(a.ricetta),
    )
}

/**
 * Quanto una ricetta e' una ricetta vera, e non un'impalcatura.
 *
 * Serve solo a decidere i pari merito, e li decide quasi tutti: il libro
 * scritto a mano e' fatto sugli stessi posti del compositore, quindi calza
 * sempre e calza uguale a una ricetta del catalogo che calza. Con
 * l'ordinamento stabile vinceva sempre lui, perche' nell'elenco viene prima -
 * e il risultato era mille ricette raccolte e nella schermata di oggi
 * "Pasta e legumi".
 *
 * Il libro di casa e' il **pavimento**, non il soffitto: esiste perche' senza
 * chiave e senza catalogo la giornata deve comunque proporre qualcosa. Quando
 * una ricetta vera calza uguale, la ricetta vera e' meglio - ha la foto, il
 * procedimento di qualcuno che l'ha cucinata, e una fonte da citare.
 *
 * Non compra pero' un posto migliore: prima viene quanto calza, poi il
 * punteggio, e solo in fondo questo. Una ricetta con la foto che lascia fuori
 * un componente resta dietro a una di casa che non ne lascia fuori nessuno.
 */
function concretezza(ricetta: RicettaComponibile): number {
  return (ricetta.immagineUrl ? 2 : 0) + (ricetta.fonte ? 1 : 0)
}

/** Da un abbinamento, la ricetta scritta coi grammi del pasto. */
function vestila(scelto: Abbinamento, elenco: Abbinamento[]) {
  return {
    id: scelto.ricetta.id,
    titolo: scelto.ricetta.titolo,
    minuti: scelto.ricetta.minuti,
    livello: scelto.livello,
    // Vero quando il pasto **e'** questa ricetta, e non un vestito sui componenti.
    stessa: false,
    nota: scelto.ricetta.nota ?? null,
    occorrente: occorrente(scelto),
    // Sale, aglio, prezzemolo: si scrivono e non si pesano, ma senza di loro
    // la lista della ricetta e' incompleta e chi cucina se ne accorge.
    liberi: scelto.ricetta.liberi ?? [],
    passi: passiDi(scelto),
    mancanti: scelto.mancanti.map((p) => p.gruppi[0] ?? p.ruolo),
    avanzati: scelto.avanzati.map((c) => c.nome),
    immagineUrl: scelto.ricetta.immagineUrl ?? null,
    fonte: scelto.ricetta.fonte ?? null,
    // Qui invece si cambia solo se un'altra che calzi c'e' davvero: il libro
    // di casa sono quaranta voci, e su certi pasti ne regge una sola.
    cambiabile: elenco.length > 1,
    alternative: elenco
      .filter((a) => a.ricetta.id !== scelto.ricetta.id)
      .slice(0, 6)
      .map((a) => ({
        id: a.ricetta.id,
        titolo: a.ricetta.titolo,
        livello: a.livello,
        immagineUrl: a.ricetta.immagineUrl ?? null,
      })),
  }
}

export type RicettaDelPasto = ReturnType<typeof vestila>

/**
 * I passi di una ricetta del catalogo arrivano solo adesso, per quella scelta.
 *
 * `catalogoComponibile` li lascia vuoti apposta: qui si legge la riga giusta
 * e basta. Se la ricetta viene dal libro scritto a mano non c'e' niente da
 * leggere, i passi li ha gia'.
 */
async function conIPassi(vestita: RicettaDelPasto | null): Promise<RicettaDelPasto | null> {
  if (!vestita || !vestita.id.startsWith(DAL_CATALOGO)) return vestita

  return { ...vestita, passi: await passiDalCatalogo(vestita.id) }
}

/**
 * La ricetta **e'** il pasto: si mostra e basta, non si riabbina.
 *
 * Quando la giornata nasce da una ricetta del catalogo, i componenti del pasto
 * sono gia' i suoi ingredienti, scalati. Farli ripassare da `abbina` sarebbe
 * assurdo due volte: e' la stessa ricetta che cerca se stessa, e con piu' di
 * quattro ingredienti si scarterebbe da sola - il limite dei posti esiste per
 * i piatti da comporre, non per una ricetta che arriva gia' fatta.
 */
export async function laRicettaStessa(
  id: string,
  componenti: ComponenteAbbinabile[],
): Promise<RicettaDelPasto | null> {
  const combo = combinazioneDa(id)

  // Yogurt, banana e gocce di cioccolato non hanno un procedimento, e
  // scriverne uno per riempire la pagina sarebbe prendere in giro.
  if (combo) {
    return {
      id,
      titolo: combo.titolo,
      minuti: combo.minuti,
      livello: 'calza',
      stessa: true,
      nota: null,
      occorrente: componenti.map(scrivi),
      liberi: [],
      passi: [],
      mancanti: [],
      avanzati: [],
      immagineUrl: null,
      fonte: null,
      cambiabile: true,
      alternative: [],
    }
  }

  const numero = numeroDiRicetta(id)

  if (numero === null) return null

  const [righe, liberi] = await Promise.all([
    db()
      .select({
        titolo: ricette.titolo,
        minuti: minutiDavvero,
        passaggi: ricette.passaggi,
        immagineUrl: ricette.immagineUrl,
        fonteNome: ricette.fonteNome,
        fonteUrl: ricette.fonteUrl,
      })
      .from(ricette)
      .where(inArray(ricette.id, [numero]))
      .limit(1),
    liberiDalCatalogo(numero),
  ])

  const riga = righe[0]

  if (!riga) return null

  return {
    id,
    titolo: riga.titolo,
    minuti: riga.minuti ?? 0,
    // Non e' un adattamento riuscito bene: e' la ricetta, coi suoi
    // ingredienti. Non c'e' niente che manchi e niente che avanzi.
    livello: 'calza',
    stessa: true,
    nota: null,
    occorrente: componenti.map(scrivi),
    liberi,
    passi: riga.passaggi,
    mancanti: [],
    avanzati: [],
    immagineUrl: riga.immagineUrl,
    // Una ricetta scritta in casa non ha un sito da citare.
    fonte: riga.fonteUrl.startsWith('http') ? { nome: riga.fonteNome, url: riga.fonteUrl } : null,
    // Un pasto che **e'** una ricetta del catalogo si cambia sempre: dietro
    // ci sono millesettecento piatti, e "altra ricetta" ne pesca un altro e
    // lo scala sulle stesse kcal. Non serve un elenco di candidate.
    cambiabile: true,
    alternative: [],
  }
}

function scegli(
  fascia: string,
  componenti: ComponenteAbbinabile[],
  scelta: string | null | undefined,
  catalogo: RicettaComponibile[],
  gia: ReadonlySet<string> = new Set(),
) {
  const elenco = proposte(fascia, componenti, catalogo)

  if (elenco.length === 0) return null

  // Una scelta esplicita vale anche se ripete: l'hai chiesta tu, e il
  // pulsante "altra ricetta" non deve trovarsi dei giorni in cui non succede
  // niente perche' quella ricetta e' gia' da un'altra parte.
  const voluto = scelta ? elenco.find((a) => a.ricetta.id === scelta) : null

  // Altrimenti la migliore fra quelle che oggi non hai gia' davanti. Se sono
  // finite si riprende la migliore e basta: meglio un piatto ripetuto che un
  // pasto senza ricetta.
  const scelto = voluto ?? elenco.find((a) => !gia.has(a.ricetta.id)) ?? elenco[0]!

  return vestila(scelto, elenco)
}

/**
 * La ricetta del ricettario per un pasto gia' composto, pronta da mostrare.
 *
 * `scelta` fissa quale: senza, si prende la migliore. Serve al pulsante
 * "cambia ricetta", che deve poter scorrere le altre senza ricomporre il pasto.
 */
export async function ricettaDelPasto(
  utenteId: number,
  fascia: string,
  componenti: Componente[],
  scelta?: string | null,
): Promise<RicettaDelPasto | null> {
  if (eStessa(scelta)) return laRicettaStessa(scelta, await arricchisci(componenti))

  const [arricchiti, catalogo] = await Promise.all([
    arricchisci(componenti),
    catalogoComponibile(utenteId),
  ])

  return conIPassi(scegli(fascia, arricchiti, scelta, catalogo))
}

export type PastoDaVestire = {
  id: number
  fascia: string
  previsti: Componente[]
  ricettaLibro: string | null
}

/** Le ricette di tutti i pasti del giorno, con una sola lettura del database. */
export async function ricetteDeiPasti(
  utenteId: number,
  pasti: PastoDaVestire[],
): Promise<Map<number, RicettaDelPasto>> {
  const ids = pasti.flatMap((p) =>
    p.previsti.map((c) => c.alimentoId).filter((i): i is number => i !== null),
  )

  // Il catalogo intero serve solo ai pasti da vestire: quando i piatti
  // vengono tutti dal mazzo, non c'e' motivo di leggerlo.
  const [dati, catalogo] = await Promise.all([
    leggiAlimenti(ids),
    pasti.every((p) => eStessa(p.ricettaLibro)) ? Promise.resolve([]) : catalogoComponibile(utenteId),
  ])
  const per = new Map<number, RicettaDelPasto>()

  // Quello che la giornata ha gia' proposto. Senza, pranzo e cena scelgono
  // ognuno per conto suo la migliore, e quando i componenti si somigliano
  // scelgono la stessa: lo stesso piatto due volte nello stesso giorno, che
  // e' la cosa che nessun piano dovrebbe fare.
  const gia = new Set<string>()

  for (const pasto of pasti) {
    // Il pasto **e'** una ricetta del catalogo: si mostra quella, senza
    // rimetterla in discussione.
    if (eStessa(pasto.ricettaLibro)) {
      const sua = await laRicettaStessa(pasto.ricettaLibro, unisci(pasto.previsti, dati))

      if (sua) {
        per.set(pasto.id, sua)
        gia.add(sua.id)
        continue
      }
    }

    const ricetta = scegli(
      pasto.fascia,
      unisci(pasto.previsti, dati),
      pasto.ricettaLibro,
      catalogo,
      gia,
    )

    // Nella scheda del giorno i passi non si mostrano: si mostra la foto e il
    // titolo, e il procedimento sta dietro al tocco. Quindi qui non si legge.
    if (ricetta) {
      per.set(pasto.id, ricetta)
      gia.add(ricetta.id)
    }
  }

  return per
}

/**
 * La ricetta dopo quella attuale, per il pulsante "cambia ricetta".
 *
 * Gira in tondo: dall'ultima si torna alla prima. Senza `attuale` restituisce
 * la seconda, perche' la prima e' quella che stai gia' guardando.
 */
export async function ricettaSuccessiva(
  utenteId: number,
  fascia: string,
  componenti: Componente[],
  attuale: string | null,
): Promise<string | null> {
  const [arricchiti, catalogo] = await Promise.all([
    arricchisci(componenti),
    catalogoComponibile(utenteId),
  ])
  const elenco = proposte(fascia, arricchiti, catalogo)

  if (elenco.length < 2) return null

  const indice = attuale ? elenco.findIndex((a) => a.ricetta.id === attuale) : 0

  return elenco[(Math.max(indice, 0) + 1) % elenco.length]!.ricetta.id
}
