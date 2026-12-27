import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { OffertaPerAlimento } from '../offerte/archivio'

import { dividi, risparmioVoce } from './negozi'

let id = 1

function offerta(insegna: string, alChilo: number, altro: Partial<OffertaPerAlimento> = {}) {
  return {
    id: id++,
    insegna,
    puntoVendita: null,
    prezzo: alChilo / 2,
    prezzoPieno: null,
    prezzoUnitario: alChilo,
    certa: true,
    ...altro,
  } as OffertaPerAlimento
}

const voce = (alimentoId: number, offerte: OffertaPerAlimento[], daComprare = 1000) => ({
  alimentoId,
  daComprare,
  unita: 'g',
  offerte,
})

test('senza offerte non c’e’ nessuna fermata', () => {
  const d = dividi([voce(1, []), voce(2, [])], new Map())

  assert.deepEqual(d.fermate, [])
  assert.deepEqual(d.resto, [1, 2])
})

test('un’offerta da verificare non manda da nessuna parte', () => {
  assert.deepEqual(dividi([voce(1, [offerta('Lidl', 2, { certa: false })])], new Map()).fermate, [])
})

test('la seconda fermata deve rendere', () => {
  const quasi = dividi(
    [voce(1, [offerta('Lidl', 5), offerta('MD', 4)]), voce(2, [offerta('Lidl', 3)])],
    new Map(),
  )

  assert.deepEqual(
    quasi.fermate.map((f) => f.insegna),
    ['Lidl'],
  )
  assert.deepEqual(quasi.altre, [{ nome: 'MD', quante: 1 }])

  const vale = dividi(
    [voce(1, [offerta('Lidl', 10), offerta('MD', 5)]), voce(2, [offerta('Lidl', 3)])],
    new Map(),
  )

  assert.deepEqual(
    vale.fermate.map((f) => [f.insegna, [...f.prendi.keys()]]),
    [
      ['Lidl', [2]],
      ['MD', [1]],
    ],
  )
})

test('ogni cosa sta in un posto solo', () => {
  const voci = [1, 2, 3, 4, 5, 6].map((n) =>
    voce(n, n < 3 ? [offerta('Lidl', 3)] : n < 6 ? [offerta('MD', 9), offerta('Lidl', 3)] : []),
  )
  const d = dividi(voci, new Map())
  const tutte = [...d.fermate.flatMap((f) => [...f.prendi.keys()]), ...d.resto]

  assert.equal(new Set(tutte).size, tutte.length)
  assert.equal(tutte.length, voci.length)
})

test('il risparmio si dice solo quando si sa', () => {
  const v = { daComprare: 500, unita: 'g' }

  assert.equal(risparmioVoce(offerta('Lidl', 8), v, 10), 1)
  assert.equal(risparmioVoce(offerta('Lidl', 8), v, 6), 0)
  assert.equal(risparmioVoce(offerta('Lidl', 8), v, undefined), null)
  assert.equal(risparmioVoce(offerta('Lidl', 8, { prezzoPieno: 6 }), v, undefined), 2)
})
