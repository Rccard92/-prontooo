/**
 * Per quante persone e' davvero una ricetta.
 *
 * Il numero lo scrive la fonte, ma a volte manca e a volte conta i pezzi:
 * "24 polpette" non sono ventiquattro pranzi. Se con quel numero una porzione
 * esce sotto le 120 calorie o sopra le 1500, il numero e' sbagliato e si
 * riparte dalle calorie: un piatto sta intorno alle 600.
 *
 * Un contorno invece e' leggero di mestiere: ottanta calorie di zucchine sono
 * una porzione vera, e li' il conto riparte da 150.
 */
export function porzioniVere(
  dichiarate: number | null,
  kcalTotali: number,
  ruolo: string | null = null,
): number {
  const contorno = ruolo === 'contorno'
  const stimate = Math.max(1, Math.round(kcalTotali / (contorno ? 150 : 600)))

  if (!Number.isFinite(kcalTotali) || kcalTotali <= 0) return dichiarate && dichiarate > 0 ? dichiarate : 4
  if (dichiarate === null || dichiarate <= 0) return stimate

  const aTesta = kcalTotali / dichiarate

  return aTesta < (contorno ? 20 : 120) || aTesta > 1500 ? stimate : dichiarate
}

/** Grammi d'olio che un fritto si porta nel piatto, a testa: il resto e' in padella. */
export const OLIO_ASSORBITO = 12

export type Porzionabile = { porzioni: number | null; ruolo: string | null }
