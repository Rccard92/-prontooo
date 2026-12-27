/**
 * Per quante persone e' davvero una ricetta.
 *
 * Il numero lo scrive la fonte, ma a volte manca e a volte conta i pezzi:
 * "24 polpette" non sono ventiquattro pranzi. Se con quel numero una porzione
 * esce sotto le 120 calorie o sopra le 1500, il numero e' sbagliato e si
 * riparte dalle calorie: un piatto sta intorno alle 600.
 */
export function porzioniVere(dichiarate: number | null, kcalTotali: number): number {
  const stimate = Math.max(1, Math.round(kcalTotali / 600))

  if (!Number.isFinite(kcalTotali) || kcalTotali <= 0) return dichiarate && dichiarate > 0 ? dichiarate : 4
  if (dichiarate === null || dichiarate <= 0) return stimate

  const aTesta = kcalTotali / dichiarate

  return aTesta < 120 || aTesta > 1500 ? stimate : dichiarate
}
