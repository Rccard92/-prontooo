import type { Alimento } from '@prontooo/db'
import { type Famiglia, famiglieDi, verduraIn } from '@prontooo/db/carta'

import { FASCE } from '../ricette/fasce'

import { eLaPizza, perLaDomenica, spintaDomenica } from './abitudini'
import type { Componente } from './modello'
import {
  type Contesto,
  type Ingrediente,
  type Piatto,
  adattoAlPeso,
  eLeggera,
  eQuelPiatto,
  peso,
  pesca,
  scegliPiatto,
  urgenzaFamiglia,
  volteInSettimana,
} from './piatti-scelti'
import {
  type Bersaglio,
  famiglieServite,
  fruttoPer,
  mancaUnFrutto,
  nutrientiComponenti,
  pezziAccanto,
  servi,
  vociDi,
} from './servi'

/**
 * Una giornata intera, provata molte volte e tenuta la migliore.
 *
 * Prima si sceglieva un pasto alla volta e quello che usciva usciva: una
 * colazione senza proteine, una pasta al pomodoro, e la sera nessuno poteva
 * piu' rimediare. Una giornata si giudica alla fine, quando si vede tutta.
 * Quindi se ne compongono parecchie, sempre con le stesse regole di scelta, e
 * vince quella in cui i conti tornano meglio.
 *
 * Qui non c'e' il database: entrano piatti e numeri, esce una giornata.
 */
export type PastoComposto = { fascia: string; componenti: Componente[]; ricetta: string | null }

export type Tavolo = {
  piatti: Piatto[]
  contesto: Contesto
  vocabolario: Map<string, Alimento>
  perId: Map<number, Alimento>
}

export type Giornata = {
  /** Le fasce da comporre: quelle gia' mangiate o tenute ferme non ci sono. */
  fasce: string[]
  bersagli: Map<string, Bersaglio>
  /** Quello che oggi e' gia' deciso, e che conta come gli altri. */
  fissi?: PastoComposto[]
  daPortare?: string[]
  /** Il pranzo in due tempi: primo e poi secondo. */
  domenica?: boolean
}

/** Quante giornate si provano. Oltre, il voto migliore quasi non sale piu'. */
const PROVE = 24

/** Oltre questa quota di calorie dai grassi la giornata perde punti. */
const GRASSI_GIORNO = 0.35

const riempi = (perId: Map<number, Alimento>, componenti: Componente[]): Ingrediente[] =>
  vociDi(componenti, perId)

const stringi = (v: number, quanto: number) => Math.min(quanto, Math.max(-quanto, v))

type Domenica = ReturnType<typeof perLaDomenica> | null

/** Il primo e il secondo, scelti insieme. Nullo = uno dei due non c'e'. */
export function pranzoInDueTempi(
  d: Domenica,
  t: Tavolo,
  mangiati: Ingrediente[],
  evita: string[],
  caso: () => number,
): { primo: Piatto; secondo: Piatto } | null {
  const scegli = (elenco: Piatto[], fascia: string, oggi: Ingrediente[]) => {
    const buoni = elenco.filter((p) => !evita.some((k) => eQuelPiatto(p, k)))

    return pesca(
      buoni,
      buoni.map((p) => peso(p, fascia, t.contesto, oggi) * (p.tuo ? 3 : 1) * spintaDomenica(p)),
      caso,
    )
  }
  const primo = d && scegli(d.primi, 'pranzo', mangiati)
  // La carne del ragu' e quella del secondo sono lo stesso pasto: non si
  // chiede al secondo di essere di un'altra famiglia.
  const secondo = d && scegli(d.secondi, 'cena', mangiati)

  return primo && secondo ? { primo, secondo } : null
}

/** Il frutto sta a meta' mattina o a merenda, prima dove non ce n'e' gia'. */
const DOVE_LA_FRUTTA = ['merenda', 'spuntino']

