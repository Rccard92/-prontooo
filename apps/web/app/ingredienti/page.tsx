import Link from 'next/link'
import { asc } from 'drizzle-orm'

import { alimenti as tabellaAlimenti, db } from '@prontooo/db'
import { NOME_FASCIA as NOMI, FASCE } from '@/lib/ricette/fasce'
import { utenteConProfilo } from '@/lib/accesso/sessione'
import { listaAttiva, righePerFascia, tutteLeListe, vociDi } from '@/lib/lista/archivio'
import { arrotonda, nutrientiDi, obiettivoDa, sommaNutrienti } from '@/lib/lista/modello'

import { Contatore } from '../componenti/contatore'
import { Icona } from '../componenti/icone'
import { Invia } from '../componenti/invia'
import { Avviso, Cassetto, Nervature, Pagina, Riquadro, Testata, Titolino, luceDi } from '../componenti/ui'

import {
  aggiungiVoce,
  cambiaQuantita,
  collegaAlimento,
  eliminaLista,
  leggiPdf,
  rendiAttiva,
  togliVoce,
} from './azioni'

export const dynamic = 'force-dynamic'

function CaricaPdf({ id, children }: { id: string; children: string }) {
  return (
    <form action={leggiPdf} className="grid gap-3">
      <input
        type="file"
        name="pdf"
        id={id}
        accept="application/pdf"
        required
        aria-label="Il PDF della dieta"
        className="campo cursor-pointer px-3 text-[0.9375rem] text-fumo file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-basilico-tenue file:px-4 file:py-1.5 file:font-bold file:text-basilico-scuro"
      />
      <Invia attesa="Leggo la dieta…">{children}</Invia>
    </form>
  )
}

