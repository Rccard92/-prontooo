'use server'

import { and, eq, inArray, ne } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { alimenti, db, giornataPasti, giornate } from '@prontooo/db'

import {
  generaGiornata,
  kcalDi,
  leggiGiornata,
  oggi,
  preparaGiorni,
  rifaiGiorni,
} from '@/lib/giornata/componi'
import { utenteObbligatorio } from '@/lib/accesso/sessione'
import { eData, settimanaDi, sposta } from '@/lib/giornata/settimana'
import { type Consumato, type TipoGiorno, nutrientiConsumati } from '@/lib/giornata/modello'
import { PIATTI_FUORI } from '@/lib/giornata/piatti'
import { ricalibra } from '@/lib/giornata/ricalibra'
import { nutrientiDi } from '@/lib/lista/modello'
import { eStessa, ricettaDelPasto } from '@/lib/ricettario/scelta'
import { cambiaPiatto } from '@/lib/giornata/cambia'
import { daSistemare, togliFuoriPosto } from '@/lib/giornata/controllo'
import { nonPiace, piace } from '@/lib/gusti/archivio'
import { correggiScelta, decidiDalPasto } from '@/lib/mazzo/archivio'
import { PORTATE, ePastoGrande } from '@/lib/mazzo/etichette'
import { leggiProfilo } from '@/lib/profilo/leggi'
import { aggiungi, preleva, rimetti } from '@/lib/dispensa/archivio'
import { conservazione } from '@/lib/ricette/conserva'
import { eFascia } from '@/lib/ricette/fasce'

/**
 * Legge un pasto **solo se e' di questo utente**.
 *
 * L'id arriva da un campo nascosto di un form, e un id non e' una prova di
 * proprieta': senza questo controllo bastava cambiare un numero per spuntare
 * la cena di un altro.
 */
async function pastoDi(utenteId: number, pastoId: number) {
  const [riga] = await db()
    .select({ pasto: giornataPasti })
    .from(giornataPasti)
    .innerJoin(giornate, eq(giornate.id, giornataPasti.giornataId))
    .where(and(eq(giornataPasti.id, pastoId), eq(giornate.utenteId, utenteId)))
    .limit(1)

  return riga?.pasto ?? null
}

/**
 * Il giorno su cui agire, preso dal form.
 *
 * Arriva da un campo nascosto, quindi da chiunque: una data che non esiste
 * viene buttata e si torna a oggi. E non si compone niente **prima** di oggi -
 * un menu per martedi' scorso non vuol dire niente, e il pulsante nella
 * schermata infatti non c'e': questo e' il controllo che regge quando il form
 * arriva lo stesso.
 */
function giornoDaComporre(dati: FormData): string {
  const chiesto = dati.get('data')

  return eData(chiesto) && chiesto >= oggi() ? chiesto : oggi()
}

async function dataDi(giornataId: number): Promise<string> {
  const [riga] = await db()
    .select({ data: giornate.data })
    .from(giornate)
    .where(eq(giornate.id, giornataId))
    .limit(1)

  return riga?.data ?? oggi()
}

export async function generaGiorno(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const tipo = String(dati.get('tipo') ?? '') as TipoGiorno

  await generaGiornata(
    utenteId,
    giornoDaComporre(dati),
    ['standard', 'on', 'off'].includes(tipo) ? tipo : undefined,
  )
  revalidatePath('/')
}

/**
 * Prepara in un colpo i giorni della settimana che non ci sono ancora: solo da
 * oggi in avanti, e solo quelli vuoti. Un giorno gia' preparato - magari
 * sistemato a mano - si rifa' da li', con "Rifai la giornata".
 */
export async function preparaSettimana(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const chiesto = dati.get('data')

  await preparaGiorni(utenteId, settimanaDi(eData(chiesto) ? chiesto : oggi()))
  revalidatePath('/')
  revalidatePath('/spesa')
}

/** La settimana guardata, rifatta da capo: da oggi in avanti, con le regole di adesso. */
export async function rifaiSettimana(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const chiesto = dati.get('data')
  const data = eData(chiesto) ? chiesto : oggi()

  await rifaiGiorni(utenteId, settimanaDi(data))
  revalidatePath('/')
  revalidatePath('/spesa')
  redirect(`/?giorno=${data < oggi() ? oggi() : data}`)
}

export async function cambiaTipoGiorno(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const tipo = String(dati.get('tipo') ?? '') as TipoGiorno

  if (!['standard', 'on', 'off'].includes(tipo)) return

  await generaGiornata(utenteId, giornoDaComporre(dati), tipo)
  revalidatePath('/')
}

/**
 * Un altro piatto al posto di questo, sulle stesse calorie.
 *
 * Il giorno e' quello del pasto, non oggi: cambiare la cena di venerdi' deve
 * guardare la stagione, il weekend e i piatti intorno a venerdi'.
 */
