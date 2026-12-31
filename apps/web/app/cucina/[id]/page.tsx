import Link from 'next/link'
import { notFound } from 'next/navigation'
import { and, eq, gt, inArray, lte } from 'drizzle-orm'

import { alimenti, db, giornataPasti, giornate, ricette } from '@prontooo/db'

import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { gruppiDi } from '@/lib/cibo'
import { adattamenti } from '@/lib/cucina/strumenti'
import { alternativeDei, chiaveComponente } from '@/lib/nutrizione/alternative'
import { offertePerAlimenti } from '@/lib/offerte/archivio'
import { kcalDeiPasti, oggi } from '@/lib/giornata/componi'
import { chiaviTenute } from '@/lib/giornata/dalMazzo'
import { eLaPizza } from '@/lib/giornata/abitudini'
import { accantoA, gruppoDi } from '@/lib/giornata/accanto'
import { contorniDei } from '@/lib/giornata/leggi-bilancio'
import { numeroDiRicetta } from '@/lib/giornata/daRicetta'
import { sposta } from '@/lib/giornata/settimana'
import { domandeAperte } from '@/lib/gusti/archivio'
import { daLasciareFuori } from '@/lib/nutrizione/gusti'
import { carteDi, laScelta } from '@/lib/mazzo/archivio'
import { NOME_PORTATA, PORTATE } from '@/lib/mazzo/etichette'
import { leggiProfilo } from '@/lib/profilo/leggi'
import { conservazione, difficolta } from '@/lib/ricette/conserva'
import { NOME_FASCIA, eFascia } from '@/lib/ricette/fasce'
import { NOME_LIVELLO, SPIEGA_LIVELLO } from '@/lib/ricettario/modello'
import { ricettaDelPasto } from '@/lib/ricettario/scelta'
import { costoDi, inEuro } from '@/lib/spesa/costo'
import { prezziPer } from '@/lib/spesa/prezzi'

import {
  cambiaRicetta,
  mettiAvanzo,
  ripetiPasto,
  scartaPiatto,
  sostituisciComponente,
  spostaPiatto,
  spuntaPasto,
  tieniPiatto,
} from '../../azioni-giornata'
import { Icona, eIcona } from '../../componenti/icone'
import { durata } from '../../componenti/navigazione'
import { FotoPiatto } from '../../componenti/piatto'
import { FaiSenza } from '../../componenti/gusti'
import { ComeLaFaiTu } from '../../componenti/strumenti'
import { TiPiace } from '../../componenti/ti-piace'
import { Invia } from '../../componenti/invia'
import { Avviso, Bollo, Cassetto, Pagina, Riquadro, Torna } from '../../componenti/ui'

import { AiutiCucina } from './cucina'

export const dynamic = 'force-dynamic'

const stileLivello: Record<string, string> = {
  calza: 'bg-basilico-tenue text-basilico-scuro',
  vicina: 'bg-limone-tenue text-inchiostro',
  adattabile: 'bg-limone-tenue text-inchiostro',
}

const breve = new Intl.DateTimeFormat('it-IT', { weekday: 'long', timeZone: 'UTC' })

function giornoBreve(data: string): string {
  return breve.format(new Date(`${data}T00:00:00Z`))
}

