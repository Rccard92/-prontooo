/**
 * Colazioni e merende: un menu chiuso, scritto per intero.
 *
 * Prima le colazioni erano forme - "un latticino, un cereale, la frutta" - e
 * il compositore le riempiva pescando dalla lista degli ingredienti spuntati.
 * Ne uscivano abbinamenti che nessuno fa, perche' una colazione non e' una
 * somma di ruoli: e' un'abitudine. A casa si gira su otto o dieci colazioni,
 * sempre quelle, e va bene cosi'.
 *
 * Quindi qui ogni combinazione e' concreta: si vede esattamente cosa si
 * mangia, e chi la mangia la approva o la scarta col mazzo. Il piano poi
 * ruota fra quelle approvate e mette i grammi suoi; le quantita' scritte qui
 * sono la porzione di riferimento, il punto da cui si scala.
 *
 * Ogni alimento deve esistere nel vocabolario con lo stesso nome: lo
 * controlla `combinazioni.test.ts`, perche' un nome che non si risolve
 * sarebbe un alimento senza calorie e senza allergeni.
 */
export type FasciaLeggera = 'colazione' | 'spuntino' | 'merenda'

export type Combinazione = {
  /** Senza prefisso: la chiave del mazzo e' `combo-` + id. */
  id: string
  titolo: string
  gusto: 'dolce' | 'salata'
  /** Dove la proporrei. Chi la approva puo' cambiarlo. */
  fasce: FasciaLeggera[]
  minuti: number
  /** Si fa solo con calma, o fuori casa: il piano la tiene per il weekend. */
  weekend?: boolean
  alimenti: { nome: string; quantita: number }[]
}

