import Anthropic from '@anthropic-ai/sdk'

import type { OffertaLetta } from './lettura'

/**
 * Leggere le pagine di un volantino guardandole.
 *
 * Quasi nessuna insegna pubblica un testo: pubblicano immagini, e anche dove
 * c'e' un PDF il testo ne esce a pezzi. Qui le pagine le guarda il modello,
 * tre o quattro per volta, e scrive quello che c'e' stampato.
 *
 * Costa: circa un euro per un volantino di trenta pagine. Per questo si legge
 * una volta sola - `volantini.chiave` dice quali sono gia' passati - e solo
 * quello dei supermercati che qualcuno ha scelto.
 */
const MODELLO = process.env.MODELLO_VOLANTINI?.trim() || 'claude-opus-5-6'

export function leggePagine(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim())
}

export type Pagina = {
  dati: string
  tipo: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf'
}

export type PagineLette = {
  validoDal: string | null
  validoAl: string | null
  offerte: OffertaLetta[]
}

const nullo = (type: string, description: string) => ({ type: [type, 'null'], description })

const FORMATO = {
  type: 'object',
  properties: {
    validoDal: nullo('string', 'Inizio validita, AAAA-MM-GG, se scritto in pagina.'),
    validoAl: nullo('string', 'Fine validita, AAAA-MM-GG, se scritta in pagina.'),
    offerte: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nome: { type: 'string', description: 'Il prodotto come sta scritto, senza la marca.' },
          marca: nullo('string', 'La marca, se c’è.'),
          alimento: nullo('string', 'Il nome ESATTO nel vocabolario, o null.'),
          formato: nullo('string', 'La confezione come sta scritta: "500 g", "2 x 125 g".'),
          quantita: nullo('number', 'Il contenuto totale della confezione, in g o ml.'),
          unita: { type: 'string', enum: ['g', 'ml', 'pz'] },
          prezzo: { type: 'number', description: 'Il prezzo da pagare, in euro.' },
          prezzoPieno: nullo('number', 'Il prezzo prima dello sconto, se scritto.'),
          prezzoAlChilo: nullo('number', 'Il prezzo al kg o al litro, se scritto.'),
          sicuro: { type: 'boolean' },
        },
        required: [
          'nome',
          'marca',
          'alimento',
          'formato',
          'quantita',
          'unita',
          'prezzo',
          'prezzoPieno',
          'prezzoAlChilo',
          'sicuro',
        ],
        additionalProperties: false,
      },
    },
  },
  required: ['validoDal', 'validoAl', 'offerte'],
  additionalProperties: false,
}

function istruzioni(vocabolario: string[], oggi: string): string {
  return `Queste sono pagine del volantino di un supermercato italiano. Trascrivi le offerte di cibo e bevande, una voce per prodotto. Salta tutto il resto: detersivi, igiene, casa, abbigliamento, elettronica, animali, fiori, slogan.

VOCABOLARIO
${vocabolario.join('\n')}

REGOLE
- "alimento": quello del vocabolario che si compra davvero con quest'offerta, col nome scritto esattamente come sopra. Se il prodotto e' un'altra cosa - un gelato al pistacchio non e' "Pistacchi", una pizza surgelata non e' "Mozzarella" - scrivi null. Null e' una risposta giusta.
- "prezzo": quello che si paga alla cassa. Se c'e' un prezzo riservato a chi ha la tessera, usa il prezzo senza tessera e, se non e' scritto, quello con la tessera con "sicuro" false.
- Se la merce si vende a peso ("al kg", "all'etto"), "prezzo" e "prezzoAlChilo" sono tutti e due il prezzo al chilo e "quantita" e' null.
- "quantita" e' il totale: 2 x 125 g fa 250. Un litro e mezzo fa 1500 con unita "ml".
- "sicuro" e' false se un numero e' tagliato, coperto, piccolo o ambiguo. Non indovinare mai una cifra.
- La validita' vale solo se e' scritta in pagina. Oggi e' il ${oggi}: usa l'anno giusto.
- Se in pagina non ci sono offerte di cibo, l'elenco e' vuoto.`
}

export async function leggiPagine(
  pagine: Pagina[],
  vocabolario: string[],
  oggi: string,
): Promise<PagineLette> {
  const flusso = new Anthropic({ timeout: 20 * 60_000, maxRetries: 1 }).beta.messages.stream({
    model: MODELLO,
    max_tokens: 64_000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema: FORMATO } },
    system: [
      {
        type: 'text',
        text: istruzioni(vocabolario, oggi),
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages: [
      {
        role: 'user',
        content: [
          ...pagine.map((p) =>
            p.tipo === 'application/pdf'
              ? {
                  type: 'document' as const,
                  source: { type: 'base64' as const, media_type: p.tipo, data: p.dati },
                }
              : {
                  type: 'image' as const,
                  source: { type: 'base64' as const, media_type: p.tipo, data: p.dati },
                },
          ),
          { type: 'text' as const, text: 'Trascrivi le offerte di queste pagine.' },
        ],
      },
    ],
  })
  const risposta = await flusso.finalMessage()

  if (risposta.stop_reason !== 'end_turn') {
    throw new Error(`lettura delle pagine interrotta: ${risposta.stop_reason}`)
  }

  return JSON.parse(risposta.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join(''))
}
