import { STAGIONI_ANNO, type Stagione } from './stagioni'

/**
 * Le etichette di una carta: dove la metti, cos'e', se viaggia.
 *
 * Sono poche apposta. Con dieci etichette per carta la stessa ricetta oggi
 * finisce in un posto e domani in un altro, e un catalogo etichettato a caso
 * vale quanto uno etichettato da una tabella di parole. Quattro righe, sempre
 * le stesse, e tutto il resto - i minuti, gli allergeni, la proteina - si ricava
 * dagli ingredienti invece di chiederlo.
 */
export const FASCE_MAZZO = ['colazione', 'spuntino', 'pranzo', 'merenda', 'cena'] as const
export type FasciaMazzo = (typeof FASCE_MAZZO)[number]

export const PORTATE = ['primo', 'secondo', 'piatto_unico', 'contorno', 'dolce'] as const
export type Portata = (typeof PORTATE)[number]

export type Etichettatura = {
  fasce: FasciaMazzo[]
  portata: Portata | null
  lavoro: boolean
  /** Quando ha senso proporla. Tutte e quattro = tutto l'anno. */
  stagioni: Stagione[]
}

export const NOME_FASCIA: Record<FasciaMazzo, string> = {
  colazione: 'Colazione',
  spuntino: 'Metà mattina',
  pranzo: 'Pranzo',
  merenda: 'Pomeriggio',
  cena: 'Cena',
}

export const NOME_PORTATA: Record<Portata, string> = {
  primo: 'Primo',
  secondo: 'Secondo',
  piatto_unico: 'Piatto unico',
  contorno: 'Contorno',
  dolce: 'Dolce',
}

/** I due mazzi, e cosa si puo' scegliere in ognuno. */
export const MAZZI = {
  leggeri: {
    titolo: 'Colazioni e merende',
    fasce: ['colazione', 'spuntino', 'merenda'] as FasciaMazzo[],
    portate: [] as Portata[],
    lavoro: false,
  },
  piatti: {
    titolo: 'Pranzi e cene',
    fasce: ['pranzo', 'cena'] as FasciaMazzo[],
    portate: ['primo', 'secondo', 'piatto_unico', 'contorno', 'dolce'] as Portata[],
    lavoro: true,
  },
} as const

export type TipoMazzo = keyof typeof MAZZI

/** I due pasti che si sfogliano uno alla volta. */
export type PastoGrande = 'pranzo' | 'cena'

export const DA_SFOGLIARE: Record<PastoGrande, { titolo: string; spiega: string }> = {
  pranzo: { titolo: 'I pranzi', spiega: 'Primi e piatti unici' },
  cena: { titolo: 'Le cene', spiega: 'Secondi e contorni, niente pasta' },
}

/** Con quante la prima settimana gira senza proposte mie. */
export const PER_COMINCIARE: Record<FasciaMazzo, number> = {
  colazione: 3,
  spuntino: 3,
  merenda: 3,
  pranzo: 8,
  cena: 8,
}

export function ePastoGrande(valore: unknown): valore is PastoGrande {
  return valore === 'pranzo' || valore === 'cena'
}

export function eTipoMazzo(valore: string): valore is TipoMazzo {
  return valore in MAZZI
}

/**
 * La proposta per una ricetta del catalogo, prima che tu la guardi.
 *
 * Serve solo a farti andare veloce: confermare costa un gesto, scegliere da
 * zero tre tocchi. Chi decide resta chi sfoglia, e nel piano entra quello che
 * ha confermato, non questa proposta.
 *
 * Le regole sono quelle dette a voce, non un modello:
 * - **la cena e' leggera: niente primi e niente pasta.** Un primo si propone
 *   solo a pranzo, e un piatto unico con dentro pasta, riso o un altro
 *   cereale pure
 * - un secondo si propone a cena: il pranzo e' quasi sempre un primo o un
 *   piatto unico. Chi lo vuole anche a pranzo lo tocca
 * - un dolce non si propone in nessun pasto: lo metti tu dove vuoi, se lo vuoi
 */
export function propostaPerRicetta(
  ruolo: string | null,
  gruppi: string[],
  /**
   * C'e' un cereale che fa il piatto? Lo dice la carta della ricetta, coi
   * grammi. Senza, si guarda se ce n'e' uno qualunque, pangrattato compreso.
   */
  conCereale: boolean = gruppi.includes('cereale'),
): Omit<Etichettatura, 'stagioni'> {

  switch (ruolo) {
    case 'primo':
      return { fasce: ['pranzo'], portata: 'primo', lavoro: false }
    case 'secondo':
      return { fasce: ['cena'], portata: 'secondo', lavoro: false }
    case 'piatto_unico':
      return {
        fasce: conCereale ? ['pranzo'] : ['pranzo', 'cena'],
        portata: 'piatto_unico',
        lavoro: false,
      }
    case 'contorno':
      return { fasce: ['pranzo', 'cena'], portata: 'contorno', lavoro: false }
    case 'dolce':
      return { fasce: [], portata: 'dolce', lavoro: false }
    // Non si sfoglia e non si propone: esce la sera che hai scelto tu.
    case 'pizza':
      return { fasce: ['cena'], portata: null, lavoro: false }
    default:
      return { fasce: ['pranzo'], portata: null, lavoro: false }
  }
}

/**
 * Tiene solo quello che quel mazzo ammette.
 *
 * Arriva da un form, quindi si pulisce: una fascia che il mazzo non offre o
 * una portata inventata non si salvano.
 */
export function pulisci(
  tipo: TipoMazzo,
  grezze: Etichettatura,
  ammesse: readonly FasciaMazzo[] = MAZZI[tipo].fasce,
): Etichettatura {
  const mazzo = MAZZI[tipo]
  const fasce = FASCE_MAZZO.filter((f) => grezze.fasce.includes(f) && ammesse.includes(f))
  const portata =
    grezze.portata !== null && mazzo.portate.includes(grezze.portata) ? grezze.portata : null

  // Nessuna stagione non vuol dire "mai": una ricetta che non esce mai si
  // scarta, non si tiene. Vuol dire che non l'hai detto, e vale tutto l'anno.
  const stagioni = STAGIONI_ANNO.filter((st) => (grezze.stagioni ?? []).includes(st))

  return {
    fasce,
    portata,
    lavoro: mazzo.lavoro && grezze.lavoro === true,
    stagioni: stagioni.length > 0 ? stagioni : [...STAGIONI_ANNO],
  }
}
