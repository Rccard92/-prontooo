import type { PostoRicetta } from '../../schema'

import { CONTORNI } from './contorni'
import { DOMENICA, PIZZE } from './domenica'
import { PRIMI } from './primi'
import { SECONDI } from './secondi'
import { UNICI } from './unici'

/**
 * Le ricette scritte da noi.
 *
 * Il catalogo raccolto dai siti e' largo ma storto: tanta pasta, tanti piatti
 * delle feste, pochi secondi semplici e quasi niente contorni. E una dieta la
 * fanno proprio quelli - una fettina e i broccoletti - che nessun sito
 * pubblica perche' non sono "una ricetta". Allora li scriviamo, partendo dagli
 * ingredienti e dai grammi: qui non c'e' niente di copiato da nessuno.
 *
 * Una ricetta si scrive cosi':
 *
 *     # id-che-non-cambia | ruolo | minuti | Titolo
 *     Alimento 150, Alimento 8 + sale, prezzemolo
 *     Un passo per riga.
 *
 * I grammi sono per **una** persona, crudi, e i nomi sono quelli del
 * vocabolario ("Olio" vale l'extravergine). Dopo il `+` c'e' quello che
 * insaporisce e non si pesa. Calorie e proteine non si scrivono: si calcolano,
 * e i test rifiutano una ricetta che non rispetta la carta che promette.
 *
 * L'id e' la sua identita' nel database: cambiarlo vuol dire una ricetta nuova.
 */
export const RUOLI_NOSTRI = ['primo', 'secondo', 'piatto_unico', 'contorno', 'pizza'] as const

export type Nostra = {
  id: string
  ruolo: (typeof RUOLI_NOSTRI)[number]
  minuti: number
  titolo: string
  ingredienti: { nome: string; grammi: number }[]
  libere: string[]
  passaggi: string[]
}

export const FONTE_NOSTRA = 'èProntooo'
export const PREFISSO_NOSTRE = 'prontooo://ricetta/'

/** Le nostre non hanno una pagina altrove: il link alla fonte non si mostra. */
export function eNostra(fonteUrl: string | null | undefined): boolean {
  return fonteUrl?.startsWith(PREFISSO_NOSTRE) ?? false
}

const SOPRANNOMI: Record<string, string> = { Olio: 'Olio extravergine di oliva' }
const apostrofi = (s: string) => s.replaceAll("'", '’')

export function leggiNostre(testo: string): Nostra[] {
  return testo
    .split(/^# /m)
    .slice(1)
    .map((blocco) => {
      const [testata = '', righe = '', ...passi] = blocco.trim().split('\n')
      const [id = '', ruolo = '', minuti = '', titolo = ''] = testata.split('|').map((x) => x.trim())
      const [pesati = '', libere = ''] = righe.split(' + ')
      const ingredienti = pesati.split(', ').map((x) => {
        const m = x.trim().match(/^(.+) (\d+)$/)

        if (!m) throw new Error(`${id}: non capisco l'ingrediente "${x}"`)

        return { nome: SOPRANNOMI[m[1]!] ?? m[1]!, grammi: Number(m[2]) }
      })

      if (!(RUOLI_NOSTRI as readonly string[]).includes(ruolo)) throw new Error(`${id}: ruolo "${ruolo}"`)

      return {
        id,
        ruolo: ruolo as Nostra['ruolo'],
        minuti: Number(minuti),
        titolo: apostrofi(titolo),
        ingredienti,
        libere: libere.split(', ').map((x) => apostrofi(x.trim())).filter(Boolean),
        passaggi: passi.map((p) => apostrofi(p.trim())).filter(Boolean),
      }
    })
}

export const NOSTRE: Nostra[] = [SECONDI, CONTORNI, PRIMI, UNICI, DOMENICA, PIZZE].flatMap(leggiNostre)

/** I primi che aspettano un secondo: da soli hanno poche proteine. */
export const DELLA_DOMENICA = new Set(leggiNostre(DOMENICA).map((r) => r.id))

/** I posti di una ricetta nostra: per ogni ruolo, l'alimento che pesa di piu'. */
export function minimiDi(
  ingredienti: { alimento: { id: number; nome: string; gruppo: string; ruoli: string[] }; grammi: number }[],
): PostoRicetta[] {
  const perRuolo = new Map<string, (typeof ingredienti)[number]>()

  for (const i of ingredienti) {
    const ruolo = i.alimento.ruoli[0]

    if (ruolo && i.grammi > (perRuolo.get(ruolo)?.grammi ?? 0)) perRuolo.set(ruolo, i)
  }

  return [...perRuolo.entries()]
    .sort((a, b) => b[1].grammi - a[1].grammi)
    .slice(0, 4)
    .map(([ruolo, { alimento }]) => ({
      chiave: ruolo,
      ruolo,
      gruppi: [alimento.gruppo],
      alimentoId: alimento.id,
      nome: alimento.nome,
      ...(['grasso', 'semi', 'spalmabile'].includes(ruolo) ? { facoltativo: true } : {}),
    }))
}
