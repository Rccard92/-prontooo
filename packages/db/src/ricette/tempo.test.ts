import assert from 'node:assert/strict'
import { test } from 'node:test'

import { minutiVeri } from './tempo'

const r = (passaggi: string[], totali: number | null = null, prep: number | null = null, cottura: number | null = null) =>
  minutiVeri({ minutiTotali: totali, minutiPreparazione: prep, minutiCottura: cottura, passaggi })

test('la marinatura di due ore si conta, anche se il sito scrive venti minuti', () => {
  assert.equal(r(['Lasciate marinare il pollo per 2 ore in frigo.', 'Cuocete per 15 minuti.'], 20), 140)
})

test('un tempo dichiarato che torna resta quello', () => {
  assert.equal(r(['Lessate la pasta per 10 minuti.', 'Saltate 2 minuti.'], 25), 25)
})

test('non si accorcia mai', () => {
  assert.equal(r(['Cuocete 5 minuti.'], 90), 90)
  assert.equal(r([], null, 30, 60), 90)
})

test('senza un tempo dichiarato si legge il procedimento', () => {
  assert.equal(r(['Fate sobbollire il ragu per tre ore.']), 195)
})

test('se non lo dice nessuno non si inventa', () => {
  assert.equal(r(['Tagliate e condite.']), null)
})

test('quanto si conserva non e un passaggio', () => {
  assert.equal(r(['Cuocete 10 minuti.', 'Si conserva in frigo per 2 giorni.'], 20), 20)
})
