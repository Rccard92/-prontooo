import { STRUMENTI, type Strumento } from '@prontooo/db/cotture'

/**
 * Con cosa cucini, e cosa cambia nelle ricette.
 *
 * Due risposte diverse. **Si puo' fare?** Senza forno un arrosto no, e allora
 * non si propone. **Come la faccio io?** Con la friggitrice ad aria una
 * cotoletta si', e meglio: l'app lo scrive accanto alla ricetta. Il
 * procedimento resta quello della fonte, l'adattamento e' nostro e si dichiara.
 */
export { STRUMENTI, type Strumento }

export const NOME_STRUMENTO: Record<Strumento, string> = {
  forno: 'Forno',
  friggitrice_aria: 'Friggitrice ad aria',
  griglia: 'Piastra o griglia',
  vapore: 'Vaporiera',
  frullatore: 'Frullatore o minipimer',
  pressione: 'Pentola a pressione',
  microonde: 'Microonde',
  robot: 'Robot che cuoce',
}

/** Nullo = non l'ha ancora detto, che e' diverso da "non ne ho". */
export type MieiStrumenti = string[] | null | undefined
export type Cotture = string[] | null | undefined

/**
 * Chi puo' fare il lavoro di chi. Piastra, vaporiera e pentola a pressione non
 * ci sono: al loro posto bastano una padella, uno scolapasta e piu' tempo.
 */
const SERVE: Record<string, Strumento[]> = {
  forno: ['forno', 'friggitrice_aria'],
  friggitrice_aria: ['friggitrice_aria', 'forno'],
  frullatore: ['frullatore', 'robot'],
  microonde: ['microonde', 'forno'],
  robot: ['robot'],
}

/** Le cotture che questa cucina non sa fare. */
export function impossibiliCon(strumenti: MieiStrumenti): string[] {
  if (!strumenti) return []

  return Object.entries(SERVE)
    .filter(([, bastano]) => !bastano.some((s) => strumenti.includes(s)))
    .map(([cottura]) => cottura)
}

export function siPuoFare(cotture: Cotture, strumenti: MieiStrumenti): boolean {
  if (!cotture) return true

  const no = impossibiliCon(strumenti)

  return !cotture.some((c) => no.includes(c))
}

/** Un fritto che nella friggitrice ad aria viene bene lo stesso. */
export function senzaFriggere(cotture: Cotture, strumenti: MieiStrumenti): boolean {
  return (
    (cotture?.includes('fritto') ?? false) &&
    !cotture!.includes('pastella') &&
    (strumenti?.includes('friggitrice_aria') ?? false)
  )
}

/** Resta un fritto, per questa cucina. */
export function restaFritto(cotture: Cotture, strumenti: MieiStrumenti): boolean {
  return (cotture?.includes('fritto') ?? false) && !senzaFriggere(cotture, strumenti)
}

export type Adattamento = { titolo: string; testo: string }

/** Come cambia la ricetta con quello che hai. Vuoto = si fa com'e' scritta. */
export function adattamenti(cotture: Cotture, strumenti: MieiStrumenti): Adattamento[] {
  if (!cotture || !strumenti) return []

  const ha = (s: Strumento) => strumenti.includes(s)
  const vuole = (c: string) => cotture.includes(c)
  const esito: Adattamento[] = []

  if (senzaFriggere(cotture, strumenti)) {
    esito.push({
      titolo: 'Falla in friggitrice ad aria',
      testo:
        'Quello che la ricetta frigge cuocilo lì: un cucchiaino d’olio al posto della padella piena, 190 °C, un solo strato. Gira a metà e tira fuori quando è dorato.',
    })
  } else if (vuole('forno') && !vuole('friggitrice_aria') && ha('friggitrice_aria')) {
    esito.push({
      titolo: ha('forno') ? 'Viene anche in friggitrice ad aria' : 'Falla in friggitrice ad aria',
      testo:
        'Abbassa di 20 °C la temperatura del forno e controlla dopo tre quarti del tempo. Se è tanta, cuocila in due volte.',
    })
  } else if (vuole('friggitrice_aria') && !ha('friggitrice_aria')) {
    esito.push({
      titolo: 'Falla in forno',
      testo: 'Alza di 20 °C e tieni conto di qualche minuto in più. Ventilato, se puoi.',
    })
  }

  if (vuole('griglia') && !ha('griglia')) {
    esito.push({
      titolo: 'Senza piastra va bene una padella',
      testo: 'Scaldala bene da vuota, senza olio, e non muovere quello che cuoci per i primi due minuti.',
    })
  }

  if (vuole('vapore') && !ha('vapore') && !ha('robot')) {
    esito.push({
      titolo: 'Senza vaporiera basta uno scolapasta',
      testo: 'Di metallo, sopra una pentola con due dita d’acqua che bolle, col coperchio.',
    })
  }

  if (vuole('pressione') && !ha('pressione')) {
    esito.push({
      titolo: 'Senza pentola a pressione ci vuole più tempo',
      testo: 'In una pentola normale col coperchio conta circa il triplo dei minuti, e aggiungi acqua se si asciuga.',
    })
  }

  return esito
}

/** Quello che arriva dal modulo, ripulito. */
export function leggiStrumenti(valore: (campo: string) => unknown): Strumento[] {
  return STRUMENTI.filter((s) => valore(`strumento-${s}`) === 'si')
}