function unaGiornata(t: Tavolo, g: Giornata, domenica: Domenica, caso: () => number) {
  const pasti: PastoComposto[] = [...(g.fissi ?? [])]
  const mangiati = pasti.flatMap((x) => riempi(t.perId, x.componenti))
  const avanzo = { kcal: 0, proteine: 0 }
  let gusto = 0

  const segna = (componenti: Componente[], b: Bersaglio) => {
    const n = nutrientiComponenti(componenti, t.perId)

    avanzo.kcal += b.kcal - n.kcal
    avanzo.proteine += b.proteine - n.proteine
  }

  for (const f of g.fissi ?? []) {
    const b = g.bersagli.get(f.fascia)

    if (b) segna(f.componenti, b)
  }

  const componi = (fascia: string, b: Bersaglio) => {
    const evita = pasti.map((x) => x.ricetta).filter((x): x is string => x !== null)
    const inDue = fascia === 'pranzo' ? pranzoInDueTempi(domenica, t, mangiati, evita, caso) : null
    const scelta = (daPortare: boolean) =>
      scegliPiatto(fascia, t.piatti, t.contesto, mangiati, { evita, daPortare, caso })
    // Finche' non hai segnato niente "da ufficio" un pranzo qualunque e' meglio
    // di nessun pranzo.
    const piatto = inDue?.primo ?? (g.daPortare?.includes(fascia) ? scelta(true) : null) ?? scelta(false)

    if (!piatto) return

    const componenti = servi(piatto, fascia, b, t.contesto, {
      vocabolario: t.vocabolario,
      contorni: t.piatti,
      glutineGia: mangiati.some((i) => i.alimento.etichette.includes('glutine')),
      oggiGia: famiglieDi(mangiati),
      secondo: inDue?.secondo,
      fruttaAFinePasto: !DOVE_LA_FRUTTA.some((f) => g.bersagli.has(f)),
      caso,
    })

    // Quello che scade, che ti piace, che manca alla settimana: la giornata
    // coi conti perfetti non deve scavalcarlo.
    gusto += Math.log(
      Math.min(12, Math.max(0.02, peso(piatto, fascia, t.contesto, mangiati) * (piatto.tuo ? 3 : 1))),
    )
    mangiati.push(...riempi(t.perId, componenti))
    pasti.push({ fascia, componenti, ricetta: piatto.chiave })
    segna(componenti, b)
  }

  // Prima i pasti leggeri, che hanno poco gioco - un cornetto e' un cornetto -
  // e poi pranzo e cena si dividono quello che resta.
  for (const fascia of g.fasce.filter(eLeggera)) {
    const b = g.bersagli.get(fascia)

    if (b) componi(fascia, b)
  }

  const grandi = g.fasce.filter((f) => !eLeggera(f) && g.bersagli.has(f))

  grandi.forEach((fascia, i) => {
    const suo = g.bersagli.get(fascia)!
    const restano = grandi.length - i
    // Nessuno si allarga o si stringe di piu' di un quarto: un pranzo di
    // mille calorie non ripara una colazione saltata.
    const kcal = stringi(avanzo.kcal / restano, suo.kcal * 0.25)
    const proteine = stringi(avanzo.proteine / restano, suo.proteine * 0.35)

    avanzo.kcal -= kcal
    avanzo.proteine -= proteine
    componi(fascia, { kcal: suo.kcal + kcal, proteine: suo.proteine + proteine })
  })

  // Se la giornata e' corta la riempie un frutto, ma lontano dai pasti: accanto
  // al piatto c'e' gia' quello che ci va.
  let manca =
    [...g.bersagli].filter(([f]) => pasti.some((x) => x.fascia === f)).reduce((s, [, b]) => s + b.kcal, 0) -
    nutrientiComponenti(
      pasti.filter((x) => g.bersagli.has(x.fascia)).flatMap((x) => x.componenti),
      t.perId,
    ).kcal

  for (const fascia of DOVE_LA_FRUTTA) {
    if (manca <= mancaUnFrutto(t.contesto)) break

    const pasto = g.fasce.includes(fascia) ? pasti.find((x) => x.fascia === fascia) : undefined

    if (!pasto || riempi(t.perId, pasto.componenti).some((i) => i.alimento.gruppo === 'frutta')) continue

    const frutto = fruttoPer(t.contesto, t.vocabolario, caso)

    if (!frutto) break

    pasto.componenti = [...pasto.componenti, frutto]
    manca -= nutrientiComponenti([frutto], t.perId).kcal
  }

  return { pasti, gusto }
}

