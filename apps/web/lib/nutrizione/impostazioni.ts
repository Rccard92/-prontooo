import type { Etichetta, FasciaPasto, RuoloPasto } from '@prontooo/db/alimenti'

/**
 * Le impostazioni nutrizionali.
 *
 * Non tolgono alimenti - quello lo fanno le esclusioni - ma spostano le
 * proporzioni fra i ruoli. La proteica alza la proteina e abbassa la base,
 * quella per dimagrire taglia i grassi aggiunti. Se ne sceglie una sola.
 */
export type Impostazione = {
  id: string
  nome: string
  spiega: string
  /** Moltiplicatori sulla porzione, per ruolo. */
  pesi: Partial<Record<RuoloPasto, number>>
  /** Moltiplicatori che valgono solo in una fascia. */
  pesiPerFascia?: Partial<Record<FasciaPasto, Partial<Record<RuoloPasto, number>>>>
  /** Etichette che questa impostazione esclude a prescindere. */
  escludi?: Etichetta[]
  /** Etichette da preferire quando si sceglie fra piu' alimenti ammessi. */
  preferisci?: Etichetta[]
}

export const IMPOSTAZIONI: Impostazione[] = [
  {
    id: 'equilibrata',
    nome: 'Equilibrata',
    spiega: 'Porzioni standard, un po’ di tutto a ogni pasto.',
    pesi: {},
  },
  {
    id: 'proteica',
    nome: 'Proteica',
    spiega: 'Più proteina, meno base. Spuntini che saziano.',
    pesi: { proteina: 1.3, base: 0.7 },
    preferisci: ['proteico'],
  },
  {
    id: 'dimagrire',
    nome: 'Per dimagrire',
    spiega: 'Meno grassi aggiunti e meno base, più verdura. Niente fritti.',
    pesi: { grasso: 0.5, base: 0.7, verdura: 1.4 },
    escludi: ['fritto'],
  },
  {
    id: 'piu_verdure',
    nome: 'Più verdure',
    spiega: 'La verdura raddoppia, la base si ridimensiona.',
    pesi: { verdura: 1.6, base: 0.8 },
  },
  {
    id: 'leggera_sera',
    nome: 'Leggera la sera',
    spiega: 'Pranzo normale, cena senza base e con più verdura.',
    pesi: {},
    pesiPerFascia: { cena: { base: 0.4, verdura: 1.4, proteina: 1.1 } },
  },
]

export function impostazione(id: string): Impostazione {
  return IMPOSTAZIONI.find((i) => i.id === id) ?? IMPOSTAZIONI[0]!
}

export type Esclusione = { id: Etichetta; nome: string; spiega: string }

/**
 * Quello che ti fa male. In ordine di frequenza, coi due piu' comuni in testa.
 *
 * `latte` sta accanto a `lattosio` e non e' un doppione: chi non digerisce il
 * lattosio mangia la mozzarella delattosata, chi e' allergico al latte no.
 */
export const ALLERGIE: Esclusione[] = [
  { id: 'lattosio', nome: 'Lattosio', spiega: 'Latte, yogurt, formaggi freschi, e i salumi che lo contengono' },
  { id: 'glutine', nome: 'Glutine', spiega: 'Grano, orzo, farro, avena e tutto quello che ne deriva' },
  { id: 'latte', nome: 'Latte, allergia', spiega: 'Via anche i prodotti senza lattosio e gli stagionati' },
  { id: 'uova', nome: 'Uova', spiega: 'Uova, pasta all’uovo, maionese, molti dolci' },
  { id: 'pesce', nome: 'Pesce', spiega: 'Tutto il pesce, coi molluschi e i crostacei' },
  { id: 'crostacei', nome: 'Crostacei', spiega: 'Gamberi, scampi, granchio. Il resto del pesce rimane' },
  { id: 'molluschi', nome: 'Molluschi', spiega: 'Cozze, vongole, calamari, polpo, seppie' },
  { id: 'frutta_guscio', nome: 'Frutta a guscio', spiega: 'Noci, mandorle, nocciole, pistacchi. Per prudenza anche arachidi e sesamo' },
  { id: 'arachidi', nome: 'Arachidi', spiega: 'Arachidi, il loro burro e il loro olio' },
  { id: 'soia', nome: 'Soia', spiega: 'Tofu, edamame, salsa di soia, e il cioccolato con la lecitina' },
  { id: 'sesamo', nome: 'Sesamo', spiega: 'Semi, tahina, hummus' },
]

/** Quello che scegli tu. */
export const SCELTE: Esclusione[] = [
  { id: 'non_vegetariano', nome: 'Vegetariano', spiega: 'Niente carne e niente pesce. Uova e formaggi restano' },
  { id: 'non_vegano', nome: 'Vegano', spiega: 'Niente di origine animale, nemmeno uova, latte e miele' },
  { id: 'maiale', nome: 'Senza maiale', spiega: 'Carne di maiale e salumi che ne derivano' },
  { id: 'carne_rossa', nome: 'Senza carne rossa', spiega: 'Manzo, vitello, maiale, cavallo' },
  { id: 'pane', nome: 'Senza pane', spiega: 'Pane, fette biscottate, crackers, grissini, piadine' },
  { id: 'zuccheri', nome: 'Senza zuccheri aggiunti', spiega: 'Miele, marmellate zuccherate, cioccolato, biscotti' },
]

/** Tutto quello che si puo' togliere per intero. */
export const ESCLUSIONI: Esclusione[] = [...ALLERGIE, ...SCELTE]

/** Ha segnato qualcosa che gli fa male? Allora niente stime sugli allergeni. */
export function haAllergie(esclusioni: string[]): boolean {
  return ALLERGIE.some((a) => esclusioni.includes(a.id))
}
