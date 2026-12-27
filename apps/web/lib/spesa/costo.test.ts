import assert from 'node:assert/strict'
import { test } from 'node:test'

import { alChiloDa, costoDi, prezzoMigliore } from './costo'

const offerta = { certa: true, prezzoUnitario: 8, unitaPrezzo: '€/kg', insegna: 'MD' }

test('dal prezzo di una confezione al prezzo al chilo', () => {
  assert.equal(alChiloDa(1.2, 500, 'g'), 2.4)
  assert.equal(alChiloDa(3, 6, 'pz'), null)
  assert.equal(alChiloDa(null, 500, 'g'), null)
  assert.equal(alChiloDa(0, 500, 'g'), null)
  assert.equal(alChiloDa(5000, 100, 'g'), null)
})

test('vince il piu’ basso fra offerta certa e quello che paghi', () => {
  assert.equal(prezzoMigliore([offerta], 10)?.da, 'offerta')
  assert.equal(prezzoMigliore([offerta], 6)?.da, 'pagato')
  assert.equal(prezzoMigliore([], undefined), null)
})

test('un’offerta da verificare non fa prezzo', () => {
  assert.equal(prezzoMigliore([{ ...offerta, certa: false }], undefined), null)
})

test('quello che non ha prezzo si conta come mancante, non come zero', () => {
  const costo = costoDi(
    [
      { alimentoId: 1, quantita: 500 },
      { alimentoId: 2, quantita: 200 },
      { alimentoId: null, quantita: 10 },
      { alimentoId: 3, quantita: 0 },
    ],
    new Map([[1, { alChilo: 4, da: 'pagato' as const }]]),
  )

  assert.deepEqual(costo, { euro: 2, coperte: 1, totali: 2 })
})