export default async function Ingredienti({
  searchParams,
}: {
  searchParams: Promise<{
    errore?: string
    importate?: string
    dacollegare?: string
    salvati?: string
  }>
}) {
  const { errore, importate, dacollegare, salvati } = await searchParams
  const utenteId = await utenteConProfilo()
  const lista = await listaAttiva(utenteId)
  const liste = await tutteLeListe(utenteId)
  const voci = lista ? await vociDi(utenteId, lista.id) : []
  const vocabolario = await db()
    .select({ id: tabellaAlimenti.id, nome: tabellaAlimenti.nome, fasce: tabellaAlimenti.fasce })
    .from(tabellaAlimenti)
    .orderBy(asc(tabellaAlimenti.nome))

  const daCollegare = voci.filter((v) => v.alimentoId === null)

  const totaleGiorno = arrotonda(
    sommaNutrienti(FASCE.map((f) => obiettivoDa(righePerFascia(voci, f)))),
  )

  return (
    <Pagina attiva="profilo">
      <Testata
        titolo="La tua lista"
        torna={{ href: '/profilo', nome: 'Profilo' }}
        sotto="Cosa puoi mangiare in ogni pasto, coi grammi. Serve a chi segue la dieta del nutrizionista: tutti gli altri scelgono dalle ricette."
      />

      {errore ? (
        <Avviso tono="rosso" className="mt-5">
          {errore}
        </Avviso>
      ) : null}
      {salvati ? (
        <Avviso tono="verde" className="mt-5">
          Salvati {salvati} alimenti, e i pasti sono costruiti. Da qui puoi correggere i grammi.
        </Avviso>
      ) : null}
      {importate ? (
        <Avviso tono="verde" className="mt-5">
          Letto: {importate} voci.{' '}
          {Number(dacollegare) > 0
            ? `${dacollegare} non le ho riconosciute e te le ho segnate in rosso: collegale una volta sola.`
            : 'Le ho riconosciute tutte.'}
        </Avviso>
      ) : null}

      {!lista ? (
        <div className="mt-5 grid gap-4">
          <Riquadro
            titolo="Ho la dieta del nutrizionista"
            icona="documento"
            spiega="Carica il PDF. Leggo alimenti, quantità e pasti, e ti dico cosa ho capito."
          >
            <CaricaPdf id="pdf">Leggi il PDF</CaricaPdf>
          </Riquadro>
          <Riquadro
            titolo="Me la faccio da solo"
            icona="verdura"
            spiega="Spunti quello che ti piace, e ogni alimento finisce solo nei pasti dove ha senso."
          >
            <Link href="/ingredienti/gusti" className="bottone-chiaro min-h-13 w-full">
              Scegli cosa ti piace
            </Link>
          </Riquadro>
        </div>
      ) : (
        <>
          <section className="bosco relative mt-5 overflow-hidden rounded-[2rem] p-5 shadow-sollevata">
            <Nervature className="-top-14 -right-20 size-60 text-bianco/8" />
            <p className="relative font-marchio text-xl font-bold tracking-[-0.02em]">{lista.nome}</p>
            <p className="cifre relative mt-1 text-bianco/80">
              {/* Una dieta letta dal PDF ha dentro sette giorni: sommarli non e' un giorno. */}
              {lista.origine === 'pdf'
                ? `${voci.length} voci, messe insieme da tutti i giorni della dieta`
                : `${voci.length} voci, circa ${totaleGiorno.kcal} kcal e ${totaleGiorno.proteine} g di proteine al giorno`}
            </p>
            <Link href="/ingredienti/gusti" className="bottone bottone-lime relative mt-4 w-full">
              Cambia i gusti
            </Link>
          </section>

          {daCollegare.length > 0 ? (
            <Riquadro
              titolo={daCollegare.length === 1 ? 'Una voce da collegare' : `${daCollegare.length} voci da collegare`}
              icona="attenzione"
              spiega="Non le ho riconosciute. Collegale a un alimento e non te lo chiedo più."
              className="mt-4"
            >
              <ul className="grid gap-3">
                {daCollegare.map((v) => (
                  <li key={v.id}>
                    <form action={collegaAlimento} className="grid gap-2.5 rounded-[1.25rem] bg-pomodoro-tenue p-3.5">
                      <input type="hidden" name="voce" value={v.id} />
                      <p className="leading-snug font-bold">
                        {v.testoGrezzo}
                        <span className="font-medium text-fumo"> · {NOMI[v.fascia as never] ?? v.fascia}</span>
                      </p>
                      <div className="flex gap-2">
                        <select
                          name="alimento"
                          id={`collega-${v.id}`}
                          aria-label={`Alimento per ${v.testoGrezzo}`}
                          className="campo min-w-0 flex-1"
                        >
                          {vocabolario.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.nome}
                            </option>
                          ))}
                        </select>
                        <button type="submit" className="bottone min-h-13 shrink-0 px-5">
                          Collega
                        </button>
                      </div>
                    </form>
                  </li>
                ))}
              </ul>
            </Riquadro>
          ) : null}

          {FASCE.map((fascia) => {
            const righe = righePerFascia(voci, fascia)
            const perFascia = arrotonda(obiettivoDa(righe))
            const ammessi = vocabolario.filter((a) => a.fasce.includes(fascia))

            return (
              <Cassetto
                key={fascia}
                titolo={NOMI[fascia]}
                icona={fascia}
                luce={luceDi(fascia)}
                sotto={
                  righe.length > 0
                    ? `${righe.reduce((t, r) => t + r.voci.length, 0)} alimenti, circa ${perFascia.kcal} kcal`
                    : 'Ancora niente: aggiungi il primo alimento'
                }
              >
                {righe.map((riga) => (
                  <div key={riga.riga} className="mb-3 rounded-[1.25rem] bg-fondo px-3.5 pt-3 pb-3.5">
                    <p className="text-sm font-bold text-fumo">
                      {riga.voci.length > 1 ? 'Una di queste' : 'Sempre questo'}
                    </p>
                    <ul className="divide-y divide-bordo">
                      {riga.voci.map((v) => {
                        const q = Number(v.quantita)
                        const nome = v.alimento?.nome ?? v.testoGrezzo

                        return (
                          <li key={v.id} className="py-3">
                            <div className="flex items-center gap-2">
                              <p className="min-w-0 flex-1 leading-snug font-bold">
                                {nome}
                                {v.alimento ? (
                                  <span className="cifre block text-sm font-medium text-fumo">
                                    {arrotonda(nutrientiDi(v.alimento, q)).kcal} kcal
                                  </span>
                                ) : null}
                              </p>
                              <form action={togliVoce}>
                                <input type="hidden" name="voce" value={v.id} />
                                <button
                                  type="submit"
                                  aria-label={`Togli ${nome}`}
                                  className="-mr-2 flex size-11 items-center justify-center rounded-full text-fumo active:bg-pomodoro-tenue active:text-pomodoro"
                                >
                                  <Icona nome="cestino" />
                                </button>
                              </form>
                            </div>
                            <form action={cambiaQuantita} className="mt-1.5 flex items-center justify-between gap-2">
                              <input type="hidden" name="voce" value={v.id} />
                              <Contatore
                                key={q}
                                id={`q-${v.id}`}
                                nome="quantita"
                                etichetta={`Quantità di ${nome}`}
                                valore={q}
                                max={2000}
                                passo={5}
                                unita={v.unita}
                              />
                              <button type="submit" className="bottone-chiaro">
                                Salva
                              </button>
                            </form>
                          </li>
                        )
                      })}
                    </ul>
                    <Aggiungi
                      lista={lista.id}
                      fascia={fascia}
                      riga={riga.riga}
                      ammessi={ammessi}
                      nome="Aggiungi un’alternativa"
                    />
                  </div>
                ))}

                <Aggiungi
                  lista={lista.id}
                  fascia={fascia}
                  ammessi={ammessi}
                  nome={`Aggiungi a ${NOMI[fascia].toLowerCase()}`}
                />
              </Cassetto>
            )
          })}

          <Riquadro
            titolo="Hai una dieta nuova?"
            icona="documento"
            spiega="La lista di adesso resta fra le altre: ci torni quando vuoi."
            className="mt-4"
          >
            <CaricaPdf id="pdf-nuovo">Carica dieta nuova</CaricaPdf>
          </Riquadro>

          {liste.length > 1 ? (
            <>
              <Titolino>Le altre liste</Titolino>
              <ul className="scheda divide-y divide-bordo px-4">
                {liste.map((l) => (
                  <li key={l.id} className="flex min-h-16 items-center gap-2 py-2.5">
                    <span className="min-w-0 flex-1 leading-snug font-bold">{l.nome}</span>
                    {l.attiva ? (
                      <span className="pillola bg-lime text-bosco">In uso</span>
                    ) : (
                      <>
                        <form action={rendiAttiva}>
                          <input type="hidden" name="lista" value={l.id} />
                          <button type="submit" className="bottone-chiaro">
                            Usa questa
                          </button>
                        </form>
                        <form action={eliminaLista}>
                          <input type="hidden" name="lista" value={l.id} />
                          <button
                            type="submit"
                            aria-label={`Elimina ${l.nome}`}
                            className="flex size-11 items-center justify-center rounded-full text-fumo active:bg-pomodoro-tenue active:text-pomodoro"
                          >
                            <Icona nome="cestino" />
                          </button>
                        </form>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </>
      )}
    </Pagina>
  )
}

/** Chiuso e' una riga; aperto, l'alimento da scegliere. */
function Aggiungi({
  lista,
  fascia,
  riga,
  ammessi,
  nome,
}: {
  lista: number
  fascia: string
  riga?: number
  ammessi: { id: number; nome: string }[]
  nome: string
}) {
  return (
    <details>
      <summary className="mt-2 flex min-h-11 items-center gap-2 font-bold text-basilico-scuro">
        <Icona nome="piu" className="size-4.5" strokeWidth={2.6} />
        {nome}
      </summary>
      <form action={aggiungiVoce} className="mt-1 flex gap-2">
        <input type="hidden" name="lista" value={lista} />
        <input type="hidden" name="fascia" value={fascia} />
        {riga === undefined ? null : <input type="hidden" name="riga" value={riga} />}
        <select
          name="alimento"
          id={riga === undefined ? `nuovo-${fascia}` : `alt-${fascia}-${riga}`}
          aria-label={nome}
          className="campo min-w-0 flex-1"
        >
          {ammessi.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nome}
            </option>
          ))}
        </select>
        <button type="submit" className="bottone min-h-13 shrink-0 px-5">
          Aggiungi
        </button>
      </form>
    </details>
  )
}
