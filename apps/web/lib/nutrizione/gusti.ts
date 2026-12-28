import { SENZA_LATTOSIO, VOCABOLARIO } from '@prontooo/db/alimenti'

/**
 * Cosa non ti piace, alimento per alimento.
 *
 * Al contrario di com'era: prima si chiedeva di spuntare quello che usi, cioe'
 * quasi tutto. Quello che non piace a qualcuno sono cinque o sei cose, e
 * dirle costa dieci secondi.
 *
 * Due casi, e la differenza e' in cucina prima che nel codice. Se una cosa
 * **fa il piatto** - le melanzane nella parmigiana - la ricetta non si
 * propone. Se **insaporisce e basta** - l'aglio nel soffritto, i capperi in un
 * sugo - la ricetta regge anche senza: resta, e accanto c'e' scritto di
 * lasciarlo fuori. Altrimenti chi non sopporta l'aglio perderebbe mezzo
 * ricettario per uno spicchio.
 */

/** Insaporiscono e non stanno nel vocabolario: si trovano per parola. */
export const AROMI: Record<string, RegExp> = {
  Aglio: /\baglio\b/i,
  Basilico: /\bbasilico\b/i,
  Cannella: /\bcannella\b/i,
  Capperi: /\bcapper[io]\b/i,
  Coriandolo: /\bcoriandolo\b/i,
  Cumino: /\bcumino\b/i,
  Curcuma: /\bcurcuma\b/i,
  Curry: /\bcurry\b/i,
  Menta: /\bment(a|uccia)\b/i,
  'Noce moscata': /\bnoce moscata\b/i,
  Peperoncino: /\bpeperoncin[oi]\b/i,
  Prezzemolo: /\bprezzemolo\b/i,
  Rosmarino: /\brosmarino\b/i,
  Salvia: /\bsalvia\b/i,
  Senape: /\bsenape\b/i,
  Vino: /(?<!aceto di )\bvino\b/i,
  Zenzero: /\bzenzero\b/i,
}

/**
 * Stanno nel vocabolario, ma in una ricetta possono essere anche solo un
 * sapore: la cipolla del soffritto, due olive per condire.
 */
const ANCHE_SAPORE: Record<string, RegExp> = {
  Alici: /\b(acciugh[ea]|alic[ei])\b/i,
  Cipolla: /\bcipoll[ae]\b/i,
  Cipollotto: /\bcipollott[oi]\b/i,
  Limone: /\blimon[ei]\b/i,
  'Olive nere': /\bolive\b/i,
  'Olive verdi': /\bolive\b/i,
  Scalogno: /\bscalogn[oi]\b/i,
  Sedano: /\bsedano\b(?! rapa)/i,
  'Aceto balsamico': /\baceto balsamico\b/i,
}

/** Quelli che si tolgono piu' spesso: un tocco ne segna piu' di uno. */
export const TOLTI_SPESSO: { id: string; nome: string; dentro: string[] }[] = [
  { id: 'funghi', nome: 'Funghi', dentro: ['Funghi', 'Funghi porcini'] },
  { id: 'aglio', nome: 'Aglio', dentro: ['Aglio'] },
  {
    id: 'cipolla',
    nome: 'Cipolla',
    dentro: ['Cipolla', 'Cipolline borettane', 'Cipollotto', 'Scalogno'],
  },
  { id: 'melanzane', nome: 'Melanzane', dentro: ['Melanzane'] },
  { id: 'peperoni', nome: 'Peperoni', dentro: ['Peperoni'] },
  { id: 'olive', nome: 'Olive', dentro: ['Olive nere', 'Olive verdi'] },
  { id: 'capperi', nome: 'Capperi', dentro: ['Capperi'] },
  { id: 'finocchi', nome: 'Finocchi', dentro: ['Finocchi'] },
  {
    id: 'cavoli',
    nome: 'Cavoli e broccoli',
    dentro: [
      'Broccoli',
      'Cavolfiore',
      'Cavolini di Bruxelles',
      'Cavolo cappuccio',
      'Cavolo nero',
      'Cavolo viola',
      'Verza',
    ],
  },
  { id: 'formaggi', nome: 'Formaggi forti', dentro: ['Gorgonzola', 'Taleggio', 'Pecorino', 'Caprino'] },
  { id: 'cozze', nome: 'Cozze e vongole', dentro: ['Cozze', 'Vongole'] },
  {
    id: 'polpo',
    nome: 'Polpo e calamari',
    dentro: ['Polpo', 'Calamari', 'Seppie', 'Totani', 'Moscardini'],
  },
  { id: 'alici', nome: 'Alici e sardine', dentro: ['Alici', 'Sardine'] },
  { id: 'agnello', nome: 'Agnello', dentro: ['Agnello'] },
  { id: 'coniglio', nome: 'Coniglio', dentro: ['Coniglio'] },
  { id: 'cavallo', nome: 'Cavallo', dentro: ['Fettina di cavallo', 'Filetto di cavallo'] },
  { id: 'tofu', nome: 'Tofu e simili', dentro: ['Tofu', 'Tempeh', 'Seitan'] },
  { id: 'avocado', nome: 'Avocado', dentro: ['Avocado', 'Guacamole'] },
  { id: 'piccante', nome: 'Piccante', dentro: ['Peperoncino', 'Nduja'] },
  { id: 'uvetta', nome: 'Uvetta', dentro: ['Uvetta'] },
]

