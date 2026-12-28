'use client'

import Link from 'next/link'
import { type PointerEvent, useCallback, useEffect, useRef, useState } from 'react'

import type { Carta } from '@/lib/mazzo/archivio'
import {
  DA_SFOGLIARE,
  type Etichettatura,
  type FasciaMazzo,
  MAZZI,
  NOME_FASCIA,
  NOME_PORTATA,
  type PastoGrande,
  type Portata,
  type TipoMazzo,
} from '@/lib/mazzo/etichette'
import { NOME_STAGIONE, STAGIONI_ANNO, type Stagione } from '@/lib/mazzo/stagioni'
import { ricaricaSeVecchia } from '@/lib/pagina-vecchia'

import { Icona, type NomeIcona } from '../../componenti/icone'
import { FotoPiatto } from '../../componenti/piatto'
import { Avviso, Vuoto } from '../../componenti/ui'
import { altreCarte, annullaCarta, rispondi, salvaCarta } from '../azioni'

/** Quanto bisogna trascinare perche' valga come decisione. */
const SOGLIA = 110
/** Sotto questo numero di carte in mano se ne chiedono altre. */
const RISERVA = 5

type Fatta = { carta: Carta; etichette: Etichettatura; voluta: boolean }

export function Sfoglia({
  tipo,
  pasto = null,
  iniziali,
  benvenuto = false,
}: {
  tipo: TipoMazzo
  /** Solo pranzi o solo cene. */
  pasto?: PastoGrande | null
  iniziali: Carta[]
  benvenuto?: boolean
}) {
  const mazzo = MAZZI[tipo]
  const ritorno = benvenuto ? '/benvenuto/ricette' : '/mazzo'

  const [coda, setCoda] = useState<Carta[]>(iniziali)
  const [etichette, setEtichette] = useState<Etichettatura | null>(iniziali[0]?.proposta ?? null)
  const [dx, setDx] = useState(0)
  const [uscita, setUscita] = useState<'si' | 'no' | null>(null)
  const [ultima, setUltima] = useState<Fatta | null>(null)
  const [avviso, setAvviso] = useState<string | null>(null)
  const [conto, setConto] = useState({ si: 0, no: 0 })
  // Il server ha detto che non ce ne sono altre. Non e' "finite": puo' darsi
  // che ce ne siano ancora in mano.
  const [esaurito, setEsaurito] = useState(iniziali.length === 0)
  const [trascino, setTrascino] = useState(false)
  // Gli ingredienti di cui adesso so qualcosa: quelli a cui hai risposto, e
  // quelli dentro le carte che hai tenuto.
  const [saputi, setSaputi] = useState<ReadonlySet<string>>(new Set())
  const [risposta, setRisposta] = useState<{ chiave: string; nome: string } | null>(null)
  const [nota, setNota] = useState<string | null>(null)
  // Le carte chieste prima del "no" possono arrivare dopo: si guardano anche
  // quelle.
  const rifiutati = useRef(new Set<string>())

  const partenza = useRef<number | null>(null)
  const chiedendo = useRef(false)
  // I salvataggi ancora in corso, per chiave: "riporta l'ultima" aspetta che
  // il salvataggio sia arrivato prima di cancellarlo, altrimenti arriverebbe
  // dopo e la carta resterebbe decisa.
  const salvataggi = useRef(new Map<string, Promise<boolean>>())

  const corrente = coda[0] ?? null
  // Le combinazioni non hanno foto: al suo posto si scrive cosa c'e' dentro.
  const combinazione = corrente?.chiave.startsWith('combo-') ?? false

  // La carta nuova arriva con la sua proposta, non con le etichette di quella
  // di prima.
  useEffect(() => {
    setEtichette(corrente?.proposta ?? null)
    setAvviso(null)
  }, [corrente?.chiave]) // eslint-disable-line react-hooks/exhaustive-deps

  // La foto della prossima si scarica adesso, cosi' quando arriva c'e' gia'.
  useEffect(() => {
    const prossima = coda[1]?.immagineUrl

    if (prossima) new Image().src = prossima
  }, [coda])

  const rifornisci = useCallback(
    async (inMano: Carta[]) => {
      if (chiedendo.current) return

      chiedendo.current = true

      try {
        const inViaggio = [...inMano.map((c) => c.chiave), ...salvataggi.current.keys()]
        const nuove = await altreCarte(tipo, inViaggio, pasto)

        setCoda((attuale) => {
          const gia = new Set(attuale.map((c) => c.chiave))

          return [
            ...attuale,
            ...nuove.filter(
              (c) => !gia.has(c.chiave) && !c.nuovi.some((n) => rifiutati.current.has(n)),
            ),
          ]
        })

        if (nuove.length === 0) setEsaurito(true)
      } catch (errore) {
        if (!ricaricaSeVecchia(errore)) setAvviso('Non riesco a prendere altre ricette. Controlla la connessione.')
      } finally {
        chiedendo.current = false
      }
    },
    [tipo, pasto],
  )

  // Quando in mano ne restano poche se ne chiedono altre. Sta in un effetto e
  // non dentro `decidi`: chiamare il server mentre React calcola lo stato
  // nuovo e' un aggiornamento nel mezzo di un render, e React lo rifiuta.
  useEffect(() => {
    if (!esaurito && coda.length < RISERVA) void rifornisci(coda)
  }, [coda, esaurito, rifornisci])

  const finite = esaurito && coda.length === 0

  const decidi = useCallback(
    (voluta: boolean) => {
      if (!corrente || !etichette || uscita) return

      if (voluta && etichette.fasce.length === 0) {
        setAvviso('Scegli almeno un pasto in cui la vuoi.')
        setDx(0)

        return
      }

      const fatta: Fatta = { carta: corrente, etichette, voluta }

      setUscita(voluta ? 'si' : 'no')
      setNota(null)

      // Tenere una ricetta vale come un si' a quello che ha dentro.
      if (voluta && corrente.nuovi.length > 0) setSaputi((s) => new Set([...s, ...corrente.nuovi]))

      const salvataggio = salvaCarta(tipo, corrente.chiave, voluta, etichette)
        .then(
          (ok) => {
            if (!ok) setAvviso(`Non sono riuscito a salvare «${fatta.carta.titolo}». Riprova.`)

            return ok
          },
          (errore) => {
            if (!ricaricaSeVecchia(errore))
              setAvviso(`Non sono riuscito a salvare «${fatta.carta.titolo}». Riprova.`)

            return false
          },
        )
        .finally(() => salvataggi.current.delete(fatta.carta.chiave))

      salvataggi.current.set(corrente.chiave, salvataggio)

      window.setTimeout(() => {
        setCoda((attuale) => attuale.slice(1))
        setUltima(fatta)
        setConto((c) => (voluta ? { ...c, si: c.si + 1 } : { ...c, no: c.no + 1 }))
        setUscita(null)
        setDx(0)
      }, 200)
    },
    [corrente, etichette, uscita, tipo],
  )

  const domanda =
    corrente && risposta?.chiave !== corrente.chiave
      ? (corrente.nuovi.find((n) => !saputi.has(n)) ?? null)
      : null

  async function rispondiA(nome: string, piace: boolean) {
    if (!corrente || uscita) return

    setSaputi((s) => new Set([...s, nome]))
    setNota(null)

    if (piace) {
      setRisposta({ chiave: corrente.chiave, nome })
    } else {
      rifiutati.current.add(nome)
      setUscita('no')
      window.setTimeout(() => {
        setCoda((attuale) => attuale.filter((c) => !c.nuovi.includes(nome)))
        setUscita(null)
        setDx(0)
      }, 200)
    }

    const cambiati = await rispondi(nome, piace).catch((errore) => {
      ricaricaSeVecchia(errore)

      return null
    })

    if (cambiati === null) setAvviso(`Non sono riuscito a salvare la risposta su «${nome}». Riprova dal profilo.`)
    else if (!piace) {
      setNota(
        cambiati > 0
          ? `${nome}: non te lo propongo più. Ho cambiato anche ${cambiati === 1 ? 'un pasto già pronto' : `${cambiati} pasti già pronti`}.`
          : `${nome}: non te lo propongo più.`,
      )
    }
  }

  const riporta = useCallback(async () => {
    if (!ultima || uscita) return

    const { carta, etichette: sue, voluta } = ultima

    setUltima(null)
    setConto((c) => (voluta ? { ...c, si: c.si - 1 } : { ...c, no: c.no - 1 }))
    await salvataggi.current.get(carta.chiave)
    await annullaCarta(carta.chiave)

    setCoda((attuale) => [{ ...carta, proposta: sue }, ...attuale])
  }, [ultima, uscita])

  // Dalla tastiera, per chi sfoglia dal computer.
  useEffect(() => {
    function tasto(e: KeyboardEvent) {
      if (e.key === 'ArrowRight') decidi(true)
      if (e.key === 'ArrowLeft') decidi(false)
      if (e.key === 'Backspace') void riporta()
    }

    window.addEventListener('keydown', tasto)

    return () => window.removeEventListener('keydown', tasto)
  }, [decidi, riporta])

  function giu(e: PointerEvent<HTMLElement>) {
    // I tocchi sulle etichette sono tocchi, non trascinamenti.
    if ((e.target as HTMLElement).closest('button, a')) return

    partenza.current = e.clientX
    setTrascino(true)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function muovi(e: PointerEvent<HTMLElement>) {
    if (partenza.current === null) return

    setDx(e.clientX - partenza.current)
  }

  function su() {
    if (partenza.current === null) return

    partenza.current = null
    setTrascino(false)

    if (dx > SOGLIA) decidi(true)
    else if (dx < -SOGLIA) decidi(false)
    else setDx(0)
  }

  function cambiaFascia(f: FasciaMazzo) {
    setAvviso(null)
    setEtichette((e) =>
      e ? { ...e, fasce: e.fasce.includes(f) ? e.fasce.filter((x) => x !== f) : [...e.fasce, f] } : e,
    )
  }

  function cambiaStagione(st: Stagione) {
    setEtichette((e) =>
      e
        ? {
            ...e,
            stagioni: e.stagioni.includes(st)
              ? e.stagioni.filter((x) => x !== st)
              : [...e.stagioni, st],
          }
        : e,
    )
  }

  function cambiaPortata(p: Portata) {
    setEtichette((e) => (e ? { ...e, portata: e.portata === p ? null : p } : e))
  }

  const spostamento = uscita === 'si' ? 600 : uscita === 'no' ? -600 : dx

  return (
    // La carta che esce di lato non deve allargare la pagina: sul telefono
    // farebbe rimpicciolire tutto e spostare la barra dei tasti.
    <div className="relative min-h-dvh overflow-x-clip pb-40">
      <div aria-hidden="true" className="alba pointer-events-none absolute inset-x-0 top-0 h-80 [mask-image:linear-gradient(#000,transparent)]" />

      <header className="relative mx-auto flex max-w-md items-center gap-3 px-5 pt-[calc(1.25rem+env(safe-area-inset-top))]">
        <Link href={ritorno} className="tondo" aria-label={benvenuto ? 'Basta così' : 'Le tue ricette'}>
          <Icona nome={benvenuto ? 'spunta' : 'indietro'} strokeWidth={2.4} />
        </Link>
        <h1 className="min-w-0 flex-1 truncate font-marchio text-xl font-bold tracking-[-0.025em]">{pasto ? DA_SFOGLIARE[pasto].titolo : mazzo.titolo}</h1>
        <p className="cifre flex shrink-0 gap-1.5 text-sm font-bold" aria-label={`${conto.si} tenute, ${conto.no} scartate`}>
          <span className="pillola bg-basilico-tenue text-basilico-scuro">
            <Icona nome="cuore" className="size-3.5" />
            {conto.si}
          </span>
          <span className="pillola bg-bianco text-fumo">
            <Icona nome="croce" className="size-3.5" />
            {conto.no}
          </span>
        </p>
      </header>

      <main className="relative mx-auto max-w-md px-5 pt-5">
        {nota ? (
          <Avviso tono="verde" icona="spunta" className="mb-6">
            {nota}
          </Avviso>
        ) : null}
        {corrente && etichette ? (
          <div className="relative">
            {/* Le carte sotto: si vede che il mazzo continua. */}
            {coda.length > 2 ? (
              <span aria-hidden="true" className="absolute inset-x-7 -top-3 h-24 rounded-[1.75rem] bg-basilico/14" />
            ) : null}
            {coda.length > 1 ? (
              <span aria-hidden="true" className="absolute inset-x-3.5 -top-1.5 h-24 rounded-[1.75rem] bg-[#cfe9d2]" />
            ) : null}

            <article
              onPointerDown={giu}
              onPointerMove={muovi}
              onPointerUp={su}
              onPointerCancel={su}
              className="relative touch-pan-y overflow-hidden rounded-[1.75rem] bg-bianco shadow-sollevata select-none"
              style={{
                transform: `translateX(${spostamento}px) rotate(${spostamento / 25}deg)`,
                transition: trascino ? 'none' : 'transform 200ms ease',
              }}
            >
              <Timbro testo="Tienila" lato="sinistra" visibile={dx / SOGLIA} />
              <Timbro testo="Scarta" lato="destra" visibile={-dx / SOGLIA} />

              <FotoPiatto
                src={corrente.immagineUrl}
                gruppi={corrente.gruppi}
                fascia={etichette.fasce[0] ?? 'pranzo'}
                className={corrente.immagineUrl ? 'aspect-4/3' : 'aspect-[2/1]'}
                subito
              />

              <div className="p-5">
                <h2 className="font-marchio text-[1.625rem] leading-[1.1] font-extrabold tracking-[-0.03em]">
                  {corrente.titolo}
                </h2>
                <p className="cifre mt-1.5 text-[0.9375rem] text-fumo">{corrente.dettagli.join(' · ')}</p>

                {combinazione ? null : <Ingredienti righe={corrente.ingredienti} />}

                {domanda ? (
                  <div className="mt-4 rounded-[1.25rem] bg-limone-tenue p-4">
                    <p className="leading-snug font-bold">{domanda}: ti piace?</p>
                    <p className="mt-0.5 text-sm leading-snug">
                      Non te l&rsquo;ho mai chiesto. Se è no, non te lo propongo più.
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => void rispondiA(domanda, true)} className="gettone justify-center bg-bianco">
                        Sì
                      </button>
                      <button type="button" onClick={() => void rispondiA(domanda, false)} className="gettone justify-center bg-bianco">
                        No
                      </button>
                    </div>
                  </div>
                ) : risposta?.chiave === corrente.chiave ? (
                  <p className="mt-4 flex items-center gap-2 text-[0.9375rem] font-bold text-basilico-scuro">
                    <Icona nome="spunta" className="size-4.5" strokeWidth={2.6} />
                    {risposta.nome}: segnato.
                  </p>
                ) : null}

                <Riga titolo="Quando la mangi">
                  {mazzo.fasce.map((f) => (
                    <Scelta key={f} icona={f} accesa={etichette.fasce.includes(f)} onClick={() => cambiaFascia(f)}>
                      {NOME_FASCIA[f]}
                    </Scelta>
                  ))}
                  {mazzo.lavoro ? (
                    <Scelta
                      icona="borsa"
                      accesa={etichette.lavoro}
                      onClick={() => setEtichette((e) => (e ? { ...e, lavoro: !e.lavoro } : e))}
                    >
                      In ufficio
                    </Scelta>
                  ) : null}
                </Riga>

                {avviso ? (
                  <Avviso tono="rosso" className="mt-3">
                    {avviso}
                  </Avviso>
                ) : null}

                {mazzo.portate.length > 0 ? (
                  <Riga titolo="Cos’è">
                    {mazzo.portate.map((p) => (
                      <Scelta key={p} accesa={etichette.portata === p} onClick={() => cambiaPortata(p)}>
                        {NOME_PORTATA[p]}
                      </Scelta>
                    ))}
                  </Riga>
                ) : null}

                <Riga titolo="In che stagione">
                  <Scelta
                    accesa={etichette.stagioni.length === STAGIONI_ANNO.length}
                    onClick={() => setEtichette((e) => (e ? { ...e, stagioni: [...STAGIONI_ANNO] } : e))}
                  >
                    Tutto l&apos;anno
                  </Scelta>
                  {STAGIONI_ANNO.map((st) => (
                    <Scelta
                      key={st}
                      icona={st as NomeIcona}
                      accesa={
                        etichette.stagioni.includes(st) &&
                        etichette.stagioni.length < STAGIONI_ANNO.length
                      }
                      onClick={() =>
                        // Da "tutto l'anno" un tocco su una stagione vuol dire
                        // "solo questa", non "tutte tranne questa".
                        etichette.stagioni.length === STAGIONI_ANNO.length
                          ? setEtichette((e) => (e ? { ...e, stagioni: [st] } : e))
                          : cambiaStagione(st)
                      }
                    >
                      {NOME_STAGIONE[st]}
                    </Scelta>
                  ))}
                </Riga>
              </div>
            </article>
          </div>
        ) : finite ? (
          <Vuoto
            icona="ricette"
            titolo="Mazzo finito"
            testo="Hai visto tutte le carte. Le tue scelte le trovi nelle tue ricette, e da lì puoi toglierne una quando vuoi."
          >
            <Link href={ritorno} className="bottone bottone-lime">
              {benvenuto ? 'Avanti' : 'Vedi le tue ricette'}
            </Link>
          </Vuoto>
        ) : (
          <div className="scheda flex flex-col items-center gap-4 px-6 py-16 text-center text-fumo">
            <span className="foglia size-10 animate-spin bg-linear-135 from-lime to-basilico" aria-hidden="true" />
            Prendo le carte…
          </div>
        )}
      </main>

      {corrente ? (
        <nav
          aria-label="Decidi"
          className="fixed inset-x-0 bottom-0 z-20 bg-linear-to-t from-fondo from-60% to-transparent px-5 pt-8 pb-[calc(1rem+env(safe-area-inset-bottom))]"
        >
          <div className="mx-auto flex max-w-md items-center gap-3">
            <button
              type="button"
              onClick={() => decidi(false)}
              className="bottone min-h-15 flex-1 bg-none bg-bianco text-pomodoro shadow-sollevata"
            >
              <Icona nome="croce" strokeWidth={2.6} />
              Scarta
            </button>
            <button
              type="button"
              onClick={() => void riporta()}
              disabled={!ultima}
              aria-label="Riporta l'ultima carta"
              title="Riporta l'ultima carta"
              className="tondo disabled:opacity-40"
            >
              <Icona nome="annulla" />
            </button>
            <button type="button" onClick={() => decidi(true)} className="bottone min-h-15 flex-1">
              <Icona nome="cuore" />
              Tienila
            </button>
          </div>
        </nav>
      ) : null}
    </div>
  )
}

