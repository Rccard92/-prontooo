import Anthropic from '@anthropic-ai/sdk'
import { and, eq, gte, sql } from 'drizzle-orm'

import { alimenti, db, lettureFoto } from '@prontooo/db'

import { statoChiave } from '../chiave'
import { oggi } from '../giornata/componi'

import {
  type CosaLetta,
  FOTO_AL_GIORNO,
  type TipoFoto,
  daConfermare,
  dataPlausibile,
} from './modello'

/**
 * Leggere una foto: lo scontrino, il frigo aperto, la data su una confezione.
 *
 * Il modello trascrive e basta. Niente entra in dispensa da solo: quello che
 * legge torna su una schermata da confermare. La foto non si salva da nessuna
 * parte, si conta solo che una lettura c'e' stata.
 *
 * Si cambia modello con `MODELLO_FOTO`.
 */
const MODELLO = process.env.MODELLO_FOTO?.trim() || 'claude-opus-5-6'

export type Immagine = { dati: string; tipo: 'image/jpeg' | 'image/png' | 'image/webp' }

export type EsitoFoto =
  | { ok: true; tipo: 'cose'; cose: CosaLetta[] }
  | { ok: true; tipo: 'scadenza'; data: string; tipoScadenza: 'entro' | 'preferibile' }
  | { ok: false; motivo: string }

const COSE = {
  type: 'object',
  properties: {
    righe: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nome: {
            type: 'string',
            description: "Il prodotto in italiano per esteso, senza abbreviazioni e senza codici.",
          },
          quantita: { type: ['number', 'null'] },
          unita: { type: 'string', enum: ['g', 'ml', 'pz'] },
          prezzo: { type: ['number', 'null'], description: 'Euro pagati per questa riga.' },
        },
        required: ['nome', 'quantita', 'unita', 'prezzo'],
        additionalProperties: false,
      },
    },
  },
  required: ['righe'],
  additionalProperties: false,
}

const SCADENZA = {
  type: 'object',
  properties: {
    data: { type: ['string', 'null'], description: 'AAAA-MM-GG, o null se non si legge.' },
    tipo: { type: 'string', enum: ['entro', 'preferibile'] },
  },
  required: ['data', 'tipo'],
  additionalProperties: false,
}

const RICHIESTA: Record<TipoFoto, string> = {
  scontrino: `Questo e' uno scontrino di un supermercato italiano. Elenca solo gli alimenti e le bevande comprati, una voce per prodotto. Sciogli le abbreviazioni nel nome comune del prodotto ("PET.POLLO" e' "Petto di pollo"). Due righe uguali sono una voce sola con la somma dei prezzi e dei pezzi. Se lo sconto sta sulla riga dopo, il prezzo e' quello scontato. Scrivi peso o volume solo se si legge sulla riga, convertito in g o ml; altrimenti conta i pezzi. Salta sacchetti, detersivi, totali, resto e pagamenti. Quello che non riesci a leggere non lo indovinare: saltalo.`,
  frigo: `Questa e' la foto di un frigorifero o di una dispensa. Elenca gli alimenti che riconosci con certezza, col nome comune in italiano. Scrivi la quantita' in g o ml solo se si legge sulla confezione; altrimenti conta i pezzi. Prezzo sempre null. Quello che e' coperto o dubbio saltalo: non indovinare.`,
  scadenza: `Questa e' la foto di una confezione. Trova la data di scadenza stampata. In Italia le date sono giorno/mese/anno. Se c'e' solo mese e anno, usa l'ultimo giorno del mese. "tipo" e' "preferibile" se c'e' scritto "da consumarsi preferibilmente entro", altrimenti "entro". Non confonderla col lotto o con la data di produzione. Se non la leggi con sicurezza, data null.`,
}

/** Quante foto restano oggi. */
async function finitoIlConto(utenteId: number): Promise<boolean> {
  const [riga] = await db()
    .select({ quante: sql<number>`count(*)::int` })
    .from(lettureFoto)
    .where(
      and(
        eq(lettureFoto.utenteId, utenteId),
        gte(lettureFoto.lettaIl, sql`now() - interval '1 day'`),
      ),
    )

  return (riga?.quante ?? 0) >= FOTO_AL_GIORNO
}

export async function leggiFoto(
  utenteId: number,
  tipo: TipoFoto,
  immagine: Immagine,
): Promise<EsitoFoto> {
  if ((await statoChiave()) !== 'buona') {
    return {
      ok: false,
      motivo: 'La lettura delle foto è ferma: la chiave Anthropic non funziona. Per ora scrivi a mano.',
    }
  }
  if (await finitoIlConto(utenteId)) {
    return { ok: false, motivo: `Per oggi basta: ${FOTO_AL_GIORNO} foto in un giorno.` }
  }

  // Si conta prima di chiamare: una lettura fallita si paga lo stesso.
  await db().insert(lettureFoto).values({ utenteId, tipo })

  let testo: string

  try {
    const risposta = await new Anthropic({ timeout: 60_000, maxRetries: 1 }).beta.messages.create({
      model: MODELLO,
      max_tokens: 8000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: {
        effort: 'low',
        format: { type: 'json_schema', schema: tipo === 'scadenza' ? SCADENZA : COSE },
      },
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: immagine.tipo, data: immagine.dati },
            },
            { type: 'text', text: RICHIESTA[tipo] },
          ],
        },
      ],
    })

    if (risposta.stop_reason !== 'end_turn') {
      console.error('lettura foto interrotta:', risposta.stop_reason)

      return { ok: false, motivo: 'Questa foto non sono riuscito a leggerla. Rifalla più da vicino.' }
    }

    testo = risposta.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
  } catch (errore) {
    console.error('lettura foto fallita:', errore)

    return {
      ok: false,
      motivo:
        errore instanceof Anthropic.RateLimitError
          ? 'Troppe letture insieme. Riprova fra un minuto.'
          : 'La lettura non ha risposto. Riprova, o scrivi a mano.',
    }
  }

  try {
    const letto = JSON.parse(testo)

    if (tipo === 'scadenza') {
      return dataPlausibile(letto.data, oggi())
        ? { ok: true, tipo: 'scadenza', data: letto.data, tipoScadenza: letto.tipo }
        : { ok: false, motivo: 'La data non si legge. Avvicinati, o scrivila a mano.' }
    }

    const vocabolario = await db()
      .select({ id: alimenti.id, nome: alimenti.nome, reparto: alimenti.reparto })
      .from(alimenti)
    const cose = daConfermare(letto.righe, vocabolario)

    return cose.length > 0
      ? { ok: true, tipo: 'cose', cose }
      : { ok: false, motivo: 'Non ci ho trovato niente da mangiare. Rifai la foto con più luce.' }
  } catch (errore) {
    console.error('risposta della lettura illeggibile:', errore)

    return { ok: false, motivo: 'Questa foto non sono riuscito a leggerla. Riprova.' }
  }
}
