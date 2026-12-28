import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { Alimento } from '@prontooo/db'

import { dosiRagionevoli } from '../giornata/dosi'
import type { Componente } from '../giornata/modello'
import { limitiPer, vuoleDimagrire } from './limiti'

const alimento = (id: number, nome: string, gruppo: string, kcal: number, quantita: number) =>
  ({ id, nome, gruppo, kcal: String(kcal), quantita: String(quantita) }) as unknown as Alimento
const PASTA = alimento(1, 'Pasta', 'cereale', 350, 80)
const OLIO = alimento(2, 'Olio', 'grasso', 884, 10)
const BURRO = alimento(3, 'Burro', 'grasso', 717, 10)
const ZUCCHINE = alimento(4, 'Zucchine', 'verdura', 15, 200)
const per = new Map([PASTA, OLIO, BURRO, ZUCCHINE].map((a) => [a.id, a]))
const piatto = (voci: [Alimento, number][]): Componente[] =>
  voci.map(([a, quantita]) => ({ ruolo: 'base', alimentoId: a.id, nome: a.nome, quantita, unita: 'g' }))
const grammi = (c: Componente[], nome: string) => c.find((x) => x.nome === nome)!.quantita

test('niente piatti di pasta da due etti, e meno ancora per chi consuma poco', () => {
  const tanta = piatto([[PASTA, 220], [ZUCCHINE, 200]])
  const quanta = (kcal: number, dimagrire: boolean) =>
    grammi(dosiRagionevoli(tanta, per, limitiPer(kcal, dimagrire)), 'Pasta')

  assert.equal(quanta(2200, false), 120)
  assert.ok(quanta(2200, true) <= 95)
  assert.ok(quanta(1600, true) < quanta(2400, true))
  assert.ok(quanta(1600, true) >= 60, 'resta un piatto di pasta')
})

test('per perdere peso i condimenti si contano insieme', () => {
  const c = dosiRagionevoli(piatto([[PASTA, 80], [OLIO, 20], [BURRO, 15]]), per, limitiPer(2000, true))

  assert.ok(grammi(c, 'Olio') + grammi(c, 'Burro') <= 10)
})

test('basta l’obiettivo o l’impostazione', () => {
  assert.equal(vuoleDimagrire({ obiettivo: 'dimagrire', impostazione: 'equilibrata' }), true)
  assert.equal(vuoleDimagrire({ obiettivo: 'mantenere', impostazione: 'dimagrire' }), true)
  assert.equal(vuoleDimagrire({ obiettivo: 'massa', impostazione: 'equilibrata' }), false)
  assert.equal(vuoleDimagrire(null), false)
})

test('la panna nel piatto ha lo stesso tetto dell’olio, contata per i suoi grassi', () => {
  const PANNA = { ...alimento(9, 'Panna fresca', 'latticino', 337, 50), grassi: '35', ruoli: ['grasso'] } as Alimento
  const con = new Map([...per, [9, PANNA]])
  const c = dosiRagionevoli(piatto([[PASTA, 80], [PANNA, 50], [OLIO, 10]]), con, limitiPer(2000, true))

  assert.ok(grammi(c, 'Panna fresca') * 0.35 + grammi(c, 'Olio') <= 13)
})
