/**
 * Da che categoria scrive la fonte, a che cosa serve la ricetta.
 *
 * E' il pezzo che fa funzionare "cambia ricetta": se sostituisci un primo
 * deve arrivare un altro primo, e a colazione non puo' spuntare l'arrosto.
 * I siti italiani usano quasi tutti lo stesso vocabolario di categorie, quindi
 * si risolve con una tabella - nessun modello, nessun costo.
 */

export const FASCE = ['colazione', 'spuntino', 'pranzo', 'merenda', 'cena'] as const
export type Fascia = (typeof FASCE)[number]

export const RUOLI = [
  'primo',
  'secondo',
  'piatto_unico',
  'antipasto',
  'contorno',
  'dolce',
  'lievitato',
  'bevanda',
] as const
export type Ruolo = (typeof RUOLI)[number]

/** In quali fasce puo' finire una ricetta, dato il suo ruolo nel pasto. */
const FASCE_PER_RUOLO: Record<Ruolo, Fascia[]> = {
  primo: ['pranzo', 'cena'],
  secondo: ['pranzo', 'cena'],
  piatto_unico: ['pranzo', 'cena'],
  dolce: ['colazione', 'merenda'],
  lievitato: ['colazione', 'merenda', 'spuntino'],
  // Antipasti, contorni e bevande stanno in catalogo ma non reggono un pasto
  // da soli: il piano non li pesca mai come piatto principale.
  antipasto: [],
  contorno: [],
  bevanda: [],
}

/**
 * Le parole che compaiono nelle categorie e negli indirizzi dei siti italiani.
 * L'ordine conta: si ferma alla prima che trova, quindi le piu' specifiche
 * stanno prima. "torte salate" deve battere "torte".
 */
