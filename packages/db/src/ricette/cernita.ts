/**
 * Quali ricette si propongono, e quali sono lo stesso piatto.
 *
 * Il catalogo viene da siti diversi, e la pasta zucchine e gamberetti ce
 * l'hanno tutti: con le linguine, con le pennette, col riso. Sono indirizzi
 * diversi e lo stesso pranzo. E poi ci sono quelle che un piatto non sono:
 * "come fare le tagliatelle", la besciamella, l'impasto.
 *
 * Il grosso l'abbiamo letto a mano, ricetta per ricetta, e sta in
 * `letti-a-mano.ts`. Le regole di qui servono per quelle che arrivano dopo, e
 * sono strette apposta: due piatti diversi presi per uguali ne fanno sparire
 * uno, e nessuno se ne accorge.
 *
 * Senza database, cosi' si prova da solo. Chi legge e scrive e' `cernite.ts`.
 */

export type VoceCernita = { nome: string; gruppo: string; grammi: number }

export type RicettaCernita = {
  titolo: string
  ruolo: string | null
  /** Quante persone: i grammi si guardano a testa. */
  porzioni: number
  voci: VoceCernita[]
}

// ─── Non e' un piatto ───────────────────────────────────────────────────────

const COME_SI_FA =
  /^(?:come (?:si )?(?:fa\b|fanno|fare|preparare|cucinare|cuocere)|pasta fresca\b|pasta (?:all['’ ]?\s?uovo|matta|sfoglia|brisée|brisee|fillo)\b|impasto\b|ricetta base)|\bricetta base\b|\bfatt[aeio] (?:in casa|a mano)\b|\bfatti in casa\b/i

/** Si parte dalla farina, ma la sera si fanno lo stesso. */
const DALLA_FARINA_MA_VELOCI =
  /cr[eê]p|crespell|polent|canederl|strangolapret|alla romana|farinat|pancake|frittat|polpett|cous\s?cous|quiche|torta salata/i

const PASTA_PRONTA = /^(?:pasta (?!sfoglia|fillo|bris)|riso\b|gnocchi|lasagne|ravioli|tortell|fregola|noodles|cous|farro|orzo|quinoa|bulgur|miglio|polenta)/i

/** Un ragu', un brodo, un pesto da soli: ci vuole ancora il piatto. */
const DA_SOLO_NON_BASTA =
  /^(?:(?:video)?ricett\w+ )?(?:il )?(?:rag[uù]|brodo|fumetto|fondo bruno|pesto|preparato|pasta (?:choux|bignè|sigaretta)) ?(?:$|di|d['’]|vegetale|alla|al|per|\()|sott['’ ]?(?:olio|aceto)/i

/** Ripiene o tirate a mano, se fra gli ingredienti non ci sono gia' fatte. */
const DA_CHIUDERE = /ravioli|tortell|cappellett|agnolott|culurgion|passatell|sp[aä]tzle/i

/**
 * Si parte dalla farina e si tira la sfoglia, o si spiega solo come si fa.
 *
 * La pasta al sugo di chi la pasta la compra ha la pasta fra gli ingredienti;
 * chi la fa ha la farina, e la pasta no.
 */
export function ePreparazione(r: RicettaCernita): boolean {
  if (COME_SI_FA.test(r.titolo) || DA_SOLO_NON_BASTA.test(r.titolo)) return true
  if (r.ruolo !== 'primo' && r.ruolo !== 'piatto_unico') return false
  if (DALLA_FARINA_MA_VELOCI.test(r.titolo)) return false
  if (DA_CHIUDERE.test(r.titolo) && !r.voci.some((v) => DA_CHIUDERE.test(v.nome))) return true
  if (r.voci.some((v) => PASTA_PRONTA.test(v.nome) && v.grammi / r.porzioni >= 30)) return false

  const farina = r.voci
    .filter((v) => /^(?:farina|semola)/i.test(v.nome))
    .reduce((t, v) => t + v.grammi, 0)

  return farina / r.porzioni >= 30
}

// ─── Lo stesso piatto ───────────────────────────────────────────────────────

/** Danno il sapore di fondo a mezzo ricettario: non dicono che piatto e'. */
const DI_FONDO =
  /^(?:cipoll|scalogno|sedano$|carote$|limone$|parmigiano|grana|pecorino$|scaglie|cubetti di parm|latte|zucchero|miele|pangrattato|passata|sugo di|pomodor|albume|tuorlo|burro|olio|farina|semola|amido|fecola)/i

const GRUPPI_CHE_CONTANO = ['verdura', 'carne', 'pesce', 'legume', 'latticino', 'uova', 'tubero', 'frutta', 'frutta_secca']

/** Meno di cosi' a testa e' un pizzico. */
const SI_SENTE = 12

/** I nomi del vocabolario che nel piatto sono la stessa cosa. */
const STESSA_COSA: [RegExp, string][] = [
  [/^gamber|^scampi/i, 'gamberi'],
  [/pollo|tacchino/i, 'pollo'],
  [/^salmone/i, 'salmone'],
  [/^funghi/i, 'funghi'],
  [/^ricotta/i, 'ricotta'],
  [/^mozzarella|^provola|^scamorza|^fontina|^caciocavallo/i, 'formaggio filante'],
  [/^pancetta|^guanciale|^speck/i, 'pancetta'],
  [/^patate/i, 'patate'],
  [/^spigola|^orata/i, 'spigola'],
  [/^merluzzo|^nasello|^platessa|^sogliola/i, 'merluzzo'],
  [/^cozze|^vongole/i, 'cozze'],
]

const normale = (nome: string) => STESSA_COSA.find(([r]) => r.test(nome))?.[1] ?? nome.toLowerCase()

/** Come si presenta in tavola: una vellutata di zucca non e' un risotto alla zucca. */
const FORME: [RegExp, string][] = [
  [/lasagn|cannellon|al forno|timballo|pasticcio|gratin|sformat|parmigiana/i, 'forno'],
  [/vellutat|crema d|zupp|minestr|passato/i, 'zuppa'],
  [/insalat|fredd/i, 'insalata'],
  [/tort[ae] salat|quiche|rustic|strudel|crostata|plumcake|muffin/i, 'torta'],
  [/polpett|burger|crocchett|cotolett|frittell|nugget/i, 'polpette'],
  [/frittat|omelette|uova/i, 'frittata'],
  [/ripien|involtin|rotol|arrotolat/i, 'ripieno'],
]

const formaDi = (titolo: string) => FORME.find(([r]) => r.test(titolo))?.[1] ?? 'piatto'

/**
 * Il piatto detto in una riga: che portata, che forma, cosa ci si sente.
 *
 * La pasta e il riso non ci sono, ed e' il punto: linguine e pennette con lo
 * stesso sugo sono lo stesso piatto. Nulla quando c'e' troppo poco per dirlo -
 * una pasta con una cosa sola accanto si somiglia con mezzo catalogo.
 */
export function firmaDelPiatto(r: RicettaCernita): string | null {
  const portata =
    r.ruolo === 'primo' || r.ruolo === 'piatto_unico'
      ? 'primo'
      : r.ruolo === 'secondo' || r.ruolo === 'contorno'
        ? r.ruolo
        : null

  if (portata === null) return null

  const conta = new Set(
    r.voci
      .filter(
        (v) =>
          GRUPPI_CHE_CONTANO.includes(v.gruppo) &&
          !DI_FONDO.test(v.nome) &&
          v.grammi / r.porzioni >= SI_SENTE,
      )
      .map((v) => normale(v.nome)),
  )

  if (conta.size < (portata === 'contorno' ? 1 : 2)) return null

  return [portata, formaDi(r.titolo), ...[...conta].sort()].join('|')
}

/** Parole che nel titolo non dicono che piatto e': il formato, e le chiacchiere. */
const NON_DICONO =
  /^(?:past[ae]|spagh|lingu|penn|tagli|fettu|rigat|fusil|farfa|pacch|orecc|trofi|mezze|manic|bucat|tortig|casar|ris[oi]|risot|basma|vener|integ|farro|orzo|orzot|couscous|cous|quino|bulgu|migli|gnocc|gnoch|con|alla|allo|agli|alle|dell|dello|della|degli|delle|senza|ricet|video|bimby|light|veloc|facil|legge|crema|cremo|semplici?|gustos|sfizi|sapor|class|tradiz|origin|perfet|glutin?)/

/** Le parole del titolo che contano, tagliate alla radice. */
export function paroleDelPiatto(titolo: string): Set<string> {
  // Dopo i due punti di solito c'e' la reclame: "Patate al forno: la ricetta perfetta".
  const corto = titolo.split(/[:(|]/)[0]!

  return new Set(
    (corto.toLowerCase().match(/[a-zà-ù]{4,}/g) ?? []).map((p) => p.slice(0, 5)).filter((p) => !NON_DICONO.test(p)),
  )
}

/** I due titoli raccontano la stessa cosa. */
export function titoliVicini(a: string, b: string): boolean {
  const x = paroleDelPiatto(a)
  const y = paroleDelPiatto(b)

  if (x.size === 0 || y.size === 0) return false

  const comuni = [...x].filter((p) => y.has(p)).length

  return comuni / (x.size + y.size - comuni) >= 0.5
}
