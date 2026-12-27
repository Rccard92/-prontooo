import { and, count, eq, gte, lte, ne, sql } from 'drizzle-orm'

import { db, giornataPasti, giornate, iscrizioniPush, promemoriaMandati } from '@prontooo/db'

import { inCasa } from '../dispensa/archivio'

/**
 * Due promemoria, e due soltanto.
 *
 * Un'app che notifica di continuo la spegni, e allora non ti serve piu' a
 * niente. Quindi: la sera, se non hai registrato niente. Il giovedi', per
 * fare la settimana in tempo per la spesa. Basta.
 *
 * Le scadenze della dispensa non sono un terzo promemoria: stanno dentro
 * quello della sera, che parte anche a giornata registrata se qualcosa scade
 * entro domani. Sempre una notifica sola.
 */
export const GENERI = ['sera', 'settimana'] as const
export type Genere = (typeof GENERI)[number]

export type Promemoria = { titolo: string; testo: string; via: string; tag: string }

const TESTI: Record<Genere, Promemoria> = {
  sera: {
    titolo: 'Com’è andata oggi?',
    testo: 'Spunta i pasti: domani il piano riparte da quello che hai mangiato davvero.',
    via: '/',
    tag: 'sera',
  },
  settimana: {
    titolo: 'Giovedì: prepara la settimana',
    testo: 'Genera i sette giorni e la lista della spesa esce da sola.',
    via: '/spesa',
    tag: 'settimana',
  },
}

/** L'ora e il giorno a Roma: i promemoria seguono te, non il fuso del server. */
export function adessoARoma(quando = new Date()) {
  const romana = new Date(quando.toLocaleString('en-US', { timeZone: 'Europe/Rome' }))

  return {
    ora: romana.getHours(),
    giornoSettimana: romana.getDay(),
    data: `${romana.getFullYear()}-${String(romana.getMonth() + 1).padStart(2, '0')}-${String(romana.getDate()).padStart(2, '0')}`,
  }
}

/** Il lunedi' della settimana prossima, che e' quella che il giovedi' si prepara. */
function lunediProssimo(data: string): string {
  const [a, m, g] = data.split('-').map(Number)
  const d = new Date(Date.UTC(a ?? 2026, (m ?? 1) - 1, g ?? 1))
  const avanti = (8 - d.getUTCDay()) % 7 || 7

  d.setUTCDate(d.getUTCDate() + avanti)

  return d.toISOString().slice(0, 10)
}

function piuGiorni(data: string, quanti: number): string {
  const [a, m, g] = data.split('-').map(Number)

  return new Date(Date.UTC(a ?? 2026, (m ?? 1) - 1, (g ?? 1) + quanti)).toISOString().slice(0, 10)
}

/** Quello che scade domani o stasera, e che si fa ancora in tempo a salvare. */
async function inScadenza(utenteId: number, data: string): Promise<string[]> {
  return (await inCasa(utenteId))
    .filter((s) => s.scadenza !== null && s.tipoScadenza === 'entro')
    .filter((s) => s.scadenza! >= data && s.scadenza! <= piuGiorni(data, 1))
    .map((s) => s.nome)
}

/** Il testo della sera quando c'e' roba da salvare: prima tre nomi, poi il conto. */
export function testoScadenze(nomi: string[]): Promemoria {
  const altre = nomi.length - 3

  return {
    titolo: nomi.length === 1 ? 'Una cosa scade entro domani' : `${nomi.length} cose scadono entro domani`,
    testo: `${nomi.slice(0, 3).join(', ')}${altre > 0 ? ` e ${altre === 1 ? 'un’altra' : `altre ${altre}`}` : ''}. Guarda cosa ci cucini.`,
    via: '/dispensa/cucina',
    tag: 'sera',
  }
}

/**
 * Quale promemoria va mandato adesso, se ne va mandato uno.
 *
 * Un promemoria che dice una cosa che hai gia' fatto e' rumore: prima di
 * mandare si guarda se serve davvero.
 */
