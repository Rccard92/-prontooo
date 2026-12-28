/**
 * Come si cuoce una ricetta, letto dal titolo, dagli ingredienti e dal
 * procedimento.
 *
 * E' una tabella di parole e non un modello: costa zero, gira su tutto il
 * catalogo a ogni deploy e si corregge a mano. Serve a due cose che chi usa
 * l'app da' per scontate: non proporre un arrosto a chi non ha il forno, e
 * non proporre una frittura a chi vuole perdere peso.
 *
 * La trappola di quasi tutte le parole e' che stanno anche dentro altro: la
 * carta **forno**, la **friggi**trice ad aria, il sof**fritto**, l'aglio che
 * "si frigge un attimo". Quindi prima si tolgono quelle, poi si cerca.
 */
export const COTTURE = [
  'forno',
  'fritto',
  'griglia',
  'vapore',
  'frullatore',
  'pressione',
  'microonde',
  'friggitrice_aria',
  'robot',
  // Non e' uno strumento: e' il fritto che in friggitrice ad aria non viene,
  // perche' la pastella cola prima di fare la crosta.
  'pastella',
] as const
export type Cottura = (typeof COTTURE)[number]

/** Con cosa si cucina. I fornelli si danno per scontati. */
export const STRUMENTI = [
  'forno',
  'friggitrice_aria',
  'griglia',
  'vapore',
  'frullatore',
  'pressione',
  'microonde',
  'robot',
] as const
export type Strumento = (typeof STRUMENTI)[number]

/** Quello che contiene la parola giusta e vuol dire un'altra cosa. */
const RUMORE = [
  /cart[ae]\s+(?:da|per|per il|di)?\s*forno/g,
  /(?:teglia|teglie|pirofila|leccarda|placca|stampo|griglia|guanti?)\s+(?:da|del|per il|di)\s+forno/g,
  /forno\s+(?:spento|tiepido)/g,
  /cart[ae]\s+(?:per|da)\s+fritt\w+/g,
]

const ARIA = /friggitrice\s+ad\s+aria|air\s?fryer|friggitrice\s+senza\s+olio/
const MICROONDE = /(?:forno\s+a(?:l)?\s+)?micro\s?onde/g

/** Le cose che si friggono da sole nel nome del piatto. */
const TITOLO_FRITTO =
  /\bfritt[oaei]\b|\bfrittur|\bfrittell|\bcotolett|\bcrocchett|\bsuppl[iì]\b|\baranci?n[ei]\b|\bpanzerott|\btempura\b|\bpastella\b|\bcordon bleu\b|\bin carrozza\b|\bcrocch[eè]\b|\bpanell[ei]\b|\bchips\b|\bpatatine\b|\balla milanese\b|\bnugget/

/** Dette nel titolo, valgono piu' di tutto il resto. */
const TITOLO_NON_FRITTO = /al forno|non fritt|senza friggere|\blight\b|friggitrice ad aria|air\s?fryer/

/** Friggere un attimo un odore nell'olio e' un soffritto, non una frittura. */
const UN_SOFFRITTO =
  /\b(?:frigg\w*|fritt[oaei])\b[^.;]{0,40}\b(?:aglio|cipoll\w+|scalogn\w+|porr[oi]|salvia|rosmarino|capper\w+|guanciale|pancetta|speck|prezzemolo|peperoncin\w+)\b/g

const PASSI_FRITTO =
  /\bfrigg(?:ere|ete|etel[aei]|eteli|i|ile|ili|iamo|ono)\b|\bfrittur[ae]\b|\bolio\s+(?:di\s+\w+\s+)?(?:ben\s+|molto\s+)?bollente\b|\babbondante olio (?:di semi|caldo|bollente|per)|\bimmerge\w+ nell['’ ]olio|\bfritt[oaei]\b/

const PASTELLA = /\bpastella\b|\btempura\b|\bpastellat/
const INGREDIENTE_FRITTO = /\bper\s+(?:la\s+)?(?:friggere|frittura)\b/

const FORNO = /\bforno\b|\binforn|\bgratin(?!at[oa] a freddo)/
const GRIGLIA = /\bgriglia\w*|\bgrigliat\w*|\bbistecchiera\b|\bpiastra\b|\ball[ae] brace\b|\bbarbecue\b|\bbbq\b/
const VAPORE = /\ba vapore\b|\bal vapore\b|\bvaporiera\b/
const FRULLATORE = /\bfrulla(?:re|te|tel\w+|tore|ndo|t[oaei]|)?\b|\bminipimer\b|\bmixer\b|\bmixat\w*|\bcutter\b|\btritatutto\b/
const PRESSIONE = /pentola a pressione/
const ROBOT = /\bbimby\b|\bthermomix\b|\bvaroma\b|\bmonsieur cuisine\b/

const pulito = (t: string) => t.toLowerCase().replace(/\s+/g, ' ')

export function cottureDi(titolo: string, passaggi: string[], righe: string[] = []): Cottura[] {
  const nome = pulito(titolo).replace(MICROONDE, ' microonde ')
  const ingredienti = pulito(righe.join(' ; '))
  const conAria = ARIA.test(nome) || ARIA.test(pulito(passaggi.join(' ')))

  let testo = pulito(passaggi.join(' ')).replace(new RegExp(ARIA.source, 'g'), ' ')
  const microonde = MICROONDE.test(testo) || nome.includes('microonde')

  MICROONDE.lastIndex = 0
  testo = testo.replace(MICROONDE, ' ')
  for (const r of RUMORE) testo = testo.replace(r, ' ')

  const senzaOdori = testo.replace(UN_SOFFRITTO, ' ')
  const tutto = `${nome} . ${testo}`
  const trovate = new Set<Cottura>()

  if (FORNO.test(tutto)) trovate.add('forno')
  if (GRIGLIA.test(tutto)) trovate.add('griglia')
  if (VAPORE.test(tutto)) trovate.add('vapore')
  if (FRULLATORE.test(tutto)) trovate.add('frullatore')
  if (PRESSIONE.test(tutto)) trovate.add('pressione')
  if (ROBOT.test(tutto)) trovate.add('robot')
  if (conAria) trovate.add('friggitrice_aria')

  const fritto =
    INGREDIENTE_FRITTO.test(ingredienti) ||
    PASSI_FRITTO.test(senzaOdori) ||
    // Il titolo da solo basta quando il procedimento non dice il contrario:
    // una cotoletta infornata e' una cotoletta al forno.
    (TITOLO_FRITTO.test(nome) && !trovate.has('forno') && !conAria)

  if (fritto && !TITOLO_NON_FRITTO.test(nome)) {
    trovate.add('fritto')
    if (PASTELLA.test(tutto)) trovate.add('pastella')
  }

  // Sciogliere il burro al microonde non fa una ricetta al microonde: conta
  // solo se e' nel titolo o se non c'e' altro.
  const altro = /\bpadella|\bpentola|\bcasseruola|\btegame|\bfuoco|\bfiamma/.test(testo)

  if (nome.includes('microonde') || (microonde && !altro && trovate.size === 0)) {
    trovate.add('microonde')
  }

  return COTTURE.filter((c) => trovate.has(c))
}
