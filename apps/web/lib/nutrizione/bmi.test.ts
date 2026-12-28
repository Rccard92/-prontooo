import assert from 'node:assert/strict'
import { test } from 'node:test'

import { bmi, eSottopeso, fasciaDi, leggiBmi } from './bmi'
import { type DatiCorpo, fabbisognoDi } from './fabbisogno'
import { vuoleDimagrire } from './limiti'

const di = (pesoKg: number, altezza = 175, eta = 34) => leggiBmi({ pesoKg, altezza, eta })

test('il conto e le fasce, sui bordi', () => {
  assert.equal(bmi(90, 175), 29.4)
  assert.deepEqual([18.4, 18.5, 24.9, 25, 29.9, 30].map(fasciaDi), [
    'sottopeso',
    'norma',
    'norma',
    'sovrappeso',
    'sovrappeso',
    'obesita',
  ])
})

test('arrivati al peso indicato si e’ davvero nella norma, a ogni altezza', () => {
  for (let altezza = 120; altezza <= 230; altezza++) {
    const { norma } = di(300, altezza)!
    const tappa = di(300, altezza)!.tappa!

    assert.equal(di(norma.a, altezza)!.fascia, 'norma', `${altezza}`)
    assert.equal(di(norma.da, altezza)!.fascia, 'norma', `${altezza}`)
    assert.equal(di(tappa.kg, altezza)!.fascia, 'sovrappeso', `${altezza}`)
  }
})

test('quanto manca non e’ mai zero fuori dalla norma', () => {
  for (let kg = 40; kg <= 150; kg += 0.1) {
    const l = di(kg)!

    assert.equal(l.manca > 0, l.fascia !== 'norma', `${kg}`)
  }
})

test('sotto i 18 anni, o senza dati, non si dice niente', () => {
  assert.equal(di(90, 175, 17), null)
  assert.equal(leggiBmi({ pesoKg: null, altezza: 175, eta: 30 }), null)
  assert.equal(leggiBmi(null), null)
  assert.equal(eSottopeso({ pesoKg: 45, altezza: 175, eta: 16 }), false)
})

test('chi e’ gia’ sottopeso non viene messo a dieta', () => {
  const corpo: DatiCorpo = {
    sesso: 'donna',
    eta: 30,
    altezza: 170,
    pesoKg: 50,
    attivita: 'moderato',
    obiettivo: 'dimagrire',
  }

  assert.deepEqual(fabbisognoDi(corpo), fabbisognoDi({ ...corpo, obiettivo: 'mantenere' }))
  assert.equal(vuoleDimagrire({ obiettivo: 'dimagrire', impostazione: 'dimagrire', eta: 30, altezza: 170, pesoKg: '50.00' }), false)
  assert.equal(vuoleDimagrire({ obiettivo: 'dimagrire', impostazione: 'equilibrata', eta: 30, altezza: 170, pesoKg: '70.00' }), true)
})