export async function cambiaRicetta(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = Number(dati.get('pasto'))

  if (!Number.isInteger(id)) return

  await cambiaPiatto(utenteId, id)
  revalidatePath('/')
  revalidatePath('/spesa')
  revalidatePath(`/cucina/${id}`)
}

/**
 * "Questa la voglio solo a pranzo", detto dal pasto.
 *
 * Si salva sulla ricetta, quindi vale da qui in avanti, e dove adesso e' fuori
 * posto ne arriva subito un'altra: in questo pasto e nei prossimi.
 */
export async function spostaPiatto(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const pasto = await pastoDi(utenteId, Number(dati.get('pasto')))
  const quando = String(dati.get('quando') ?? '')
  const fasce = quando === 'tutti' ? (['pranzo', 'cena'] as const) : ePastoGrande(quando) ? [quando] : null

  if (!pasto?.ricettaLibro || pasto.stato !== 'previsto' || !fasce) return

  const portata = PORTATE.find((p) => p === dati.get('portata'))

  if (!(await correggiScelta(utenteId, pasto.ricettaLibro, [...fasce], portata))) return

  const data = await dataDi(pasto.giornataId)
  const esito = await togliFuoriPosto(utenteId, pasto.id)

  revalidatePath('/')
  revalidatePath('/spesa')
  revalidatePath('/mazzo')

  if (esito === 'resta') redirect(`/cucina/${pasto.id}?salvato=1`)

  const ricetta = pasto.ricettaLibro.replace(/^\D+/, '')

  redirect(`/?giorno=${data}&${esito === 'cambiato' ? 'spostata' : 'ferma'}=${ricetta}&pasto=${pasto.id}#pasto-${pasto.id}`)
}

/** Cambia in un colpo i pasti in arrivo che non tornano: fuori posto, o troppo pesanti. */
export async function sistemaPasti() {
  const utenteId = await utenteObbligatorio()

  // Uno alla volta: ognuno guarda i piatti che ha intorno per non ripeterli.
  for (const p of await daSistemare(utenteId)) await cambiaPiatto(utenteId, p.id)

  revalidatePath('/')
  revalidatePath('/spesa')
}

/** Tiene nel mazzo una proposta che ti e' piaciuta, dove te l'ho messa. */
export async function tieniPiatto(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const pasto = await pastoDi(utenteId, Number(dati.get('pasto')))

  if (!pasto?.ricettaLibro) return

  await decidiDalPasto(utenteId, pasto.ricettaLibro, pasto.fascia, true)
  revalidatePath('/')
  revalidatePath('/mazzo')
}

/** "Non mi piace": non torna piu', e al suo posto ne arriva un altro. */
export async function scartaPiatto(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const pasto = await pastoDi(utenteId, Number(dati.get('pasto')))

  if (!pasto?.ricettaLibro) return

  await decidiDalPasto(utenteId, pasto.ricettaLibro, pasto.fascia, false)
  await cambiaPiatto(utenteId, pasto.id)
  revalidatePath('/')
  revalidatePath('/spesa')
  revalidatePath(`/cucina/${pasto.id}`)
  revalidatePath('/mazzo')
}

/**
 * "Qui c'e' il topinambur: ti piace?" - la risposta.
 *
 * Il no cambia subito i pasti da oggi in poi che ce l'hanno dentro. Si torna
 * alla pagina da cui e' arrivata la domanda.
 */
export async function rispondiIngrediente(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const nome = String(dati.get('ingrediente') ?? '')
  const risposta = dati.get('risposta')

  if (nome === '' || (risposta !== 'si' && risposta !== 'no')) return

  if (risposta === 'si') await piace(utenteId, nome)
  else await nonPiace(utenteId, nome)

  revalidatePath('/', 'layout')
}

/**
 * Cambia un solo componente del pasto con un equivalente.
 *
 * "Non ho il pollo, ho il merluzzo": cambia quell'ingrediente e basta, con la
 * quantita' che regge lo stesso nutriente. Il resto del pasto non si tocca -
 * rigenerare tutto per un ingrediente sarebbe rifare il lavoro da capo.
 */
