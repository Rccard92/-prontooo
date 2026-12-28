/**
 * Gli ingredienti che non ti ho mai chiesto.
 *
 * L'elenco di "Cosa non ti piace" non puo' contenere tutto quello che si
 * mangia al mondo, e nessuno lo scorre fino in fondo. Quindi la domanda si fa
 * quando serve: davanti a una ricetta che ha dentro una cosa insolita.
 *
 * Si chiede **solo** delle cose insolite. Pasta, pomodoro, zucchine e pollo si
 * danno per buoni, e i soliti sospetti - funghi, melanzane, capperi - si sono
 * gia' visti nella schermata dei gusti. Una domanda per ogni ingrediente
 * sarebbe un questionario, e i questionari si chiudono.
 */
export const INSOLITI = [
  // Verdure che dividono, o che non tutti hanno mai comprato.
  'Topinambur', 'Puntarelle', 'Agretti', 'Crescione', 'Rape', 'Cime di rapa', 'Friarielli',
  'Sedano rapa', 'Ravanelli', 'Barbabietola', 'Radicchio', 'Indivia', 'Scarola', 'Cicoria',
  'Carciofi', 'Fiori di zucca', 'Germogli di soia', 'Pomodori secchi', 'Fave', 'Lupini', 'Edamame',
  // Cereali e simili fuori dal solito.
  'Amaranto', 'Miglio', 'Bulgur', 'Quinoa', 'Grano saraceno', 'Riso venere', 'Fregola',
  'Noodles di riso', 'Farina di castagne',
  // Carne e pesce che non sono per tutti.
  'Cinghiale', 'Cotechino', 'Lardo', 'Costine di maiale', 'Baccala', 'Rana pescatrice', 'Triglie',
  'Lampuga', 'Gallinella', 'Sgombro al naturale', 'Trota', 'Scampi', 'Polpa di granchio',
  'Salmone affumicato',
  // Formaggi e latticini dal sapore deciso.
  'Feta', 'Brie', 'Ricotta salata', 'Ricotta di pecora', 'Kefir', 'Panna acida', 'Cheddar',
  // Sapori di altre cucine.
  'Hummus di ceci', 'Tahina', 'Miso', 'Salsa teriyaki', 'Salsa di soia', 'Salsa Worcestershire',
  'Bevanda di cocco', 'Burro di arachidi', 'Semi di chia', 'Semi di papavero',
  // Frutta che nel salato non tutti vogliono.
  'Castagne', 'Cachi', 'Nespole', 'Fichi', 'Datteri', 'Melagrana', 'Mango', 'Pompelmo',
  'Albicocche secche',
]

const ELENCO = new Set(INSOLITI)

/** Roba di dispensa: anche se l'ha appena imparata, "ti piace la farina?" non si chiede. */
const SCONTATI =
  /zuccher|farin|fecol|amido|maizena|lievit|semol|pangrattat|\bpan[ei]\b|\bpasta\b|\briso\b|brod|\bacet|\bvino\b|\bsale\b|\bacqua\b|\bolio\b|margarin|strutto|gelatin|passata|polpa di pomodor|prezzemol/i

/**
 * Cosa chiedere di questa ricetta, dal piu' strano.
 *
 * `stimati` sono quelli aggiunti da soli leggendo una ricetta: per definizione
 * nessuno te ne ha mai parlato, quindi passano davanti.
 */
export function daChiedere(
  ingredienti: (string | null)[],
  noti: ReadonlySet<string>,
  stimati: ReadonlySet<string>,
): string[] {
  const nuovi = [...new Set(ingredienti)].filter(
    (n): n is string => n !== null && !noti.has(n) && (ELENCO.has(n) || (stimati.has(n) && !SCONTATI.test(n))),
  )

  return nuovi.sort((a, b) => Number(stimati.has(b)) - Number(stimati.has(a)))
}