const INDIZI: [RegExp, Ruolo][] = [
  [/torte salate|torta salata|rustici|quiche|sformat/, 'secondo'],
  [/piatti unici|piatto unico|one pot/, 'piatto_unico'],

  // Il veto dei dolci, prima di tutto il resto.
  //
  // Serve perche' i dolci non si riconoscono dalla categoria ma da un
  // ingrediente che sta in mezzo al titolo: "Gnocchi al cacao" e "Tagliatelle
  // al cacao" passavano per primi, "Torta charlotte alla zuppa inglese" pure,
  // e finivano in catalogo. Sono ricette che il piano non proporra' mai, e
  // ogni una costa una lettura.
  [
    /cacao|cioccolat|nutella|\bfrolla\b|pasta di zucchero|zucchero a velo|crema pasticcera|marzapane|amaretti|panettone|pandoro|cupcake|zuppa inglese|mering|\\bglassa\\b|glassatura/,
    'dolce',
  ],

  // Pane, pizza e focaccia, prima di tutto il resto che potrebbe rubarle.
  //
  // L'ordine qui e' la correzione di un errore mio: avevo aggiunto salame e
  // prosciutto alle parole dei secondi, e da quel momento "Pizza ripiena
  // mascarpone e salame" era un secondo ed entrava in catalogo. Il condimento
  // non cambia cos'e' il piatto - una pizza resta una pizza - e lo stesso
  // vale per "Pane al farro", che finiva fra i primi per via del farro.
  [/lievitati|\bpane\b|pizze|\bpizza\b|focacc|brioche|croissant|cornetti|panini/, 'lievitato'],

  [
    // "Pasta" da sola vuol dire primo piatto, ma "pasta frolla", "pasta
    // sfoglia" e "pasta di zucchero" sono impasti, non piatti. Erano loro a
    // trascinare in catalogo le calze della befana e le crostate: la parola
    // "pasta" vinceva prima che "crostata" potesse dire la sua.
    /primi piatti|\bprimi\b|paste\b|\bpasta\b(?!\s+(?:frolla|sfoglia|bris|matta|madre|choux|fillo|kataifi|biscotto|di zucchero|di mandorle))|risott|zupp(?!a inglese)|minestr|gnocchi|lasagne|vellutat|spaghett|penne|rigatoni|paccheri|tagliatelle|fusilli|orecchiette|ravioli|tortell|cannelloni|couscous|cous cous|farro|orzott/,
    'primo',
  ],
  // I formati che mancavano. "Linguine alle vongole" senza "linguine" in
  // elenco diventava un secondo per via delle vongole, e un secondo va a cena:
  // e' cosi' che la pasta arrivava la sera.
  [
    /linguine|bucatini|\btrofie\b|cavatell|strozzapreti|\bpici\b|pappardell|tagliolin|fettuccin|maccheron|bigoli|mezze maniche|conchiglion|farfalle|cas[ae]recc|vermicell|\bziti\b|calamarata|malloreddus|fregola|cappellett|agnolott|culurgion|passatelli|canederli|timball|lasagn|cannellon|noodle|\bramen\b|\budon\b|\bsoba\b|insalata di riso|\briso (?:venere|basmati|pilaf|alla cantonese)/,
    'primo',
  ],
  [
    /secondi piatti|\bsecondi\b|carne|pesce|uova e frittate|frittat|spezzatin|polpett|cotolett|scaloppin|arrost|brasat|straccett|hamburger|pollo|tacchino|manzo|vitello|maiale|agnello|coniglio|cinghiale|salmone|merluzzo|tonno|orata|branzino|gamber|calamar|cozze|vongole|seppie|polpo|baccal|stracotto|coda alla|spiedini|cotechino|salsicc|salame|speck|prosciutto|guancial|pancett|bresaola|anatra|faraona|capriolo|trippa|sgombro|trigli|gallinella|scampi|moscardin|persico|pescatrice|sogliol|platess|spigol|cernia|ricciol|alici|acciugh|totani|astice|granchio|wurstel|bistecc|filetto|costine|costolette|lonza|arista|tagliata|carpaccio|tartare|fegato|lampredotto|coratella|animelle/,
    'secondo',
  ],
  [/antipasti|antipasto|finger food|stuzzichini|aperitivo|crostin|bruschett/, 'antipasto'],
  [/contorni|contorno|insalat|verdure|patate al forno|puree/, 'contorno'],
  [
    /dolci|dolce|dessert|tort|crostat|biscott|budin|gelat|creme|marmellate|muffin|cheesecake|tiramis|panna cotta|frittelle dolci|ciambell|plumcake|pastiera|aspic/,
    'dolce',
  ],
  [/bevande|cocktail|drink|smoothie|centrifugat/, 'bevanda'],
  [/colazione|merenda/, 'lievitato'],
]

/**
 * I ruoli che il catalogo raccoglie.
 *
 * Solo quelli che possono reggere un pranzo o una cena. Fuori restano i dolci
 * - scelta esplicita: la colazione l'app la compone dai tuoi alimenti, e un
 * catalogo di crostate costava soldi da leggere per ricette che il piano non
 * avrebbe proposto mai - e con loro i lievitati, gli antipasti e le bevande,
 * che un pasto da soli non lo fanno.
 *
 * I contorni sono rientrati quando il piano ha imparato ad accompagnare: una
 * fettina da sola non e' una cena, e la verdura accanto la vuoi scegliere tu.
 *
 * Il primo giro vero l'ha reso evidente: su cento ricette lette, tredici
 * entravano nel piano, e quasi tutte le altre erano torte. Il difetto non era
 * nel leggerle, era nel raccoglierle.
 */
export const RUOLI_IN_CATALOGO: Ruolo[] = ['primo', 'secondo', 'piatto_unico', 'contorno']

/** Questa ricetta puo' finire in catalogo, o e' roba che il piano non usa? */
export function daTenereInCatalogo(ruolo: Ruolo | null): boolean {
  return ruolo !== null && RUOLI_IN_CATALOGO.includes(ruolo)
}

/** Cosa puo' chiedere il worker quando va a cercare una portata precisa. */
export const CERCATI = ['contorno', 'piatto_unico'] as const
export type Cercato = (typeof CERCATI)[number]

export function eCercato(valore: unknown): valore is Cercato {
  return (CERCATI as readonly unknown[]).includes(valore)
}

