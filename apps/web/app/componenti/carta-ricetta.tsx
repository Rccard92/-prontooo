import { type Carta, NOME_FAMIGLIA } from '@prontooo/db/carta'

import { NOME_META } from '@/lib/nutrizione/regime'

import { Avviso } from './ui'

const NOME_AMIDO = { pasta: 'pasta', riso: 'riso', cereali: 'cereali', gnocchi: 'gnocchi', pane: 'pane', patate: 'patate' }

/** La carta d'identita' della ricetta: cosa porta, cosa le manca, per chi va bene. */
export function CartaRicetta({ carta, ruolo, dimagrire }: { carta: Carta; ruolo: string | null; dimagrire: boolean }) {
  const contorno = ruolo === 'contorno'
  const porta = [
    ...carta.famiglie.map((f) => NOME_FAMIGLIA[f]),
    ...carta.amidi.map((a) => NOME_AMIDO[a]),
    carta.verdura >= 40 ? `${Math.round(carta.verdura / 10) * 10} g di verdura` : null,
  ].filter((x): x is string => x !== null)
  // Un contorno da solo non e' un pasto, e non lo deve essere.
  const manca = contorno ? [] : carta.manca

  return (
    <section className="scheda mt-5 p-5">
      <h2 className="font-marchio text-xl leading-tight font-bold tracking-[-0.02em]">Per chi va bene</h2>
      {carta.adatta.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {carta.adatta.map((m) => (
            <li key={m} className="pillola bg-basilico-tenue py-1.5 text-basilico-scuro first-letter:uppercase">
              <span className="first-letter:uppercase">{m === 'equilibrata' ? 'mangiare equilibrato' : NOME_META[m]}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-fumo">Per un’occasione: nel piano di tutti i giorni non la metto.</p>
      )}
      {carta.contro ? (
        dimagrire ? (
          <Avviso className="mt-3">Per perdere peso no: {carta.contro}.</Avviso>
        ) : (
          <p className="mt-3 text-[0.9375rem] text-fumo">Per perdere peso no: {carta.contro}.</p>
        )
      ) : null}
      {porta.length > 0 ? (
        <p className="cifre mt-3 text-[0.9375rem] text-fumo">Dentro c’è: {porta.join(', ').toLowerCase()}.</p>
      ) : null}
      {manca.length > 0 ? (
        <p className="mt-1.5 text-[0.9375rem] text-fumo first-letter:uppercase">
          {manca.map((m) => (m === 'amido' ? 'il pane' : m === 'verdura' ? 'la verdura' : 'le proteine')).join(' e ')}{' '}
          {manca.length > 1 ? 'li' : manca[0] === 'proteine' ? 'le' : manca[0] === 'verdura' ? 'la' : 'lo'} aggiungo io accanto, quando la metto nel piano.
        </p>
      ) : null}
    </section>
  )
}
