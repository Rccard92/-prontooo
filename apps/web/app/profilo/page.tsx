import { eq } from 'drizzle-orm'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { db, profilo as tabellaProfilo } from '@prontooo/db'

import { FASCE, NOME_FASCIA } from '@/lib/ricette/fasce'
import { leggiCosaTogliere } from '@/lib/nutrizione/attenuazioni'
import { CONDIZIONI, chiaveRegola, esclusioniSuggeriteDa } from '@/lib/nutrizione/condizioni'
import { stimati } from '@/lib/gusti/noti'
import { leggiDaEvitare, riassunto } from '@/lib/nutrizione/gusti'
import { eSottopeso, leggiBmi } from '@/lib/nutrizione/bmi'
import { storiaPeso, registraPeso } from '@/lib/peso/archivio'
import { ESCLUSIONI, IMPOSTAZIONI } from '@/lib/nutrizione/impostazioni'
import {
  ATTIVITA,
  type DatiCorpo,
  NOME_ATTIVITA,
  NOME_OBIETTIVO,
  OBIETTIVI,
  SESSI,
  datiCompleti,
  fabbisognoDi,
} from '@/lib/nutrizione/fabbisogno'
import { corpoDi } from '@/lib/nutrizione/regime'
import { NOME_STRUMENTO, STRUMENTI, leggiStrumenti } from '@/lib/cucina/strumenti'
import { laCasa } from '@/lib/casa/archivio'
import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { erroreLink, leggiSupermercati } from '@/lib/offerte/insegne'
import { GIORNI, PROFILO_PREDEFINITO, leggiProfilo } from '@/lib/profilo/leggi'

import { Bmi } from '../componenti/bmi'
import { Contatore } from '../componenti/contatore'
import { NonMiPiace } from '../componenti/gusti'
import { Icona, type NomeIcona } from '../componenti/icone'
import { leggiAbitudini } from '@/lib/giornata/abitudini'

import { Invia } from '../componenti/invia'
import { Misura, Sesso } from '../componenti/misure'
import { Condizioni, CosaTogliere } from '../componenti/salute'
import { LeTueAbitudini } from '../componenti/abitudini'
import { GiorniFuori } from '../componenti/settimana'
import { SceltaStrumenti } from '../componenti/strumenti'
import { SceltaSupermercati } from '../componenti/supermercati'
import {
  Avviso,
  Bollo,
  Nervature,
  Pagina,
  Riquadro,
  Testata,
  Titolino,
  Voce,
} from '../componenti/ui'
import { esciDallApp } from '../entra/azioni'
import { CasaCondivisa } from './casa'
import { rifaiDaOggi } from './azioni'
import { CodiceInvito } from './codice'

export const dynamic = 'force-dynamic'

function numero(dati: FormData, campo: string, predefinito: number): number {
  const valore = Number(dati.get(campo))

  return Number.isFinite(valore) && valore >= 0 ? Math.round(valore) : predefinito
}

function decimale(dati: FormData, campo: string): number | null {
  const grezzo = String(dati.get(campo) ?? '').replace(',', '.').trim()

  if (grezzo.length === 0) return null

  const n = Number(grezzo)

  return Number.isFinite(n) ? n : null
}

function fraQuelli<T extends string>(valore: string, ammessi: readonly T[]): T | undefined {
  return (ammessi as readonly string[]).includes(valore) ? (valore as T) : undefined
}