export async function promemoriaDovuto(
  utenteId: number,
  quando = new Date(),
): Promise<Genere | null> {
  const { ora, giornoSettimana, data } = adessoARoma(quando)
  const connessione = db()

  const giaMandato = async (genere: Genere, giorno: string) => {
    const [riga] = await connessione
      .select({ quanti: count() })
      .from(promemoriaMandati)
      .where(
        and(
          eq(promemoriaMandati.utenteId, utenteId),
          eq(promemoriaMandati.genere, genere),
          eq(promemoriaMandati.data, giorno),
        ),
      )

    return (riga?.quanti ?? 0) > 0
  }

  // Giovedì sera: la settimana prossima si prepara adesso, non domenica.
  if (giornoSettimana === 4 && ora >= 18 && ora < 22 && !(await giaMandato('settimana', data))) {
    const lunedi = lunediProssimo(data)

    const [quante] = await connessione
      .select({ quanti: count() })
      .from(giornate)
      .where(
        and(
          eq(giornate.utenteId, utenteId),
          gte(giornate.data, lunedi),
          lte(giornate.data, piuGiorni(lunedi, 6)),
        ),
      )

    if ((quante?.quanti ?? 0) < 5) return 'settimana'
  }

  // La sera, se la giornata e' rimasta in bianco o se qualcosa sta scadendo.
  if (ora >= 21 && ora < 23 && !(await giaMandato('sera', data))) {
    if ((await inScadenza(utenteId, data)).length > 0) return 'sera'

    const [registrati] = await connessione
      .select({ quanti: count() })
      .from(giornataPasti)
      .innerJoin(giornate, eq(giornate.id, giornataPasti.giornataId))
      .where(
        and(
          eq(giornate.utenteId, utenteId),
          eq(giornate.data, data),
          ne(giornataPasti.stato, 'previsto'),
        ),
      )

    if ((registrati?.quanti ?? 0) === 0) return 'sera'
  }

  return null
}

export type EsitoInvio = { mandati: number; scadute: number; utenti: number }

/**
 * Manda a ognuno il promemoria che serve a lui.
 *
 * Si parte dagli iscritti, non dagli utenti: chi non ha acceso le notifiche
 * non fa fare nemmeno una query in piu'. Poi per ogni utente si decide
 * separatamente - la giornata in bianco e' la sua, non di tutti.
 *
 * Senza le chiavi VAPID non si manda niente e non e' un errore: i promemoria
 * sono un di piu', l'app funziona lo stesso.
 */
export async function mandaPromemoria(quando = new Date()): Promise<EsitoInvio> {
  const pubblica = process.env.VAPID_PUBLIC_KEY
  const privata = process.env.VAPID_PRIVATE_KEY
  const fermo: EsitoInvio = { mandati: 0, scadute: 0, utenti: 0 }

  if (!pubblica || !privata) return fermo

  const iscritti = await db().select().from(iscrizioniPush)

  if (iscritti.length === 0) return fermo

  const perUtente = new Map<number, typeof iscritti>()

  for (const iscritto of iscritti) {
    if (iscritto.utenteId === null) continue

    perUtente.set(iscritto.utenteId, [...(perUtente.get(iscritto.utenteId) ?? []), iscritto])
  }

  const webpush = (await import('web-push')).default

  webpush.setVapidDetails(
    process.env.VAPID_CONTATTO ?? 'mailto:nessuno@example.com',
    pubblica,
    privata,
  )

  const { data } = adessoARoma(quando)
  const esito: EsitoInvio = { mandati: 0, scadute: 0, utenti: 0 }

  for (const [utenteId, suoi] of perUtente) {
    const genere = await promemoriaDovuto(utenteId, quando)

    if (!genere) continue

    const scadono = genere === 'sera' ? await inScadenza(utenteId, data) : []
    const corpo = JSON.stringify(scadono.length > 0 ? testoScadenze(scadono) : TESTI[genere])
    let almenoUno = false

    for (const iscritto of suoi) {
      try {
        await webpush.sendNotification(
          {
            endpoint: iscritto.endpoint,
            keys: { p256dh: iscritto.p256dh, auth: iscritto.auth },
          },
          corpo,
        )
        esito.mandati += 1
        almenoUno = true
      } catch (errore) {
        const stato = (errore as { statusCode?: number }).statusCode

        // 404 e 410: quel telefono non c'e' piu'. La riga si butta, altrimenti
        // ogni giro riprova a bussare a una porta che non esiste.
        if (stato === 404 || stato === 410) {
          await db().delete(iscrizioniPush).where(eq(iscrizioniPush.endpoint, iscritto.endpoint))
          esito.scadute += 1
        } else {
          console.error('promemoria non consegnato:', errore)
        }
      }
    }

    // Si segna solo se e' arrivato a qualcuno: se sono fallite tutte le
    // consegne, il promemoria di oggi non e' stato dato e va riprovato.
    if (!almenoUno) continue

    esito.utenti += 1

    await db()
      .insert(promemoriaMandati)
      .values({ utenteId, genere, data })
      .onConflictDoUpdate({
        target: [promemoriaMandati.utenteId, promemoriaMandati.genere, promemoriaMandati.data],
        set: { mandatoIl: sql`now()` },
      })
  }

  return esito
}