export type VoceGusti = { nome: string; gruppo: string; etichette: string[] }

const GEMELLI = new Set(Object.values(SENZA_LATTOSIO))

/** Tutto quello che si puo' dire di non volere, una volta sola. */
export const SI_TOLGONO: VoceGusti[] = [
  ...VOCABOLARIO.filter((a) => !GEMELLI.has(a.nome)).map((a) => ({
    nome: a.nome,
    gruppo: a.gruppo as string,
    etichette: (a.etichette ?? []) as string[],
  })),
  ...Object.keys(AROMI).map((nome) => ({ nome, gruppo: 'aroma', etichette: [] })),
].sort((a, b) => a.nome.localeCompare(b.nome, 'it'))

/**
 * Le risposte di un modulo. Un gruppo spuntato vale per quello che contiene:
 * cosi' funziona anche senza JavaScript.
 *
 * `altri` sono gli alimenti aggiunti da soli leggendo le ricette: stanno nel
 * database e non nel vocabolario, e senza un "no" detto li' si perderebbe.
 */
export function leggiDaEvitare(dati: FormData, altri: string[] = []): string[] {
  const no = new Set(dati.getAll('evita').map(String))

  for (const t of TOLTI_SPESSO) {
    if (dati.get(`evita-insieme-${t.id}`) === 'si') t.dentro.forEach((n) => no.add(n))
  }

  return [...new Set([...SI_TOLGONO.map((v) => v.nome), ...altri])].filter((n) => no.has(n))
}

/** Il riassunto, coi nomi corti quando un gruppo e' tolto per intero. */
export function riassunto(daEvitare: string[]): string[] {
  const resta = new Set(daEvitare)
  const nomi: string[] = []

  for (const t of TOLTI_SPESSO) {
    if (!t.dentro.every((n) => resta.has(n))) continue

    nomi.push(t.nome)
    t.dentro.forEach((n) => resta.delete(n))
  }

  return [...nomi, ...resta]
}

/**
 * Quello che non ti piace e che in questa ricetta insaporisce e basta.
 *
 * Guarda solo le righe senza un alimento collegato: sono quelle che chi ha
 * letto la ricetta ha segnato come sapore, e che si possono lasciare fuori.
 */
export function daLasciareFuori(righe: string[], daEvitare: string[]): string[] {
  const fuori = daEvitare.filter((n) => {
    const parola = AROMI[n] ?? ANCHE_SAPORE[n]

    return parola !== undefined && righe.some((r) => parola.test(r))
  })
  // "Olive nere e olive verdi" per una riga sola che dice "olive".
  const nomi = fuori.map((n) => (n.startsWith('Olive ') ? 'olive' : n.toLowerCase()))

  return [...new Set(nomi)]
}

/** "aglio, menta e capperi" */
export function elenco(nomi: string[]): string {
  return nomi.length < 2 ? (nomi[0] ?? '') : `${nomi.slice(0, -1).join(', ')} e ${nomi.at(-1)}`
}