async function salva(dati: FormData) {
  'use server'

  const corpo: Partial<DatiCorpo> = {
    sesso: fraQuelli(String(dati.get('sesso') ?? ''), SESSI),
    eta: decimale(dati, 'eta') ?? undefined,
    altezza: decimale(dati, 'altezza') ?? undefined,
    pesoKg: decimale(dati, 'peso') ?? undefined,
    attivita: fraQuelli(String(dati.get('attivita') ?? ''), ATTIVITA),
    obiettivo: fraQuelli(String(dati.get('obiettivo') ?? ''), OBIETTIVI),
  }

  // Senza questi non si calcola niente, e le porzioni tornerebbero a essere
  // numeri generici: si ferma qui invece di salvare un profilo a meta'.
  if (!datiCompleti(corpo)) {
    redirect(
      '/profilo?errore=' +
        encodeURIComponent('Servono età, altezza e peso: da lì nascono le tue porzioni.'),
    )
  }

  const fasceAttive = FASCE.filter((f) => dati.get(`fascia-${f}`) === 'si')

  const minutiMassimi: Record<string, number> = {}
  for (const fascia of fasceAttive) {
    minutiMassimi[fascia] = numero(dati, `minuti-${fascia}`, 45)
  }

  const giorniFuoriPranzo: number[] = GIORNI.map((_, i) => i).filter(
    (i) => dati.get(`fuori-${i}`) === 'si',
  )

  const cosaTogliere = leggiCosaTogliere((campo) => {
    const valore = dati.get(campo)

    return typeof valore === 'string' ? valore : null
  })

  const condizioni = CONDIZIONI.map((c) => c.id).filter(
    (id) => dati.get(`condizione-${id}`) === 'si',
  )

  // Si salvano solo le regole spente delle condizioni accese: cosi' spegnere
  // una condizione e riaccenderla non si porta dietro scelte dimenticate.
  const regoleSpente = CONDIZIONI.filter((c) => condizioni.includes(c.id)).flatMap((c) =>
    c.regole
      .filter((r) => dati.get(`regola-${chiaveRegola(c.id, r.id)}`) !== 'si')
      .map((r) => chiaveRegola(c.id, r.id)),
  )

  const negozi = leggiSupermercati((campo) => {
    const valore = dati.get(campo)

    return typeof valore === 'string' ? valore : null
  })

  const impostazione = String(dati.get('impostazione') ?? 'equilibrata')

  const utenteId = await utenteObbligatorio()

  // Chi non l'ha mai detto e salva un'altra voce non sta dicendo "non ho
  // niente": resta non detto, e nessuna ricetta sparisce.
  const strumenti = leggiStrumenti((campo) => dati.get(campo))
  const prima = await leggiProfilo(utenteId)

  // Il peso si segna solo se e' cambiato: salvare un'altra voce non e' pesarsi.
  if (Number(prima?.pesoKg ?? 0) !== Number(corpo.pesoKg.toFixed(2))) await registraPeso(utenteId, corpo.pesoKg)

  const troppoMagro =
    eSottopeso(corpo) && (corpo.obiettivo === 'dimagrire' || impostazione === 'dimagrire')

  const valori = {
    // Il profilo porta l'id dell'utente: uno e uno solo per pannello.
    id: utenteId,
    utenteId,
    persone: Math.min(8, Math.max(1, numero(dati, 'persone', 1))),
    fasceAttive: (fasceAttive.length > 0 ? [...fasceAttive] : ['pranzo', 'cena']) as string[],
    giorniFuoriPranzo,
    abitudini: leggiAbitudini((campo) => dati.get(campo)),
    minutiMassimi,
    daEvitare: leggiDaEvitare(dati, [...(await stimati())]),
    esclusioni: cosaTogliere.esclusioni as string[],
    attenuazioni: cosaTogliere.attenuazioni as string[],
    impostazione:
      IMPOSTAZIONI.some((i) => i.id === impostazione) && !(troppoMagro && impostazione === 'dimagrire')
        ? impostazione
        : 'equilibrata',
    settimaneAntiRipetizione: numero(dati, 'antiRipetizione', 3),
    sesso: corpo.sesso,
    eta: corpo.eta,
    altezza: corpo.altezza,
    pesoKg: corpo.pesoKg.toFixed(2),
    attivita: corpo.attivita,
    obiettivo: troppoMagro && corpo.obiettivo === 'dimagrire' ? 'mantenere' : corpo.obiettivo,
    condizioni,
    regoleSpente,
    supermercati: negozi.scelti,
    strumenti: strumenti.length === 0 && !prima?.strumenti ? null : (strumenti as string[]),
    aggiornatoIl: new Date(),
  }

  await db()
    .insert(tabellaProfilo)
    .values(valori)
    .onConflictDoUpdate({ target: tabellaProfilo.id, set: valori })

  if (negozi.linkSbagliati.length > 0) {
    redirect(
      `/profilo?apri=supermercati&errore=${encodeURIComponent(erroreLink(negozi.linkSbagliati))}`,
    )
  }

  redirect(`/profilo?salvato=1${troppoMagro ? '&fermato=1' : ''}`)
}

