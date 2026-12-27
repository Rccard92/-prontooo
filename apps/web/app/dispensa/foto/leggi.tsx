'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { LUOGHI, type Luogo, NOME_LUOGO, type Unita } from '@/lib/dispensa/modello'
import type { EsitoFoto } from '@/lib/foto/leggi'
import type { CosaLetta } from '@/lib/foto/modello'

import { mettiViaLette } from '../azioni'

import { Scatta } from './scatta'

const campo =
  'rounded-controllo w-full border border-bordo bg-bianco px-2.5 py-2 text-base text-inchiostro outline-none focus:border-basilico'

type Riga = CosaLetta & { presa: boolean }

export function LeggiFoto({ vocabolario }: { vocabolario: string[] }) {
  const [righe, setRighe] = useState<Riga[]>([])
  const [avviso, setAvviso] = useState<string | null>(null)
  const [salvo, parti] = useTransition()
  const vai = useRouter()

  function letta(esito: EsitoFoto) {
    if (!esito.ok) return setAvviso(esito.motivo)
    if (esito.tipo !== 'cose') return

    setAvviso(null)
    // Una seconda foto si aggiunge alla prima: uno scontrino lungo sta in due.
    setRighe((r) => [...r, ...esito.cose.map((c) => ({ ...c, presa: true }))])
  }

  const cambia = (i: number, parte: Partial<Riga>) =>
    setRighe((r) => r.map((x, k) => (k === i ? { ...x, ...parte } : x)))
  const prese = righe.filter((r) => r.presa)

  function salva() {
    parti(async () => {
      try {
        const esito = await mettiViaLette(prese.map(({ presa: _, ...r }) => r))

        if (esito.ok) vai.push('/dispensa')
        else setAvviso(esito.motivo)
      } catch {
        setAvviso('Non ha salvato: controlla la rete e riprova.')
      }
    })
  }

  return (
    <>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <Scatta tipo="scontrino" className="bottone hover:bg-basilico-scuro" letta={letta}>
          Lo scontrino
        </Scatta>
        <Scatta tipo="frigo" className="bottone-chiaro" letta={letta}>
          Il frigo aperto
        </Scatta>
      </div>

      <div aria-live="polite">
        {avviso ? (
          <p className="rounded-controllo mt-4 bg-pomodoro-tenue px-4 py-3 text-base text-pomodoro">
            {avviso}
          </p>
        ) : null}
      </div>

      {righe.length === 0 ? (
        <p className="mt-4 text-sm text-fumo">
          Per leggerla la foto passa da Claude, il modello di Anthropic. Qui non si salva: restano
          solo le cose che confermi.
        </p>
      ) : (
        <>
          <p className="mt-6 text-base text-inchiostro">
            Controlla prima di metterle via. Dove &laquo;vale come&raquo; è vuoto non ero sicuro.
          </p>
          <datalist id="vocabolario-foto">
            {vocabolario.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>

          <ul className="mt-3 flex flex-col gap-3">
            {righe.map((r, i) => (
              <li key={i} className={`scheda p-4 ${r.presa ? '' : 'opacity-50'}`}>
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={r.presa}
                    onChange={(e) => cambia(i, { presa: e.target.checked })}
                    aria-label={`Metti via ${r.nome}`}
                    className="size-6 shrink-0 accent-basilico"
                  />
                  <input
                    value={r.nome}
                    onChange={(e) => cambia(i, { nome: e.target.value })}
                    aria-label="Nome"
                    className={`${campo} font-semibold`}
                  />
                </div>

                <div className="mt-2 grid grid-cols-3 gap-2">
                  <input
                    defaultValue={r.quantita}
                    onChange={(e) => cambia(i, { quantita: Number(e.target.value.replace(',', '.')) })}
                    inputMode="decimal"
                    aria-label={`Quantità di ${r.nome}`}
                    className={`cifre text-right ${campo}`}
                  />
                  <select
                    value={r.unita}
                    onChange={(e) => cambia(i, { unita: e.target.value as Unita })}
                    aria-label="Unità"
                    className={campo}
                  >
                    <option value="g">g</option>
                    <option value="ml">ml</option>
                    <option value="pz">pezzi</option>
                  </select>
                  <select
                    value={r.luogo}
                    onChange={(e) => cambia(i, { luogo: e.target.value as Luogo })}
                    aria-label="Dove sta"
                    className={campo}
                  >
                    {LUOGHI.map((l) => (
                      <option key={l} value={l}>
                        {NOME_LUOGO[l]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mt-2 flex items-center gap-2">
                  <label className="flex min-w-0 flex-1 items-center gap-2 text-sm text-fumo">
                    <span className="shrink-0">vale come</span>
                    <input
                      value={r.alimento}
                      onChange={(e) => cambia(i, { alimento: e.target.value })}
                      list="vocabolario-foto"
                      placeholder="niente"
                      className={campo}
                    />
                  </label>
                  {r.prezzo !== null ? (
                    <span className="cifre shrink-0 text-sm text-fumo">
                      {r.prezzo.toFixed(2).replace('.', ',')} €
                    </span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>

          <button
            type="button"
            disabled={salvo || prese.length === 0}
            onClick={salva}
            className="bottone mt-5 w-full hover:bg-basilico-scuro disabled:opacity-60"
          >
            {prese.length === 1 ? 'Metti via una cosa' : `Metti via ${prese.length} cose`}
          </button>
          <p className="mt-3 text-sm text-fumo">
            Le date di scadenza non stanno sullo scontrino: aggiungile dalla dispensa a quello che
            scade presto.
          </p>
        </>
      )}
    </>
  )
}
