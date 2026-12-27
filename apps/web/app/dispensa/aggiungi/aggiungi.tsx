'use client'

import { useEffect, useRef, useState, useTransition } from 'react'

import { LUOGHI, type Luogo, NOME_LUOGO, type TipoScadenza, type Unita } from '@/lib/dispensa/modello'
import { sposta } from '@/lib/giornata/settimana'

import { Icona, type NomeIcona } from '../../componenti/icone'
import { Avviso } from '../../componenti/ui'
import { aggiungiScorta, leggiCodice } from '../azioni'
import { Scatta } from '../foto/scatta'

import { Scanner, puoScansionare } from './scanner'

type Voce = { id: number; nome: string; unita: string; luogo: Luogo }

type Modulo = {
  codice: string
  nome: string
  alimentoId: number | null
  luogo: Luogo
  quantita: string
  unita: Unita
  scadenza: string
  tipoScadenza: TipoScadenza
  prezzo: string
}

const VUOTO: Modulo = {
  codice: '',
  nome: '',
  alimentoId: null,
  luogo: 'frigo',
  quantita: '1',
  unita: 'pz',
  scadenza: '',
  tipoScadenza: 'entro',
  prezzo: '',
}

const DATE_RAPIDE = [
  { nome: '3 giorni', giorni: 3 },
  { nome: '1 settimana', giorni: 7 },
  { nome: '1 mese', giorni: 30 },
  { nome: '6 mesi', giorni: 180 },
]

const ICONA_LUOGO: Record<Luogo, NomeIcona> = { frigo: 'frigo', freezer: 'freezer', dispensa: 'scaffale' }

/**
 * Una cosa dopo l'altra: si salva e il modulo si svuota restando qui. Chi
 * torna con quattro buste non deve rifare il giro delle pagine ogni volta.
 */
