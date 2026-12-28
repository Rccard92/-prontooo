import assert from 'node:assert/strict'
import { test } from 'node:test'

import { avanzamento } from './a-mano'
import { MASSIMO_VOLANTINO, problemaDei } from './limiti'

const adesso = new Date('2026-12-28T10:00:00Z')
const v = (altro: object) => ({
  blocchi: 8,
  blocchiLetti: 3,
  problema: null,
  caricatoIl: new Date('2026-12-28T09:58:00Z'),
  ...altro,
})

test('a che punto e’ un volantino caricato a mano', () => {
  assert.equal(avanzamento(v({}), adesso), 'leggo')
  assert.equal(avanzamento(v({ blocchiLetti: 8 }), adesso), 'letto')
  assert.equal(avanzamento(v({ problema: 'la chiave' }), adesso), 'fermo')
  // Quelli del worker non hanno blocchi: ci pensa lui.
  assert.equal(avanzamento(v({ blocchi: null, blocchiLetti: null }), adesso), 'letto')
})

test('dopo un quarto d’ora di silenzio la lettura e’ morta', () => {
  assert.equal(avanzamento(v({ caricatoIl: new Date('2026-12-28T09:40:00Z') }), adesso), 'fermo')
})

test('un PDF da trenta mega va bene, uno da settanta no', () => {
  const pdf = (size: number) => [{ size, type: 'application/pdf' }]

  assert.equal(problemaDei(pdf(29.7 * 1024 * 1024)), null)
  assert.match(problemaDei(pdf(MASSIMO_VOLANTINO + 10 * 1024 * 1024))!, /70 MB/)
  assert.match(problemaDei([{ size: 10, type: 'image/heic' }])!, /JPG/)
  assert.match(problemaDei([])!, /Scegli/)
})
