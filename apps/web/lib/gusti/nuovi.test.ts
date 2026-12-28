import assert from 'node:assert/strict'
import { test } from 'node:test'

import { VOCABOLARIO } from '@prontooo/db/alimenti'

import { TOLTI_SPESSO } from '@/lib/nutrizione/gusti'

import { INSOLITI, daChiedere } from './nuovi'

const nessuno = new Set<string>()

test('gli insoliti esistono, e non sono fra quelli gia chiesti nella schermata dei gusti', () => {
  const nomi = new Set(VOCABOLARIO.map((v) => v.nome))
  const chiesti = new Set(TOLTI_SPESSO.flatMap((t) => t.dentro))

  assert.deepEqual(INSOLITI.filter((n) => !nomi.has(n)), [])
  assert.deepEqual(INSOLITI.filter((n) => chiesti.has(n)), [])
  assert.equal(new Set(INSOLITI).size, INSOLITI.length)
})

test('di pasta e pomodoro non si chiede niente', () => {
  assert.deepEqual(daChiedere(['Pasta di semola', 'Pomodori', 'Petto di pollo', null], nessuno, nessuno), [])
})

test('di quello insolito si chiede una volta sola', () => {
  assert.deepEqual(daChiedere(['Patate', 'Topinambur', 'Topinambur'], nessuno, nessuno), ['Topinambur'])
  assert.deepEqual(daChiedere(['Patate', 'Topinambur'], new Set(['Topinambur']), nessuno), [])
})

test('quello mai visto passa davanti', () => {
  assert.deepEqual(daChiedere(['Quinoa', 'Alga wakame'], nessuno, new Set(['Alga wakame'])), [
    'Alga wakame',
    'Quinoa',
  ])
})

test('la roba di dispensa imparata da sola non si chiede', () => {
  const imparati = ['Zucchero di canna', 'Farina di riso', 'Lievito madre', 'Brodo di pesce', 'Tomini']

  assert.deepEqual(daChiedere(imparati, nessuno, new Set(imparati)), ['Tomini'])
})
