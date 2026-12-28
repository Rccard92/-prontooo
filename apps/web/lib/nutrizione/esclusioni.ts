import { SENZA_LATTOSIO } from '@prontooo/db/alimenti'

import { haAllergie } from './impostazioni'

/**
 * Le esclusioni: l'unico punto da cui si decide se un alimento puo' entrare.
 *
 * Erano applicate in un posto solo - le sostituzioni - e da nessun'altra
 * parte. Chi toglieva il pesce se lo ritrovava a cena, perche' il compositore
 * non le guardava proprio. Adesso tutto passa di qui, e chi aggiunge un pezzo
 * nuovo che sceglie alimenti trova questa funzione sulla strada.
 *
 * Sono **rigide** per definizione: un'esclusione non e' una preferenza, e' una
 * cosa che non deve comparire. Chi ha un'allergia vera deve potersi fidare, e
 * "quasi mai" non e' fidarsi.
 *
 * Un elenco di esclusioni tiene insieme due cose: le etichette ("pesce") e i
 * singoli alimenti che non ti piacciono ("=Melanzane"). Viaggiano insieme
 * apposta: chi sceglie il cibo ha gia' in mano quell'elenco, e cosi' non c'e'
 * un secondo filtro da ricordarsi. `nonMangia` lo costruisce dal profilo.
 */
export type ConEtichette = { nome?: string; etichette: string[] }

const SINGOLO = '='

/** Tutto quello che questa persona non mangia: le categorie e i singoli. */
export function nonMangia(
  p: { esclusioni: string[]; daEvitare: string[] } | null | undefined,
): string[] {
  if (!p) return []

  const no = new Set(p.daEvitare)

  // Il gemello senza lattosio di una cosa che non ti piace non ti piace: vale
  // quando hai tolto tutti quelli da cui puo' arrivare.
  for (const gemello of new Set(Object.values(SENZA_LATTOSIO))) {
    const originali = Object.keys(SENZA_LATTOSIO).filter((k) => SENZA_LATTOSIO[k] === gemello)

    if (originali.every((o) => no.has(o))) no.add(gemello)
  }

  return [
    ...p.esclusioni,
    // Di un ingrediente aggiunto da solo gli allergeni sono una stima, e con
    // un'allergia non si scommette: resta fuori finche' non lo si controlla.
    ...(haAllergie(p.esclusioni) ? ['da_controllare'] : []),
    ...[...no].map((n) => SINGOLO + n),
  ]
}

/** I nomi dei singoli alimenti dentro un elenco di esclusioni. */
export function singoli(esclusioni: string[]): string[] {
  return esclusioni.filter((e) => e.startsWith(SINGOLO)).map((e) => e.slice(SINGOLO.length))
}

/** Le sole etichette dentro un elenco di esclusioni. */
export function categorie(esclusioni: string[]): string[] {
  return esclusioni.filter((e) => !e.startsWith(SINGOLO))
}

/** L'alimento e' ammesso con queste esclusioni? Quello che non conosciamo passa. */
export function ammesso(alimento: ConEtichette | null | undefined, esclusioni: string[]): boolean {
  if (!alimento || esclusioni.length === 0) return true
  if (alimento.nome !== undefined && esclusioni.includes(SINGOLO + alimento.nome)) return false

  return !alimento.etichette.some((e) => esclusioni.includes(e))
}

/** Tiene solo quello che puo' entrare. */
export function ammessi<T>(
  elenco: T[],
  esclusioni: string[],
  alimentoDi: (voce: T) => ConEtichette | null | undefined,
): T[] {
  return esclusioni.length === 0 ? elenco : elenco.filter((v) => ammesso(alimentoDi(v), esclusioni))
}
