import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { Alimento } from '@prontooo/db'

import {
  type Contesto,
  type Piatto,
  ammissibile,
  eQuelPiatto,
  peso,
  scegliPiatto,
  ultimaVolta,
} from './piatti-scelti'
import { kcalComponenti, servi } from './servi'
import { limitiPer } from '../nutrizione/limiti'

let prossimo = 1

function alimento(nome: string, gruppo: string, kcal: number, altro: Partial<Alimento> = {}): Alimento {
  return {
    id: prossimo++,
    nome,
    gruppo,
    ruoli: [{ carne: 'proteina', pesce: 'proteina', verdura: 'verdura', grasso: 'grasso' }[gruppo] ?? 'base'],
    kcal: String(kcal),
    proteine: ['carne', 'pesce'].includes(gruppo) ? '20' : '3',
    carboidrati: ['cereale', 'pane'].includes(gruppo) ? '70' : '2',
    grassi: gruppo === 'grasso' ? '100' : '2',
    etichette: [],
    mesiStagione: [],
    unita: 'g',
    porzione: '100',
    ...altro,
  } as unknown as Alimento
}

const pollo = alimento('Petto di pollo', 'carne', 110)
const merluzzo = alimento('Merluzzo', 'pesce', 80, { etichette: ['pesce'] })
const pasta = alimento('Pasta di semola', 'cereale', 350, { etichette: ['glutine'] })
const pane = alimento('Pane comune', 'pane', 270, { etichette: ['glutine', 'pane'] })
const senzaGlutine = alimento('Pane senza glutine', 'pane', 260, { etichette: ['pane'] })
const finocchi = alimento('Finocchi', 'verdura', 20)
const zucchine = alimento('Zucchine', 'verdura', 15, { mesiStagione: [6, 7, 8] })
const olio = alimento('Olio extravergine di oliva', 'grasso', 884)
const vocabolario = new Map(
  [pollo, merluzzo, pasta, pane, senzaGlutine, finocchi, zucchine, olio].map((a) => [a.nome, a]),
)
const per = new Map([...vocabolario.values()].map((a) => [a.id, a]))

function piatto(chiave: string, ingredienti: [Alimento, number][], altro: Partial<Piatto> = {}): Piatto {
  return {
    chiave,
    titolo: chiave,
    minuti: 20,
    weekend: false,
    tuo: true,
    etichette: { fasce: ['pranzo', 'cena'], portata: 'secondo', lavoro: false, stagioni: [] },
    ingredienti: ingredienti.map(([a, grammi]) => ({ alimento: a, grammi })),
    ...altro,
  }
}

// Un lunedi' di dicembre.
const contesto: Contesto = {
  data: '2026-12-28',
  esclusioni: [],
  riduci: [],
  usi: [],
  inCasa: new Map(),
  pesi: new Map(),
  settimaneSenzaRipetere: 3,
  minuti: { pranzo: 40, cena: 45 },
}

const fettina = piatto('catalogo-1', [[pollo, 150]])
const pesce = piatto('catalogo-2', [[merluzzo, 200]])

test('un piatto con dentro un’esclusione non entra mai', () => {
  assert.equal(ammissibile(pesce, 'cena', { ...contesto, esclusioni: ['pesce'] }), false)
  assert.equal(ammissibile(pesce, 'cena', contesto), true)
})

test('fuori fascia, fuori stagione, contorno da solo: no', () => {
  const con = (e: Partial<Piatto['etichette']>) => ({ ...fettina, etichette: { ...fettina.etichette, ...e } })

  assert.equal(ammissibile(fettina, 'colazione', contesto), false)
  assert.equal(ammissibile(con({ stagioni: ['estate'] }), 'cena', contesto), false)
  assert.equal(ammissibile(con({ stagioni: ['inverno'] }), 'cena', contesto), true)
  assert.equal(ammissibile(con({ portata: 'contorno' }), 'cena', contesto), false)
})

test('quaranta minuti sono quaranta minuti: anche la domenica, anche se il piatto e’ tuo', () => {
  const ragu = { ...fettina, minuti: 180 }

  assert.equal(ammissibile(ragu, 'pranzo', contesto), false)
  assert.equal(ammissibile(ragu, 'pranzo', { ...contesto, data: '2026-12-27' }), false)
  assert.equal(ammissibile(ragu, 'pranzo', { ...contesto, minuti: { pranzo: 180 } }), true)
})

