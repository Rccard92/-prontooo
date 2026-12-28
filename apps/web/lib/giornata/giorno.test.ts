import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { Alimento } from '@prontooo/db'
import { NUTRIENTI, VOCABOLARIO, etichetteRicetta, mesiDi } from '@prontooo/db/alimenti'
import { amidoDi, grassiPesanti, verduraIn } from '@prontooo/db/carta'
import { NOSTRE } from '@prontooo/db/nostre'

import { COMBINAZIONI } from '../mazzo/combinazioni'
import { propostaPerRicetta } from '../mazzo/etichette'
import { propostaStagioni } from '../mazzo/stagioni'
import { nonMangia } from '../nutrizione/esclusioni'
import { bersagliPerFascia, fabbisognoDi } from '../nutrizione/fabbisogno'
import { limitiPer, vuoleDimagrire } from '../nutrizione/limiti'
import { corpoDi, regimeDi } from '../nutrizione/regime'

import { bilancioDi } from './bilancio'
import { miglioreGiornata } from './giorno'
import { type Contesto, type Piatto, type Uso, eLeggera } from './piatti-scelti'
import {
  bersagliConPizza,
  bersagliDomenica,
  eLaPizza,
  leggiAbitudini,
  pranzoDellaDomenica,
  scegliPizza,
  serataPizza,
  serviPizza,
} from './abitudini'
import { famiglieServite, nutrientiComponenti, pezziAccanto, vociDi } from './servi'
import { sposta } from './settimana'

/**
 * Settimane intere, per persone diverse, con le sole ricette scritte da noi.
 *
 * E' la prova che conta: non se una funzione torna un numero, ma se chi ha
 * scelto "vegana" e "perdere peso" mangia bene per due settimane.
 */
const vocabolario = new Map(
  VOCABOLARIO.map((v, i) => [
    v.nome,
    {
      id: i + 1,
      ...v,
      ...NUTRIENTI.get(v.nome),
      quantita: String(v.quantita),
      unita: v.unita ?? 'g',
      etichette: v.etichette ?? [],
      mesiStagione: mesiDi(v.nome),
    } as unknown as Alimento,
  ]),
)
const perId = new Map([...vocabolario.values()].map((a) => [a.id, a]))
const FASCE = ['colazione', 'spuntino', 'pranzo', 'merenda', 'cena']

const PIATTI: Piatto[] = [
  ...COMBINAZIONI.map((c): Piatto => ({
    chiave: `combo-${c.id}`,
    titolo: c.titolo,
    minuti: c.minuti,
    weekend: c.weekend === true,
    tuo: false,
    etichette: {
      fasce: [...c.fasce],
      portata: null,
      lavoro: false,
      stagioni: propostaStagioni(c.titolo, c.alimenti.map((a) => a.nome)),
    },
    ingredienti: c.alimenti.map((a) => ({ alimento: vocabolario.get(a.nome)!, grammi: a.quantita })),
  })),
  ...NOSTRE.filter((r) => r.ruolo !== 'pizza').map((r, i): Piatto => {
    const ingredienti = r.ingredienti.map((x) => ({ alimento: vocabolario.get(x.nome)!, grammi: x.grammi }))

    return {
      chiave: `catalogo-${i + 1}`,
      titolo: r.titolo,
      minuti: r.minuti,
      weekend: false,
      tuo: false,
      porta: etichetteRicetta(ingredienti.map((x) => x.alimento.etichette), r.libere),
      etichette: {
        ...propostaPerRicetta(r.ruolo, ingredienti.map((x) => x.alimento.gruppo)),
        stagioni: propostaStagioni(r.titolo, ingredienti.map((x) => x.alimento.nome)),
      },
      ingredienti,
    }
  }),
]

const BASE = {
  sesso: 'uomo',
  eta: 34,
  altezza: 178,
  pesoKg: '90',
  attivita: 'sedentario',
  obiettivo: 'dimagrire',
  impostazione: 'equilibrata',
  esclusioni: [] as string[],
  daEvitare: [] as string[],
}

