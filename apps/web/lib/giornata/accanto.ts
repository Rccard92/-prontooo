import type { Componente } from './modello'

/**
 * Cosa c'e' accanto al piatto, detto come si direbbe a tavola.
 *
 * Il contorno col suo nome ("broccoli al limone") e non coi suoi ingredienti;
 * poi il pane, il frutto, quello che si e' aggiunto. L'olio non si nomina.
 */
export function accantoA(previsti: Componente[], titoli: Map<string, { titolo: string }>): string[] {
  const nomi = previsti.flatMap((c) => {
    if (!c.da) return []

    const contorno = titoli.get(c.da)?.titolo

    if (contorno) return [minuscola(contorno)]

    return c.ruolo === 'grasso' ? [] : [minuscola(c.nome)]
  })

  return [...new Set(nomi)]
}

/** "Broccoli al limone" -> "broccoli al limone", senza toccare i nomi propri dopo. */
function minuscola(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1)
}

/** I pezzi del pasto nell'ordine in cui stanno, col titolo di ogni gruppo. */
export function gruppoDi(
  c: Componente,
  titoli: Map<string, { titolo: string; ruolo?: string | null }>,
): string | null {
  if (!c.da) return null
  const ricetta = titoli.get(c.da)

  if (ricetta) return `${ricetta.ruolo === 'secondo' ? 'Secondo' : 'Contorno'}: ${minuscola(ricetta.titolo)}`
  if (c.da === 'contorno') return 'Contorno'

  return 'Accanto'
}
