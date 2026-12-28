import assert from 'node:assert/strict'
import { test } from 'node:test'

import { bersagliPerFascia, fabbisognoDi } from './fabbisogno'
import { corpoDi, metaDi, regimeDi } from './regime'

const p = (x: object) =>
  ({ obiettivo: 'mantenere', impostazione: 'equilibrata', esclusioni: [], ...x }) as never

test('ogni risposta porta alla sua meta', () => {
  assert.equal(metaDi(p({ obiettivo: 'dimagrire' })), 'dimagrire')
  assert.equal(metaDi(p({ impostazione: 'proteica' })), 'palestra')
  assert.equal(metaDi(p({ obiettivo: 'massa' })), 'massa')
  assert.equal(metaDi(p({})), 'equilibrata')
})

test('chi non mangia una famiglia non la ritrova fra le frequenze', () => {
  const vegana = regimeDi(p({ esclusioni: ['non_vegano'] }))

  assert.equal(vegana.dieta, 'vegana')
  assert.deepEqual(Object.keys(vegana.frequenze).sort(), ['legumi', 'soia'])
  assert.equal(regimeDi(p({ esclusioni: ['pesce'] })).frequenze.pesce_bianco, undefined)
})

test('tolta una famiglia, la settimana resta componibile', () => {
  for (const esclusioni of [[], ['pesce'], ['non_vegetariano'], ['non_vegano'], ['latte', 'uova'], ['soia']]) {
    const posti = Object.values(regimeDi(p({ esclusioni })).frequenze).reduce((t, f) => t + f.max, 0)

    assert.ok(posti >= 14, `${esclusioni.join(', ')}: ${posti} posti per quattordici pasti`)
  }
})

test('le proteine si contano sul peso giusto, non su quello di troppo', () => {
  const corpo = (pesoKg: string, obiettivo: string) =>
    fabbisognoDi(corpoDi(p({ sesso: 'uomo', eta: 34, altezza: 178, pesoKg, attivita: 'sedentario', obiettivo })) as never)

  // Novanta chili per uno e settantotto: sui chili veri sarebbero 162 grammi.
  assert.ok(corpo('90', 'dimagrire').proteine >= 110 && corpo('90', 'dimagrire').proteine <= 125)
  assert.equal(corpo('120', 'dimagrire').proteine, corpo('90', 'dimagrire').proteine)
})

test('i pasti si dividono la giornata senza perderne un pezzo', () => {
  const b = bersagliPerFascia({ giornaliero: 2000, proteine: 120 }, ['colazione', 'pranzo', 'cena'], false)
  const somma = [...b.values()].reduce((t, x) => ({ k: t.k + x.kcal, p: t.p + x.proteine }), { k: 0, p: 0 })

  assert.ok(Math.abs(somma.k - 2000) < 5 && Math.abs(somma.p - 120) < 3)
})