export default async function Piatto({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ salvato?: string }>
}) {
  const id = Number((await params).id)

  if (!Number.isInteger(id)) notFound()

  const utenteId = await utenteObbligatorio()

  // Il pasto si legge passando dalla giornata, e la giornata ha dentro di chi
  // e'. Senza questa giunzione bastava cambiare il numero nell'indirizzo per
  // aprire la cena di un altro: un id non e' una prova di proprieta'.
  const [riga] = await db()
    .select({ pasto: giornataPasti, data: giornate.data })
    .from(giornataPasti)
    .innerJoin(giornate, eq(giornate.id, giornataPasti.giornataId))
    .where(and(eq(giornataPasti.id, id), eq(giornate.utenteId, utenteId)))
    .limit(1)

  const pasto = riga?.pasto

  if (!pasto) notFound()

  const ids = pasto.previsti.map((c) => c.alimentoId).filter((i): i is number => i !== null)

  const data = riga.data
  const numero = numeroDiRicetta(pasto.ricettaLibro)
  const [ricetta, alternative, offerte, kcalPer, tenute, prezzi, suo, gruppi, copie, cotture, contorni] =
    await Promise.all([
      ricettaDelPasto(utenteId, pasto.fascia, pasto.previsti, pasto.ricettaLibro),
      alternativeDei(utenteId, [pasto]),
      offertePerAlimenti(utenteId, ids),
      kcalDeiPasti([pasto]),
      chiaviTenute(utenteId),
      prezziPer(utenteId, ids),
      leggiProfilo(utenteId),
      ids.length === 0
        ? Promise.resolve([])
        : db().select({ gruppo: alimenti.gruppo }).from(alimenti).where(inArray(alimenti.id, ids)),
      // Lo stesso piatto gia' messo nei prossimi giorni: si cucina adesso.
      pasto.ricettaLibro === null
        ? Promise.resolve([])
        : db()
            .select({ data: giornate.data, fascia: giornataPasti.fascia })
            .from(giornataPasti)
            .innerJoin(giornate, eq(giornate.id, giornataPasti.giornataId))
            .where(
              and(
                eq(giornate.utenteId, utenteId),
                eq(giornataPasti.ricettaLibro, pasto.ricettaLibro),
                eq(giornataPasti.bloccato, true),
                eq(giornataPasti.stato, 'previsto'),
                gt(giornate.data, data),
                lte(giornate.data, sposta(data, 4)),
              ),
            ),
      numero === null
        ? Promise.resolve([])
        : db().select({ cotture: ricette.cotture }).from(ricette).where(eq(ricette.id, numero)),
      contorniDei([pasto]),
    ])

  const accanto = accantoA(pasto.previsti, contorni)
  const [domanda] = pasto.stato === 'previsto' ? await domandeAperte(utenteId, pasto.id) : []
  const kcal = kcalPer.get(pasto.id) ?? 0
  const costo = costoDi(pasto.previsti, prezzi)
  const persone = suo?.persone ?? 1
  // Quello che va in pentola: le persone, e i giorni che ci mangi sopra.
  const dosi = pasto.bloccato ? persone : persone * (1 + copie.length)
  const tuo = pasto.ricettaLibro !== null && tenute.has(pasto.ricettaLibro)
  const dura = conservazione(
    ricetta?.titolo ?? '',
    gruppi.map((g) => g.gruppo),
  )
  // La pizza e' un'abitudine: non si sposta, non si tiene e non avanza.
  const pizza = eLaPizza(pasto.previsti)
  const principale = !pizza && (pasto.fascia === 'pranzo' || pasto.fascia === 'cena')
  // Le ricette del catalogo si spostano da qui: quando si mangiano, cosa sono.
  const spostabile = principale && pasto.stato === 'previsto' && numero !== null
  const [suaScelta, [carta]] = spostabile
    ? await Promise.all([laScelta(utenteId, pasto.ricettaLibro!), carteDi([numero])])
    : [null, []]
  const etichette = suaScelta?.voluta ? suaScelta : carta?.proposta
  const quando = !etichette
    ? null
    : ['pranzo', 'cena'].every((f) => (etichette.fasce as string[]).includes(f))
      ? 'tutti'
      : (etichette.fasce[0] ?? pasto.fascia)
  const salvato = (await searchParams).salvato === '1'
  const altriPosti = principale
    ? Array.from({ length: Math.max(1, dura.giorni) }, (_, i) => sposta(data, i + 1))
        .filter((d) => d >= oggi())
        .flatMap((d) => (['pranzo', 'cena'] as const).map((f) => ({ data: d, fascia: f })))
    : []

  // Il segno "in offerta" stava sulla scheda di oggi insieme agli ingredienti,
  // e con loro si e' spostato qui. Solo le offerte certe: sotto la soglia di
  // confidenza un aggancio si mostra come da verificare, mai come un prezzo.
  const inOfferta = new Set(
    [...offerte.entries()].filter(([, o]) => o.some((x) => x.certa)).map(([id]) => id),
  )
  const nomeFascia = eFascia(pasto.fascia) ? NOME_FASCIA[pasto.fascia] : pasto.fascia

  const indietro = data === oggi() ? '/' : `/?giorno=${data}`
  const fatti = [
    ricetta && durata(ricetta.minuti) ? { icona: 'orologio' as const, testo: durata(ricetta.minuti)! } : null,
    kcal > 0 ? { icona: 'fiamma' as const, testo: `${kcal} kcal` } : null,
    ricetta && ricetta.passi.length > 0
      ? {
          icona: 'difficolta' as const,
          testo: difficolta(ricetta.minuti, pasto.previsti.length, ricetta.passi.length),
        }
      : null,
    costo.coperte > 0
      ? {
          icona: 'euro' as const,
          testo: `${costo.coperte < costo.totali ? 'almeno ' : 'circa '}${inEuro(costo.euro)}`,
        }
      : null,
  ].filter((f) => f !== null)

  if (!ricetta) {
    return (
      <Pagina attiva="oggi">
        <Torna href={indietro} nome="Torna alla giornata" />
        <Riquadro
          icona="pentola"
          titolo="Per questo pasto non c’è una ricetta"
          spiega="I componenti ci sono, ma nessuna ricetta del ricettario li mette insieme. Mangiali come sono: è un pasto completo lo stesso."
        >
          <ul className="divide-y divide-bordo">
            {pasto.previsti.map((c) => (
              <li key={`${c.ruolo}-${c.nome}`} className="flex items-baseline justify-between gap-3 py-3">
                <span>{c.nome}</span>
                <span className="cifre shrink-0 font-bold">
                  {c.quantita === 0 ? 'q.b.' : `${c.quantita} ${c.unita}`}
                </span>
              </li>
            ))}
          </ul>
        </Riquadro>
      </Pagina>
    )
  }

  return (
    <Pagina attiva="oggi">
      <Torna href={indietro} nome="Torna alla giornata" />

      <div className="flex flex-col gap-4">
        {domanda ? (
          <TiPiace nome={domanda.nome}>
            Sta in questa ricetta e non te l&rsquo;ho mai chiesto. Se è no, la cambio adesso e non te lo
            propongo più.
          </TiPiace>
        ) : null}

        <header className="scheda overflow-hidden">
          <div className="relative">
            <FotoPiatto
              src={ricetta.immagineUrl}
              gruppi={gruppiDi(pasto.previsti.map((c) => c.nome))}
              fascia={pasto.fascia}
              className={ricetta.immagineUrl ? 'aspect-4/3 sm:aspect-2/1' : 'aspect-[2/1]'}
              subito
            />
            <span className="pillola absolute bottom-3 left-3 bg-bianco/92 py-1.5 text-bosco shadow-appoggio">
              <Icona nome={eIcona(pasto.fascia) ? pasto.fascia : 'pranzo'} className="size-4" />
              {nomeFascia}
            </span>
          </div>

          <div className="p-5 sm:p-7">
            {pizza ? (
              <span className="pillola mb-3 bg-lime-tenue text-inchiostro">La sera della pizza</span>
            ) : ricetta.stessa ? (
              tuo ? null : (
                <span className="pillola mb-3 bg-limone-tenue text-inchiostro">Te la propongo io</span>
              )
            ) : (
              <span className={`pillola mb-3 ${stileLivello[ricetta.livello]}`}>{NOME_LIVELLO[ricetta.livello]}</span>
            )}

            <h1 className="font-marchio text-[2rem] leading-[1.05] font-extrabold tracking-[-0.035em] text-inchiostro sm:text-[2.5rem]">
              {ricetta.titolo}
            </h1>
            {accanto.length > 0 ? (
              <p className="mt-2 text-lg leading-snug font-semibold text-basilico-scuro">Con {accanto.join(', ')}</p>
            ) : null}
            {ricetta.stessa ? null : <p className="mt-2 text-fumo">{SPIEGA_LIVELLO[ricetta.livello]}</p>}

            <ul className="cifre mt-4 flex flex-wrap gap-2">
              {fatti.map((f) => (
                <li key={f.icona} className="pillola bg-fondo py-1.5 text-sm text-inchiostro">
                  <Icona nome={f.icona} className="size-4 text-basilico" />
                  {f.testo}
                </li>
              ))}
            </ul>

            {ricetta.mancanti.length > 0 ? (
              <Avviso className="mt-4">
                Ti manca: {ricetta.mancanti.join(', ')}. Il resto ce l&rsquo;hai.
              </Avviso>
            ) : null}

            {ricetta.avanzati.length > 0 ? (
              <Avviso tono="chiaro" className="mt-3">
                Fuori dalla ricetta, ma del pasto: {ricetta.avanzati.join(', ')}.
              </Avviso>
            ) : null}

            <div className="mt-5 flex flex-col gap-2.5">
              {pasto.stato === 'previsto' ? (
                <form action={spuntaPasto}>
                  <input type="hidden" name="pasto" value={pasto.id} />
                  <button type="submit" className="bottone w-full">
                    <Icona nome="spunta" strokeWidth={2.6} />
                    L&rsquo;ho mangiato
                  </button>
                </form>
              ) : (
                <Avviso tono="verde">Già registrato.</Avviso>
              )}
              <div className="flex flex-wrap gap-2.5 [&>form]:flex-1">
                {ricetta.cambiabile && pasto.stato === 'previsto' ? (
                  <form action={cambiaRicetta}>
                    <input type="hidden" name="pasto" value={pasto.id} />
                    <button type="submit" className="bottone-chiaro w-full whitespace-nowrap">
                      <Icona nome="cambia" className="size-4.5" />
                      Cambia ricetta
                    </button>
                  </form>
                ) : null}
                {ricetta.stessa && !tuo && !pizza ? (
                  <form action={tieniPiatto}>
                    <input type="hidden" name="pasto" value={pasto.id} />
                    <button type="submit" className="bottone-chiaro w-full whitespace-nowrap">
                      <Icona nome="cuore" className="size-4.5" />
                      Tienila fra le mie
                    </button>
                  </form>
                ) : null}
              </div>
              {ricetta.stessa && !pizza && pasto.stato === 'previsto' ? (
                <form action={scartaPiatto} className="text-center">
                  <input type="hidden" name="pasto" value={pasto.id} />
                  <button type="submit" className="bottone-testo text-fumo">
                    Non propormela più
                  </button>
                </form>
              ) : null}
            </div>

            {/* Una ricetta di altri si cita, e il link ci deve essere: il
                procedimento qui sotto e' parola loro, i grammi sono tuoi. */}
            {ricetta.fonte ? (
              <p className="mt-4 border-t border-bordo pt-4 text-sm text-fumo">
                Ricetta di{' '}
                <a
                  href={ricetta.fonte.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-basilico-scuro underline underline-offset-4"
                >
                  {ricetta.fonte.nome}
                </a>
                , coi grammi rifatti sui tuoi.
              </p>
            ) : null}
          </div>
        </header>

        {salvato ? <Avviso tono="verde">Salvato. Vale da adesso in poi.</Avviso> : null}

        {etichette && quando ? (
          <Cassetto
            icona="calendario"
            titolo="Quando la mangi"
            sotto={`${quando === 'tutti' ? 'Pranzo e cena' : quando === 'pranzo' ? 'Solo a pranzo' : 'Solo a cena'}${
              etichette.portata ? ` · ${NOME_PORTATA[etichette.portata as keyof typeof NOME_PORTATA] ?? ''}` : ''
            }`}
          >
            <form action={spostaPiatto} className="flex flex-col gap-4">
              <input type="hidden" name="pasto" value={pasto.id} />
              <fieldset className="flex flex-col gap-2">
                <legend className="sr-only">Quando la mangi</legend>
                {(
                  [
                    ['pranzo', 'Solo a pranzo'],
                    ['cena', 'Solo a cena'],
                    ['tutti', 'A pranzo e a cena'],
                  ] as const
                ).map(([valore, nome]) => (
                  <label key={valore} className="scelta">
                    <input type="radio" name="quando" value={valore} defaultChecked={quando === valore} className="spunta" />
                    <span className="font-semibold">{nome}</span>
                  </label>
                ))}
              </fieldset>
              <label>
                <span className="nome-campo">Cos&rsquo;è</span>
                <select name="portata" defaultValue={etichette.portata ?? ''} className="campo">
                  {PORTATE.map((p) => (
                    <option key={p} value={p}>
                      {NOME_PORTATA[p]}
                    </option>
                  ))}
                </select>
              </label>
              <Invia attesa="Salvo…">Salva</Invia>
              <p className="text-sm text-fumo">
                Se non va più bene per questo pasto, al suo posto ne metto subito un&rsquo;altra.
              </p>
            </form>
          </Cassetto>
        ) : null}

        <Riquadro
          icona="dispensa"
          titolo="Cosa ti serve"
          // Una dose ridotta si dichiara. Chi apre la ricetta alla fonte trova
          // scritto il doppio dell'olio, e senza una riga qui penserebbe a un
          // errore nostro invece che a una scelta.
          spiega={
            pasto.previsti.some((c) => c.ridotto)
              ? 'Qualche dose è più bassa di quella della ricetta: il condimento in cucina si mette abbondante, e qui deve starci dentro la tua giornata.'
              : undefined
          }
        >
          {dosi > 1 ? (
            <Avviso tono="verde" icona="pentola" className="cifre mb-2">
              In pentola vanno {dosi} porzioni
              {copie.length > 0 && !pasto.bloccato
                ? `: ne mangi anche ${copie.map((c) => `${giornoBreve(c.data)} a ${c.fascia}`).join(' e ')}`
                : ''}
              . Accanto alla tua dose trovi il totale.
            </Avviso>
          ) : null}

          <ul className="divide-y divide-bordo">
            {pasto.previsti.map((c, indice) => {
              const cambi = alternative.get(chiaveComponente(pasto.id, indice)) ?? []
              const gruppo = gruppoDi(c, contorni)
              const prima = pasto.previsti[indice - 1]
              const apre = gruppo !== null && (!prima || gruppoDi(prima, contorni) !== gruppo)

              return (
                <li key={indice} className="py-3">
                  {apre ? <p className="mb-2 text-sm font-bold text-basilico-scuro">{gruppo}</p> : null}
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[1.0625rem]">
                      {c.nome}
                      {c.alimentoId !== null && inOfferta.has(c.alimentoId) ? (
                        <span className="pillola bg-lime-tenue text-basilico-scuro">
                          <Icona nome="offerta" className="size-3.5" />
                          in offerta
                        </span>
                      ) : null}
                      {c.ridotto ? (
                        <span className="pillola bg-limone-tenue text-inchiostro">ridotto</span>
                      ) : null}
                    </span>
                    <span className="cifre shrink-0 text-right text-[1.0625rem] font-bold">
                      {c.quantita === 0 ? 'q.b.' : `${c.quantita} ${c.unita}`}
                      {dosi > 1 && c.quantita > 0 ? (
                        <span className="block text-sm font-normal text-fumo">
                          in tutto {c.quantita * dosi} {c.unita}
                        </span>
                      ) : null}
                    </span>
                  </div>

                  {cambi.length > 0 && pasto.stato === 'previsto' ? (
                    <details className="group">
                      <summary className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-basilico-scuro">
                        Non ce l&rsquo;ho
                        <Icona nome="giu" className="size-4 transition-transform group-open:rotate-180" />
                      </summary>
                      <ul className="mt-1 flex flex-col gap-1.5 pb-1">
                        {cambi.map((alternativa) => (
                          <li key={alternativa.id}>
                            <form action={sostituisciComponente}>
                              <input type="hidden" name="pasto" value={pasto.id} />
                              <input type="hidden" name="indice" value={indice} />
                              <input type="hidden" name="alimento" value={alternativa.id} />
                              <input type="hidden" name="quantita" value={alternativa.quantita} />
                              <button
                                type="submit"
                                className="flex min-h-12 w-full items-center justify-between gap-3 rounded-controllo bg-fondo px-4 py-2 text-left active:bg-basilico-tenue"
                              >
                                <span>
                                  {alternativa.nome}
                                  {alternativa.fuoriLista ? (
                                    <span className="text-sm text-fumo"> · non in lista</span>
                                  ) : null}
                                </span>
                                <span className="cifre shrink-0 font-bold">
                                  {alternativa.quantita} {alternativa.unita}
                                </span>
                              </button>
                            </form>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-1 text-sm text-fumo">
                        Le quantità cambiano: reggono lo stesso nutriente, non lo stesso peso.
                      </p>
                    </details>
                  ) : null}
                </li>
              )
            })}
          </ul>

          <p className="mt-3 text-sm text-fumo">
            {ricetta.liberi.length > 0 ? `Più ${ricetta.liberi.join(', ')} q.b. ` : ''}I grammi sono
            quelli del tuo pasto, non quelli della ricetta.
            {costo.coperte > 0 && costo.coperte < costo.totali
              ? ` Il costo conta ${costo.coperte} cose su ${costo.totali}: delle altre non so il prezzo.`
              : ''}
          </p>
        </Riquadro>

        {/* Il procedimento tutto su una pagina, come un libro aperto sul
            tavolo. Un passo per schermata sembrava giusto e non lo era: per
            sapere cosa viene dopo dovevi toccare, e per rileggere una riga
            dovevi tornare indietro - con le mani sporche, che e' proprio il
            momento in cui il telefono non lo vuoi toccare. */}
        <FaiSenza nomi={daLasciareFuori(ricetta.liberi, suo?.daEvitare ?? [])} />
        <ComeLaFaiTu voci={adattamenti(cotture[0]?.cotture, suo?.strumenti)} />

        {ricetta.passi.length > 0 ? (
          <Riquadro icona="pentola" titolo="Come si fa">
            <ol className="flex flex-col gap-6">
              {ricetta.passi.map((passo, i) => (
                <li key={i} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className="foglia cifre flex size-9 shrink-0 items-center justify-center bg-linear-135 from-[#e4ff93] to-[#a9e635] font-marchio font-extrabold text-bosco"
                  >
                    {i + 1}
                  </span>
                  <p className="pt-0.5 text-lg leading-relaxed first-letter:uppercase">{passo}</p>
                </li>
              ))}
            </ol>
          </Riquadro>
        ) : null}

        {[...contorni.values()].map((k) => (
          <Riquadro key={k.chiave} icona="verdura" titolo={k.titolo} spiega="Il contorno. Comincialo prima del resto, se va in forno.">
            <ol className="flex flex-col gap-4">
              {k.passi.map((passo, i) => (
                <li key={i} className="text-lg leading-relaxed">
                  {passo}
                </li>
              ))}
            </ol>
          </Riquadro>
        ))}

        <AiutiCucina />

        {ricetta.nota ? <Avviso>{ricetta.nota}</Avviso> : null}

        {principale ? (
          <Riquadro
            icona="frigo"
            titolo="Se ne fai di più"
            spiega={
              <>
                In frigo dura {dura.giorni === 1 ? 'un giorno' : `${dura.giorni} giorni`}
                {dura.congela ? ' e si congela bene' : ', e non è da congelare'}
                {dura.primaEmeglio ? '. Fatto il giorno prima viene anche meglio' : ''}. È una stima
                dagli ingredienti: guarda e annusa sempre.
              </>
            }
          >
            {pasto.stato === 'previsto' && !pasto.bloccato && altriPosti.length > 0 ? (
              <form action={ripetiPasto} className="mb-3 flex flex-col gap-3">
                <input type="hidden" name="pasto" value={pasto.id} />
                <div>
                  <label htmlFor="dove" className="nome-campo">
                    Mangialo anche
                  </label>
                  <select name="dove" id="dove" className="campo">
                    {altriPosti.map((p) => (
                      <option key={`${p.data}|${p.fascia}`} value={`${p.data}|${p.fascia}`}>
                        {giornoBreve(p.data)} a {p.fascia}
                      </option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="bottone">
                  Cucina una volta sola
                </button>
              </form>
            ) : null}

            <form action={mettiAvanzo}>
              <input type="hidden" name="pasto" value={pasto.id} />
              <button type="submit" className="bottone-chiaro w-full">
                È avanzato: mettilo in frigo
              </button>
            </form>
          </Riquadro>
        ) : null}

        {ricetta.alternative.length > 0 ? (
          <Riquadro icona="ricette" titolo="Altre con gli stessi grammi">
            <ul className="divide-y divide-bordo">
              {ricetta.alternative.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                  <span>{a.titolo}</span>
                  <span className={`pillola shrink-0 ${stileLivello[a.livello]}`}>{NOME_LIVELLO[a.livello]}</span>
                </li>
              ))}
            </ul>
          </Riquadro>
        ) : null}
      </div>
    </Pagina>
  )
}
