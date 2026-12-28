import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { ANCHE, etichetteDalTesto, etichetteRicetta } from './allergeni'
import { ETICHETTE, type Etichetta } from './tipi'
import { VOCABOLARIO } from './vocabolario'

const di = (nome: string) => VOCABOLARIO.find((v) => v.nome === nome)?.etichette ?? []

describe('gli allergeni', () => {
  it('nomina solo alimenti ed etichette che esistono', () => {
    const nomi = new Set(VOCABOLARIO.map((v) => v.nome))

    for (const [etichetta, voci] of Object.entries(ANCHE)) {
      assert.ok(ETICHETTE.includes(etichetta as Etichetta), etichetta)
      assert.deepEqual(voci.filter((n) => !nomi.has(n)), [], etichetta)
    }
  })

  it('un crostaceo e un mollusco sono anche pesce', () => {
    for (const v of VOCABOLARIO) {
      if (v.etichette?.includes('crostacei') || v.etichette?.includes('molluschi')) {
        assert.ok(v.etichette.includes('pesce'), v.nome)
      }
    }
  })

  it('la mozzarella senza lattosio resta latte, per chi e allergico', () => {
    assert.ok(!di('Mozzarella senza lattosio').includes('lattosio'))
    assert.ok(di('Mozzarella senza lattosio').includes('latte'))
    assert.ok(di('Parmigiano Reggiano').includes('latte'))
    assert.ok(!di('Bevanda di soia').includes('latte'))
  })

  it('vegetariano: via carne, pesce, strutto e tortellini, restano uova e formaggi', () => {
    for (const n of ['Petto di pollo', 'Merluzzo', 'Strutto', 'Lardo', 'Tortellini di carne', 'Salsa Worcestershire']) {
      assert.ok(di(n).includes('non_vegetariano'), n)
    }
    for (const n of ['Uova', 'Mozzarella', 'Tofu', 'Miele', 'Pasta di semola']) {
      assert.ok(!di(n).includes('non_vegetariano'), n)
    }
  })

  it('vegano: via anche uova, latte, pesto, maionese e miele', () => {
    for (const n of ['Uova', 'Mozzarella', 'Burro', 'Pesto alla genovese', 'Maionese', 'Miele', "Pasta all'uovo"]) {
      assert.ok(di(n).includes('non_vegano'), n)
    }
    for (const n of ['Tofu', 'Ceci lessati', 'Olio extravergine di oliva', 'Bevanda di avena']) {
      assert.ok(!di(n).includes('non_vegano'), n)
    }
  })
})

describe('le righe che insaporiscono e basta', () => {
  const casi: [string, Etichetta[], Etichetta[]][] = [
    ['1 l di brodo di carne', ['non_vegetariano', 'non_vegano'], ['pesce']],
    ['brodo vegetale q.b.', [], ['non_vegetariano']],
    ['2 acciughe sott’olio', ['pesce', 'non_vegetariano'], ['crostacei']],
    ['una noce di burro', ['latte', 'non_vegano'], ['frutta_guscio']],
    ['noce moscata', [], ['frutta_guscio']],
    ['burro di arachidi', ['arachidi'], ['latte']],
    ['latte di cocco', [], ['latte']],
    ['1 cucchiaio di salsa di soia', ['soia', 'glutine'], []],
    ['farina di riso', [], ['glutine']],
    ['1 cucchiaio di farina', ['glutine'], []],
    ['1 spicchio d’aglio', [], ['non_vegano']],
    ['sale e pepe', [], ['non_vegano', 'latte']],
  ]

  for (const [riga, si, no] of casi) {
    it(riga, () => {
      const e = etichetteDalTesto(riga)

      for (const x of si) assert.ok(e.includes(x), `manca ${x}`)
      for (const x of no) assert.ok(!e.includes(x), `di troppo ${x}`)
    })
  }

  it('si sommano a quelle degli alimenti, senza doppioni', () => {
    assert.deepEqual(etichetteRicetta([['glutine'], ['glutine', 'uova']], ['2 acciughe']), [
      'glutine',
      'non_vegano',
      'non_vegetariano',
      'pesce',
      'uova',
    ])
  })
})
