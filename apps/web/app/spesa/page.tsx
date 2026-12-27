import { utenteConProfilo } from '@/lib/accesso/sessione'
import { sposta } from '@/lib/giornata/settimana'
import { lunediDi } from '@/lib/spesa/calcola'
import { type VoceLibera, vociLibere } from '@/lib/spesa/libere'
import { type ConsiglioSpesa, spesaConOfferte } from '@/lib/spesa/offerte'

import Link from 'next/link'

import { laCasa } from '@/lib/casa/archivio'
import { leggiProfilo } from '@/lib/profilo/leggi'
import { type PrezzoAlChilo, costoDi, inEuro } from '@/lib/spesa/costo'
import { prezziPer } from '@/lib/spesa/prezzi'

import { Navigazione } from '../componenti/navigazione'

import {
  aggiungiInDispensa,
  mettiViaLaSpesa,
  preparaSettimana,
  salvaTetto,
  scriviVoce,
  segnaPrezzo,
  spunta,
  spuntaVoceLibera,
  togliVoceLibera,
} from './azioni'

export const dynamic = 'force-dynamic'

const campoPiccolo =
  'cifre rounded-controllo border border-bordo bg-bianco px-2 py-1.5 text-right text-base text-inchiostro outline-none focus:border-basilico'

const dataBreve = new Intl.DateTimeFormat('it-IT', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

function etichetta(data: string, piu = 0): string {
  const [a, m, g] = data.split('-').map(Number)

  return dataBreve.format(new Date(Date.UTC(a ?? 2026, (m ?? 1) - 1, (g ?? 1) + piu)))
}

export default async function Spesa({
  searchParams,
}: {
  searchParams: Promise<{ settimana?: string }>
}) {
  const prossima = (await searchParams).settimana === 'prossima'
  const settimana = prossima ? sposta(lunediDi(), 7) : lunediDi()
  const vuota: ConsiglioSpesa = {
    gruppi: [],
    tappe: [],
    guadagnoSeconda: 0,
    soloNellaSeconda: 0,
    valeDueTappe: false,
  }

  let consiglio = vuota
  let libere: VoceLibera[] = []

  const utenteId = await utenteConProfilo()

  try {
    ;[consiglio, libere] = await Promise.all([
      spesaConOfferte(utenteId, settimana),
      vociLibere(utenteId, settimana),
    ])
  } catch (errore) {
    console.error('calcolo della lista fallito:', errore)
  }

  const { gruppi, tappe } = consiglio
  let prezzi = new Map<number, PrezzoAlChilo>()
  const voci = gruppi.flatMap((g) => g.voci)
  const [casa, suo] = await Promise.all([laCasa(utenteId), leggiProfilo(utenteId)])

  try {
    prezzi = await prezziPer(
      utenteId,
      voci.map((v) => v.alimentoId),
    )
  } catch (errore) {
    console.error('lettura dei prezzi fallita:', errore)
  }

  const costo = costoDi(
    voci.map((v) => ({ alimentoId: v.alimentoId, quantita: v.daComprare })),
    prezzi,
  )
  const tetto = suo?.tettoSpesa == null ? null : Number(suo.tettoSpesa)
  const senzaPrezzo = costo.totali - costo.coperte
  const oltre = tetto !== null && costo.euro > tetto
  const delPiano = gruppi.reduce((t, g) => t + g.voci.length, 0)
  const totale = delPiano + libere.length
  const presi =
    gruppi.reduce((t, g) => t + g.voci.filter((v) => v.spuntato).length, 0) +
    libere.filter((v) => v.spuntato).length

  return (
    <div className="min-h-dvh bg-fondo">
      <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="font-marchio text-3xl text-inchiostro sm:text-4xl">La spesa</h1>
        <p className="cifre mt-1 text-sm text-fumo">
          dal {etichetta(settimana)} al {etichetta(settimana, 6)}
          {totale > 0 ? ` · ${presi} su ${totale} presi` : ''}
        </p>
        {casa && casa.persone.length > 1 ? (
          <p className="mt-1 text-sm text-fumo">
            La spesa di {casa.nome}: dentro ci sono i piani di{' '}
            {casa.persone.map((p) => p.nome).join(' e ')}.
          </p>
        ) : null}

        <nav aria-label="Settimana" className="mt-4 flex gap-2">
          {[
            { href: '/spesa', nome: 'Questa settimana', attiva: !prossima },
            { href: '/spesa?settimana=prossima', nome: 'La prossima', attiva: prossima },
          ].map((v) => (
            <Link
              key={v.href}
              href={v.href}
              aria-current={v.attiva ? 'page' : undefined}
              className={`pillola ${v.attiva ? 'bg-basilico text-bianco' : 'bg-bianco text-fumo'}`}
            >
              {v.nome}
            </Link>
          ))}
        </nav>

        <section className="scheda mt-4 p-5">
          <form action={scriviVoce} key={libere.length} className="flex gap-2">
            <input
              name="nome"
              autoComplete="off"
              maxLength={80}
              placeholder="Caffè, carta forno…"
              aria-label="Aggiungi alla lista"
              className="rounded-controllo min-w-0 flex-1 border border-bordo bg-bianco px-3 py-2 text-base text-inchiostro outline-none focus:border-basilico"
            />
            <button type="submit" className="bottone-chiaro shrink-0">
              Aggiungi
            </button>
          </form>

          {libere.length > 0 ? (
            <ul className="mt-3 flex flex-col gap-1.5">
              {libere.map((v) => (
                <li
                  key={v.id}
                  className={`rounded-controllo flex items-center gap-2 px-3 py-2 ${
                    v.spuntato ? 'bg-basilico-tenue' : 'bg-fondo'
                  }`}
                >
                  <form action={spuntaVoceLibera} className="min-w-0 flex-1">
                    <input type="hidden" name="id" value={v.id} />
                    <input type="hidden" name="spuntato" value={v.spuntato ? 'si' : 'no'} />
                    <button type="submit" className="flex w-full items-center gap-3 text-left">
                      <span
                        className={`size-5 shrink-0 rounded-full border-2 ${
                          v.spuntato ? 'border-basilico bg-basilico' : 'border-bordo bg-bianco'
                        }`}
                      />
                      <span
                        className={`min-w-0 flex-1 text-base ${
                          v.spuntato ? 'text-fumo line-through' : 'text-inchiostro'
                        }`}
                      >
                        {v.nome}
                      </span>
                    </button>
                  </form>
                  <form action={togliVoceLibera}>
                    <input type="hidden" name="id" value={v.id} />
                    <button type="submit" className="text-sm font-semibold text-fumo">
                      Togli
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        {presi > 0 ? (
          <form action={mettiViaLaSpesa} className="mt-4">
            <input type="hidden" name="settimana" value={settimana} />
            <button type="submit" className="bottone w-full hover:bg-basilico-scuro">
              {presi === 1 ? 'Metti in dispensa la cosa presa' : `Metti in dispensa le ${presi} cose prese`}
            </button>
          </form>
        ) : null}

        {delPiano === 0 ? (
          <form action={preparaSettimana} className="scheda mt-6 px-6 py-12 text-center">
            <input type="hidden" name="settimana" value={settimana} />
            <h2 className="font-marchio text-2xl text-inchiostro">Dal piano non serve niente</h2>
            <p className="mx-auto mt-2 max-w-md text-base text-fumo">
              La lista nasce dai pasti della settimana. Preparo i giorni che mancano e la lista esce da
              sola: cambi un pasto e cambia anche lei.
            </p>
            <button type="submit" className="bottone mt-6 hover:bg-basilico-scuro">
              Prepara la settimana
            </button>
          </form>
        ) : (
          <>
            <section className="scheda mt-6 p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-marchio text-xl text-inchiostro">Quanto spendi</h2>
                <p className={`cifre text-xl font-bold ${oltre ? 'text-pomodoro' : 'text-inchiostro'}`}>
                  {costo.coperte === 0
                    ? 'non lo so ancora'
                    : `${senzaPrezzo > 0 ? 'almeno' : 'circa'} ${inEuro(costo.euro)}`}
                </p>
              </div>

              {tetto !== null && tetto > 0 && costo.coperte > 0 ? (
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-fondo">
                  <div
                    className={`h-full rounded-full ${oltre ? 'bg-pomodoro' : 'bg-basilico'}`}
                    style={{ width: `${Math.min(100, (costo.euro / tetto) * 100)}%` }}
                  />
                </div>
              ) : null}

              <p className="cifre mt-2 text-sm text-fumo">
                {senzaPrezzo > 0
                  ? `Di ${senzaPrezzo} cose su ${costo.totali} non so il prezzo, e non lo invento. Toccale e scrivi quanto le paghi: la volta dopo le so.`
                  : 'Coi prezzi delle offerte certe e di quello che hai pagato tu.'}
                {oltre ? ` Sei ${inEuro(costo.euro - tetto!)} sopra il tuo tetto.` : ''}
              </p>

              <form action={salvaTetto} className="mt-3 flex items-end gap-2">
                <label className="text-sm font-semibold text-inchiostro">
                  Tetto a settimana €
                  <input
                    key={tetto ?? 0}
                    name="tetto"
                    inputMode="decimal"
                    defaultValue={tetto ?? ''}
                    placeholder="nessuno"
                    className={`${campoPiccolo} mt-1 block w-28`}
                  />
                </label>
                <button type="submit" className="bottone-chiaro">
                  Salva
                </button>
              </form>
            </section>

            {tappe.length > 0 ? (
              <section className="scheda mt-6 p-5">
                <h2 className="font-marchio text-xl text-inchiostro">Dove conviene</h2>

                <ul className="mt-3 flex flex-col gap-1.5">
                  {tappe.map((t) => (
                    <li
                      key={`${t.insegna}-${t.puntoVendita ?? ''}`}
                      className="rounded-controllo flex flex-wrap items-baseline justify-between gap-2 bg-fondo px-3 py-2"
                    >
                      <span className="text-inchiostro">
                        {t.insegna}
                        {t.puntoVendita ? <span className="text-fumo"> · {t.puntoVendita}</span> : null}
                      </span>
                      <span className="cifre text-sm text-fumo">
                        {t.quante} cose · {inEuro(t.spesa)}
                      </span>
                    </li>
                  ))}
                </ul>

                <p className="mt-3 text-sm text-fumo">
                  {tappe.length < 2
                    ? 'Una tappa sola: tutto quello che è in offerta sta qui.'
                    : consiglio.valeDueTappe
                      ? `La seconda tappa vale la pena: risparmi ${inEuro(consiglio.guadagnoSeconda)} e ci trovi altre ${consiglio.soloNellaSeconda} cose.`
                      : 'Fermati alla prima. La seconda tappa non recupera il tempo che costa.'}
                </p>
              </section>
            ) : null}

            <div className="mt-6 flex flex-col gap-5">
              {gruppi.map((gruppo) => (
                <section key={gruppo.reparto} className="scheda p-5">
                  <h2 className="font-marchio text-xl text-inchiostro">{gruppo.nome}</h2>

                  <div className="mt-3 flex flex-col gap-1.5">
                    {gruppo.voci.map((voce) => {
                      const prezzo = prezzi.get(voce.alimentoId)

                      return (
                        <div
                          key={voce.alimentoId}
                          className={`rounded-controllo px-3 py-2 ${
                            voce.spuntato ? 'bg-basilico-tenue' : 'bg-fondo'
                          }`}
                        >
                          <form action={spunta}>
                            <input type="hidden" name="alimento" value={voce.alimentoId} />
                            <input type="hidden" name="settimana" value={settimana} />
                            <input type="hidden" name="spuntato" value={voce.spuntato ? 'si' : 'no'} />
                            <button
                              type="submit"
                              className="flex w-full items-center gap-3 text-left"
                              aria-label={`${voce.spuntato ? 'Togli dal carrello' : 'Metti nel carrello'}: ${voce.nome}`}
                            >
                              <span
                                className={`size-5 shrink-0 rounded-full border-2 ${
                                  voce.spuntato ? 'border-basilico bg-basilico' : 'border-bordo bg-bianco'
                                }`}
                              />
                              <span
                                className={`min-w-0 flex-1 text-base ${
                                  voce.spuntato ? 'text-fumo line-through' : 'text-inchiostro'
                                }`}
                              >
                                {voce.nome}
                              </span>
                              <span className="cifre shrink-0 text-base font-bold text-inchiostro">
                                {voce.daComprare} {voce.unita}
                              </span>
                            </button>
                          </form>

                          <details className="mt-1 pl-8">
                            <summary className="cifre flex cursor-pointer list-none flex-wrap items-center gap-2 text-sm text-fumo [&::-webkit-details-marker]:hidden">
                              {prezzo ? (
                                <span>circa {inEuro((prezzo.alChilo * voce.daComprare) / 1000)}</span>
                              ) : (
                                <span className="underline underline-offset-4">prezzo o già in casa</span>
                              )}
                              {voce.inDispensa > 0 ? (
                                <span>
                                  hai già {voce.inDispensa} {voce.unita}
                                </span>
                              ) : null}
                              {voce.migliore ? (
                                <span className="pillola bg-basilico-tenue text-basilico-scuro">
                                  {voce.migliore.insegna} {inEuro(voce.migliore.prezzo)}
                                </span>
                              ) : voce.offerte.length > 0 ? (
                                <span className="pillola bg-limone-tenue text-inchiostro">
                                  {voce.offerte[0]!.insegna} {inEuro(voce.offerte[0]!.prezzo)} · da
                                  verificare
                                </span>
                              ) : null}
                            </summary>

                            <div className="flex flex-wrap items-end gap-x-5 gap-y-3 pt-3 pb-1">
                              <form action={aggiungiInDispensa} className="flex items-end gap-2">
                                <input type="hidden" name="alimento" value={voce.alimentoId} />
                                <label className="text-xs text-fumo">
                                  In casa ne ho ({voce.unita})
                                  <input
                                    key={voce.daComprare}
                                    name="quantita"
                                    inputMode="decimal"
                                    defaultValue={voce.daComprare}
                                    className={`${campoPiccolo} mt-1 block w-24`}
                                  />
                                </label>
                                <button type="submit" className="pillola bg-bianco text-inchiostro">
                                  Ce l&rsquo;ho
                                </button>
                              </form>

                              <form action={segnaPrezzo} className="flex items-end gap-2">
                                <input type="hidden" name="alimento" value={voce.alimentoId} />
                                <label className="text-xs text-fumo">
                                  Lo pago € al {voce.unita === 'ml' ? 'litro' : 'chilo'}
                                  <input
                                    key={prezzo?.alChilo ?? 0}
                                    name="alChilo"
                                    inputMode="decimal"
                                    defaultValue={prezzo ? prezzo.alChilo.toFixed(2).replace('.', ',') : ''}
                                    className={`${campoPiccolo} mt-1 block w-24`}
                                  />
                                </label>
                                <button type="submit" className="pillola bg-bianco text-inchiostro">
                                  Ricorda
                                </button>
                              </form>
                            </div>
                          </details>
                        </div>
                      )
                    })}
                  </div>
                </section>
              ))}
            </div>

            <form action={preparaSettimana} className="mt-6">
              <input type="hidden" name="settimana" value={settimana} />
              <button type="submit" className="bottone-chiaro w-full hover:bg-basilico hover:text-bianco">
                Prepara i giorni che mancano
              </button>
            </form>
          </>
        )}
      </main>
      <Navigazione attiva="spesa" />
    </div>
  )
}