export async function sostituisciComponente(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = Number(dati.get('pasto'))
  const indice = Number(dati.get('indice'))
  const alimentoId = Number(dati.get('alimento'))
  const quantita = Number(dati.get('quantita'))

  if (!Number.isInteger(id) || !Number.isInteger(indice)) return
  if (!Number.isInteger(alimentoId) || !Number.isFinite(quantita) || quantita <= 0) return

  const pasto = await pastoDi(utenteId, id)

  if (!pasto || pasto.stato !== 'previsto') return

  const vecchio = pasto.previsti[indice]

  if (!vecchio) return

  const [nuovo] = await db().select().from(alimenti).where(eq(alimenti.id, alimentoId)).limit(1)

  if (!nuovo) return

  const previsti = pasto.previsti.map((c, i) =>
    i === indice
      ? {
          ...c,
          alimentoId: nuovo.id,
          nome: nuovo.nome,
          quantita: Math.round(quantita),
          unita: nuovo.unita,
        }
      : c,
  )

  // Se il pasto **e'** una ricetta, resta lei: hai cambiato un ingrediente,
  // non piatto. Se invece la ricetta era un vestito sui componenti, coi
  // componenti nuovi puo' non calzare piu' e si rifa' la scelta.
  const ricettaLibro = eStessa(pasto.ricettaLibro)
    ? pasto.ricettaLibro
    : ((await ricettaDelPasto(utenteId, pasto.fascia, previsti, null))?.id ?? null)

  await db()
    .update(giornataPasti)
    .set({ previsti, ricettaLibro })
    .where(eq(giornataPasti.id, id))

  revalidatePath('/')
  revalidatePath(`/cucina/${id}`)
}

/** Ho mangiato quello che c'era scritto. */
export async function spuntaPasto(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = Number(dati.get('pasto'))

  if (!Number.isInteger(id)) return

  const pasto = await pastoDi(utenteId, id)

  if (!pasto) return

  const consumati = await consumatiDaComponenti(pasto.previsti)

  // La condizione sullo stato sta nella query e non prima: due tocchi vicini
  // arrivano insieme, e solo uno dei due deve togliere la roba dal frigo.
  const [segnato] = await db()
    .update(giornataPasti)
    .set({ stato: 'mangiato', consumati, registratoIl: new Date() })
    .where(and(eq(giornataPasti.id, id), eq(giornataPasti.stato, 'previsto')))
    .returning({ id: giornataPasti.id })

  if (!segnato) return

  // Se cucini per due, dal frigo ne esce il doppio. Nel tuo conto del giorno
  // no: quello che mangiano gli altri non sono calorie tue.
  const persone = (await leggiProfilo(utenteId))?.persone ?? 1
  const prelievi = await preleva(
    utenteId,
    pasto.previsti.map((c) => ({ alimentoId: c.alimentoId, quantita: c.quantita * persone })),
    oggi(),
  )

  if (prelievi.length > 0) {
    await db().update(giornataPasti).set({ prelievi }).where(eq(giornataPasti.id, id))
  }

  await applicaRicalibrazione(utenteId)
  revalidatePath('/')
  revalidatePath('/dispensa')
}

export async function saltaPasto(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = Number(dati.get('pasto'))

  if (!Number.isInteger(id) || !(await pastoDi(utenteId, id))) return

  await db()
    .update(giornataPasti)
    .set({ stato: 'saltato', consumati: [], registratoIl: new Date() })
    .where(eq(giornataPasti.id, id))

  await applicaRicalibrazione(utenteId)
  revalidatePath('/')
}

/** Ero fuori: scelgo un piatto dall'elenco e l'app stima cosa ho mangiato. */
export async function registraFuori(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = Number(dati.get('pasto'))
  const piatto = String(dati.get('piatto') ?? '')
  const quante = Number(dati.get('porzioni') ?? 1) || 1

  if (!Number.isInteger(id) || !(await pastoDi(utenteId, id))) return

  const scelto = PIATTI_FUORI.find((p) => p.nome === piatto)

  if (!scelto) return

  const consumati: Consumato[] = [
    {
      alimentoId: null,
      nome: scelto.nome,
      quantita: scelto.porzione * quante,
      unita: 'g',
      kcal: Math.round(scelto.kcal * quante),
      proteine: Math.round(scelto.proteine * quante),
      carboidrati: Math.round(scelto.carboidrati * quante),
      grassi: Math.round(scelto.grassi * quante),
    },
  ]

  await db()
    .update(giornataPasti)
    .set({ stato: 'fuori_piano', consumati, registratoIl: new Date() })
    .where(eq(giornataPasti.id, id))

  await applicaRicalibrazione(utenteId)
  revalidatePath('/')
}

export async function annullaRegistrazione(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const id = Number(dati.get('pasto'))

  if (!Number.isInteger(id)) return

  const pasto = await pastoDi(utenteId, id)

  if (!pasto) return

  const [annullato] = await db()
    .update(giornataPasti)
    .set({ stato: 'previsto', consumati: [], registratoIl: null, prelievi: [] })
    .where(and(eq(giornataPasti.id, id), ne(giornataPasti.stato, 'previsto')))
    .returning({ id: giornataPasti.id })

  if (!annullato) return

  await rimetti(utenteId, pasto.prelievi)
  await applicaRicalibrazione(utenteId)
  revalidatePath('/')
  revalidatePath('/dispensa')
}

