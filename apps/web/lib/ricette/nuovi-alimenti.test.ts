import assert from 'node:assert/strict'
import { test } from 'node:test'

import { ammesso, nonMangia } from '../nutrizione/esclusioni'
import { type Descritto, comeAlimento, eAroma } from './nuovi-alimenti'

const wakame: Descritto = {
  posizione: 0, cosa: 'alimento', nome: 'alga wakame', gruppo: 'verdura', contiene: [], carne: false,
  animale: false, kcal: 45, proteine: 3, carboidrati: 9, grassi: 0.6, fibre: 0.5, porzione: 10, grammi: 20,
}

test('un ingrediente nuovo entra segnato come stima, e senza fasce', () => {
  const a = comeAlimento(wakame, '20 g di alga wakame')

  assert.equal(a?.nome, 'Alga wakame')
  assert.equal(a?.stimato, true)
  assert.deepEqual(a?.fasce, [])
  assert.deepEqual(a?.etichette, ['da_controllare'])
})

test('chi ha un allergia non lo mangia finche non e controllato, chi sceglie si', () => {
  const a = comeAlimento(wakame, 'alga wakame')!
  const come = { nome: a.nome, etichette: a.etichette ?? [] }

  assert.equal(ammesso(come, nonMangia({ esclusioni: ['arachidi'], daEvitare: [] })), false)
  assert.equal(ammesso(come, nonMangia({ esclusioni: ['non_vegetariano'], daEvitare: [] })), true)
  assert.equal(ammesso(come, nonMangia({ esclusioni: [], daEvitare: ['Alga wakame'] })), false)
})

test('agli allergeni dichiarati si sommano quelli scritti nella riga', () => {
  const a = comeAlimento(
    { ...wakame, nome: 'Salsa hoisin', gruppo: 'grasso', contiene: ['soia'], kcal: 220, proteine: 3, carboidrati: 44, grassi: 3 },
    '2 cucchiai di salsa hoisin con sesamo',
  )

  for (const e of ['soia', 'glutine', 'sesamo', 'da_controllare']) assert.ok(a?.etichette?.includes(e), e)
})

test('la carne si porta dietro vegetariani e vegani', () => {
  const a = comeAlimento(
    { ...wakame, nome: 'Quaglia', gruppo: 'carne', carne: true, animale: true, kcal: 192, proteine: 20, carboidrati: 0, grassi: 12 },
    '4 quaglie',
  )

  assert.ok(a?.etichette?.includes('non_vegetariano'))
  assert.ok(a?.etichette?.includes('non_vegano'))
})

test('quello che non torna si butta', () => {
  assert.equal(comeAlimento({ ...wakame, kcal: 600 }, 'x'), null)
  assert.equal(comeAlimento({ ...wakame, proteine: -1 }, 'x'), null)
  assert.equal(comeAlimento({ ...wakame, gruppo: 'alghe' }, 'x'), null)
  assert.equal(comeAlimento({ ...wakame, nome: '20 g di alga' }, 'x'), null)
  assert.equal(comeAlimento({ ...wakame, cosa: 'non_si_capisce' }, 'x'), null)
})

test('la birra non occupa il posto del latticino', () => {
  const a = comeAlimento(
    { ...wakame, nome: 'Birra', gruppo: 'bevanda', kcal: 42, proteine: 0.3, carboidrati: 10, grassi: 0, fibre: 0 },
    '1 birra',
  )

  assert.deepEqual(a?.ruoli, [])
})

test('le erbe non diventano verdura', () => {
  for (const n of ['Prezzemolo', 'erba cipollina']) assert.ok(eAroma(n), n)
  for (const n of ['Mizuna rossa', 'Finocchi']) assert.ok(!eAroma(n), n)
})
