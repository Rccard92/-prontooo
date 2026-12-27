import assert from 'node:assert/strict'
import { test } from 'node:test'

import { eTuo, fontiDa, insegnaDi, leggiSupermercati, linkValido } from './insegne'

const conad = insegnaDi('Conad')!

test('il link del volantino deve stare sul sito dell’insegna', () => {
  assert.equal(linkValido(conad, 'www.conad.it/volantini/roma'), 'https://www.conad.it/volantini/roma')
  assert.equal(linkValido(conad, 'http://conad.it/x#pagina'), 'https://conad.it/x')

  for (const no of [
    'https://conad.it.cattivo.com/x',
    'https://nonconad.it/x',
    'https://postgres.railway.internal/',
    'https://conad.it:5432/',
    'https://a:b@conad.it/',
    'javascript:alert(1)',
    '',
  ]) {
    assert.equal(linkValido(conad, no), null, no)
  }
})

test('dal modulo escono le scelte, e il link sbagliato si dice', () => {
  const campi: Record<string, string> = {
    'supermercato-lidl': 'si',
    'supermercato-conad': 'si',
    'negozio-conad': ' Via Roma ',
    'link-conad': 'https://altrove.it/volantino',
    // Scritto ma non spuntato: non conta.
    'link-coop': 'https://www.coop.it/x',
  }
  const { scelti, linkSbagliati } = leggiSupermercati((n) => campi[n] ?? null)

  assert.deepEqual(
    scelti.map((s) => [s.insegna, s.negozio, s.url]),
    [
      ['Lidl', null, null],
      ['Conad', 'Via Roma', null],
    ],
  )
  assert.deepEqual(linkSbagliati, ['Conad'])
})

test('si scarica solo quello che qualcuno ha scelto, una volta sola', () => {
  const lidl = { insegna: 'Lidl', negozio: null, url: null }
  const mio = { insegna: 'Conad', negozio: 'Via Roma', url: 'https://www.conad.it/a' }

  assert.deepEqual(fontiDa([[], []]), [])
  assert.deepEqual(
    fontiDa([[lidl, mio], [lidl]]).map((f) => f.insegna),
    ['Lidl', 'Conad'],
  )
  // Senza il link del negozio non si guarda: sarebbero i prezzi di un altro.
  assert.deepEqual(fontiDa([[{ ...mio, url: null }]]), [])
})

test('il volantino di un altro Conad non e’ il tuo', () => {
  const scelti = [{ insegna: 'Conad', negozio: null, url: 'https://www.conad.it/a' }]

  assert.equal(eTuo({ insegna: 'Conad', fonte: 'https://www.conad.it/a' }, scelti), true)
  assert.equal(eTuo({ insegna: 'Conad', fonte: 'https://www.conad.it/b' }, scelti), false)
  // Caricato a mano: e' di chi l'ha caricato, e l'insegna basta.
  assert.equal(eTuo({ insegna: 'Conad', fonte: null }, scelti), true)
  assert.equal(eTuo({ insegna: 'Lidl', fonte: null }, scelti), false)
})