export function Aggiungi({ vocabolario, oggi }: { vocabolario: Voce[]; oggi: string }) {
  const [modulo, setModulo] = useState<Modulo>(VUOTO)
  const [scansiona, setScansiona] = useState(false)
  const [puo, setPuo] = useState(false)
  const [avviso, setAvviso] = useState<{ testo: string; brutto?: boolean } | null>(null)
  const [inCorso, parti] = useTransition()
  const nomeRef = useRef<HTMLInputElement>(null)

  useEffect(() => setPuo(puoScansionare()), [])

  const metti = (parte: Partial<Modulo>) => setModulo((m) => ({ ...m, ...parte }))

  /** Il nome scritto e' un alimento del vocabolario? Allora si collega da solo. */
  function scriviNome(nome: string) {
    const voce = vocabolario.find((v) => v.nome.toLowerCase() === nome.trim().toLowerCase())

    metti(
      voce
        ? { nome, alimentoId: voce.id, luogo: voce.luogo }
        : // Con un codice il collegamento viene dal prodotto e correggere il
          // nome non lo rompe; senza, vale solo il nome scritto.
          modulo.codice
          ? { nome }
          : { nome, alimentoId: null },
    )
  }

  function cerca(codice: string) {
    setScansiona(false)
    setAvviso(null)
    setModulo({ ...VUOTO, codice, luogo: modulo.luogo })

    parti(async () => {
      try {
        const esito = await leggiCodice(codice)

        if (esito.esito === 'trovato') {
          const p = esito.prodotto
          const voce = vocabolario.find((v) => v.id === p.alimentoId)

          setModulo((m) => ({
            ...m,
            nome: p.nome,
            alimentoId: p.alimentoId,
            luogo: voce?.luogo ?? m.luogo,
            quantita: String(p.quantita ?? 1),
            unita: p.unita ?? 'pz',
          }))

          return
        }

        if (esito.esito === 'non_valido') {
          metti({ codice: '' })
          setAvviso({ testo: 'Questo codice non torna. Ricontrolla le cifre.', brutto: true })

          return
        }

        setAvviso({
          testo:
            esito.esito === 'sconosciuto'
              ? 'Non lo conosco ancora. Scrivi il nome: la prossima volta lo so.'
              : 'Il catalogo dei prodotti non risponde. Scrivi il nome a mano.',
        })
        nomeRef.current?.focus()
      } catch {
        setAvviso({ testo: 'Sei senza rete. Riprova quando torna.', brutto: true })
      }
    })
  }

  function salva() {
    const dati = new FormData()

    for (const [chiave, valore] of Object.entries({ ...modulo, alimento: modulo.alimentoId ?? '' })) {
      dati.set(chiave, String(valore ?? ''))
    }

    parti(async () => {
      try {
        const esito = await aggiungiScorta(dati)

        if (!esito.ok) {
          setAvviso({ testo: esito.motivo, brutto: true })

          return
        }

        setAvviso({ testo: `${esito.nome}: messo via. Avanti il prossimo.` })
        setModulo({ ...VUOTO, luogo: modulo.luogo })
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } catch {
        setAvviso({ testo: 'Non ha salvato: controlla la rete e riprova.', brutto: true })
      }
    })
  }

  return (
    <>
      <div aria-live="polite">
        {avviso ? (
          <Avviso tono={avviso.brutto ? 'rosso' : 'verde'} className="mt-5">
            {avviso.testo}
          </Avviso>
        ) : null}
      </div>

      {scansiona ? (
        <Scanner trovato={cerca} chiudi={() => setScansiona(false)} />
      ) : (
        <section className="bosco mt-5 rounded-[2rem] p-5 shadow-sollevata">
          <div className="flex items-center gap-3">
            <Icona nome="codice" className="size-9 text-lime" />
            <h2 className="font-marchio text-xl leading-tight font-bold tracking-[-0.02em]">
              Il codice a barre sa già il nome
            </h2>
          </div>

          {puo ? (
            <button type="button" onClick={() => setScansiona(true)} className="bottone bottone-lime mt-4 w-full">
              Inquadra il codice a barre
            </button>
          ) : null}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              cerca(modulo.codice.trim())
            }}
            className="mt-3 flex gap-2"
          >
            <input
              value={modulo.codice}
              onChange={(e) => metti({ codice: e.target.value })}
              inputMode="numeric"
              autoComplete="off"
              placeholder={puo ? 'oppure scrivi il codice' : 'Scrivi il codice a barre'}
              aria-label="Codice a barre"
              className="campo cifre min-w-0 flex-1"
            />
            <button type="submit" disabled={inCorso || !modulo.codice} className="bottone-chiaro min-h-13 shrink-0">
              Cerca
            </button>
          </form>
        </section>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          salva()
        }}
        className="scheda mt-4 flex flex-col gap-6 p-5"
      >
        <div>
          <label htmlFor="nome" className="nome-campo">
            Che cos&rsquo;è
          </label>
          <input
            id="nome"
            ref={nomeRef}
            list="vocabolario"
            value={modulo.nome}
            onChange={(e) => scriviNome(e.target.value)}
            autoComplete="off"
            placeholder="Mozzarella, pasta, uova…"
            className="campo"
          />
          <datalist id="vocabolario">
            {vocabolario.map((v) => (
              <option key={v.id} value={v.nome} />
            ))}
          </datalist>

          <label htmlFor="alimento" className="mt-4 mb-2 block text-sm text-fumo">
            Per le ricette e la spesa vale come
          </label>
          <select
            id="alimento"
            value={modulo.alimentoId ?? ''}
            onChange={(e) => metti({ alimentoId: Number(e.target.value) || null })}
            className="campo"
          >
            <option value="">Niente: tieni solo la scadenza</option>
            {vocabolario.map((v) => (
              <option key={v.id} value={v.id}>
                {v.nome}
              </option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className="nome-campo">Dove la metti</legend>
          <div className="grid grid-cols-3 gap-2">
            {LUOGHI.map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={modulo.luogo === l}
                onClick={() => metti({ luogo: l })}
                className="gettone min-h-20 flex-col rounded-[1.25rem] px-2"
              >
                <Icona nome={ICONA_LUOGO[l]} className="size-6" />
                {NOME_LUOGO[l]}
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="quantita" className="nome-campo">
                Quanta
              </label>
              <input
                id="quantita"
                value={modulo.quantita}
                onChange={(e) => metti({ quantita: e.target.value })}
                inputMode="decimal"
                className="campo cifre"
              />
            </div>
            <div>
              <label htmlFor="unita" className="nome-campo">
                Unità
              </label>
              <select
                id="unita"
                value={modulo.unita}
                onChange={(e) => metti({ unita: e.target.value as Unita })}
                className="campo"
              >
                <option value="g">g</option>
                <option value="ml">ml</option>
                <option value="pz">pezzi</option>
              </select>
            </div>
          </div>
          {modulo.alimentoId !== null && modulo.unita === 'pz' ? (
            <p className="mt-2 text-sm text-fumo">
              Se scrivi i grammi, la spesa sa quanto ne hai. Coi pezzi no.
            </p>
          ) : null}
        </div>

        <fieldset>
          <legend className="nome-campo">La data sulla confezione</legend>
          <div className="grid grid-cols-[auto_1fr] gap-2">
            {(
              [
                ['entro', 'Scade il'],
                ['preferibile', 'Preferibilmente entro'],
              ] as const
            ).map(([valore, nome]) => (
              <button
                key={valore}
                type="button"
                aria-pressed={modulo.tipoScadenza === valore}
                onClick={() => metti({ tipoScadenza: valore })}
                className="gettone"
              >
                {nome}
              </button>
            ))}
          </div>
          <div className="mt-2.5 flex gap-2">
            <input
              type="date"
              value={modulo.scadenza}
              onChange={(e) => metti({ scadenza: e.target.value })}
              aria-label="Data"
              className="campo cifre min-w-0 flex-1"
            />
            <Scatta
              tipo="scadenza"
              className="bottone-chiaro min-h-13 shrink-0"
              letta={(esito) => {
                if (!esito.ok) setAvviso({ testo: esito.motivo, brutto: true })
                else if (esito.tipo === 'scadenza') {
                  metti({ scadenza: esito.data, tipoScadenza: esito.tipoScadenza })
                  setAvviso({ testo: 'Data letta: ricontrollala prima di salvare.' })
                }
              }}
            >
              Fotografa
            </Scatta>
          </div>
          <div className="fila mt-2.5">
            {DATE_RAPIDE.map((d) => (
              <button
                key={d.giorni}
                type="button"
                aria-pressed={modulo.scadenza === sposta(oggi, d.giorni)}
                onClick={() => metti({ scadenza: sposta(oggi, d.giorni) })}
                className="gettone cifre"
              >
                fra {d.nome}
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="prezzo" className="nome-campo">
            Quanto l&rsquo;hai pagata, se vuoi
          </label>
          <input
            id="prezzo"
            value={modulo.prezzo}
            onChange={(e) => metti({ prezzo: e.target.value })}
            inputMode="decimal"
            placeholder="€"
            className="campo cifre"
          />
        </div>

        <button type="submit" disabled={inCorso} className="bottone w-full">
          {inCorso ? 'Un attimo…' : 'Metti via'}
        </button>
      </form>
    </>
  )
}
