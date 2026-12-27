import assert from 'node:assert/strict'
import { test } from 'node:test'

import { SOGLIA_CERTA } from './aggancia'
import { type OffertaLetta, daLettura, dataDiVolantino } from './lettura'

const perNome = new Map([['petto di pollo', { id: 7 }]])
const pollo: OffertaLetta = {
  nome: 'Petto di pollo a fette',
  marca: 'Amadori',
  alimento: 'Petto di pollo',
  formato: '500 g',
  quantita: 500,
  unita: 'g',
  prezzo: 4,
  prezzoPieno: 5,
  prezzoAlChilo: 8,
  sicuro: true,
}

test('quando i numeri tornano l’offerta e’ certa', () => {
  const o = daLettura(pollo, perNome)!

  assert.ok(o.confidenza >= SOGLIA_CERTA)
  assert.equal(o.alimentoId, 7)
  assert.equal(o.prezzoUnitario, 8)
  assert.equal(o.prezzoPieno, 5)
})

test('quando non tornano resta da verificare, e non si butta', () => {
  for (const storta of [
    { prezzoAlChilo: 12 },
    { prezzoPieno: 3 },
    { prezzoPieno: 40 },
    { sicuro: false },
  ]) {
    const o = daLettura({ ...pollo, ...storta }, perNome)!

    assert.ok(o.confidenza < SOGLIA_CERTA && o.confidenza > 0, JSON.stringify(storta))
  }
})

test('un nome inventato non si aggancia a niente', () => {
  const o = daLettura({ ...pollo, alimento: 'Pollo volante' }, perNome)!

  assert.equal(o.alimentoId, null)
  assert.equal(o.confidenza, 0)
})

test('un prezzo impossibile si scarta', () => {
  assert.equal(daLettura({ ...pollo, prezzo: 0 }, perNome), null)
  assert.equal(daLettura({ ...pollo, prezzo: 399 }, perNome), null)
})

test('una data lontana e’ letta male', () => {
  assert.equal(dataDiVolantino('2027-01-03', '2026-12-27'), '2027-01-03')
  assert.equal(dataDiVolantino('2025-01-03', '2026-12-27'), null)
  assert.equal(dataDiVolantino('3 gennaio', '2026-12-27'), null)
})
