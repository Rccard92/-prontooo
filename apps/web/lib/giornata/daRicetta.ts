import { and, asc, eq, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm'

import { type Alimento, alimenti, db, ricettaIngredienti, ricette } from '@prontooo/db'
import { SENZA_LATTOSIO } from '@prontooo/db/alimenti'

import { type Nutrienti, nutrientiDi, sommaNutrienti } from '../lista/modello'
import { ammesso, singoli } from '../nutrizione/esclusioni'
import { eFascia } from '../ricette/fasce'
import { minutiDavvero, numeroPiatto, siPropone } from '../ricette/proponibili'

import type { Componente } from './modello'

/**
 * Un pasto fatto **con la ricetta**, non con la ricetta piegata addosso.
 *
 * E' il contrario di come funzionava prima, e il motivo e' un piatto che si
 * chiamava "Baccala' alle verdure" e dentro aveva i calamari. Prima si
 * prendeva la *forma* della ricetta - base, proteina, verdura, grasso - e ci
 * si infilavano i tuoi alimenti: il titolo e la foto restavano quelli della
 * ricetta, il contenuto diventava un altro piatto.
 *
 * Adesso la ricetta resta se stessa. I suoi ingredienti sono i suoi, e per
 * farli tornare col tuo fabbisogno si **scalano in proporzione**: se la
 * ricetta fa 2400 kcal per quattro e a te ne spettano 700, tutto si
 * moltiplica per 0,29. Il baccala' resta baccala', diventa di meno.
 *
 * La proporzione e' l'unica cosa che si puo' toccare senza rompere il piatto.
 * Tagliare un ingrediente piu' di un altro - come fa la ricalibrazione quando
 * sfori - andrebbe bene per un elenco di componenti, non per una ricetta:
 * meno olio e stesso pesce non e' piu' quella ricetta.
 */
export type PastoDaRicetta = {
  /** L'id gia' col prefisso, pronto per `giornata_pasti.ricetta_libro`. */
  ricetta: string
  componenti: Componente[]
  /**
   * I nutrienti della ricetta **come sta scritta**, prima di scalarla.
   *
   * Servono a due cose: sapere di quanto scalare, e poi sapere cosa e'
   * finito nel piatto. Il secondo non e' scontato - gli alimenti di una
   * ricetta non stanno nella tua lista, e chi somma la giornata guarda li'.
   */
  nutrienti: Nutrienti
}

/** Lo stesso prefisso di `scelta.ts`: gli id dei due mondi non si mescolano. */
const DAL_CATALOGO = 'catalogo-'

/** Quante candidate guardare prima di arrendersi, per fascia. */
const DA_PROVARE = 12

/**
 * Quante ricette restano in gara dopo il filtro sul profilo.
 *
 * Trenta e' il numero che tiene insieme le due cose che servono: abbastanza
 * strette da somigliarti davvero, abbastanza tante da non darti lo stesso
 * piatto due volte a settimana. Una sola sarebbe la piu' giusta e la piu'
 * noiosa.
 */
const GRUPPO_DI_TESTA = 30

/**
 * Cosa ci sta in un pasto, e quanto tempo hai.
 *
 * Le fasce che non compaiono qui **non prendono ricette dal catalogo**, e si
 * compongono dai tuoi alimenti come hanno sempre fatto. Non e' una mancanza:
 * in catalogo ci sono primi, secondi e piatti unici, cioe' roba da pranzo e da
 * cena. Una merenda e' due cose prese dalla dispensa, e il giorno che ti
 * arriva un piatto di costine glassate alle cinque del pomeriggio - con
 * un'ora e dieci di preparazione - il difetto non e' la ricetta, e' averla
 * cercata li'.
 *
 * I minuti sono l'altra meta': una ricetta puo' essere giustissima per la
 * fascia e sbagliata per la giornata. Quaranta minuti a cena sono il tetto di
 * chi torna dal lavoro, non una regola di cucina.
 *
 * Sono i valori di partenza. Il posto giusto per cambiarli e' il profilo:
 * chi cena alle dieci e cucina volentieri vuole numeri diversi da chi alle
 * otto ha fame.
 */
export const LIMITI: Record<string, { ruoli: string[]; minuti: number }> = {
  pranzo: { ruoli: ['primo', 'piatto_unico', 'secondo'], minuti: 45 },
  cena: { ruoli: ['secondo', 'piatto_unico', 'primo'], minuti: 40 },
}

export type Candidata = {
  id: number
  /** Uguale per tutte le ricette che fanno lo stesso piatto. */
  piatto?: number
  ordine?: number | null
  titolo: string
  fasce: string[]
  etichette: string[]
  ruolo: string | null
  minuti: number | null
  kcal: string | null
  proteine: string | null
  grassi: string | null
  cotture?: string[] | null
}

/**
 * Da dove vengono le calorie di un piatto, in frazioni.
 *
 * Una ricetta col pesto e una con la fettina possono avere le stesse calorie
 * e non essere lo stesso pasto: nella prima meta' dell'energia arriva
 * dall'olio. Scalarla la fa piccola, non la fa magra - la proporzione fra i
 * nutrienti e' esattamente quello che la scalatura conserva.
 *
 * Per questo la ricetta si sceglie anche di qui, non solo sulle kcal.
 */
export type Ripartizione = { proteine: number; grassi: number }

function ripartizioneDi(c: Candidata): Ripartizione | null {
  const kcal = Number(c.kcal ?? 0)

  if (!Number.isFinite(kcal) || kcal <= 0) return null

  return {
    proteine: (Number(c.proteine ?? 0) * 4) / kcal,
    grassi: (Number(c.grassi ?? 0) * 9) / kcal,
  }
}

/**
 * Quanto una ricetta si allontana dal profilo che ti serve.
 *
 * Zero vuol dire uguale. I grassi pesano il doppio perche' e' li' che le
 * ricette sbandano: un piatto puo' avere poche proteine ed essere comunque
 * un pranzo normale, mentre uno in cui meta' delle calorie e' olio e' un
 * piatto sbagliato per chiunque.
 *
 * Chi non ha i numeri finisce in fondo, non fuori: e' una ricetta che non
 * sappiamo giudicare, non una che sappiamo cattiva.
 */
export function distanza(c: Candidata, voluta: Ripartizione): number {
  const sua = ripartizioneDi(c)

  if (!sua) return Number.POSITIVE_INFINITY

  return Math.abs(sua.proteine - voluta.proteine) + 2 * Math.abs(sua.grassi - voluta.grassi)
}

/**
 * Le ricette che possono reggere un pasto, gia' scremate dalle esclusioni.
 *
 * Il filtro sulle etichette e' la rete di sicurezza vera, ed e' affidabile per
 * un motivo solo: quelle etichette sono la somma degli alimenti riconosciuti
 * dalla normalizzazione, **non** i tag del sito. Un sito che scrive "senza
 * glutine" non conta niente qui dentro.
 */
async function candidate(casa: number[]): Promise<Candidata[]> {
  return db()
    .select({
      id: ricette.id,
      piatto: numeroPiatto,
      ordine: ricette.ordine,
      titolo: ricette.titolo,
      fasce: ricette.fasce,
      etichette: ricette.etichette,
      ruolo: ricette.ruolo,
      minuti: minutiDavvero,
      kcal: ricette.kcal,
      proteine: ricette.proteine,
      grassi: ricette.grassi,
      cotture: ricette.cotture,
    })
    .from(ricette)
    .where(
      and(
        siPropone,
        isNotNull(ricette.normalizzataIl),
        sql`jsonb_array_length(${ricette.posti}) > 0`,
        // Quelle scritte in un'altra casa non si vedono, e quindi non si pescano.
        or(isNull(ricette.creataDa), inArray(ricette.creataDa, casa)),
      ),
    )
}

type RigaIngrediente = { alimento: Alimento | null; grammi: number }

/** Gli ingredienti veri di una ricetta, con dentro di che contare le calorie. */
async function ingredientiDi(ricettaId: number): Promise<RigaIngrediente[]> {
  const righe = await db()
    .select({ alimento: alimenti, grammi: ricettaIngredienti.grammi })
    .from(ricettaIngredienti)
    .leftJoin(alimenti, eq(alimenti.id, ricettaIngredienti.alimentoId))
    .where(eq(ricettaIngredienti.ricettaId, ricettaId))
    .orderBy(asc(ricettaIngredienti.posizione))

  return righe.map((r) => ({ alimento: r.alimento, grammi: Number(r.grammi ?? 0) }))
}

/**
 * La ricetta riscritta col gemello senza lattosio dove si puo'.
 *
 * Vale sia per chi il lattosio lo attenua sia per chi lo esclude, e non e'
 * una scorciatoia: una ricetta in cui la mozzarella e' diventata mozzarella
 * senza lattosio **il lattosio non ce l'ha piu'**. Rifiutarla lo stesso
 * vorrebbe dire togliere un piatto che va benissimo.
 *
 * Dove il gemello non c'e' - la ricotta di un certo tipo, la panna - non si
 * inventa niente: l'ingrediente resta com'e', l'etichetta resta, e se il
 * lattosio e' fra le esclusioni quella ricetta viene scartata dopo.
 */
function senzaLattosio(
  righe: RigaIngrediente[],
  gemelli: Map<string, Alimento>,
  nonPiace: Set<string>,
): RigaIngrediente[] {
  return righe.map((riga) => {
    // Chi non mangia lo yogurt non vuole nemmeno quello senza lattosio.
    const gemello =
      riga.alimento === null || nonPiace.has(riga.alimento.nome)
        ? undefined
        : gemelli.get(riga.alimento.nome)

    return gemello ? { ...riga, alimento: gemello } : riga
  })
}

/** I gemelli delattosati che esistono davvero nel vocabolario. */
async function leggiGemelli(): Promise<Map<string, Alimento>> {
  const nomi = [...new Set(Object.values(SENZA_LATTOSIO))]

  if (nomi.length === 0) return new Map()

  const righe = await db().select().from(alimenti).where(inArray(alimenti.nome, nomi))
  const perNome = new Map(righe.map((r) => [r.nome, r]))
  const gemelli = new Map<string, Alimento>()

  for (const [originale, delattosato] of Object.entries(SENZA_LATTOSIO)) {
    const trovato = perNome.get(delattosato)

    if (trovato) gemelli.set(originale, trovato)
  }

  return gemelli
}

/**
 * Sceglie una ricetta per ogni fascia e ne prende gli ingredienti veri.
 *
 * Le esclusioni si controllano **sugli ingredienti finali**, dopo la
 * sostituzione del lattosio, non sull'etichetta salvata. E' la differenza fra
 * "questa ricetta aveva la mozzarella" e "questo piatto ha il lattosio": la
 * prima si puo' aggiustare, la seconda no.
 *
 * `evitate` tiene fuori quelle gia' proposte oggi: lo stesso piatto a pranzo e
 * a cena e' la cosa che nessun piano dovrebbe fare.
 */
export async function pastiDalleRicette(
  fasce: string[],
  esclusioni: string[],
  cambiaIlLattosio: boolean,
  /** Ricette da non riproporre: quelle di oggi, o quella che stai cambiando. */
  daSaltare: number[] = [],
  /**
   * Da dove devono arrivare le calorie, se lo sappiamo.
   *
   * Senza i dati del corpo non c'e' un profilo da rispettare e si pesca a
   * caso fra le adatte, come prima.
   */
  voluta?: Ripartizione,
  /** Gli strumenti che hai, e il fritto quando vuoi perdere peso. */
  vaBene: (c: Candidata) => boolean = () => true,
  /** Quanto tempo hai per ogni pasto, e chi abita con te. */
  { minuti = {}, casa = [] }: { minuti?: Record<string, number>; casa?: number[] } = {},
): Promise<{ pasti: Map<string, PastoDaRicetta>; alimenti: Map<number, Alimento> }> {
  const usati = new Map<number, Alimento>()
  const volute = fasce.filter(eFascia)

  if (volute.length === 0) return { pasti: new Map(), alimenti: usati }

  const [tutte, gemelli] = await Promise.all([
    candidate(casa),
    cambiaIlLattosio ? leggiGemelli() : Promise.resolve(new Map<string, Alimento>()),
  ])

  const esclusi = new Set(esclusioni)
  const nonPiace = new Set(singoli(esclusioni))
  // Si evita il piatto, non la ricetta: ieri le linguine zucchine e gamberetti,
  // oggi non il risotto con le stesse cose.
  const piattoDi = new Map(tutte.map((r) => [r.id, r.piatto ?? r.id]))
  const evitate = new Set<number>(daSaltare.map((id) => piattoDi.get(id) ?? id))
  const esito = new Map<string, PastoDaRicetta>()

  for (const fascia of volute) {
    const limiti = LIMITI[fascia]

    // Niente ricette dove non ci vanno: colazione, spuntino e merenda si
    // compongono dai tuoi alimenti, e restano due cose prese dalla dispensa.
    if (!limiti) continue

    // Si guarda anche l'etichetta salvata, ma solo per scartare in fretta il
    // grosso: quella vera e' la verifica sugli ingredienti, piu' sotto.
    const tetto = minuti[fascia] ?? limiti.minuti
    const tutteAdatte = tutte.filter(
      (r) =>
        r.fasce.includes(fascia) &&
        vaBene(r) &&
        r.ruolo !== null &&
        limiti.ruoli.includes(r.ruolo) &&
        // Il tempo che hai detto e' una regola. Se quello della ricetta non si
        // sa nemmeno leggendo il procedimento, non si propone.
        r.minuti !== null &&
        r.minuti > 0 &&
        r.minuti <= tetto &&
        r.etichette.every((e) => !esclusi.has(e) || (e === 'lattosio' && cambiaIlLattosio)),
    )

    // Una sola per piatto: la prima che va bene.
    const perPiatto = new Map<number, Candidata>()

    for (const r of [...tutteAdatte].sort((a, b) => (a.ordine ?? 0) - (b.ordine ?? 0))) {
      if (!perPiatto.has(r.piatto ?? r.id)) perPiatto.set(r.piatto ?? r.id, r)
    }

    const adatte = [...perPiatto.values()]
    const nuove = adatte.filter((r) => !evitate.has(r.piatto ?? r.id))

    // Se togliendo quelle gia' viste non resta niente, si ripescano.
    //
    // Non e' una scorciatoia: quell'elenco tiene dentro le ricette delle
    // ultime settimane, e con un catalogo piccolo per una fascia potrebbe
    // svuotarla del tutto. A quel punto il pasto tornerebbe al libro di casa
    // **senza dirlo**, e tu vedresti sparire le ricette vere senza capire
    // perche'. Meglio un piatto ripetuto che una funzione che si spegne da
    // sola. Le esclusioni invece non si ripescano mai: quelle restano sopra.
    const perQuestaFascia = nuove.length > 0 ? nuove : adatte

    // Prima si stringe il campo, poi si pesca a caso dentro. Mai il contrario,
    // e mai solo la prima delle due cose.
    //
    // Ordinare per somiglianza e prendere la migliore darebbe **sempre la
    // stessa ricetta**: il catalogo non cambia, il tuo profilo nemmeno, e un
    // piano che azzecca i macro e ti fa mangiare lo stesso piatto ogni giorno
    // non e' un piano. Pescare a caso e basta e' quello che faceva prima, e
    // portava in tavola pranzi con meta' delle calorie di olio.
    //
    // Quindi: si tiene il gruppo di testa - le piu' vicine al profilo - e li'
    // dentro si sceglie alla cieca.
    const vicine = voluta
      ? [...perQuestaFascia]
          .sort((a, b) => distanza(a, voluta) - distanza(b, voluta))
          .slice(0, GRUPPO_DI_TESTA)
      : perQuestaFascia

    const mucchio = [...vicine].sort(() => Math.random() - 0.5).slice(0, DA_PROVARE)

    for (const candidata of mucchio) {
      const righe = senzaLattosio(await ingredientiDi(candidata.id), gemelli, nonPiace)

      // La verifica che conta: quello che e' rimasto nel piatto, non quello
      // che la ricetta aveva scritto prima della sostituzione.
      if (righe.some((r) => !ammesso(r.alimento, esclusioni))) continue

      const pesabili = righe.filter((r) => r.alimento !== null && r.grammi > 0)

      // Una ricetta senza ingredienti pesabili non si puo' scalare: non si sa
      // da che numero partire.
      if (pesabili.length === 0) continue

      const nutrienti = sommaNutrienti(pesabili.map((r) => nutrientiDi(r.alimento, r.grammi)))

      if (nutrienti.kcal <= 0) continue

      const componenti: Componente[] = pesabili.map((r) => ({
        ruolo: r.alimento?.ruoli?.[0] ?? 'base',
        alimentoId: r.alimento?.id ?? null,
        nome: r.alimento?.nome ?? 'Da collegare',
        quantita: r.grammi,
        unita: 'g',
      }))

      for (const riga of pesabili) {
        if (riga.alimento) usati.set(riga.alimento.id, riga.alimento)
      }

      evitate.add(candidata.piatto ?? candidata.id)
      esito.set(fascia, { ricetta: `${DAL_CATALOGO}${candidata.id}`, componenti, nutrienti })
      break
    }
  }

  return { pasti: esito, alimenti: usati }
}

/**
 * Gli stessi ingredienti, in proporzione.
 *
 * Tutti per lo stesso fattore, e non e' pigrizia: una ricetta si scala intera.
 * Tagliare l'olio piu' del pesce - come fa `scalaComponenti` quando devi
 * rientrare da uno sforo - va bene per un elenco di componenti, che e' roba
 * nostra. Su una ricetta di qualcun altro vuol dire cambiargliela.
 *
 * Il fattore si tiene entro limiti ragionevoli: sotto un quinto o sopra il
 * doppio non stai piu' scalando una ricetta, ne stai cucinando un'altra.
 */
export function scalaRicetta(componenti: Componente[], fattore: number): Componente[] {
  const usato = Math.min(Math.max(fattore, 0.2), 2)

  if (Math.abs(usato - 1) < 0.05) return componenti

  return componenti.map((c) => ({
    ...c,
    quantita: c.quantita === 0 ? 0 : Math.max(5, Math.round((c.quantita * usato) / 5) * 5),
  }))
}

/** Il numero dentro `catalogo-812`, o null se non e' una ricetta del catalogo. */
export function numeroDiRicetta(id: string | null | undefined): number | null {
  if (!id?.startsWith(DAL_CATALOGO)) return null

  const coda = id.slice(DAL_CATALOGO.length)

  // La coda vuota non e' lo zero: `Number('')` fa 0, e senza questo controllo
  // "catalogo-" sarebbe finito in una query come id 0.
  if (!/^\d+$/.test(coda)) return null

  const numero = Number(coda)

  return numero > 0 ? numero : null
}