const PROFILI = {
  dimagrire: BASE,
  palestra: { ...BASE, pesoKg: '78', attivita: 'moderato', obiettivo: 'mantenere', impostazione: 'proteica' },
  massa: { ...BASE, eta: 25, pesoKg: '72', attivita: 'attivo', obiettivo: 'massa' },
  vegetariana: { ...BASE, sesso: 'donna', altezza: 165, pesoKg: '60', obiettivo: 'mantenere', esclusioni: ['non_vegetariano'] },
  vegana: { ...BASE, sesso: 'donna', altezza: 165, pesoKg: '75', attivita: 'leggero', esclusioni: ['non_vegano'] },
  'senza glutine': { ...BASE, pesoKg: '75', attivita: 'leggero', obiettivo: 'mantenere', esclusioni: ['glutine'] },
}

/** Le pizze stanno fuori dal mucchio, nell'ordine in cui si provano. */
const PIZZE: Piatto[] = NOSTRE.filter((r) => r.ruolo === 'pizza').map((r, i) => ({
  chiave: `catalogo-${900 + i}`,
  titolo: r.titolo,
  minuti: r.minuti,
  weekend: false,
  tuo: false,
  etichette: { ...propostaPerRicetta(r.ruolo, []), stagioni: ['primavera', 'estate', 'autunno', 'inverno'] },
  ingredienti: r.ingredienti.map((x) => ({ alimento: vocabolario.get(x.nome)!, grammi: x.grammi })),
}))

for (const [nome, profilo] of Object.entries(PROFILI)) {
  test(`due settimane che tornano: ${nome}`, () => {
    const p = profilo as never
    const f = fabbisognoDi(corpoDi(p) as never)
    const regime = regimeDi(p)
    const dimagrire = vuoleDimagrire(p)
    const usi: Uso[] = []
    let seme = 11
    const caso = () => {
      seme = (seme * 1103515245 + 12345) & 0x7fffffff

      return seme / 0x7fffffff
    }
    const giorni = []

    for (let d = 0; d < 14; d += 1) {
      const data = sposta('2027-01-04', d)
      const pasti = miglioreGiornata(
        {
          piatti: PIATTI,
          vocabolario,
          perId,
          contesto: {
            data,
            esclusioni: nonMangia(p),
            riduci: [],
            usi,
            inCasa: new Map(),
            pesi: new Map(),
            settimaneSenzaRipetere: 3,
            minuti: { pranzo: 40, cena: 45 },
            strumenti: ['forno'],
            dimagrire,
            limiti: limitiPer(f.giornaliero, dimagrire),
            regime,
          },
        },
        { fasce: FASCE, bersagli: bersagliPerFascia(f, FASCE, regime.cenaLeggera) },
        caso,
      )
      const n = nutrientiComponenti(pasti.flatMap((x) => x.componenti), perId)

      assert.equal(pasti.length, 5, `${data}: mancano dei pasti`)
      assert.ok(Math.abs(n.kcal - f.giornaliero) < f.giornaliero * 0.1, `${data}: ${n.kcal} kcal su ${f.giornaliero}`)
      assert.ok(n.proteine > f.proteine * 0.75, `${data}: ${n.proteine} g di proteine su ${f.proteine}`)

      for (const x of pasti) {
        const voci = vociDi(x.componenti, perId)

        for (const v of voci) {
          const vietata = v.alimento.etichette.find((e) => profilo.esclusioni.includes(e))

          assert.equal(vietata, undefined, `${data}: ${v.alimento.nome} non si puo' mangiare`)
        }
        if (dimagrire) assert.ok(grassiPesanti(voci) <= 12, `${data} ${x.fascia}: troppa roba grassa`)

        usi.push({
          data,
          chiave: x.ricetta,
          alimenti: eLeggera(x.fascia) ? [] : voci.map((v) => v.alimento.id),
          famiglie: famiglieServite(x.componenti, perId).filter((q) => !eLeggera(x.fascia) || q === 'salumi'),
        })
        if (eLeggera(x.fascia)) continue

        assert.ok(pezziAccanto(x.componenti) <= 2, `${data} ${x.fascia}: piu' di due cose accanto`)
        // Una proteina accanto ci va solo dove il piatto non ne ha: la pasta al sugo.
        const sola = famiglieServite(x.componenti.filter((c) => !c.da), perId).length === 0

        assert.ok(sola || !x.componenti.some((c) => c.da === 'proteina'), `${data} ${x.fascia}: una proteina appoggiata`)

        const famiglie = famiglieServite(x.componenti, perId)

        assert.ok(
          !(famiglie.includes('legumi') && famiglie.some((q) => ['pollame', 'carne_rossa'].includes(q))),
          `${data} ${x.fascia}: carne e legumi insieme`,
        )
        assert.ok(verduraIn(voci) >= 100, `${data} ${x.fascia}: senza verdura`)
        if (x.fascia === 'cena') {
          assert.ok(
            !voci.some((v) => amidoDi(v.alimento) === 'pasta' && v.grammi > 30),
            `${data}: pasta a cena`,
          )
        }
      }
      giorni.push({
        data,
        servono: f.proteine,
        pasti: pasti.map((x) => ({ fascia: x.fascia, stato: 'previsto', previsti: x.componenti })),
      })
    }

    // Una volta in piu' capita, due no: e niente resta fuori per due settimane.
    for (const settimana of [giorni.slice(0, 7), giorni.slice(7)]) {
      for (const v of bilancioDi(settimana, regime, perId).famiglie) {
        assert.ok(v.volte <= v.max + 1, `${v.famiglia}: ${v.volte} volte, al massimo ${v.max}`)
      }
    }
    for (const v of bilancioDi(giorni, regime, perId).famiglie) {
      assert.ok(v.min === 0 || v.volte > 0, `${v.famiglia}: mai in due settimane`)
    }
  })
}

