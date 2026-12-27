import assert from 'node:assert/strict'
import { test } from 'node:test'

import { daConfermare, dataPlausibile } from './modello'

const vocabolario = [
  { id: 1, nome: 'Petto di pollo', reparto: 'carne' },
  { id: 2, nome: 'Latte intero', reparto: 'latticini' },
]

test('l’aggancio si riempie solo quando e’ certo', () => {
  const [pollo, boh] = daConfermare(
    [
      { nome: 'Petto di pollo', quantita: 500, unita: 'g', prezzo: 5.5 },
      { nome: 'Detersivo piatti', quantita: 1, unita: 'pz', prezzo: 2 },
    ],
    vocabolario,
  )

  assert.equal(pollo?.alimento, 'Petto di pollo')
  assert.equal(pollo?.quantita, 500)
  assert.equal(boh?.alimento, '')
})

test('una quantita’ che non si legge diventa un pezzo, non un peso', () => {
  for (const riga of [
    { nome: 'Latte intero', quantita: null, unita: 'ml', prezzo: null },
    { nome: 'Latte intero', quantita: -3, unita: 'g', prezzo: -1 },
    { nome: 'Latte intero', quantita: 1e9, unita: 'g', prezzo: 1e9 },
  ]) {
    const [r] = daConfermare([riga], vocabolario)

    assert.equal(r?.quantita, 1)
    assert.equal(r?.unita, 'pz')
    assert.equal(r?.prezzo, null)
  }
})

test('una data impossibile o lontana si butta', () => {
  assert.equal(dataPlausibile('2027-01-03', '2026-12-28'), true)
  assert.equal(dataPlausibile('2026-02-30', '2026-01-28'), false)
  assert.equal(dataPlausibile('2077-01-03', '2026-12-28'), false)
  assert.equal(dataPlausibile('2020-01-03', '2026-12-28'), false)
  assert.equal(dataPlausibile(null, '2026-12-28'), false)
})
