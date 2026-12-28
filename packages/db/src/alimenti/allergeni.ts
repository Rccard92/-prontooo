import type { Etichetta, VoceAlimento } from './tipi'

/**
 * Gli allergeni che non stavano scritti sulle voci, e le due scelte di vita.
 *
 * Come le stagioni: una tabella sola, che si legge tutta insieme. Accanto a
 * ogni voce del vocabolario un'etichetta in piu' si dimentica; qui, sotto
 * "sesamo", si vede subito se manca l'hummus.
 *
 * Nel dubbio si mette. Chi segna un'allergia perde volentieri una barretta, e
 * non deve scoprire da solo che dentro c'era la soia.
 */
export const ANCHE: Partial<Record<Etichetta, string[]>> = {
  crostacei: ['Gamberi', 'Gamberetti', 'Scampi', 'Polpa di granchio'],
  molluschi: ['Calamari', 'Polpo', 'Totani', 'Cozze', 'Vongole', 'Seppie', 'Moscardini'],
  arachidi: ['Arachidi', 'Burro di arachidi', 'Olio di semi di arachide', 'Frutta secca mista', 'Barretta proteica'],
  soia: [
    'Tofu',
    'Tempeh',
    'Bevanda di soia',
    'Edamame',
    'Germogli di soia',
    'Salsa di soia',
    'Salsa teriyaki',
    'Miso',
    'Barretta proteica',
    'Chips proteici',
    // La lecitina: quasi tutto il cioccolato la porta in etichetta.
    'Gocce di cioccolato fondente',
    'Cioccolato fondente 70%',
  ],
  sesamo: ['Tahina', 'Semi di sesamo', 'Hummus di ceci'],
  frutta_guscio: ['Burro di arachidi', 'Barretta proteica'],
  uova: ['Cornetto', 'Brioche col tuppo', 'Biscotti secchi', 'Gelato'],
  latte: ['Pizza margherita senza lattosio', 'Muffin', 'Plumcake', 'Torta fatta in casa', 'Biscotti secchi', 'Barretta proteica', 'Chips proteici'],
  // Il ripieno dei ravioli non si sa: potrebbe essere brasato.
  non_vegetariano: ['Ravioli'],
  non_vegano: ['Miele'],
}

/**
 * Le etichette complete di un alimento, comprese quelle che si ricavano.
 *
 * `latte` non e' `lattosio`: la mozzarella senza lattosio va bene a chi non
 * lo digerisce, e fa male a chi e' allergico alle proteine del latte.
 */
export function etichetteDi(v: Pick<VoceAlimento, 'nome' | 'gruppo' | 'etichette'>): Etichetta[] {
  const e = new Set<Etichetta>(v.etichette ?? [])

  for (const [etichetta, nomi] of Object.entries(ANCHE)) {
    if (nomi.includes(v.nome)) e.add(etichetta as Etichetta)
  }

  // Un gambero e' anche pesce, per chi il pesce non lo mangia.
  if (e.has('crostacei') || e.has('molluschi') || v.gruppo === 'pesce') e.add('pesce')
  if (v.gruppo === 'uova') e.add('uova')
  if (v.gruppo === 'latticino' || e.has('lattosio')) e.add('latte')
  if (v.gruppo === 'carne' || e.has('maiale') || e.has('carne_rossa') || e.has('pesce')) {
    e.add('non_vegetariano')
  }
  if (e.has('non_vegetariano') || e.has('latte') || e.has('uova')) e.add('non_vegano')

  return [...e]
}

/**
 * Cosa porta una riga che insaporisce e basta.
 *
 * Quelle righe non hanno un alimento, e quindi non hanno etichette: un "brodo
 * di carne" faceva sembrare vegetariano il risotto. Qui si guarda la parola, e
 * si guarda larga apposta.
 */
const PAROLE: [RegExp, Etichetta[]][] = [
  [/\bbrod[oi]\b(?!.*(vegetal|verdur))|\bdado\b(?!.*(vegetal|verdur))|\bfondo bruno\b/, ['non_vegetariano']],
  [/\b(pollo|manzo|vitello|maiale|carne|pancetta|guanciale|lardo|strutto|prosciutto|speck|salsicci\w)\b/, ['non_vegetariano']],
  [/\b(pancetta|guanciale|lardo|strutto|prosciutto|speck|salsicci\w|maiale)\b/, ['maiale']],
  [/\b(acciugh\w|alic[ei]|colatura|bottarga|fumetto|tonno|pesce|worcester\w*|garum)\b/, ['pesce']],
  [/\bcolla di pesce\b|\bgelatina\b/, ['non_vegetariano']],
  [/\b(gamber\w*|scamp[io]|granchi\w*|astic[ei]|aragost\w*|bisque|crostace\w*)\b/, ['crostacei']],
  [/\b(cozz[ae]|vongol[ae]|calamar\w|sepp\w+|nero di seppia|ostric\w*|mollusch\w)\b/, ['molluschi']],
  [/\b(uov[ao]|tuorl[oi]|album[ei]|maionese)\b/, ['uova']],
  [/\blatte\b(?!.*(cocco|soia|mandorl|avena|riso))|\bburro\b(?!.*(arachid|cacao|mandorl|nocciol))|\bpanna\b(?!.*(soia|vegetal|cocco))|\b(parmigiano|grana|pecorino|formaggi\w|yogurt|mozzarella|ricotta|ghee)\b/, ['latte']],
  [/\b(farina|pangrattato|pane|panko|semola|birra|seitan|malto)\b(?!.*(mais|riso|ceci|castagn|mandorl|cocco|saraceno|senza glutine))/, ['glutine']],
  [/\b(soia|soya|tamari|miso|teriyaki|tofu|hoisin)\b/, ['soia']],
  [/\bsalsa di soia\b|\bteriyaki\b|\bhoisin\b|\bmiso\b/, ['glutine']],
  [/\b(sesamo|tahin\w*|gomasio|zaatar|za'atar)\b/, ['sesamo']],
  [/\b(arachid\w|noccioline)\b/, ['arachidi']],
  // "Una noce di burro" e la noce moscata non sono noci.
  [/\bnoci\b(?! moscat)|\bgherigl\w|\b(mandorl\w|nocciol[ae]|pistacch\w*|pinol\w|anacard\w)\b/, ['frutta_guscio']],
  [/\bmiele\b/, ['non_vegano']],
]

export function etichetteDalTesto(riga: string): Etichetta[] {
  const testo = riga.toLowerCase()
  const e = new Set(PAROLE.flatMap(([parola, porta]) => (parola.test(testo) ? porta : [])))

  if (e.has('crostacei') || e.has('molluschi')) e.add('pesce')
  if (e.has('pesce') || e.has('maiale')) e.add('non_vegetariano')
  if (e.has('non_vegetariano') || e.has('latte') || e.has('uova')) e.add('non_vegano')

  return [...e]
}

/** Le etichette di una ricetta: dagli alimenti, e dalle righe senza alimento. */
export function etichetteRicetta(alimenti: string[][], libere: string[]): string[] {
  return [...new Set([...alimenti.flat(), ...libere.flatMap(etichetteDalTesto)])].sort()
}