/** Il contesto di un giorno qualunque, per un profilo. */
function giornoDi(profilo: typeof BASE, data: string, usi: Uso[]) {
  const p = profilo as never
  const f = fabbisognoDi(corpoDi(p) as never)
  const dimagrire = vuoleDimagrire(p)

  return {
    f,
    contesto: {
      data,
      esclusioni: nonMangia(p),
      riduci: [],
      usi,
      inCasa: new Map(),
      pesi: new Map(),
      settimaneSenzaRipetere: 3,
      minuti: { pranzo: 40, cena: 45 },
      strumenti: ['forno'],
      dimagrire,
      limiti: limitiPer(f.giornaliero, dimagrire),
      regime: regimeDi(p),
    } as Contesto,
  }
}

const SABATO = '2027-01-09'
const DOMENICA = '2027-01-10'

test('la sera della pizza è quella, e solo se l’hai chiesta', () => {
  assert.ok(serataPizza({ pizza: 5 }, SABATO))
  assert.ok(!serataPizza({ pizza: 5 }, DOMENICA))
  assert.ok(!serataPizza({}, SABATO))
  assert.ok(!serataPizza(null, SABATO))
  assert.ok(pranzoDellaDomenica({ domenica: true }, DOMENICA))
  assert.ok(!pranzoDellaDomenica({ domenica: true }, SABATO))
  assert.ok(!pranzoDellaDomenica({ domenica: true }, DOMENICA, [6]), 'se te lo porti dietro no')
  assert.deepEqual(
    leggiAbitudini((c) => ({ pizza: 'mai', domenica: 'si' })[c]),
    { pizza: null, domenica: true },
  )
  assert.equal(leggiAbitudini((c) => ({ pizza: '9' })[c]).pizza, null)
})

test('la pizza è la prima che puoi mangiare', () => {
  const quale = (esclusioni: string[]) =>
    scegliPizza(PIZZE, giornoDi({ ...BASE, esclusioni }, SABATO, []).contesto)?.titolo

  assert.equal(quale([]), 'Pizza margherita')
  assert.equal(quale(['lattosio']), 'Pizza margherita senza lattosio')
  assert.equal(quale(['glutine']), 'Pizza margherita senza glutine')
  assert.equal(quale(['latte']), 'Pizza marinara')
  assert.equal(quale(['non_vegano']), 'Pizza marinara')
  assert.equal(quale(['non_vegano', 'glutine']), 'Pizza marinara senza glutine')
})

