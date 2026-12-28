import type { Fabbisogno } from '../nutrizione/fabbisogno'
import { QUOTA_FASCIA, QUOTA_PROTEINE, bersagliPerFascia } from '../nutrizione/fabbisogno'

import type { Componente } from './modello'
import {
  type Contesto,
  type Piatto,
  ammissibile,
  cartaDelPiatto,
  giornoDellaSettimana,
  nutrientiDelPiatto,
  ultimaVolta,
} from './piatti-scelti'

/**
 * Le abitudini: la pizza del sabato sera, il pranzo della domenica.
 *
 * Non sono sgarri da recuperare e non sono eccezioni da nascondere: ci sono
 * tutte le settimane, quindi il piano le sa e ci gira intorno. Nel giorno
 * della pizza gli altri pasti sono un po' piu' piccoli; la domenica il pranzo
 * e' grande e la cena no. Le calorie del giorno restano quelle.
 *
 * Le accende chi mangia: di partenza sono spente.
 */
export type Abitudini = {
  /** La sera della pizza, 0 = lunedi'. */
  pizza?: number | null
  /** La domenica a pranzo primo e secondo, e la sera leggeri. */
  domenica?: boolean
}

const DOMENICA = 6

/** Quello che arriva dal profilo, o da un modulo: si tiene solo quello che ha senso. */
export function leggiAbitudini(campo: (nome: string) => unknown): Abitudini {
  const grezzo = campo('pizza')
  const giorno = typeof grezzo === 'string' && /^[0-6]$/.test(grezzo) ? Number(grezzo) : null

  return { pizza: giorno, domenica: campo('domenica') === 'si' }
}

export function serataPizza(a: Abitudini | null | undefined, data: string): boolean {
  return a?.pizza != null && a.pizza === giornoDellaSettimana(data)
}

/** Se la domenica il pranzo te lo porti dietro, non e' quel pranzo li'. */
export function pranzoDellaDomenica(
  a: Abitudini | null | undefined,
  data: string,
  giorniFuori: number[] = [],
): boolean {
  return a?.domenica === true && giornoDellaSettimana(data) === DOMENICA && !giorniFuori.includes(DOMENICA)
}

// ─── La pizza ───────────────────────────────────────────────────────────────

export const eUnaPizza = (nome: string) => /^Pizza\b/.test(nome)

/** Il pasto e' la pizza: non si pesa, non si compra e non le si chiede la verdura. */
export function eLaPizza(previsti: Pick<Componente, 'nome' | 'da'>[]): boolean {
  return previsti.some((c) => !c.da && eUnaPizza(c.nome))
}

/** La prima che puoi mangiare: margherita, senno' quella che le somiglia di piu'. */
export function scegliPizza(pizze: Piatto[], c: Contesto): Piatto | null {
  return pizze.find((p) => ammissibile(p, 'cena', { ...c, strumenti: null, minuti: {} })) ?? null
}

/** Una pizza e' una pizza: i grammi non si aggiustano. */
export function serviPizza(p: Piatto): Componente[] {
  return p.ingredienti.map(({ alimento: a, grammi }) => ({
    ruolo: a.ruoli[0] ?? 'base',
    alimentoId: a.id,
    nome: a.nome,
    quantita: grammi,
    unita: a.unita,
  }))
}

/** Sotto questa parte del solito un pasto non scende: non si digiuna per la pizza. */
const ALMENO = 0.7

/**
 * I bersagli del giorno della pizza: lei prende il suo, gli altri il resto.
 */
export function bersagliConPizza(
  f: Pick<Fabbisogno, 'giornaliero' | 'proteine'>,
  fasce: string[],
  pizza: Piatto,
): Map<string, { kcal: number; proteine: number }> {
  const sua = nutrientiDelPiatto(pizza)
  const solito = bersagliPerFascia(f, fasce)
  const altri = [...solito].filter(([x]) => x !== 'cena')
  const somma = (campo: 'kcal' | 'proteine') => altri.reduce((t, [, b]) => t + b[campo], 0)
  const parte = (campo: 'kcal' | 'proteine', giorno: number) =>
    Math.max(ALMENO, (giorno - sua[campo]) / Math.max(1, somma(campo)))
  const kcal = parte('kcal', f.giornaliero)
  // Le proteine che la pizza non ha si dividono, ma nessun pranzo ne porta il doppio.
  const proteine = Math.min(1.15, parte('proteine', f.proteine))

  return new Map([
    ...altri.map(([x, b]): [string, { kcal: number; proteine: number }] => [
      x,
      { kcal: Math.round(b.kcal * kcal), proteine: Math.round(b.proteine * proteine) },
    ]),
    ['cena', { kcal: Math.round(sua.kcal), proteine: Math.round(sua.proteine) }],
  ])
}

