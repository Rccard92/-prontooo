import assert from 'node:assert/strict'
import { test } from 'node:test'

import { testoScadenze } from './manda'

test('una cosa sola, tre, e tante', () => {
  assert.equal(testoScadenze(['Latte']).titolo, 'Una cosa scade entro domani')
  assert.equal(testoScadenze(['Latte']).testo, 'Latte. Guarda cosa ci cucini.')
  assert.equal(testoScadenze(['A', 'B', 'C', 'D']).testo, 'A, B, C e un’altra. Guarda cosa ci cucini.')
  assert.equal(testoScadenze(['A', 'B', 'C', 'D', 'E']).testo, 'A, B, C e altre 2. Guarda cosa ci cucini.')
  // Lo stesso tag della sera: non puo' mai diventare una seconda notifica.
  assert.equal(testoScadenze(['A']).tag, 'sera')
})
