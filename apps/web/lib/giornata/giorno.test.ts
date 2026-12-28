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
import { type Piatto, type Uso, eLeggera } from './piatti-scelti'
import { famiglieServite, nutrientiComponenti, vociDi } from './servi'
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
  ...NOSTRE.map((r, i): Piatto => {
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