/** Una voce del profilo: chiusa dice com'e' adesso, aperta si cambia. */
function Sezione({
  id,
  icona,
  titolo,
  adesso,
  spiega,
  aperta,
  children,
}: {
  id: string
  icona: NomeIcona
  titolo: string
  adesso: string
  spiega?: string
  aperta: boolean
  children: React.ReactNode
}) {
  return (
    <details id={id} open={aperta} className="group scroll-mt-4 border-b border-bordo last:border-0">
      <summary className="flex min-h-18 items-center gap-3.5 px-4 py-3">
        <Bollo icona={icona} />
        <span className="min-w-0 flex-1">
          <span className="block leading-snug font-bold">{titolo}</span>
          <span className="cifre block truncate text-[0.9375rem] text-fumo group-open:hidden">{adesso}</span>
        </span>
        <Icona nome="giu" className="size-4.5 text-fumo transition-transform group-open:rotate-180" strokeWidth={2.2} />
      </summary>
      <div className="px-4 pt-1 pb-5">
        {spiega ? <p className="mb-4 text-[0.9375rem] text-fumo">{spiega}</p> : null}
        {children}
        <Invia attesa="Salvo…" className="bottone mt-5 w-full">
          Salva
        </Invia>
      </div>
    </details>
  )
}

export default async function Profilo({
  searchParams,
}: {
  searchParams: Promise<{ errore?: string; salvato?: string; fermato?: string; casa?: string; apri?: string }>
}) {
  const { errore, salvato: appenaSalvato, fermato, casa: erroreCasa, apri: aperta } = await searchParams
  const utenteId = await utenteObbligatorio()
  const casa = await laCasa(utenteId)
  const salvato = await leggiProfilo(utenteId)
  const p = salvato ?? {
    ...PROFILO_PREDEFINITO,
    id: utenteId,
    utenteId,
    aggiornatoIl: new Date(),
  }

  const corpo = corpoDi(p)

  const conto = datiCompleti(corpo) ? fabbisognoDi(corpo) : null
  const primaVolta = conto === null
  const lettura = leggiBmi(corpo)
  const { partenza } = await storiaPeso(utenteId, 1)

  // Si legge qui, sul server, e arriva alla pagina gia' scritto: e' lo stesso
  // valore che `registra` confronta, quindi non c'e' modo che quello mostrato
  // e quello che funziona siano due cose diverse.
  const invito = process.env.CODICE_INVITO?.trim() ?? ''

  const apri = (id: string) => aperta === id || (primaVolta && id === 'corpo')
  const nomi = (elenco: string[], se: string) => (elenco.length > 0 ? elenco.join(', ') : se)

  return (
    <Pagina attiva="profilo">
      <Testata
        titolo={primaVolta ? 'Prima di cominciare' : 'Il tuo profilo'}
        sotto={
          primaVolta
            ? 'Da qui nascono le tue porzioni. Senza questi dati i grammi sarebbero uguali per tutti.'
            : undefined
        }
      />

      {errore ? (
        <Avviso tono="rosso" className="mt-5">
          {errore}
        </Avviso>
      ) : null}
      {fermato ? (
        <Avviso className="mt-5">
          «Perdere peso» non l&rsquo;ho messo: per la tua altezza sei già sotto il peso normale. Ho lasciato
          porzioni per restare come sei.
        </Avviso>
      ) : null}
      {appenaSalvato ? (
        <Avviso tono="verde" className="mt-5">
          <p>Salvato. I giorni già preparati restano com&rsquo;erano.</p>
          <form action={rifaiDaOggi} className="mt-3">
            <Invia attesa="Rifaccio i giorni…" className="bottone-chiaro bg-bianco">
              Rifai i pasti da oggi
            </Invia>
          </form>
        </Avviso>
      ) : null}

      {conto ? (
        <section className="bosco relative mt-5 overflow-hidden rounded-[2rem] p-5 shadow-sollevata">
          <Nervature className="-top-14 -right-20 size-60 text-bianco/8" />
          <p className="relative">
            <span className="cifre font-marchio text-[3.25rem] leading-none font-extrabold tracking-[-0.05em] text-lime">
              {conto.giornaliero}
            </span>
            <span className="ml-2 font-semibold text-bianco/85">kcal al giorno</span>
          </p>
          <dl className="relative mt-5 grid grid-cols-3 gap-2">
            {[
              ['Proteine', conto.proteine],
              ['Carboidrati', conto.carboidrati],
              ['Grassi', conto.grassi],
            ].map(([nome, grammi]) => (
              <div key={nome} className="rounded-[1.125rem] bg-bianco/12 px-3 py-2.5">
                <dd className="cifre font-marchio text-xl leading-tight font-bold">{grammi} g</dd>
                <dt className="text-sm text-bianco/80">{nome}</dt>
              </div>
            ))}
          </dl>
          <p className="cifre relative mt-3.5 text-sm text-bianco/75">
            È una stima: stando fermo ne consumi {conto.basale}. Se hai una dieta vera, vince quella.
          </p>
        </section>
      ) : null}

      {lettura && corpo.altezza && corpo.pesoKg ? (
        <section className="scheda mt-4 p-5">
          <Bmi
            lettura={lettura}
            altezza={corpo.altezza}
            partenza={partenza && Number(partenza.kg) !== corpo.pesoKg ? Number(partenza.kg) : null}
            adessoKg={corpo.pesoKg}
          />
          <Link href="/storico#peso" className="bottone-chiaro mt-4 w-full">
            Segna il peso di oggi
          </Link>
        </section>
      ) : null}

      <form action={salva}>
        <Titolino>Come mangi</Titolino>
        <div className="scheda overflow-hidden">
          <Sezione
            id="corpo"
            icona="corpo"
            titolo="Come sei fatto"
            adesso={conto ? `${corpo.eta} anni, ${corpo.altezza} cm, ${corpo.pesoKg} kg` : 'Da compilare'}
            aperta={apri('corpo')}
          >
            <div className="grid gap-5">
              <Sesso scelto={corpo.sesso ?? 'uomo'} />
              <div className="grid grid-cols-3 gap-2.5">
                <Misura nome="eta" etichetta="Età" unita="" min={14} max={100} valore={corpo.eta} />
                <Misura nome="altezza" etichetta="Altezza" unita="cm" min={120} max={230} valore={corpo.altezza} />
                <Misura nome="peso" etichetta="Peso" unita="kg" valore={corpo.pesoKg} />
              </div>
              <fieldset>
                <legend className="nome-campo">Quanto ti muovi</legend>
                <div className="grid gap-2">
                  {ATTIVITA.map((a) => (
                    <label key={a} className="scelta">
                      <span className="flex-1 font-semibold">{NOME_ATTIVITA[a]}</span>
                      <input
                        type="radio"
                        name="attivita"
                        value={a}
                        defaultChecked={(corpo.attivita ?? 'moderato') === a}
                        className="spunta"
                      />
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="nome-campo">Cosa vuoi ottenere</legend>
                <div className="grid gap-2">
                  {OBIETTIVI.map((o) => (
                    <label key={o} className="scelta">
                      <span className="flex-1 font-semibold">{NOME_OBIETTIVO[o]}</span>
                      <input
                        type="radio"
                        name="obiettivo"
                        value={o}
                        defaultChecked={(corpo.obiettivo ?? 'mantenere') === o}
                        className="spunta"
                      />
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </Sezione>

          <Sezione
            id="pasti"
            icona="oggi"
            titolo="I tuoi pasti"
            adesso={`${p.fasceAttive.length || FASCE.length} al giorno, per ${p.persone} ${p.persone === 1 ? 'persona' : 'persone'}`}
            aperta={apri('pasti')}
          >
            <div className="grid gap-2">
              {FASCE.map((fascia) => (
                <div key={fascia} className="scelta flex-wrap gap-y-1 py-2">
                  <label className="flex min-h-11 min-w-36 flex-1 items-center gap-3">
                    <input
                      type="checkbox"
                      name={`fascia-${fascia}`}
                      value="si"
                      defaultChecked={p.fasceAttive.length === 0 || p.fasceAttive.includes(fascia)}
                      className="spunta"
                    />
                    <span className="font-bold">{NOME_FASCIA[fascia]}</span>
                  </label>
                  <Contatore
                    nome={`minuti-${fascia}`}
                    etichetta={`Minuti per ${NOME_FASCIA[fascia].toLowerCase()}`}
                    unita="min"
                    valore={p.minutiMassimi[fascia] ?? 45}
                    min={5}
                    max={240}
                    passo={5}
                  />
                </div>
              ))}
            </div>
            <div className="mt-5 flex items-center justify-between gap-3">
              <span className="leading-snug font-bold">Per quante persone cucini</span>
              <Contatore nome="persone" etichetta="Persone" valore={p.persone} min={1} max={8} />
            </div>
            <p className="mt-1.5 text-sm text-fumo">
              Chi ha il suo pannello nella tua casa non contarlo: il suo piano si somma da solo.
            </p>
            <fieldset className="mt-5">
              <legend className="nome-campo">Quando porti il pranzo con te</legend>
              <GiorniFuori scelti={p.giorniFuoriPranzo} />
            </fieldset>
            <div className="mt-5 flex items-center justify-between gap-3">
              <span className="leading-snug font-bold">Dopo quanto torna una ricetta</span>
              <Contatore
                nome="antiRipetizione"
                etichetta="Settimane"
                unita="sett."
                valore={p.settimaneAntiRipetizione}
                max={12}
              />
            </div>
          </Sezione>

          <Sezione
            id="abitudini"
            icona="cuore"
            titolo="Le tue abitudini"
            adesso={
              [
                p.abitudini.pizza != null ? `Pizza il ${GIORNI[p.abitudini.pizza]?.toLowerCase()} sera` : null,
                p.abitudini.domenica ? 'pranzo della domenica' : null,
              ]
                .filter(Boolean)
                .join(', ') || 'Nessuna'
            }
            spiega="Quello che c’è tutte le settimane. Il resto della giornata ci gira intorno."
            aperta={apri('abitudini')}
          >
            <LeTueAbitudini scelte={p.abitudini} />
          </Sezione>

          <Sezione
            id="cucina"
            icona="pentola"
            titolo="Con cosa cucini"
            adesso={
              p.strumenti
                ? nomi(
                    STRUMENTI.filter((s) => p.strumenti!.includes(s)).map((s) => NOME_STRUMENTO[s]),
                    'Solo i fornelli',
                  )
                : 'Da scegliere'
            }
            spiega="Ti propongo solo quello che puoi fare davvero. I fornelli li do per scontati."
            aperta={apri('cucina')}
          >
            <SceltaStrumenti scelti={p.strumenti ?? []} />
          </Sezione>

          <Sezione
            id="togliere"
            icona="vietato"
            titolo="Allergie e intolleranze"
            adesso={nomi(
              ESCLUSIONI.filter((e) => p.esclusioni.includes(e.id)).map((e) => e.nome),
              p.attenuazioni.length > 0 ? `Meno ${p.attenuazioni.join(' e ')}` : 'Nessuna',
            )}
            spiega="Quello che ti fa male, e quello che hai scelto di non mangiare. Non entra mai nel piano."
            aperta={apri('togliere')}
          >
            <CosaTogliere
              esclusioni={p.esclusioni}
              attenuazioni={p.attenuazioni}
              suggerite={esclusioniSuggeriteDa(p.condizioni)}
            />
            <Avviso className="mt-4">
              Nel piano entrano solo ricette di cui ho capito tutti gli ingredienti, ma li legge una
              macchina e le tracce sull&rsquo;etichetta non le vede. Se hai un&rsquo;allergia vera,
              ricontrolla sempre ricetta e confezioni.
            </Avviso>
          </Sezione>

          <Sezione
            id="gusti"
            icona="verdura"
            titolo="Cosa non ti piace"
            adesso={nomi(riassunto(p.daEvitare), 'Mi va bene tutto')}
            spiega="Segna solo quello che non vuoi nel piatto. Tutto il resto lo do per buono."
            aperta={apri('gusti')}
          >
            <NonMiPiace daEvitare={p.daEvitare} esclusioni={p.esclusioni} />
          </Sezione>

          <Sezione
            id="salute"
            icona="salute"
            titolo="Come stai di salute"
            adesso={nomi(
              CONDIZIONI.filter((c) => p.condizioni.includes(c.id)).map((c) => c.nome),
              'Niente da segnalare',
            )}
            spiega="Non è una diagnosi e non toglie un alimento per sempre: sposta quanto spesso esce."
            aperta={apri('salute')}
          >
            <Condizioni accese={p.condizioni} regoleSpente={p.regoleSpente} />
          </Sezione>

          <Sezione
            id="impostazione"
            icona="spesa"
            titolo="Come vuoi mangiare"
            adesso={IMPOSTAZIONI.find((i) => i.id === p.impostazione)?.nome ?? 'Equilibrata'}
            spiega="Sposta le proporzioni dentro il piatto. Una sola."
            aperta={apri('impostazione')}
          >
            <div className="grid gap-2">
              {IMPOSTAZIONI.map((i) => (
                <label key={i.id} className="scelta">
                  <span className="min-w-0 flex-1">
                    <span className="block leading-snug font-bold">{i.nome}</span>
                    <span className="mt-0.5 block text-sm leading-snug text-fumo">{i.spiega}</span>
                  </span>
                  <input
                    type="radio"
                    name="impostazione"
                    value={i.id}
                    defaultChecked={p.impostazione === i.id}
                    className="spunta"
                  />
                </label>
              ))}
            </div>
          </Sezione>
        </div>

        <Titolino>Dove fai la spesa</Titolino>
        <div className="scheda overflow-hidden">
          <Sezione
            id="supermercati"
            icona="negozio"
            titolo="I tuoi supermercati"
            adesso={nomi(
              p.supermercati.map((s) => s.insegna),
              'Sceglili e ti dico le offerte',
            )}
            spiega="Leggo i loro volantini ogni settimana e metto i prezzi accanto alla lista."
            aperta={apri('supermercati')}
          >
            <SceltaSupermercati scelti={p.supermercati} />
          </Sezione>
          <Voce href="/offerte" icona="offerta" nome="Le offerte di adesso" sotto="Volantini letti e prezzi da verificare" />
        </div>
      </form>

      <Titolino>Con chi abiti</Titolino>
      <CasaCondivisa casa={casa} errore={erroreCasa === '1'} />

      {/* Il codice per far entrare qualcun altro. Sta qui e non su Railway
          perche' e' una cosa che si passa a voce o in chat, e andare a
          cercarlo in un pannello di deploy ogni volta non e' un modo di
          invitare nessuno. */}
      <Riquadro titolo="Invita qualcuno" icona="persone" className="mt-4">
        {invito ? (
          <>
            <p className="mb-4 text-[0.9375rem] text-fumo">
              Con questo codice si crea il suo pannello: i suoi pasti, i suoi giorni, il suo peso. Non
              vede i tuoi.
            </p>
            <CodiceInvito codice={invito} />
          </>
        ) : (
          <p className="text-[0.9375rem] text-fumo">
            Le iscrizioni sono chiuse: non c&rsquo;è nessun codice. Si riaprono mettendo{' '}
            <code className="cifre">CODICE_INVITO</code> fra le variabili del servizio web.
          </p>
        )}
      </Riquadro>

      <Titolino>Il resto</Titolino>
      <div className="scheda divide-y divide-bordo overflow-hidden">
        <Voce href="/storico" icona="grafico" nome="Storico e peso" sotto="E i promemoria" />
        <Voce href="/ingredienti" icona="documento" nome="La tua lista" sotto="Anche dalla dieta in PDF" />
        <Voce
          href="/ricomincia"
          icona="cestino"
          nome="Ricomincia da zero"
          sotto="Cancella i tuoi dati"
          luce="bg-pomodoro-tenue text-pomodoro"
        />
        <form action={esciDallApp}>
          <button type="submit" className="flex min-h-16 w-full items-center gap-3.5 px-4 py-3 text-left font-bold active:bg-fondo">
            <Bollo icona="esci" />
            Esci
          </button>
        </form>
      </div>
    </Pagina>
  )
}
