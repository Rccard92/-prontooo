import assert from 'node:assert/strict'
import { test } from 'node:test'

import { type Candidata, ordina } from './cucina'
import {
  type Confezione,
  bilancioDi,
  codiceValido,
  daDovePrendere,
  leggiFormato,
  luogoPerReparto,
  testoScadenza,
  urgenzaDi,
} from './modello'
import { leggiRisposta } from './openfoodfacts'

const OGGI = '2026-12-27'

test('la data di scadenza vera e il preferibilmente entro non sono la stessa cosa', () => {
  assert.equal(urgenzaDi('2026-12-26', 'entro', OGGI), 'scaduto')
  assert.equal(urgenzaDi('2026-12-26', 'preferibile', OGGI), 'controlla')
  // Il giorno stesso si mangia ancora.
  assert.equal(urgenzaDi(OGGI, 'entro', OGGI), 'presto')
  assert.equal(urgenzaDi('2026-12-30', 'entro', OGGI), 'presto')
  assert.equal(urgenzaDi('2026-12-31', 'entro', OGGI), 'settimana')
  assert.equal(urgenzaDi('2027-02-01', 'entro', OGGI), 'tranquillo')
  assert.equal(urgenzaDi(null, 'entro', OGGI), 'senza_data')
})

test('la scadenza si legge come la diresti', () => {
  assert.equal(testoScadenza('2026-12-28', 'entro', OGGI), 'scade domani')
  assert.equal(testoScadenza('2027-01-02', 'entro', OGGI), 'scade fra 6 giorni')
  assert.equal(testoScadenza('2026-12-25', 'entro', OGGI), 'scaduto da 2 giorni')
  assert.equal(testoScadenza('2026-12-26', 'preferibile', OGGI), 'oltre la data da ieri, controlla')
  assert.equal(testoScadenza('2027-01-02', 'preferibile', OGGI), 'meglio entro 6 giorni')
  assert.equal(testoScadenza('2027-06-25', 'entro', OGGI), 'scade fra 6 mesi')
  assert.equal(testoScadenza(null, 'entro', OGGI), 'senza data')
})

test('i formati delle confezioni', () => {
  assert.deepEqual(leggiFormato('500 g'), { quantita: 500, unita: 'g' })
  assert.deepEqual(leggiFormato('1,5 L'), { quantita: 1500, unita: 'ml' })
  assert.deepEqual(leggiFormato('4 x 125 g'), { quantita: 500, unita: 'g' })
  assert.deepEqual(leggiFormato('33cl'), { quantita: 330, unita: 'ml' })
  assert.deepEqual(leggiFormato('1 kg'), { quantita: 1000, unita: 'g' })
  assert.equal(leggiFormato('6 uova'), null)
  assert.equal(leggiFormato(''), null)
})

test('un codice a barre con una cifra sbagliata si riconosce', () => {
  assert.equal(codiceValido('8076800195057'), true)
  assert.equal(codiceValido('8076800195058'), false)
  assert.equal(codiceValido('96385074'), true)
  assert.equal(codiceValido('036000291452'), true)
  assert.equal(codiceValido('12345'), false)
  assert.equal(codiceValido('80768001950a7'), false)
})

test('ogni cosa va al suo posto', () => {
  assert.equal(luogoPerReparto('surgelati'), 'freezer')
  assert.equal(luogoPerReparto('macelleria'), 'frigo')
  assert.equal(luogoPerReparto('dispensa'), 'dispensa')
  assert.equal(luogoPerReparto(null), 'dispensa')
})

function confezione(id: number, altro: Partial<Confezione>): Confezione {
  return {
    id,
    alimentoId: 1,
    quantita: 100,
    unita: 'g',
    scadenza: null,
    tipoScadenza: 'entro',
    ...altro,
  }
}

test('si prende prima da quella che scade prima, e poi dalla dopo', () => {
  const casa = [
    confezione(1, { scadenza: '2027-01-10' }),
    confezione(2, { scadenza: '2026-12-28' }),
    confezione(3, {}),
  ]

  assert.deepEqual(daDovePrendere(casa, [{ alimentoId: 1, quantita: 130 }], OGGI), [
    { id: 2, quantita: 100 },
    { id: 1, quantita: 30 },
  ])
})

