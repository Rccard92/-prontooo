import Anthropic from '@anthropic-ai/sdk'
import { jsonSchemaOutputFormat } from '@anthropic-ai/sdk/helpers/json-schema'

import type { NuovoAlimento } from '@prontooo/db'
import { type Etichetta, GRUPPI, type Gruppo, etichetteDalTesto, etichetteDi } from '@prontooo/db/alimenti'

/**
 * Un ingrediente che nel vocabolario non c'e', descritto una volta sola.
 *
 * Il vocabolario e' scritto a mano e non puo' contenere tutto il cibo del
 * mondo. Prima, una ricetta con dentro il caviale si buttava in silenzio per
 * quella riga sola. Adesso l'ingrediente si aggiunge da solo: che cos'e', cosa
 * porta, quanto nutre.
 *
 * **Sono stime, e restano segnate come stime** (`stimato`, e l'etichetta
 * `da_controllare`). Chi ha un'allergia quelle ricette non le vede finche' la
 * voce non viene controllata e scritta in `vocabolario.ts` - a quel punto il
 * seed toglie il segno da solo. Per chi non ne ha, un ingrediente insolito
 * diventa una domanda: "ti piace?".
 */

const MODELLO = process.env.MODELLO_NORMALIZZA?.trim() || 'claude-haiku-4-5'

/** Quello che si puo' dichiarare. Il resto si ricava dal gruppo. */
const DICHIARABILI = [
  'glutine', 'lattosio', 'latte', 'uova', 'pesce', 'crostacei', 'molluschi', 'frutta_guscio',
  'arachidi', 'soia', 'sesamo', 'maiale', 'carne_rossa', 'pane', 'zuccheri',
] as const satisfies readonly Etichetta[]

export type Descritto = {
  posizione: number
  /** Cos'e' questa riga. */
  cosa: 'alimento' | 'non_si_mangia' | 'non_si_capisce'
  nome: string
  gruppo: string
  contiene: string[]
  carne: boolean
  animale: boolean
  kcal: number
  proteine: number
  carboidrati: number
  grassi: number
  fibre: number
  porzione: number
  grammi: number | null
}

const FORMATO = {
  type: 'object',
  properties: {
    righe: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          posizione: { type: 'integer' },
          cosa: { type: 'string', enum: ['alimento', 'non_si_mangia', 'non_si_capisce'] },
          nome: {
            type: 'string',
            description: 'Il nome generico italiano, come sta sul cartellino al supermercato. Niente quantita, marche o preparazione.',
          },
          gruppo: { type: 'string', enum: [...GRUPPI] },
          contiene: {
            type: 'array',
            items: { type: 'string', enum: [...DICHIARABILI] },
            description: 'Tutto quello che contiene o che di solito contiene.',
          },
          carne: { type: 'boolean', description: 'Contiene carne o derivati della macellazione.' },
          animale: { type: 'boolean', description: 'Contiene qualunque cosa di origine animale.' },
          kcal: { type: 'number', description: 'Per 100 g, da crudo.' },
          proteine: { type: 'number' },
          carboidrati: { type: 'number' },
          grassi: { type: 'number' },
          fibre: { type: 'number' },
          porzione: { type: 'number', description: 'Grammi di una porzione per una persona.' },
          grammi: {
            type: ['number', 'null'],
            description: 'I grammi che ne vuole la ricetta, stimati. null se e un pizzico.',
          },
        },
        required: [
          'posizione', 'cosa', 'nome', 'gruppo', 'contiene', 'carne', 'animale', 'kcal', 'proteine',
          'carboidrati', 'grassi', 'fibre', 'porzione', 'grammi',
        ],
        additionalProperties: false,
      },
    },
  },
  required: ['righe'],
  additionalProperties: false,
} as const

const ISTRUZIONI = `Ricevi righe della lista ingredienti di una ricetta italiana. Sono ingredienti che il nostro vocabolario non conosce. Per ognuno di' cos'e'.

- "nome": il nome generico in italiano, corto: "Alga wakame", non "20 g di alga wakame secca bio".
- "contiene": gli allergeni e le categorie. Nel dubbio METTILI: qualcuno decide cosa mangiare su questa risposta, e un allergene di troppo costa una ricetta, uno di meno costa un'allergia. Un prodotto confezionato porta anche quello che di solito c'e' nella sua ricetta: una salsa asiatica quasi sempre ha soia e glutine, un insaccato puo' avere lattosio.
- Il lattosio porta sempre anche "latte". Un crostaceo o un mollusco porta anche "pesce".
- I valori nutrizionali sono per 100 g, da crudo, e devono tornare fra loro: 4 kcal per grammo di proteine e carboidrati, 9 per grammo di grassi.
- "non_si_mangia": spago, stuzzicadenti, carta forno, acqua, ghiaccio.
- "non_si_capisce": non sai cos'e', oppure la riga e' un titolo ("per la salsa") o tiene insieme cose diverse. Meglio dirlo che indovinare.

Rispondi una voce per ogni riga ricevuta.`

