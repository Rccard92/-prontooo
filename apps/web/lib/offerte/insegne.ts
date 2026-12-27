import type { Supermercato } from '@prontooo/db'

/**
 * I supermercati fra cui scegliere.
 *
 * Due specie. Quelle con un volantino solo per tutta Italia si scelgono e
 * basta. Quelle dove il volantino cambia da negozio a negozio - cooperative e
 * affiliati - chiedono l'indirizzo del volantino del **tuo** negozio: senza,
 * mostrerei prezzi che non sono quelli che paghi, e quindi non li mostro.
 *
 * `domini` e' anche la serratura: l'indirizzo lo scrive una persona e lo apre
 * il worker, quindi si accettano solo i siti dell'insegna.
 */
export type Insegna = {
  nome: string
  /** Come sta scritta nei nomi dei campi. */
  id: string
  sigla: string
  /** Colori presi dall'insegna vera: per strada la si riconosce da li'. */
  fondo: string
  testo: string
  home: string
  domini: string[]
  perNegozio: boolean
}

function voce(
  nome: string,
  sigla: string,
  fondo: string,
  testo: string,
  domini: string[],
  perNegozio = false,
): Insegna {
  const id = nome
    .normalize('NFD')
    .replace(/[^a-z]/gi, '')
    .toLowerCase()

  return { nome, id, sigla, fondo, testo, domini, perNegozio, home: `https://www.${domini[0]}/` }
}

export const INSEGNE: Insegna[] = [
  voce('Lidl', 'Li', '#0050aa', '#fff000', ['lidl.it']),
  voce('Eurospin', 'Eu', '#1d3f94', '#ffd800', ['eurospin.it', 'eurospin.com']),
  voce('MD', 'MD', '#ffd500', '#b3121a', ['mdspa.it']),
  voce('Aldi', 'Al', '#001e78', '#7fd4f7', ['aldi.it']),
  voce('Penny', 'Pe', '#cd1719', '#ffdd00', ['penny.it']),
  voce('Todis', 'To', '#c8102e', '#ffffff', ['todis.it']),
  voce('Conad', 'Co', '#ffd400', '#b3121a', ['conad.it'], true),
  voce('Coop', 'Cp', '#d01f27', '#ffffff', ['coop.it', 'e-coop.it', 'coopalleanza3-0.it', 'coopfirenze.it', 'unicooptirreno.it', 'novacoop.it', 'cooplombardia.it', 'coopliguria.it'], true),
  voce('Carrefour', 'Ca', '#1e4fa3', '#ffffff', ['carrefour.it'], true),
  voce('Esselunga', 'Es', '#00539f', '#ffffff', ['esselunga.it'], true),
  voce('Pam', 'Pa', '#00753a', '#ffffff', ['pampanorama.it'], true),
  voce('Despar', 'De', '#00703a', '#ffffff', ['despar.it'], true),
  voce('Decò', 'Dé', '#c8102e', '#ffffff', ['supermercatideco.it'], true),
  voce('Crai', 'Cr', '#c4001a', '#ffffff', ['craiweb.it'], true),
  voce('Famila', 'Fa', '#c8102e', '#ffffff', ['famila.it'], true),
]

export function insegnaDi(nome: string): Insegna | null {
  return INSEGNE.find((i) => i.nome === nome) ?? null
}

/**
 * L'indirizzo del volantino, se e' del sito dell'insegna. Altrimenti niente.
 *
 * Il confronto e' sul nome del sito e non "contiene": `conad.it.altro.com`
 * contiene `conad.it` e non e' Conad.
 */
export function linkValido(insegna: Insegna, grezzo: string): string | null {
  const testo = grezzo.trim()

  if (testo.length === 0 || testo.length > 500) return null

  let url: URL

  try {
    url = new URL(/^https?:\/\//i.test(testo) ? testo : `https://${testo}`)
  } catch {
    return null
  }

  if (url.port !== '' || url.username !== '' || url.password !== '') return null

  const sito = url.hostname.toLowerCase()

  if (!insegna.domini.some((d) => sito === d || sito.endsWith(`.${d}`))) return null

  url.protocol = 'https:'
  url.hash = ''

  return url.toString()
}

/** Quello che hai spuntato, letto dal form del benvenuto o del profilo. */
export function leggiSupermercati(campo: (nome: string) => string | null): {
  scelti: Supermercato[]
  /** Insegne col link che non e' del loro sito: si dice, non si tace. */
  linkSbagliati: string[]
} {
  const scelti: Supermercato[] = []
  const linkSbagliati: string[] = []

  for (const i of INSEGNE) {
    if (campo(`supermercato-${i.id}`) !== 'si') continue

    const negozio = (campo(`negozio-${i.id}`) ?? '').trim().slice(0, 80) || null
    const grezzo = (campo(`link-${i.id}`) ?? '').trim()
    const url = i.perNegozio && grezzo ? linkValido(i, grezzo) : null

    if (i.perNegozio && grezzo && url === null) linkSbagliati.push(i.nome)

    scelti.push({ insegna: i.nome, negozio: i.perNegozio ? negozio : null, url })
  }

  return { scelti, linkSbagliati }
}

export function erroreLink(insegne: string[]): string {
  return `Il link di ${insegne.join(' e ')} non è del suo sito. Aprilo dal sito dell'insegna e copialo da lì.`
}

/**
 * Questo volantino e' di un negozio dove vai?
 *
 * Senza scelte valgono tutti. Un volantino caricato a mano (`fonte` nulla)
 * vale per chi va in quell'insegna. Uno scaricato, per le insegne che cambiano
 * da negozio a negozio, vale solo se viene dal tuo.
 */
export function eTuo(
  volantino: { insegna: string; fonte: string | null },
  scelti: Supermercato[],
): boolean {
  if (scelti.length === 0) return true

  const suo = scelti.find((s) => s.insegna === volantino.insegna)

  if (!suo) return false
  if (volantino.fonte === null) return true

  return insegnaDi(suo.insegna)?.perNegozio ? suo.url === volantino.fonte : true
}

export type Fonte = { insegna: string; radice: string; puntoVendita: string | null }

/** Le pagine che il worker deve guardare: una per negozio, senza doppioni. */
export function fontiDa(scelte: Supermercato[][]): Fonte[] {
  const per = new Map<string, Fonte>()

  for (const s of scelte.flat()) {
    const insegna = insegnaDi(s.insegna)
    const radice = insegna?.perNegozio ? s.url : insegna?.home

    if (radice && !per.has(radice)) {
      per.set(radice, { insegna: s.insegna, radice, puntoVendita: s.negozio })
    }
  }

  return [...per.values()]
}