export const COMBINAZIONI: Combinazione[] = [
  // ─── Colazioni dolci ──────────────────────────────────────────────────────
  {
    id: 'caffelatte-fette-marmellata',
    titolo: 'Caffellatte e fette biscottate con marmellata',
    gusto: 'dolce',
    fasce: ['colazione'],
    minuti: 3,
    alimenti: [
      { nome: 'Latte intero', quantita: 200 },
      { nome: 'Fette biscottate integrali', quantita: 30 },
      { nome: 'Marmellata senza zuccheri aggiunti', quantita: 20 },
    ],
  },
  {
    id: 'latte-cereali',
    titolo: 'Latte e cereali',
    gusto: 'dolce',
    fasce: ['colazione'],
    minuti: 2,
    alimenti: [
      { nome: 'Latte intero', quantita: 200 },
      { nome: 'Cereali da colazione', quantita: 40 },
    ],
  },
  {
    id: 'latte-biscotti',
    titolo: 'Latte e biscotti',
    gusto: 'dolce',
    fasce: ['colazione'],
    minuti: 2,
    alimenti: [
      { nome: 'Latte intero', quantita: 200 },
      { nome: 'Biscotti secchi', quantita: 30 },
    ],
  },
  {
    id: 'fette-crema-nocciole',
    titolo: 'Caffellatte e fette biscottate con crema di nocciole',
    gusto: 'dolce',
    fasce: ['colazione'],
    minuti: 3,
    alimenti: [
      { nome: 'Latte intero', quantita: 200 },
      { nome: 'Fette biscottate integrali', quantita: 30 },
      { nome: 'Crema di nocciole 100%', quantita: 15 },
    ],
  },
  {
    id: 'yogurt-frutti-bosco-muesli',
    titolo: 'Yogurt greco con frutti di bosco e muesli',
    gusto: 'dolce',
    fasce: ['colazione'],
    minuti: 3,
    alimenti: [
      { nome: 'Yogurt greco 0%', quantita: 150 },
      { nome: 'Frutti di bosco', quantita: 80 },
      { nome: 'Muesli', quantita: 30 },
    ],
  },
  {
    id: 'yogurt-banana-cioccolato',
    titolo: 'Yogurt greco con banana e gocce di cioccolato',
    gusto: 'dolce',
    fasce: ['colazione', 'merenda'],
    minuti: 3,
    alimenti: [
      { nome: 'Yogurt greco 0%', quantita: 150 },
      { nome: 'Banana', quantita: 100 },
      { nome: 'Gocce di cioccolato fondente', quantita: 10 },
    ],
  },
  {
    id: 'yogurt-miele-noci',
    titolo: 'Yogurt greco con miele e noci',
    gusto: 'dolce',
    fasce: ['colazione', 'merenda'],
    minuti: 2,
    alimenti: [
      { nome: 'Yogurt greco 5%', quantita: 150 },
      { nome: 'Miele', quantita: 10 },
      { nome: 'Noci', quantita: 15 },
    ],
  },
  {
    id: 'skyr-kiwi-chia',
    titolo: 'Skyr con kiwi e semi di chia',
    gusto: 'dolce',
    fasce: ['colazione'],
    minuti: 3,
    alimenti: [
      { nome: 'Skyr', quantita: 150 },
      { nome: 'Kiwi', quantita: 100 },
      { nome: 'Semi di chia', quantita: 10 },
    ],
  },
  {
    id: 'kefir-muesli',
    titolo: 'Kefir e muesli',
    gusto: 'dolce',
    fasce: ['colazione'],
    minuti: 2,
    alimenti: [
      { nome: 'Kefir', quantita: 200 },
      { nome: 'Muesli', quantita: 30 },
    ],
  },
  {
    id: 'pane-ricotta-miele',
    titolo: 'Pane tostato con ricotta e miele',
    gusto: 'dolce',
    fasce: ['colazione'],
    minuti: 4,
    alimenti: [
      { nome: 'Pane integrale tostato', quantita: 50 },
      { nome: 'Ricotta vaccina', quantita: 80 },
      { nome: 'Miele', quantita: 10 },
    ],
  },
  {
    id: 'pane-arachidi-banana',
    titolo: 'Pane tostato con burro di arachidi e banana',
    gusto: 'dolce',
    fasce: ['colazione'],
    minuti: 4,
    alimenti: [
      { nome: 'Pane integrale tostato', quantita: 50 },
      { nome: 'Burro di arachidi', quantita: 15 },
      { nome: 'Banana', quantita: 100 },
    ],
  },
  {
    id: 'pane-burro-marmellata',
    titolo: 'Pane, burro e marmellata',
    gusto: 'dolce',
    fasce: ['colazione'],
    minuti: 3,
    alimenti: [
      { nome: 'Pane comune', quantita: 50 },
      { nome: 'Burro', quantita: 10 },
      { nome: 'Marmellata senza zuccheri aggiunti', quantita: 20 },
    ],
  },
  {
    id: 'frullato-banana-latte',
    titolo: 'Frullato di latte e banana',
    gusto: 'dolce',
    fasce: ['colazione', 'merenda'],
    minuti: 4,
    alimenti: [
      { nome: 'Latte intero', quantita: 200 },
      { nome: 'Banana', quantita: 100 },
      { nome: 'Burro di arachidi', quantita: 10 },
    ],
  },
  {
    id: 'plumcake-yogurt',
    titolo: 'Plumcake e yogurt',
    gusto: 'dolce',
    fasce: ['colazione', 'merenda'],
    minuti: 1,
    alimenti: [
      { nome: 'Plumcake', quantita: 50 },
      { nome: 'Yogurt bianco intero', quantita: 125 },
    ],
  },
  {
    id: 'torta-latte',
    titolo: 'Una fetta di torta fatta in casa e latte',
    gusto: 'dolce',
    fasce: ['colazione'],
    minuti: 2,
    weekend: true,
    alimenti: [
      { nome: 'Torta fatta in casa', quantita: 60 },
      { nome: 'Latte intero', quantita: 200 },
    ],
  },
  {
    id: 'cornetto-cappuccino',
    titolo: 'Cornetto e cappuccino',
    gusto: 'dolce',
    fasce: ['colazione'],
    minuti: 5,
    weekend: true,
    alimenti: [
      { nome: 'Cornetto', quantita: 60 },
      { nome: 'Latte intero', quantita: 150 },
    ],
  },
  {
    id: 'granita-brioche',
    titolo: 'Granita e brioche col tuppo',
    gusto: 'dolce',
    fasce: ['colazione', 'merenda'],
    minuti: 5,
    weekend: true,
    alimenti: [
      { nome: 'Granita siciliana', quantita: 150 },
      { nome: 'Brioche col tuppo', quantita: 70 },
    ],
  },

  // ─── Colazioni salate ─────────────────────────────────────────────────────
  {
    id: 'uova-strapazzate-pane',
    titolo: 'Uova strapazzate e pane tostato',
    gusto: 'salata',
    fasce: ['colazione'],
    minuti: 8,
    weekend: true,
    alimenti: [
      { nome: 'Uova', quantita: 100 },
      { nome: 'Pane integrale tostato', quantita: 50 },
    ],
  },
  {
    id: 'toast-cotto-formaggio',
    titolo: 'Toast con prosciutto cotto e formaggio',
    gusto: 'salata',
    fasce: ['colazione', 'merenda'],
    minuti: 6,
    alimenti: [
      { nome: 'Pancarrè integrale', quantita: 50 },
      { nome: 'Prosciutto cotto', quantita: 40 },
      { nome: 'Formaggio a fette', quantita: 20 },
    ],
  },
  {
    id: 'pane-avocado-uovo',
    titolo: 'Pane tostato con avocado e uovo',
    gusto: 'salata',
    fasce: ['colazione'],
    minuti: 10,
    weekend: true,
    alimenti: [
      { nome: 'Pane integrale tostato', quantita: 50 },
      { nome: 'Avocado', quantita: 50 },
      { nome: 'Uova', quantita: 50 },
    ],
  },
  {
    id: 'pane-salmone-spalmabile',
    titolo: 'Pane tostato con salmone affumicato e formaggio spalmabile',
    gusto: 'salata',
    fasce: ['colazione'],
    minuti: 4,
    weekend: true,
    alimenti: [
      { nome: 'Pane integrale tostato', quantita: 50 },
      { nome: 'Formaggio spalmabile', quantita: 30 },
      { nome: 'Salmone affumicato', quantita: 50 },
    ],
  },
  {
    id: 'fiocchi-latte-pane-pomodorini',
    titolo: 'Fiocchi di latte, pane tostato e pomodorini',
    gusto: 'salata',
    fasce: ['colazione'],
    minuti: 4,
    alimenti: [
      { nome: 'Fiocchi di latte', quantita: 150 },
      { nome: 'Pane integrale tostato', quantita: 40 },
      { nome: 'Pomodorini', quantita: 100 },
    ],
  },
  {
    id: 'pane-crudo-spremuta',
    titolo: 'Pane e prosciutto crudo, con una spremuta',
    gusto: 'salata',
    fasce: ['colazione'],
    minuti: 5,
    alimenti: [
      { nome: 'Pane comune', quantita: 50 },
      { nome: 'Prosciutto crudo', quantita: 40 },
      { nome: 'Arance', quantita: 150 },
    ],
  },

  // ─── Merende ──────────────────────────────────────────────────────────────
  {
    id: 'mela-mandorle',
    titolo: 'Una mela e qualche mandorla',
    gusto: 'dolce',
    fasce: ['spuntino', 'merenda'],
    minuti: 1,
    alimenti: [
      { nome: 'Mela', quantita: 150 },
      { nome: 'Mandorle', quantita: 15 },
    ],
  },
  {
    id: 'yogurt-frutta',
    titolo: 'Yogurt e frutta a pezzi',
    gusto: 'dolce',
    fasce: ['spuntino', 'merenda'],
    minuti: 2,
    alimenti: [
      { nome: 'Yogurt bianco intero', quantita: 125 },
      { nome: 'Pera', quantita: 120 },
    ],
  },
  {
    id: 'clementine-cioccolato',
    titolo: 'Clementine e un quadretto di cioccolato fondente',
    gusto: 'dolce',
    fasce: ['spuntino', 'merenda'],
    minuti: 1,
    alimenti: [
      { nome: 'Clementine', quantita: 150 },
      { nome: 'Cioccolato fondente 70%', quantita: 15 },
    ],
  },
  {
    id: 'frutta-secca-mista',
    titolo: 'Una manciata di frutta secca',
    gusto: 'dolce',
    fasce: ['spuntino', 'merenda'],
    minuti: 1,
    alimenti: [{ nome: 'Frutta secca mista', quantita: 25 }],
  },
  {
    id: 'banana-arachidi',
    titolo: 'Banana con burro di arachidi',
    gusto: 'dolce',
    fasce: ['spuntino', 'merenda'],
    minuti: 2,
    alimenti: [
      { nome: 'Banana', quantita: 100 },
      { nome: 'Burro di arachidi', quantita: 10 },
    ],
  },
  {
    id: 'pane-crema-nocciole',
    titolo: 'Pane e crema di nocciole',
    gusto: 'dolce',
    fasce: ['merenda'],
    minuti: 2,
    alimenti: [
      { nome: 'Pane comune', quantita: 40 },
      { nome: 'Crema di nocciole 100%', quantita: 15 },
    ],
  },
  {
    id: 'frullato-yogurt-fragole',
    titolo: 'Frullato di yogurt, fragole e banana',
    gusto: 'dolce',
    fasce: ['spuntino', 'merenda'],
    minuti: 4,
    alimenti: [
      { nome: 'Yogurt bianco intero', quantita: 125 },
      { nome: 'Fragole', quantita: 100 },
      { nome: 'Banana', quantita: 50 },
    ],
  },
  {
    id: 'macedonia',
    titolo: 'Macedonia',
    gusto: 'dolce',
    fasce: ['spuntino', 'merenda'],
    minuti: 8,
    alimenti: [{ nome: 'Macedonia', quantita: 200 }],
  },
  {
    id: 'budino-proteico',
    titolo: 'Budino proteico',
    gusto: 'dolce',
    fasce: ['spuntino', 'merenda'],
    minuti: 1,
    alimenti: [{ nome: 'Budino proteico', quantita: 200 }],
  },
  {
    id: 'mousse-proteica',
    titolo: 'Mousse proteica',
    gusto: 'dolce',
    fasce: ['spuntino', 'merenda'],
    minuti: 1,
    alimenti: [{ nome: 'Mousse proteica', quantita: 100 }],
  },
  {
    id: 'barretta-proteica',
    titolo: 'Barretta proteica',
    gusto: 'dolce',
    fasce: ['spuntino', 'merenda'],
    minuti: 1,
    alimenti: [{ nome: 'Barretta proteica', quantita: 50 }],
  },
  {
    id: 'yogurt-da-bere',
    titolo: 'Yogurt da bere',
    gusto: 'dolce',
    fasce: ['spuntino', 'merenda'],
    minuti: 1,
    alimenti: [{ nome: 'Yogurt da bere probiotico', quantita: 100 }],
  },
  {
    id: 'gelato',
    titolo: 'Un gelato',
    gusto: 'dolce',
    fasce: ['merenda'],
    minuti: 5,
    weekend: true,
    alimenti: [{ nome: 'Gelato', quantita: 100 }],
  },
  {
    id: 'gallette-parmigiano',
    titolo: 'Gallette di mais e parmigiano',
    gusto: 'salata',
    fasce: ['spuntino', 'merenda'],
    minuti: 1,
    alimenti: [
      { nome: 'Gallette di mais', quantita: 20 },
      { nome: 'Cubetti di Parmigiano', quantita: 20 },
    ],
  },
  {
    id: 'crackers-bresaola',
    titolo: 'Crackers e bresaola',
    gusto: 'salata',
    fasce: ['spuntino', 'merenda'],
    minuti: 2,
    alimenti: [
      { nome: 'Crackers integrali', quantita: 25 },
      { nome: 'Bresaola a fette', quantita: 40 },
    ],
  },
  {
    id: 'grissini-crudo',
    titolo: 'Grissini e prosciutto crudo',
    gusto: 'salata',
    fasce: ['spuntino', 'merenda'],
    minuti: 2,
    alimenti: [
      { nome: 'Grissini integrali', quantita: 25 },
      { nome: 'Prosciutto crudo', quantita: 30 },
    ],
  },
  {
    id: 'pane-pomodoro-olio',
    titolo: 'Pane, pomodoro e olio',
    gusto: 'salata',
    fasce: ['spuntino', 'merenda'],
    minuti: 3,
    alimenti: [
      { nome: 'Pane comune', quantita: 50 },
      { nome: 'Pomodori', quantita: 100 },
      { nome: 'Olio extravergine di oliva', quantita: 5 },
    ],
  },
  {
    id: 'popcorn',
    titolo: 'Popcorn',
    gusto: 'salata',
    fasce: ['merenda'],
    minuti: 5,
    alimenti: [{ nome: 'Popcorn non salati', quantita: 20 }],
  },
]

export const PREFISSO_COMBO = 'combo-'

export function combinazioneDa(chiave: string): Combinazione | null {
  if (!chiave.startsWith(PREFISSO_COMBO)) return null

  const id = chiave.slice(PREFISSO_COMBO.length)

  return COMBINAZIONI.find((c) => c.id === id) ?? null
}
