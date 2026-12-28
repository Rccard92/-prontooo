import assert from 'node:assert/strict'
import { test } from 'node:test'

import { adattamenti, leggiStrumenti, restaFritto, senzaFriggere, siPuoFare } from './strumenti'

test('chi non l’ha detto vede tutto', () => {
  assert.equal(siPuoFare(['forno'], null), true)
  assert.equal(siPuoFare(null, []), true)
  assert.deepEqual(adattamenti(['forno', 'fritto'], null), [])
})

test('senza forno niente arrosto, ma la friggitrice ad aria lo sostituisce', () => {
  assert.equal(siPuoFare(['forno'], []), false)
  assert.equal(siPuoFare(['forno'], ['friggitrice_aria']), true)
  assert.equal(siPuoFare(['frullatore'], ['robot']), true)
  // Una padella calda fa da piastra: non si toglie niente.
  assert.equal(siPuoFare(['griglia', 'vapore', 'pressione'], []), true)
})

test('il fritto in friggitrice ad aria, tranne la pastella', () => {
  assert.equal(senzaFriggere(['fritto'], ['friggitrice_aria']), true)
  assert.equal(restaFritto(['fritto', 'pastella'], ['friggitrice_aria']), true)
  assert.equal(restaFritto(['fritto'], ['forno']), true)
  assert.equal(restaFritto(['forno'], []), false)
  assert.match(adattamenti(['fritto'], ['friggitrice_aria'])[0]!.titolo, /friggitrice ad aria/)
})

test('dal modulo entrano solo strumenti veri', () => {
  const dati: Record<string, string> = { 'strumento-forno': 'si', 'strumento-lanciafiamme': 'si' }

  assert.deepEqual(leggiStrumenti((c) => dati[c]), ['forno'])
})
