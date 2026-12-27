/**
 * Quanto dura, se si congela, se si prepara prima, quanto e' difficile.
 *
 * Nessuna fonte lo scrive in modo leggibile, quindi si stima da quello che
 * c'e' dentro e da come si chiama il piatto. Sono regole di cucina prudenti,
 * non analisi: la pagina dice che e' una stima, e dove due regole si
 * contraddicono vince quella che ti fa mangiare prima.
 */
export type Conservazione = {
  /** Giorni in frigo, chiuso. */
  giorni: number
  congela: boolean
  /** Il giorno prima si puo' fare tutto, e magari viene anche meglio. */
  primaEmeglio: boolean
}

export function conservazione(titolo: string, gruppi: string[]): Conservazione {
  const t = titolo.toLowerCase()
  const ha = (g: string) => gruppi.includes(g)

  // Il pesce non aspetta, qualunque cosa ci sia intorno.
  if (ha('pesce')) return { giorni: 1, congela: false, primaEmeglio: false }
  if (/insalat|carpacci|tartar|\bcrud/.test(t)) return { giorni: 1, congela: false, primaEmeglio: false }
  if (/carbonara|maiones|tiramis|crema all.uovo/.test(t)) {
    return { giorni: 1, congela: false, primaEmeglio: false }
  }
  // Il riso cotto e' quello che si guasta peggio senza farlo vedere.
  if (/risott|\briso\b|\brisi\b|sushi/.test(t)) return { giorni: 1, congela: false, primaEmeglio: false }
  if (/lasagn|cannellon|parmigian|al forno|sformat|timball|polpett|gnocchi alla/.test(t)) {
    return { giorni: 3, congela: true, primaEmeglio: true }
  }
  if (/zupp|minestr|vellutat|passat|spezzatin|brasat|stufat|rag[uù]|umido|stracott|curry|chili/.test(t)) {
    return { giorni: 3, congela: true, primaEmeglio: true }
  }
  if (ha('legume') && !ha('cereale')) return { giorni: 3, congela: true, primaEmeglio: true }
  if (/frittat|quiche|torta salata/.test(t) || ha('uova')) {
    return { giorni: 2, congela: false, primaEmeglio: false }
  }

  return { giorni: 2, congela: false, primaEmeglio: false }
}

export type Difficolta = 'facile' | 'media' | 'impegnativa'

/** Dal tempo, dal numero di cose da tenere insieme e da quanti passaggi ha. */
export function difficolta(
  minuti: number | null,
  ingredienti: number,
  passaggi: number,
): Difficolta {
  const punti =
    (minuti === null ? 1 : minuti <= 30 ? 0 : minuti <= 70 ? 1 : 2) +
    (ingredienti <= 7 ? 0 : ingredienti <= 12 ? 1 : 2) +
    (passaggi <= 5 ? 0 : passaggi <= 10 ? 1 : 2)

  return punti <= 1 ? 'facile' : punti <= 3 ? 'media' : 'impegnativa'
}
