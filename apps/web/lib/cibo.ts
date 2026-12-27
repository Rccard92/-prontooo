import { VOCABOLARIO } from '@prontooo/db/alimenti'

const GRUPPO = new Map<string, string>(VOCABOLARIO.map((v) => [v.nome, v.gruppo]))

/**
 * Le famiglie degli alimenti di un piatto, senza doppioni e nell'ordine in cui
 * compaiono: e' quello che si disegna quando la foto non c'e'.
 */
export function gruppiDi(nomi: string[]): string[] {
  return [...new Set(nomi.map((n) => GRUPPO.get(n)).filter((g): g is string => g !== undefined))]
}