async function consumatiDaComponenti(componenti: typeof giornataPasti.$inferSelect.previsti) {
  const ids = [...new Set(componenti.map((c) => c.alimentoId).filter((i): i is number => i !== null))]
  const righe = ids.length > 0 ? await db().select().from(alimenti).where(inArray(alimenti.id, ids)) : []
  const per = new Map(righe.map((a) => [a.id, a]))

  return componenti.map((c) => {
    const n = nutrientiDi(c.alimentoId === null ? null : (per.get(c.alimentoId) ?? null), c.quantita)

    return {
      alimentoId: c.alimentoId,
      nome: c.nome,
      quantita: c.quantita,
      unita: c.unita,
      kcal: Math.round(n.kcal),
      proteine: Math.round(n.proteine),
      carboidrati: Math.round(n.carboidrati),
      grassi: Math.round(n.grassi),
    }
  })
}

/**
 * Ricalibra i pasti che restano dopo ogni registrazione.
 *
 * Non tocca quelli gia' mangiati e non compensa sul giorno dopo: quello che
 * resta fuori dalla giornata resta fuori, e si dice.
 */
async function applicaRicalibrazione(utenteId: number): Promise<void> {
  const giorno = await leggiGiornata(utenteId)

  if (!giorno) return

  const rimanenti = giorno.pasti.filter((p) => p.stato === 'previsto')

  if (rimanenti.length === 0) return

  const consumato = nutrientiConsumati(giorno.pasti.flatMap((p) => p.consumati))
  const residuo = giorno.giornata.obiettivo.kcal - consumato.kcal

  const conKcal = await Promise.all(
    rimanenti.map(async (p) => ({
      id: p.id,
      fascia: p.fascia,
      componenti: p.previsti,
      kcalPreviste: await kcalDi(p.previsti),
    })),
  )

  const esito = ricalibra(conKcal, residuo)

  for (const pasto of esito.pasti) {
    await db()
      .update(giornataPasti)
      .set({ previsti: pasto.componenti })
      .where(eq(giornataPasti.id, pasto.id))
  }
}

/**
 * Cucini una volta e mangi due: lo stesso piatto su un altro giorno.
 *
 * Il pasto copiato si blocca, altrimenti il primo "Rifai la giornata" lo
 * cambierebbe e ti ritroveresti la pentola piena e un altro menu. Il giorno di
 * arrivo, se non c'e' ancora, si prepara: un giorno con dentro solo un pranzo
 * non sarebbe un giorno.
 */
export async function ripetiPasto(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const pasto = await pastoDi(utenteId, Number(dati.get('pasto')))
  const [data, fascia] = String(dati.get('dove') ?? '').split('|')

  if (!pasto || !eData(data) || data < oggi() || !eFascia(fascia ?? '')) return

  if (!(await leggiGiornata(utenteId, data))?.pasti.length) await generaGiornata(utenteId, data)

  const arrivo = await leggiGiornata(utenteId, data)

  if (!arrivo) return

  const gia = arrivo.pasti.find((p) => p.fascia === fascia)

  if (gia && (gia.id === pasto.id || gia.stato !== 'previsto')) return

  const valori = { previsti: pasto.previsti, ricettaLibro: pasto.ricettaLibro, bloccato: true }

  await db()
    .insert(giornataPasti)
    .values({ giornataId: arrivo.giornata.id, fascia: fascia!, ...valori })
    .onConflictDoUpdate({ target: [giornataPasti.giornataId, giornataPasti.fascia], set: valori })

  revalidatePath('/')
  revalidatePath('/spesa')
  revalidatePath(`/cucina/${pasto.id}`)
}

/** Ne e' avanzato: va in frigo con la sua data, cosi' non si dimentica li'. */
export async function mettiAvanzo(dati: FormData) {
  const utenteId = await utenteObbligatorio()
  const pasto = await pastoDi(utenteId, Number(dati.get('pasto')))

  if (!pasto) return

  const ricetta = await ricettaDelPasto(utenteId, pasto.fascia, pasto.previsti, pasto.ricettaLibro)
  const titolo = ricetta?.titolo ?? pasto.previsti[0]?.nome ?? 'pasto'
  const ids = pasto.previsti.map((c) => c.alimentoId).filter((i): i is number => i !== null)
  const gruppi =
    ids.length === 0
      ? []
      : (
          await db().select({ gruppo: alimenti.gruppo }).from(alimenti).where(inArray(alimenti.id, ids))
        ).map((r) => r.gruppo)

  await aggiungi(utenteId, [
    {
      alimentoId: null,
      nome: `Avanzo: ${titolo}`.slice(0, 120),
      luogo: 'frigo',
      quantita: 1,
      unita: 'pz',
      scadenza: sposta(oggi(), conservazione(titolo, gruppi).giorni),
      tipoScadenza: 'entro',
    },
  ])

  revalidatePath('/dispensa')
  redirect('/dispensa')
}