// ─── La domenica ────────────────────────────────────────────────────────────

/** Il pranzo grande e la sera leggera, dette in quote. */
export function bersagliDomenica(f: Pick<Fabbisogno, 'giornaliero' | 'proteine'>, fasce: string[]) {
  return bersagliPerFascia(f, fasce, false, {
    kcal: { ...QUOTA_FASCIA, pranzo: 0.42, cena: 0.23 },
    proteine: { ...QUOTA_PROTEINE, pranzo: 0.4, cena: 0.27 },
  })
}

/** Quanto si puo' stare ai fornelli la domenica. */
const MINUTI_DOMENICA = 90

const RAGU = /rag[uù]|bolognese/i
const SUGO = /sugo|pomodor|sorrentina|amatriciana|\bal forno\b|lasagn|cannelloni|arrabbiata|norma\b/i

/** Fra quanti giorni puo' tornare lo stesso secondo della domenica. */
const SENZA_RIPETERE = 13

/**
 * I primi e i secondi fra cui si sceglie il pranzo della domenica.
 *
 * Pasta col sugo o col ragu', e poi la carne. Chi la carne non la mangia ha il
 * secondo della sua dieta: e' il pranzo a essere in due tempi, non la carne.
 */
export function perLaDomenica(piatti: Piatto[], c: Contesto): { primi: Piatto[]; secondi: Piatto[] } {
  const qui: Contesto = { ...c, minuti: { ...c.minuti, pranzo: Math.max(MINUTI_DOMENICA, c.minuti.pranzo ?? 0) } }
  // Un secondo nasce per la cena: la domenica a pranzo ci va lo stesso.
  const siPuo = (p: Piatto) =>
    ammissibile({ ...p, etichette: { ...p.etichette, fasce: ['pranzo'] } }, 'pranzo', qui)
  const pasta = (p: Piatto) =>
    cartaDelPiatto(p)?.amidi.some((a) => a === 'pasta' || a === 'gnocchi') ?? false
  const conSugo = piatti.filter(
    (p) =>
      p.etichette.portata === 'primo' &&
      (RAGU.test(p.titolo) || SUGO.test(p.titolo)) &&
      // Il secondo arriva dopo: la pasta col pesce chiuderebbe il pranzo.
      !(cartaDelPiatto(p)?.famiglie ?? []).some((f) =>
        ['pesce_bianco', 'pesce_azzurro', 'frutti_di_mare', 'legumi', 'soia'].includes(f),
      ) &&
      siPuo(p),
  )
  // La pasta, se c'e'. Chi non mangia glutine ha la polenta e il risotto.
  const dellaPasta = conSugo.filter(pasta)
  const primi = dellaPasta.length > 0 ? dellaPasta : conSugo
  const onnivora = (c.regime?.dieta ?? 'onnivora') === 'onnivora'
  const secondi = piatti.filter((p) => {
    if (p.etichette.portata !== 'secondo') return false

    const carta = cartaDelPiatto(p)
    const prima = carta?.famiglie[0]

    if (!carta || !prima || carta.amidi.length > 0) return false
    if (onnivora && prima !== 'pollame' && prima !== 'carne_rossa') return false

    return siPuo(p)
  })
  const freschi = (elenco: Piatto[]) => {
    const buoni = elenco.filter((p) => (ultimaVolta(p.chiave, c) ?? 99) > SENZA_RIPETERE)

    return buoni.length > 0 ? buoni : elenco
  }

  return { primi: freschi(primi), secondi: freschi(secondi) }
}

/** La domenica il ragu' viene prima del sugo semplice. */
export const spintaDomenica = (p: Piatto) => (RAGU.test(p.titolo) ? 2.5 : 1)