function Ingredienti({ righe }: { righe: string[] }) {
  const [tutti, setTutti] = useState(false)
  const mostrate = tutti ? righe : righe.slice(0, 7)

  if (righe.length === 0) return null

  return (
    <div className="mt-4 rounded-[1.25rem] bg-fondo px-4 py-3.5">
      <ul className="space-y-1.5 text-[0.9375rem]">
        {mostrate.map((r, i) => (
          <li key={i} className="flex gap-2.5">
            <span aria-hidden="true" className="foglia mt-[0.45em] size-2 shrink-0 bg-basilico" />
            <span>{r}</span>
          </li>
        ))}
      </ul>
      {righe.length > 7 && !tutti ? (
        <button type="button" onClick={() => setTutti(true)} className="bottone-testo -mb-2 text-[0.9375rem]">
          Altri {righe.length - 7} ingredienti
          <Icona nome="giu" className="size-4" />
        </button>
      ) : null}
    </div>
  )
}

function Riga({ titolo, children }: { titolo: string; children: React.ReactNode }) {
  return (
    <div className="mt-5" role="group" aria-label={titolo}>
      <p className="nome-campo">{titolo}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

function Scelta({
  accesa,
  icona,
  onClick,
  children,
}: {
  accesa: boolean
  icona?: NomeIcona
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button type="button" aria-pressed={accesa} onClick={onClick} className="gettone px-3.5">
      {icona ? <Icona nome={icona} className="size-4.5" /> : null}
      {children}
    </button>
  )
}

function Timbro({
  testo,
  lato,
  visibile,
}: {
  testo: string
  lato: 'sinistra' | 'destra'
  visibile: number
}) {
  const opacita = Math.max(0, Math.min(1, visibile))

  if (opacita === 0) return null

  return (
    <span
      aria-hidden="true"
      className={`foglia absolute top-6 z-10 flex items-center gap-2 px-6 py-3 font-marchio text-2xl font-extrabold shadow-sollevata ${
        lato === 'sinistra' ? 'left-5 -rotate-12 bg-lime text-bosco' : 'right-5 rotate-12 bg-pomodoro text-bianco'
      }`}
      style={{ opacity: opacita }}
    >
      <Icona nome={lato === 'sinistra' ? 'cuore' : 'croce'} className="size-6" strokeWidth={2.4} />
      {testo}
    </span>
  )
}