test('non si prende da quello scaduto, dai pezzi, ne da un altro alimento', () => {
  const casa = [
    confezione(1, { scadenza: '2026-12-20' }),
    confezione(2, { unita: 'pz', quantita: 6 }),
    confezione(3, { alimentoId: 2 }),
  ]

  assert.deepEqual(daDovePrendere(casa, [{ alimentoId: 1, quantita: 50 }], OGGI), [])
})

test('lo stesso ingrediente due volte nel pasto non prende due volte gli stessi grammi', () => {
  const servono = [
    { alimentoId: 1, quantita: 80 },
    { alimentoId: 1, quantita: 80 },
  ]

  assert.deepEqual(daDovePrendere([confezione(1, {})], servono, OGGI), [{ id: 1, quantita: 100 }])
})

test('il bilancio conta gli euro solo dove il prezzo si sa', () => {
  assert.deepEqual(
    bilancioDi([
      { stato: 'finito', prezzo: 3 },
      { stato: 'finito', prezzo: null },
      { stato: 'finito', prezzo: null },
      { stato: 'buttato', prezzo: 2.5 },
      { stato: 'buttato', prezzo: null },
    ]),
    { finite: 3, buttate: 2, euroButtati: 2.5, quotaButtata: 40 },
  )
  assert.equal(bilancioDi([]).quotaButtata, 0)
})

test('Open Food Facts: nome italiano, prima marca, formato', () => {
  assert.deepEqual(
    leggiRisposta({
      status: 1,
      product: {
        product_name: 'Chickpeas',
        product_name_it: 'Ceci lessati',
        brands: 'Valfrutta, Conserve Italia',
        quantity: '3 x 400 g',
        image_front_small_url: 'https://images.openfoodfacts.org/x.jpg',
      },
    }),
    {
      nome: 'Ceci lessati',
      marca: 'Valfrutta',
      quantita: 1200,
      unita: 'g',
      immagineUrl: 'https://images.openfoodfacts.org/x.jpg',
    },
  )
})

test('Open Food Facts: una scheda senza nome vale come sconosciuta', () => {
  assert.equal(leggiRisposta({ product: { product_name: '', brands: 'X' } }), null)
  assert.equal(leggiRisposta({ status: 0 }), null)
  assert.equal(leggiRisposta(null), null)
})

test('Open Food Facts: una foto da un altro dominio non entra', () => {
  const con = (url: string) =>
    leggiRisposta({ product: { product_name: 'Ceci', image_front_small_url: url } })?.immagineUrl

  assert.equal(con('https://altrove.example/x.jpg'), null)
  assert.equal(con('javascript:alert(1)'), null)
  assert.equal(con('https://openfoodfacts.org.example/x.jpg'), null)
})

function candidata(id: number, ingredienti: [number, string][], tua = false): Candidata {
  return {
    id,
    titolo: `Ricetta ${id}`,
    immagineUrl: null,
    minuti: 20,
    tua,
    ingredienti: ingredienti.map(([i, nome]) => ({ id: i, nome })),
  }
}

test('prima la ricetta che salva quello che scade, poi quella per cui manca meno', () => {
  const zucchine: [number, string] = [1, 'Zucchine']
  const ceci: [number, string] = [2, 'Ceci lessati']
  const olio: [number, string] = [9, 'Olio extravergine di oliva']

  const esito = ordina(
    [
      candidata(1, [ceci, olio]),
      candidata(2, [zucchine, [3, 'Ricotta'], olio]),
      candidata(3, [ceci, [4, 'Tonno']]),
      candidata(4, [[5, 'Salmone']]),
    ],
    new Set([1, 2]),
    new Set([1]),
    10,
  )

  assert.deepEqual(
    esito.map((r) => r.id),
    [2, 1, 3],
  )
  assert.deepEqual(esito[0]!.scadono, ['Zucchine'])
  assert.deepEqual(esito[0]!.manca, ['Ricotta'])
  // L'olio non si conta fra quello che manca.
  assert.deepEqual(esito[1]!.manca, [])
})
