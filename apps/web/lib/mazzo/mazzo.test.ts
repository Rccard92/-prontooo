import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { VOCABOLARIO } from '@prontooo/db/alimenti'

import { COMBINAZIONI, combinazioneDa } from './combinazioni'
import { propostaPerRicetta, pulisci } from './etichette'

describe('combinazioni', () => {
  const nomi = new Set(VOCABOLARIO.map((v) => v.nome))

  it('ogni alimento esiste nel vocabolario con lo stesso nome', () => {
    const mancanti = COMBINAZIONI.flatMap((c) =>
      c.alimenti.filter((a) => !nomi.has(a.nome)).map((a) => `${c.id}: ${a.nome}`),
    )

    assert.deepEqual(mancanti, [])
  })

  it('gli id non si ripetono', () => {
    const id = COMBINAZIONI.map((c) => c.id)

    assert.equal(new Set(id).size, id.length)
  })

  it('ci sono abbastanza colazioni e merende da ruotare', () => {
    const colazioni = COMBINAZIONI.filter((c) => c.fasce.includes('colazione'))
    const merende = COMBINAZIONI.filter(
      (c) => c.fasce.includes('spuntino') || c.fasce.includes('merenda'),
    )

    assert.ok(colazioni.length >= 15, `colazioni: ${colazioni.length}`)
    assert.ok(merende.length >= 15, `merende: ${merende.length}`)
  })

  it('ogni combinazione ha almeno un alimento e quantita positive', () => {
    for (const c of COMBINAZIONI) {
      assert.ok(c.alimenti.length > 0, c.id)
      for (const a of c.alimenti) assert.ok(a.quantita > 0, `${c.id}: ${a.nome}`)
    }
  })

  it('si ritrova dalla chiave del mazzo', () => {
    assert.equal(combinazioneDa('combo-latte-cereali')?.titolo, 'Latte e cereali')
    assert.equal(combinazioneDa('combo-non-esiste'), null)
    assert.equal(combinazioneDa('catalogo-12'), null)
  })
})

describe('proposta per una ricetta del catalogo', () => {
  it('un primo non si propone a cena', () => {
    assert.deepEqual(propostaPerRicetta('primo', ['cereale']).fasce, ['pranzo'])
  })

  it('un piatto unico con pasta o riso resta a pranzo', () => {
    assert.deepEqual(propostaPerRicetta('piatto_unico', ['cereale', 'carne']).fasce, ['pranzo'])
  })

  it("un piatto unico senza cereali puo' andare anche a cena", () => {
    assert.deepEqual(propostaPerRicetta('piatto_unico', ['legume', 'verdura']).fasce, [
      'pranzo',
      'cena',
    ])
  })

  it('un secondo va a pranzo e a cena', () => {
    const p = propostaPerRicetta('secondo', ['pesce'])

    assert.deepEqual(p.fasce, ['pranzo', 'cena'])
    assert.equal(p.portata, 'secondo')
  })

  it('un dolce non si propone in nessun pasto', () => {
    assert.deepEqual(propostaPerRicetta('dolce', []).fasce, [])
  })
})

describe('pulizia di quello che arriva dal telefono', () => {
  it('il mazzo dei piatti non accetta la colazione', () => {
    const p = pulisci('piatti', { fasce: ['colazione', 'cena'], portata: 'secondo', lavoro: true })

    assert.deepEqual(p, { fasce: ['cena'], portata: 'secondo', lavoro: true })
  })

  it("il mazzo leggero non accetta pranzo, portate ne' lavoro", () => {
    const p = pulisci('leggeri', { fasce: ['pranzo', 'merenda'], portata: 'primo', lavoro: true })

    assert.deepEqual(p, { fasce: ['merenda'], portata: null, lavoro: false })
  })

  it('una portata inventata non passa', () => {
    const p = pulisci('piatti', {
      fasce: ['pranzo'],
      portata: 'antipastone' as never,
      lavoro: false,
    })

    assert.equal(p.portata, null)
  })
})