for (const nome of ['dimagrire', 'vegetariana', 'vegana', 'senza glutine'] as const) {
  test(`la pizza il sabato e la domenica in due tempi, coi conti a posto: ${nome}`, () => {
    const profilo = PROFILI[nome]
    const usi: Uso[] = []

    for (const settimana of [0, 7]) {
      const sabato = giornoDi(profilo, sposta(SABATO, settimana), usi)
      const pizza = scegliPizza(PIZZE, sabato.contesto)!
      const f = sabato.f
      const conPizza = miglioreGiornata(
        { piatti: PIATTI, vocabolario, perId, contesto: sabato.contesto },
        {
          fasce: FASCE.slice(0, 4),
          bersagli: bersagliConPizza(f, FASCE, pizza),
          fissi: [{ fascia: 'cena', componenti: serviPizza(pizza), ricetta: pizza.chiave }],
        },
      )
      const kcalSabato = nutrientiComponenti(conPizza.flatMap((x) => x.componenti), perId).kcal

      assert.ok(conPizza.some((x) => x.fascia === 'cena' && eLaPizza(x.componenti)), 'la pizza c’è')
      assert.ok(Math.abs(kcalSabato - f.giornaliero) < f.giornaliero * 0.12, `sabato: ${kcalSabato} su ${f.giornaliero}`)

      const domenica = giornoDi(profilo, sposta(DOMENICA, settimana), usi)
      const pasti = miglioreGiornata(
        { piatti: PIATTI, vocabolario, perId, contesto: domenica.contesto },
        { fasce: FASCE, bersagli: bersagliDomenica(f, FASCE), domenica: true },
      )
      const pranzo = pasti.find((x) => x.fascia === 'pranzo')!
      const primo = PIATTI.find((x) => x.chiave === pranzo.ricetta)!
      const secondo = PIATTI.find((x) => pranzo.componenti.some((c) => c.da === x.chiave))
      const cena = pasti.find((x) => x.fascia === 'cena')!
      const kcal = (x: typeof pranzo) => nutrientiComponenti(x.componenti, perId).kcal
      const totale = nutrientiComponenti(pasti.flatMap((x) => x.componenti), perId).kcal

      assert.equal(primo.etichette.portata, 'primo')
      assert.equal(secondo?.etichette.portata, 'secondo', `dopo ${primo.titolo} non c’è il secondo`)
      if (nome === 'dimagrire') {
        const famiglie = famiglieServite(
          pranzo.componenti.filter((c) => c.da === secondo?.chiave),
          perId,
        )

        assert.ok(famiglie.some((q) => q === 'pollame' || q === 'carne_rossa'), `${secondo?.titolo}: non è carne`)
      }
      assert.ok(kcal(pranzo) > kcal(cena) * 1.2, 'la sera si sta leggeri')
      assert.ok(Math.abs(totale - f.giornaliero) < f.giornaliero * 0.12, `domenica: ${totale} su ${f.giornaliero}`)

      for (const x of [...conPizza, ...pasti]) {
        for (const v of vociDi(x.componenti, perId)) {
          assert.ok(!v.alimento.etichette.some((e) => profilo.esclusioni.includes(e)), `${v.alimento.nome} no`)
        }
        usi.push({
          data: sposta(DOMENICA, settimana),
          chiave: x.ricetta,
          alimenti: [],
          famiglie: [],
          accanto: x.componenti.flatMap((c) => (c.da?.startsWith('catalogo') ? [c.da] : [])),
        })
      }
    }
  })
}

test('un piatto unico intero resta da solo', () => {
  const { contesto } = giornoDi(BASE, '2027-01-04', [])
  const suoi = PIATTI.filter((p) => ['Riso basmati, pollo alla piastra e broccoli', 'Riso basmati, salmone e spinaci'].includes(p.titolo))

  assert.equal(suoi.length, 2)
  for (const p of suoi) {
    const [pasto] = miglioreGiornata(
      { piatti: [p, ...PIATTI.filter((x) => x.etichette.portata === 'contorno')], vocabolario, perId, contesto },
      { fasce: ['pranzo'], bersagli: new Map([['pranzo', { kcal: 660, proteine: 42 }]]) },
    )

    assert.equal(pasto?.ricetta, p.chiave)
    assert.equal(pezziAccanto(pasto!.componenti), 0, pasto!.componenti.map((c) => c.nome).join(', '))
  }
})