/** Chiede al modello cosa sono queste righe. Una chiamata sola per ricetta. */
export async function descriviRighe(righe: string[]): Promise<Descritto[]> {
  if (righe.length === 0) return []

  const risposta = await new Anthropic().messages.parse({
    model: MODELLO,
    max_tokens: 4096,
    system: ISTRUZIONI,
    messages: [{ role: 'user', content: righe.map((r, i) => `${i}. ${r}`).join('\n') }],
    output_config: { format: jsonSchemaOutputFormat(FORMATO) },
  })

  const lette = risposta.parsed_output?.righe

  if (!lette) throw new Error('la descrizione degli ingredienti nuovi non si legge')

  return lette as unknown as Descritto[]
}

/**
 * Erbe e spezie: si scrivono e non si pesano, anche se il modello le chiama
 * verdura. Un prezzemolo che diventa il contorno del pasto non e' un pasto.
 */
export function eAroma(nome: string): boolean {
  return /^(?:prezzemol|basilic|rosmarin|salvia|timo|maggioran|origan|mentucc|mentin|menta|alloro|coriandol|aneto|erba cipollina|erbe|dragoncell|cerfogli|santoregg|finocchiett|spezi|peperoncin|paprik|curry|curcum|cumin|cannell|noce moscata|chiod|zafferan|anice|cardamom|ginepr|vanigli|vanillin|aroma|colorant|semi di cumin)/i.test(
    nome.trim(),
  )
}

const RUOLO: Record<Gruppo, string[]> = {
  cereale: ['base'],
  tubero: ['base'],
  pane: ['base'],
  legume: ['proteina'],
  carne: ['proteina'],
  pesce: ['proteina'],
  uova: ['proteina'],
  latticino: ['latticino'],
  verdura: ['verdura'],
  frutta: ['frutta'],
  grasso: ['grasso'],
  frutta_secca: ['semi'],
  dolce: ['spalmabile'],
  // Birra, cola, salsa di pesce: dentro una ricetta non reggono nessun posto.
  bevanda: [],
}

const REPARTO: Record<Gruppo, string> = {
  cereale: 'dispensa',
  tubero: 'ortofrutta',
  pane: 'panetteria',
  legume: 'dispensa',
  carne: 'macelleria',
  pesce: 'pescheria',
  uova: 'frigo',
  latticino: 'frigo',
  verdura: 'ortofrutta',
  frutta: 'ortofrutta',
  grasso: 'dispensa',
  frutta_secca: 'dispensa',
  dolce: 'dispensa',
  bevanda: 'dispensa',
}

/**
 * Dalla descrizione alla riga del database, o niente se non sta in piedi.
 *
 * Non ci si fida: i numeri devono tornare fra loro, e agli allergeni dichiarati
 * si sommano quelli che si leggono nel nome e nella riga. Una descrizione che
 * non torna si butta, e la ricetta resta fuori come prima.
 */
export function comeAlimento(d: Descritto, riga: string): NuovoAlimento | null {
  const nome = d.nome.trim().replace(/\s+/g, ' ')

  if (d.cosa !== 'alimento' || nome.length < 2 || nome.length > 48 || /\d/.test(nome)) return null
  if (!(GRUPPI as readonly string[]).includes(d.gruppo)) return null

  const gruppo = d.gruppo as Gruppo
  const numeri = [d.kcal, d.proteine, d.carboidrati, d.grassi, d.fibre]

  if (numeri.some((n) => !Number.isFinite(n) || n < 0)) return null
  if (d.kcal > 905 || d.proteine + d.carboidrati + d.grassi > 105) return null

  // Con una tolleranza: le fibre, l'alcol e gli arrotondamenti spostano.
  const attese = d.proteine * 4 + d.carboidrati * 4 + d.grassi * 9

  if (Math.abs(attese - d.kcal) > Math.max(40, d.kcal * 0.3)) return null

  const dichiarate = d.contiene.filter((e): e is Etichetta =>
    (DICHIARABILI as readonly string[]).includes(e),
  )
  const etichette = new Set<Etichetta>([
    ...etichetteDi({
      nome,
      gruppo,
      etichette: [
        ...dichiarate,
        ...etichetteDalTesto(nome),
        ...etichetteDalTesto(riga),
        ...(d.carne ? (['non_vegetariano'] as const) : []),
      ],
    }),
    ...(d.animale ? (['non_vegano'] as const) : []),
    'da_controllare',
  ])

  return {
    nome: nome[0]!.toUpperCase() + nome.slice(1),
    gruppo,
    ruoli: RUOLO[gruppo],
    // Nessuna fascia: arriva nel piatto solo dentro una ricetta. Da solo,
    // nelle liste e nelle colazioni, non lo propone nessuno.
    fasce: [],
    quantita: Math.min(300, Math.max(5, Math.round(d.porzione) || 50)),
    unita: gruppo === 'bevanda' ? 'ml' : 'g',
    etichette: [...etichette],
    kcal: String(Math.round(d.kcal)),
    proteine: String(Math.round(d.proteine * 10) / 10),
    carboidrati: String(Math.round(d.carboidrati * 10) / 10),
    grassi: String(Math.round(d.grassi * 10) / 10),
    fibre: String(Math.round(d.fibre * 10) / 10),
    reparto: REPARTO[gruppo],
    mesiStagione: [],
    occasionale: false,
    stimato: true,
  }
}