const RIGA_POLENTA = /\bpolenta\b|farina (?:di|gialla)\b.*\bmais\b/i
const RIGA_CHICCHI =
  /\b(?:riso|farro|orzo|quinoa|bulgur|miglio|amaranto|grano saraceno|polenta|patat[ae]|cous ?-?cous|cuscus)\b/i
// Quello che ha il nome giusto e non e' la cosa: l'aceto di riso, il brodo di
// pollo, la farina di ceci.
const RIGA_FINTA =
  /\b(?:farina|fecola|amido|aceto|olio|latte|bevanda|vino|carta|brodo|dado|fondo|noodles?|spaghetti|vermicelli|pasta) (?:di|d'|da|vegetale)|\bbrodo\b|\bdado\b/i
const RIGA_PASTA =
  /\b(?:pasta(?! (?:d'|di) (?:acciughe|olive|curry))|spaghett\w*|penne|rigatoni|fusilli|linguine|tagliatelle|lasagne|gnocchi|ravioli|tortellini|maccheroni|orecchiette|farfalle|paccheri|bucatini)\b/i
const RIGA_PROTEINA =
  /\b(?:poll[oi]|tacchino|manzo|vitello\w*|maiale|agnello|coniglio|carne|macinato|salmone|tonno|merluzzo|pesce|orata|branzino|spigola|platessa|sgombro|baccal\w*|gamber\w+|mazzancolle|calamar\w+|sepp\w+|polp[oi]|cozze|vongole|totani|uov[ao]|tofu|tempeh|seitan|edamame|ceci|fagioli|lenticchie|cicerchie|fave|piselli)\b/i
const RIGA_VERDURA =
  /\b(?:zucchin\w+|melanzan\w+|peperon[ie]|pomodor\w+|carot\w+|spinac\w+|broccol\w+|cavol\w+|verz\w+|biet\w+|cicori\w+|scarol\w+|radicchi\w*|lattug\w+|insalat\w+|rucola|finocchi\w*|asparag\w+|carciof\w+|fung\w+|champignon|zucca|fagiolin\w+|cetriol\w+|porr[oi]|verdur\w+|sedano)\b/i

/**
 * Dentro c'e' un pasto intero? Letto dalle righe, prima di salvare la pagina.
 *
 * E' un setaccio, non un giudizio: ogni pagina che passa si paga per leggerla,
 * e questo butta quelle che di sicuro non lo sono. Coi grammi decide poi
 * `ePiattoUnico`, dopo la lettura.
 */
export function haTuttoDentro(righe: string[]): boolean {
  const vere = righe.filter((r) => !RIGA_FINTA.test(r))

  return (
    !righe.some((r) => RIGA_PASTA.test(r)) &&
    (vere.some((r) => RIGA_CHICCHI.test(r)) || righe.some((r) => RIGA_POLENTA.test(r))) &&
    vere.some((r) => RIGA_PROTEINA.test(r)) &&
    vere.some((r) => RIGA_VERDURA.test(r))
  )
}

export type Classificazione = {
  ruolo: Ruolo | null
  fasce: Fascia[]
}

/**
 * Classifica una ricetta dalla categoria dichiarata dalla fonte e, se quella
 * non basta, dall'indirizzo: quasi tutti i siti mettono la sezione nel percorso
 * (`/ricette/primi-piatti/...`).
 *
 * Ruolo nullo vuol dire che non l'abbiamo capito: la ricetta entra in catalogo
 * ma il piano non la usa, perche' proporre un contorno come cena e' peggio che
 * non proporre niente.
 */
export function classifica(
  categoria: string | null,
  url: string,
  titolo: string | null = null,
): Classificazione {
  // Anche il **titolo**, e non e' un dettaglio. Il sondaggio di Cookaround
  // l'ha reso evidente: i loro indirizzi sono `/ricetta/nome.html`, senza la
  // sezione nel percorso, e se la fonte non dichiara la categoria restava
  // solo il nulla. Cosi' "Cotolette di cinghiale" e "Zuppa rustica" - un
  // secondo e un primo - finivano fra le non classificabili e venivano
  // scartate dal catalogo. Il titolo invece c'e' sempre.
  const testo = [categoria ?? '', percorso(url), titolo ?? ''].join(' ').toLowerCase()

  for (const [indizio, ruolo] of INDIZI) {
    if (indizio.test(testo)) {
      return { ruolo, fasce: FASCE_PER_RUOLO[ruolo] }
    }
  }

  return { ruolo: null, fasce: [] }
}

/**
 * Il titolo promette pasta o gnocchi?
 *
 * Serve quando gli ingredienti non lo dicono: gli gnocchi fatti in casa sono
 * patate e farina, le lasagne farina e uova. Restano primi, e la sera non si
 * propongono, qualunque cosa ci sia sopra.
 */
const TITOLO_DI_PASTA =
  /\bpasta\b(?!\s+(?:frolla|sfoglia|bris|matta|madre|choux|fillo|kataifi))|gnocch|lasagn|spaghett|penne\b|pennette|rigaton|paccher|tagliatell|fusill|orecchiett|raviol|tortell|cannellon|linguin|bucatin|\btrofie\b|cavatell|strozzapret|\bpici\b|pappardell|tagliolin|fettuccin|maccheron|bigoli|mezze maniche|conchiglion|farfall|cas[ae]recc|vermicell|\bziti\b|calamarata|malloreddus|fregola|cappellett|agnolott|culurgion|passatell|canederl|spatzle|spätzle|noodle|\bramen\b|\budon\b|\bsoba\b/i

export function nominaPasta(titolo: string): boolean {
  return TITOLO_DI_PASTA.test(titolo)
}

/** Pasta e gnocchi, non gli impasti: la sfoglia di una torta salata non e' un primo. */
const PASTA = /^(?:pasta(?! (?:sfoglia|fillo|bris|frolla|matta|kataifi|di mandorle|di zucchero|di acciughe))|gnocch|lasagn|raviol|tortell|noodle|spaghett|fregola|cannellon)/i
const CHICCHI = /^(?:riso|farro|orzo|cous cous|quinoa|polenta|bulgur|miglio|amaranto|grano saraceno)/i

/** Grammi a porzione oltre i quali pasta o riso fanno il piatto, non il contorno. */
const FANNO_IL_PIATTO = 40

/**
 * Il ruolo ricontrollato con quello che c'e' dentro.
 *
 * Il titolo a volte non basta: "Pollo al curry" con ottanta grammi di riso e'
 * un piatto unico, e chi la sera non vuole primi non vuole nemmeno quello.
 */
export function ruoloDaIngredienti(
  ruolo: Ruolo | null,
  aPorzione: { nome: string; grammi: number }[],
): Ruolo | null {
  if (ruolo !== 'secondo' && ruolo !== 'contorno') return ruolo

  const quanti = (quali: RegExp) =>
    aPorzione.filter((i) => quali.test(i.nome)).reduce((t, i) => t + i.grammi, 0)

  if (quanti(PASTA) >= FANNO_IL_PIATTO) return 'primo'

  return quanti(CHICCHI) >= FANNO_IL_PIATTO ? 'piatto_unico' : ruolo
}

/** Le fasce di un ruolo gia' deciso. */
export function fascePerRuolo(ruolo: Ruolo | null): Fascia[] {
  return ruolo === null ? [] : FASCE_PER_RUOLO[ruolo]
}

function percorso(url: string): string {
  try {
    return new URL(url).pathname.replace(/[-_/]+/g, ' ')
  } catch {
    return ''
  }
}

/** Il nome della fascia come si scrive nella UI. */
export const NOME_FASCIA: Record<Fascia, string> = {
  colazione: 'Colazione',
  spuntino: 'Spuntino',
  pranzo: 'Pranzo',
  merenda: 'Merenda',
  cena: 'Cena',
}

export function eFascia(valore: string): valore is Fascia {
  return (FASCE as readonly string[]).includes(valore)
}
