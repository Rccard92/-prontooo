import assert from 'node:assert/strict'
import { test } from 'node:test'

import { type RicettaCernita, ePreparazione, firmaDelPiatto, titoliVicini } from './cernita'
import { NON_SONO_PIATTI, PASTA_FATTA_IN_CASA, STESSO_PIATTO } from './letti-a-mano'
import { NOSTRE, PREFISSO_NOSTRE } from './nostre'

const ricetta = (titolo: string, voci: [string, string, number][], ruolo = 'primo'): RicettaCernita => ({
  titolo,
  ruolo,
  porzioni: 1,
  voci: voci.map(([nome, gruppo, grammi]) => ({ nome, gruppo, grammi })),
})

const gamberi: [string, string, number][] = [
  ['Gamberetti', 'pesce', 100],
  ['Zucchine', 'verdura', 150],
  ['Olio extravergine di oliva', 'grasso', 10],
]

test('zucchine e gamberetti: cambia il formato, non il piatto', () => {
  const linguine = ricetta('Linguine zucchine e gamberetti', [['Pasta di semola', 'cereale', 80], ...gamberi])
  const riso = ricetta('Risotto con gamberetti e zucchine', [['Riso Carnaroli', 'cereale', 80], ...gamberi])

  assert.ok(firmaDelPiatto(linguine))
  assert.equal(firmaDelPiatto(linguine), firmaDelPiatto(riso))
  assert.ok(titoliVicini(linguine.titolo, riso.titolo))
})

test('stessi ingredienti e altra forma sono piatti diversi', () => {
  const pasta = ricetta('Pasta con zucca e salsiccia', [['Zucca', 'verdura', 150], ['Salsiccia', 'carne', 60]])
  const zuppa = ricetta('Vellutata di zucca con salsiccia', [['Zucca', 'verdura', 150], ['Salsiccia', 'carne', 60]])

  assert.notEqual(firmaDelPiatto(pasta), firmaDelPiatto(zuppa))
})

test('una pasta con una cosa sola non si aggancia: somiglierebbe a mezzo catalogo', () => {
  assert.equal(firmaDelPiatto(ricetta('Pasta con le zucchine', [['Zucchine', 'verdura', 150]])), null)
})

test('la pasta fatta in casa e le basi non sono un piatto', () => {
  assert.ok(ePreparazione(ricetta('Come fare le tagliatelle', [['Farina 00', 'cereale', 100]])))
  assert.ok(ePreparazione(ricetta('Tagliatelle ai porcini', [['Farina 00', 'cereale', 100], ['Uova', 'uova', 60]])))
  assert.ok(ePreparazione(ricetta('Ravioli di zucca', [['Zucca', 'verdura', 100], ['Farina 00', 'cereale', 100]])))
  assert.ok(ePreparazione(ricetta('Ragù di carne', [['Macinato di manzo', 'carne', 100]])))
})

test('chi la pasta la compra ha un piatto', () => {
  assert.ok(!ePreparazione(ricetta('Tagliatelle ai porcini', [["Pasta all'uovo", 'cereale', 90]])))
  assert.ok(!ePreparazione(ricetta('Ravioli burro e salvia', [['Ravioli', 'cereale', 150]])))
  assert.ok(!ePreparazione(ricetta('Crespelle ricotta e spinaci', [['Farina 00', 'cereale', 60]])))
  assert.ok(!ePreparazione(ricetta('Scaloppine al limone', [['Farina 00', 'cereale', 30]], 'secondo')))
})

test('nelle scelte a mano ogni ricetta sta in un posto solo', () => {
  const tutte = [...STESSO_PIATTO.flat(), ...NON_SONO_PIATTI, ...PASTA_FATTA_IN_CASA]
  const viste = new Set<string>()

  assert.deepEqual(tutte.filter((u) => viste.has(u) || !viste.add(u)), [])
  assert.ok(STESSO_PIATTO.every((g) => g.length > 1))
})

test('le nostre citate esistono ancora', () => {
  const nostre = new Set(NOSTRE.map((n) => PREFISSO_NOSTRE + n.id))
  const citate = [...STESSO_PIATTO.flat(), ...NON_SONO_PIATTI, ...PASTA_FATTA_IN_CASA].filter((u) =>
    u.startsWith(PREFISSO_NOSTRE),
  )

  assert.ok(citate.length > 0)
  assert.deepEqual(citate.filter((u) => !nostre.has(u)), [])
})