test('se non si sa quanto ci vuole, una proposta non passa e un piatto tuo si’', () => {
  assert.equal(ammissibile({ ...fettina, minuti: null, tuo: false }, 'pranzo', contesto), false)
  assert.equal(ammissibile({ ...fettina, minuti: null, tuo: true }, 'pranzo', contesto), true)
})

test('il risotto con le stesse cose delle linguine di ieri e’ lo stesso piatto', () => {
  const riso = { ...fettina, chiave: 'catalogo-2', gemelle: ['catalogo-1', 'catalogo-2'] }
  const c = { ...contesto, usi: [{ data: '2026-12-26', chiave: 'catalogo-1', alimenti: [] }] }

  assert.ok(eQuelPiatto(riso, 'catalogo-1'))
  assert.equal(ultimaVolta(riso, c), 2)
  assert.equal(scegliPiatto('cena', [riso], contesto, [], { evita: ['catalogo-1'] }), null)
})

test('quello che scade in casa pesa di piu’', () => {
  const scade = { ...contesto, inCasa: new Map([[merluzzo.id, 1]]) }

  assert.ok(peso(pesce, 'cena', scade, []) > 4 * peso(pesce, 'cena', contesto, []))
})

test('la stessa proteina due volte in un giorno si evita', () => {
  const gia = [{ alimento: pollo, grammi: 150 }]

  assert.ok(peso(fettina, 'cena', contesto, gia) < peso(pesce, 'cena', contesto, gia) / 3)
})

test('lo stesso piatto non torna finche’ ce n’e’ un altro tuo', () => {
  const c = { ...contesto, usi: [{ data: '2026-12-26', chiave: fettina.chiave, alimenti: [] }] }

  for (const caso of [0, 0.5, 0.99]) {
    assert.equal(scegliPiatto('cena', [fettina, pesce], c, [], { caso: () => caso }), pesce)
  }
})

test('le proposte entrano solo quando le tue non bastano', () => {
  const proposta = { ...pesce, tuo: false }

  assert.equal(scegliPiatto('cena', [fettina, proposta], contesto, [], { caso: () => 0.99 }), fettina)
  assert.equal(scegliPiatto('cena', [proposta], contesto, []), proposta)
  assert.equal(scegliPiatto('cena', [], contesto, []), null)
})

test('da portare: solo quelle segnate per l’ufficio', () => {
  const schiscetta = { ...pesce, etichette: { ...pesce.etichette, lavoro: true } }

  assert.equal(
    scegliPiatto('pranzo', [fettina, schiscetta], contesto, [], { daPortare: true }),
    schiscetta,
  )
  assert.equal(scegliPiatto('pranzo', [fettina], contesto, [], { daPortare: true }), null)
})

const opzioni = { vocabolario, contorni: [] as Piatto[], glutineGia: false, caso: () => 0 }

test('a una fettina si mettono accanto verdura di stagione e pane, e le calorie tornano', () => {
  const servito = servi(fettina, 'cena', 600, contesto, opzioni)
  const accanto = servito.filter((c) => c.da).map((c) => c.nome)

  assert.deepEqual(accanto, ['Finocchi', 'Olio extravergine di oliva', 'Pane comune'])
  assert.ok(Math.abs(kcalComponenti(servito, per) - 600) < 90, String(kcalComponenti(servito, per)))
})

test('il pane non contiene mai quello che hai tolto', () => {
  const servito = servi(fettina, 'cena', 600, { ...contesto, esclusioni: ['glutine'] }, opzioni)

  assert.ok(servito.some((c) => c.nome === 'Pane senza glutine'))
  assert.ok(!servito.some((c) => c.nome === 'Pane comune'))
})

test('accanto a una pasta con le verdure non si aggiunge niente', () => {
  const primo = piatto('catalogo-3', [[pasta, 80], [finocchi, 150], [olio, 10]])

  assert.ok(servi(primo, 'pranzo', 700, contesto, opzioni).every((c) => c.da === undefined))
})

