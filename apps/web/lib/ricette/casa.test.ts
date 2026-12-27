import assert from 'node:assert/strict'
import { test } from 'node:test'

import { paroleDi } from './cerca'
import { conservazione, difficolta } from './conserva'
import { trovaIndirizzo } from './importa'
import { righeDi } from './mie'
import { porzioniVere } from './porzioni'

test('il link si trova anche dentro il testo condiviso', () => {
  assert.equal(trovaIndirizzo(undefined, 'Guarda: https://x.it/pasta.htm.'), 'https://x.it/pasta.htm')
  assert.equal(trovaIndirizzo('https://a.it/1', 'https://b.it/2'), 'https://a.it/1')
  assert.equal(trovaIndirizzo('javascript:alert(1)', ''), '')
})

test('una riga per ingrediente, senza trattini ne’ vuoti', () => {
  assert.deepEqual(righeDi('- 200 g di ceci\n\n1. cipolla\n 2 cucchiai di olio '), [
    '200 g di ceci',
    'cipolla',
    '2 cucchiai di olio',
  ])
  // "1.5 kg" e' una quantita', non il primo punto di un elenco.
  assert.deepEqual(righeDi('1.5 kg di patate'), ['1.5 kg di patate'])
})

test('i jolly della ricerca non passano', () => {
  assert.deepEqual(paroleDi('100% Pollo_zucchine a'), ['100', 'pollo', 'zucchine'])
})

test('le porzioni impossibili si ricalcolano', () => {
  assert.equal(porzioniVere(4, 2400), 4)
  assert.equal(porzioniVere(24, 2400), 4)
  assert.equal(porzioniVere(null, 1200), 2)
  assert.equal(porzioniVere(null, 0), 4)
  // Novanta calorie di zucchine sono un contorno, non un errore.
  assert.equal(porzioniVere(4, 360, 'contorno'), 4)
  assert.equal(porzioniVere(4, 360), 1)
})

test('il pesce non aspetta, nemmeno in zuppa; la zuppa di legumi si’', () => {
  assert.equal(conservazione('Zuppa di pesce', ['pesce', 'verdura']).giorni, 1)
  assert.deepEqual(conservazione('Zuppa di lenticchie', ['legume', 'verdura']), {
    giorni: 3,
    congela: true,
    primaEmeglio: true,
  })
  assert.equal(conservazione('Risotto ai funghi', ['cereale']).giorni, 1)
})

test('la difficolta’ cresce con tempo, cose e passaggi', () => {
  assert.equal(difficolta(15, 5, 3), 'facile')
  assert.equal(difficolta(60, 10, 8), 'media')
  assert.equal(difficolta(180, 18, 15), 'impegnativa')
})
