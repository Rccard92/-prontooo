import assert from 'node:assert/strict'
import { test } from 'node:test'

import { VOCABOLARIO } from '@prontooo/db/alimenti'

import { ammesso, categorie, nonMangia, singoli } from './esclusioni'
import {
  AROMI,
  SI_TOLGONO,
  TOLTI_SPESSO,
  daLasciareFuori,
  elenco,
  leggiDaEvitare,
  riassunto,
} from './gusti'

const no = (daEvitare: string[], esclusioni: string[] = []) => nonMangia({ daEvitare, esclusioni })

test('quello che non ti piace resta fuori, e solo quello', () => {
  assert.equal(ammesso({ nome: 'Melanzane', etichette: [] }, no(['Melanzane'])), false)
  assert.equal(ammesso({ nome: 'Zucchine', etichette: [] }, no(['Melanzane'])), true)
})

test('le categorie continuano a valere accanto ai singoli', () => {
  const esclusioni = no(['Melanzane'], ['pesce'])

  assert.equal(ammesso({ nome: 'Merluzzo', etichette: ['pesce'] }, esclusioni), false)
  // Il pesce e' un allergene: fuori anche quello di cui gli allergeni sono una stima.
  assert.deepEqual(categorie(esclusioni), ['pesce', 'da_controllare'])
  assert.deepEqual(singoli(esclusioni), ['Melanzane'])
})

test('un alimento che si chiama come una categoria non accende la categoria', () => {
  // "Uova" e' un alimento e `uova` un'etichetta: non devono confondersi.
  assert.equal(ammesso({ nome: 'Albume', etichette: ['uova'] }, no(['Uova'])), true)
})

test('il gemello senza lattosio cade quando cadono tutti gli originali', () => {
  assert.ok(singoli(no(['Mozzarella'])).includes('Mozzarella senza lattosio'))
  assert.ok(!singoli(no(['Yogurt greco 0%'])).includes('Yogurt greco senza lattosio'))
})

test('i gruppi pronti parlano solo di cose che esistono', () => {
  const nomi = new Set(SI_TOLGONO.map((v) => v.nome))

  for (const t of TOLTI_SPESSO) {
    for (const n of t.dentro) assert.ok(nomi.has(n), `${t.nome}: ${n} non esiste`)
  }
})

test('un aroma non e anche un alimento del vocabolario', () => {
  for (const nome of Object.keys(AROMI)) {
    assert.ok(!VOCABOLARIO.some((a) => a.nome === nome), nome)
  }
})

test('il modulo: caselle, gruppi, e niente di inventato', () => {
  const dati = new FormData()

  dati.append('evita', 'Zucca')
  dati.append('evita', 'Unicorno')
  dati.set('evita-insieme-olive', 'si')

  assert.deepEqual(leggiDaEvitare(dati), ['Olive nere', 'Olive verdi', 'Zucca'])
})

test('il riassunto usa il nome del gruppo solo quando e intero', () => {
  assert.deepEqual(riassunto(['Olive nere', 'Olive verdi', 'Zucca']), ['Olive', 'Zucca'])
  assert.deepEqual(riassunto(['Olive nere']), ['Olive nere'])
})

test('gli aromi si trovano nelle righe, senza prendere altro', () => {
  const righe = ['1 spicchio d’aglio', 'olive taggiasche', 'aceto di vino bianco', 'erba cipollina']

  assert.deepEqual(
    daLasciareFuori(righe, ['Aglio', 'Olive nere', 'Olive verdi', 'Vino', 'Cipolla', 'Zucca']),
    ['aglio', 'olive'],
  )
  assert.deepEqual(daLasciareFuori(['olio extravergine di oliva'], ['Olive nere']), [])
  assert.deepEqual(daLasciareFuori(['1 bicchiere di vino bianco'], ['Vino']), ['vino'])
})

test('un elenco si legge come si dice', () => {
  assert.equal(elenco(['aglio']), 'aglio')
  assert.equal(elenco(['aglio', 'menta', 'capperi']), 'aglio, menta e capperi')
})