/** Quanto e' riuscita una giornata: zero e' perfetta, piu' alto e' peggio. */
export function difetti(pasti: PastoComposto[], g: Giornata, t: Tavolo): number {
  const n = nutrientiComponenti(
    pasti.flatMap((p) => p.componenti),
    t.perId,
  )
  const contano = [...g.bersagli.entries()].filter(([f]) => pasti.some((p) => p.fascia === f))
  const kcal = contano.reduce((s, [, b]) => s + b.kcal, 0)
  const proteine = contano.reduce((s, [, b]) => s + b.proteine, 0)

  if (kcal <= 0 || n.kcal <= 0) return 0

  let voto = 6 * Math.max(0, Math.abs(n.kcal - kcal) / kcal - 0.03)

  if (proteine > 0) voto += 4 * Math.max(0, 1 - n.proteine / proteine - 0.03)
  voto += 3 * Math.max(0, (n.grassi * 9) / n.kcal - GRASSI_GIORNO)

  const oggi: Famiglia[] = []
  const verdura = (t.contesto.regime?.verdura ?? 120) * 0.8

  for (const p of pasti) {
    if (eLeggera(p.fascia) || eLaPizza(p.componenti)) continue

    const famiglie = famiglieServite(p.componenti, t.perId)

    if (verduraIn(vociDi(p.componenti, t.perId)) < verdura) voto += 0.4
    // Meglio un piatto che basta a se' stesso di uno con tre cose accanto.
    voto += 0.12 * Math.max(0, pezziAccanto(p.componenti) - 1)
    if (p.componenti.some((k) => k.da === 'proteina')) voto += 0.15

    for (const f of famiglie) {
      if (oggi.includes(f)) voto += 0.35

      const max = t.contesto.regime?.frequenze[f]?.max

      if (max !== undefined && volteInSettimana(f, t.contesto) >= max) voto += 0.5
    }

    oggi.push(...famiglie)

    const piatto = t.piatti.find((x) => x.chiave === p.ricetta)

    if (piatto && t.contesto.dimagrire && !adattoAlPeso(piatto, p.fascia, t.contesto)) voto += 1
  }

  // Quello che la settimana aspetta ancora: piu' passano i giorni, piu' pesa.
  for (const f of Object.keys(t.contesto.regime?.frequenze ?? {}) as Famiglia[]) {
    if (!oggi.includes(f)) voto += 1.2 * urgenzaFamiglia(f, t.contesto)
  }

  return voto
}

/** La migliore fra quelle provate. */
export function miglioreGiornata(
  t: Tavolo,
  g: Giornata,
  caso: () => number = Math.random,
  prove = PROVE,
): PastoComposto[] {
  let vince: { pasti: PastoComposto[]; voto: number } | null = null
  const domenica = g.domenica ? perLaDomenica(t.piatti, t.contesto) : null

  for (let i = 0; i < prove; i += 1) {
    const { pasti, gusto } = unaGiornata(t, g, domenica, caso)
    const voto = difetti(pasti, g, t) - 0.07 * gusto

    if (!vince || voto < vince.voto) vince = { pasti, voto }
  }

  return [...(vince?.pasti ?? [])].sort(
    (a, b) => FASCE.indexOf(a.fascia as never) - FASCE.indexOf(b.fascia as never),
  )
}