test('se al piatto mancano calorie arriva il pane, ma non a chi riduce il glutine', () => {
  const primo = piatto('catalogo-3', [[pasta, 80], [finocchi, 150], [olio, 10]])
  const senza = new Map([...vocabolario].filter(([n]) => n !== 'Pane senza glutine'))
  const pane = (c: Contesto) =>
    servi(primo, 'pranzo', 1100, { ...c, limiti: limitiPer(2200, false) }, { ...opzioni, vocabolario: senza }).some((k) => k.da === 'pane')

  assert.equal(pane(contesto), true)
  assert.equal(pane({ ...contesto, riduci: ['glutine'] }), false)
})

test('se hai tenuto un contorno, accanto ci va il tuo', () => {
  const tuo = piatto('catalogo-9', [[finocchi, 250], [olio, 8]])
  const contorno = { ...tuo, etichette: { ...tuo.etichette, portata: 'contorno' as const } }
  const servito = servi(fettina, 'cena', 600, contesto, { ...opzioni, contorni: [contorno] })

  assert.ok(servito.some((c) => c.da === 'catalogo-9'))
  assert.ok(!servito.some((c) => c.da === 'contorno'))
})

test('la settimana con le offerte spinge i piatti scontati, ma non scavalca niente', () => {
  const saldi = { ...contesto, offerte: new Set([merluzzo.id]) }

  assert.ok(peso(pesce, 'cena', saldi, []) > 5 * peso(fettina, 'cena', saldi, []))
  assert.equal(ammissibile(pesce, 'cena', { ...saldi, esclusioni: ['pesce'] }), false)
})

test('l’olio in offerta non rende conveniente un piatto', () => {
  const condito = piatto('catalogo-3', [
    [pollo, 150],
    [olio, 10],
  ])
  const saldi = { ...contesto, offerte: new Set([olio.id]) }

  assert.equal(peso(condito, 'cena', saldi, []), peso(condito, 'cena', contesto, []))
})

test('senza forno un arrosto non esce, neanche se e’ tuo', () => {
  const arrosto = piatto('arrosto', [[pollo, 150]], { cotture: ['forno'] })

  assert.equal(ammissibile(arrosto, 'cena', { ...contesto, strumenti: ['griglia'] }), false)
  assert.equal(ammissibile(arrosto, 'cena', { ...contesto, strumenti: ['forno'] }), true)
  assert.equal(ammissibile(arrosto, 'cena', { ...contesto, strumenti: null }), true)
})

test('per perdere peso niente proposte fritte, e un tuo fritto esce di rado', () => {
  const magro = { ...contesto, dimagrire: true, strumenti: ['forno'] }
  const fritto = piatto('fritto', [[pollo, 150], [pane, 30]], { cotture: ['fritto'] })
  const liscio = piatto('liscio', [[pollo, 150], [pane, 30]], { cotture: ['forno'] })

  assert.equal(ammissibile({ ...fritto, tuo: false }, 'cena', magro), false)
  assert.equal(
    ammissibile({ ...fritto, tuo: false }, 'cena', { ...magro, strumenti: ['friggitrice_aria'] }),
    true,
  )
  assert.equal(ammissibile(fritto, 'cena', magro), true)
  assert.ok(peso(fritto, 'cena', magro, []) < 0.1 * peso(liscio, 'cena', magro, []))
})

test('per perdere peso una pasta alla panna tua cede a una proposta leggera', () => {
  const panna = alimento('Panna fresca', 'latticino', 337, { grassi: '35' })
  const pesante = piatto('catalogo-901', [[pasta, 80], [panna, 60]])
  const leggera = piatto('catalogo-902', [[merluzzo, 200]], { tuo: false })
  const scelto = (dimagrire: boolean) =>
    scegliPiatto('cena', [pesante, leggera], { ...contesto, dimagrire }, [], { caso: () => 0 })?.chiave

  assert.equal(scelto(false), 'catalogo-901')
  assert.equal(scelto(true), 'catalogo-902')
  assert.equal(
    scegliPiatto('cena', [pesante], { ...contesto, dimagrire: true }, [])?.chiave,
    'catalogo-901',
    'se non c’e’ altro resta il tuo',
  )
})
