import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { VOCABOLARIO } from '@prontooo/db/alimenti'

import { COMBINAZIONI, combinazioneDa } from './combinazioni'
import { propostaPerRicetta, pulisci } from './etichette'
import { propostaStagioni, stagioneDel, vaBeneNel } from './stagioni'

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

  it('il pangrattato su una teglia non la toglie dalla cena', () => {
    assert.deepEqual(propostaPerRicetta('piatto_unico', ['cereale', 'pesce'], false).fasce, ['pranzo', 'cena'])
  })

  it('un secondo si propone a cena', () => {
    const p = propostaPerRicetta('secondo', ['pesce'])

    assert.deepEqual(p.fasce, ['cena'])
    assert.equal(p.portata, 'secondo')
  })

  it('un dolce non si propone in nessun pasto', () => {
    assert.deepEqual(propostaPerRicetta('dolce', []).fasce, [])
  })
})

describe('pulizia di quello che arriva dal telefono', () => {
  it('il mazzo dei piatti non accetta la colazione', () => {
    const p = pulisci('piatti', {
      fasce: ['colazione', 'cena'],
      portata: 'secondo',
      lavoro: true,
      stagioni: ['inverno'],
    })

    assert.deepEqual(p, { fasce: ['cena'], portata: 'secondo', lavoro: true, stagioni: ['inverno'] })
  })

  it("il mazzo leggero non accetta pranzo, portate ne' lavoro", () => {
    const p = pulisci('leggeri', {
      fasce: ['pranzo', 'merenda'],
      portata: 'primo',
      lavoro: true,
      stagioni: ['estate'],
    })

    assert.deepEqual(p, { fasce: ['merenda'], portata: null, lavoro: false, stagioni: ['estate'] })
  })

  it('una portata inventata non passa', () => {
    const p = pulisci('piatti', {
      fasce: ['pranzo'],
      portata: 'antipastone' as never,
      lavoro: false,
      stagioni: [],
    })

    assert.equal(p.portata, null)
  })
})

describe('stagioni', () => {
  it('la granita si propone solo d\'estate', () => {
    assert.deepEqual(propostaStagioni('Granita e brioche col tuppo', ['Granita siciliana']), [
      'estate',
    ])
  })

  it('una zuppa e\' un piatto d\'autunno e d\'inverno', () => {
    assert.deepEqual(propostaStagioni('Zuppa di lenticchie', ['Lenticchie secche']), [
      'autunno',
      'inverno',
    ])
  })

  it('senza ingredienti di stagione e senza indizi, tutto l\'anno', () => {
    assert.deepEqual(propostaStagioni('Pasta e ceci', ['Pasta di semola', 'Ceci lessati']), [
      'primavera',
      'estate',
      'autunno',
      'inverno',
    ])
  })

  it('gli ingredienti stringono: le zucchine, da maggio a settembre, sono d\'estate', () => {
    assert.deepEqual(propostaStagioni('Pasta con le zucchine', ['Zucchine']), ['estate'])
  })

  it('i kiwi stanno fra l\'inverno e la primavera', () => {
    assert.deepEqual(propostaStagioni('Skyr con kiwi', ['Skyr', 'Kiwi']), ['primavera', 'inverno'])
  })

  it('un\'insalata di riso coi pomodori e\' d\'estate, non anche di primavera', () => {
    assert.deepEqual(propostaStagioni('Insalata di riso', ['Riso basmati', 'Pomodorini']), ['estate'])
  })

  it('una carbonara non dipende dalla stagione', () => {
    assert.equal(propostaStagioni('Spaghetti alla carbonara', ['Pasta di semola', 'Uova']).length, 4)
  })

  it('ogni combinazione ha almeno una stagione proposta', () => {
    for (const c of COMBINAZIONI) {
      const st = propostaStagioni(
        c.titolo,
        c.alimenti.map((a) => a.nome),
      )

      assert.ok(st.length > 0, c.id)
    }
  })

  it('dicembre e\' inverno, e la granita a dicembre non va', () => {
    assert.equal(stagioneDel(12), 'inverno')
    assert.equal(vaBeneNel(['estate'], 12), false)
    assert.equal(vaBeneNel(['estate'], 7), true)
  })

  it('una scelta senza stagioni vale tutto l\'anno', () => {
    assert.equal(vaBeneNel([], 12), true)
  })
})
