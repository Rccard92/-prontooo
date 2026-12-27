import assert from 'node:assert/strict'
import { test } from 'node:test'

import { nuovoCodice, pulisciCodice } from './archivio'

test('il codice e’ di otto lettere che non si confondono a voce', () => {
  for (let i = 0; i < 200; i += 1) assert.match(nuovoCodice(), /^[A-HJKMNP-Z2-9]{8}$/)
})

test('si accetta come lo scrive chi lo copia', () => {
  assert.equal(pulisciCodice(' abcd-2345 '), 'ABCD2345')
})
