import assert from 'node:assert/strict'
import { test } from 'node:test'

import { NUTRIENTI, VOCABOLARIO, etichetteRicetta } from '../alimenti'
import { type Carta, type VoceCarta, FAMIGLIE, cartaDi, conCereale, ePiattoUnico } from './carta'
import { cottureDi } from './cotture'
import { type Nostra, DELLA_DOMENICA, NOSTRE, leggiNostre } from './nostre'

const vocabolario = new Map(VOCABOLARIO.map((v) => [v.nome, { ...v, ...NUTRIENTI.get(v.nome)! }]))
const voci = (cosa: Record<string, number>): VoceCarta[] =>
  Object.entries(cosa).map(([nome, grammi]) => {
    const alimento = vocabolario.get(nome)

    assert.ok(alimento, `${nome} non è nel vocabolario`)

    return { alimento, grammi }
  })
const carta = (titolo: string, cosa: Record<string, number>, ruolo = 'primo', porzioni = 1): Carta =>
  cartaDi({ titolo, ruolo, porzioni, voci: voci(cosa) })!

test('panna, carbonara e fritture non sono per perdere peso, comunque siano scritte', () => {
  const no: [string, Record<string, number>, string?][] = [
    ['Penne panna e salmone', { 'Pasta di semola': 80, 'Salmone affumicato': 50, 'Panna fresca': 50 }],
    // La panna "q.b." non ha grammi, ma il titolo la dice.
    ['Pasta panna e salmone', { 'Pasta di semola': 80, 'Salmone affumicato': 50 }],
    ['Pasta al forno con panna', { 'Pasta di semola': 80, 'Passata di pomodoro': 100 }],
    ['Spaghetti alla carbonara', { 'Pasta di semola': 80, Guanciale: 40, Uova: 60, Pecorino: 20 }],
    ['Gnocchi ai quattro formaggi', { 'Gnocchi di patate': 200, Gorgonzola: 40, Mozzarella: 40 }],
    ['Calamari fritti', { Calamari: 200, 'Farina 00': 30, 'Olio extravergine di oliva': 10 }, 'secondo'],
    ['Pasta alla gricia', { 'Pasta di semola': 80, Guanciale: 40, Pecorino: 20 }],
  ]

  for (const [titolo, cosa, ruolo] of no) {
    const c = carta(titolo, cosa, ruolo)

    assert.ok(c.contro, `${titolo} passa`)
    assert.ok(!c.adatta.includes('dimagrire'), titolo)
  }
})

test('quello che si chiama uguale ma è leggero passa', () => {
  assert.equal(
    carta('Pasta con salmone e zucchine, senza panna', {
      'Pasta di semola': 70,
      'Salmone fresco': 100,
      Zucchine: 180,
      'Olio extravergine di oliva': 4,
    }).contro,
    null,
  )
  assert.equal(
    carta('Cotoletta non fritta al forno', { 'Petto di pollo': 150, Pangrattato: 20 }, 'secondo').contro,
    null,
  )
})

test('la porzione è quella vera e l’olio è quello che arriva nel piatto', () => {
  const c = carta('Pasta al pomodoro', { 'Pasta di semola': 320, 'Passata di pomodoro': 600, 'Olio extravergine di oliva': 100 }, 'primo', 4)

  assert.equal(c.porzioni, 4)
  assert.ok(c.grassi < 13, `${c.grassi} g di grassi`)
  assert.deepEqual(c.amidi, ['pasta'])
  assert.deepEqual(c.manca, ['proteine', 'verdura'])
})

test('sa cosa manca a un secondo e da dove viene la proteina', () => {
  const fettina = carta('Fettina', { 'Fettina di manzo': 150 }, 'secondo')

  assert.deepEqual(fettina.manca, ['verdura', 'amido'])
  assert.deepEqual(fettina.famiglie, ['carne_rossa'])
  assert.deepEqual(carta('Tofu', { Tofu: 150 }, 'secondo').famiglie, ['soia'])
  // Il parmigiano sopra la pasta non ne fa un piatto di formaggio.
  assert.deepEqual(carta('Pasta', { 'Pasta di semola': 80, 'Parmigiano Reggiano': 10 }).famiglie, [])
  // Le patate accanto sono amido, non verdura.
  const patate = carta('Patate al forno', { Patate: 220 }, 'contorno')

  assert.deepEqual(patate.amidi, ['patate'])
  assert.equal(patate.verdura, 0)
})

// ─── Le ricette nostre ──────────────────────────────────────────────────────

const laCarta = (r: Nostra) =>
  cartaDi({
    titolo: r.titolo,
    ruolo: r.ruolo,
    porzioni: 1,
    voci: voci(Object.fromEntries(r.ingredienti.map((i) => [i.nome, i.grammi]))),
    cotture: cottureDi(r.titolo, r.passaggi),
  })!
const porta = (r: Nostra) =>
  etichetteRicetta(
    r.ingredienti.map((i) => (vocabolario.get(i.nome)!.etichette ?? []) as string[]),
    r.libere,
  )

test('le ricette nostre sono scritte bene', () => {
  const id = new Set<string>()
  const titoli = new Set<string>()

  for (const r of NOSTRE) {
    assert.match(r.id, /^[a-z0-9-]+$/)
    assert.ok(!id.has(r.id), `${r.id} due volte`)
    assert.ok(!titoli.has(r.titolo.toLowerCase()), `${r.titolo} due volte`)
    assert.ok(r.minuti >= 5 && r.minuti <= 45, `${r.id}: ${r.minuti} minuti`)
    assert.ok(r.passaggi.length >= 2, `${r.id}: pochi passi`)
    for (const i of r.ingredienti) assert.ok(vocabolario.has(i.nome), `${r.id}: ${i.nome} non esiste`)
    id.add(r.id)
    titoli.add(r.titolo.toLowerCase())
  }
})

test('ogni ricetta nostra mantiene quello che promette', () => {
  for (const r of NOSTRE) {
    // La pizza e' una pizza: non promette niente.
    if (r.ruolo === 'pizza') continue

    const c = laCarta(r)
    const dove = `${r.id}: ${JSON.stringify(c)}`

    assert.equal(c.porzioni, 1, dove)
    assert.ok(c.adatta.includes('dimagrire') && c.adatta.includes('equilibrata'), dove)
    assert.ok(!cottureDi(r.titolo, r.passaggi).includes('fritto'), `${r.id} risulta fritta`)

    if (r.ruolo === 'contorno') {
      assert.ok(c.verdura >= 100 || c.amidi.includes('patate'), dove)
      assert.ok(c.kcal <= 250, dove)
      continue
    }

    if (DELLA_DOMENICA.has(r.id)) {
      assert.ok(c.kcal <= 560 && c.verdura >= 70 && c.amidi.length > 0, dove)
      continue
    }

    assert.ok(c.famiglie.length > 0 || c.proteine >= 20, dove)
    assert.ok(c.kcal >= 200 && c.kcal <= 640, dove)
    // Un secondo la proteina ce la mette tutta; un piatto di legumi ne ha di
    // meno, e il resto lo mette chi compone il pasto.
    assert.ok(c.proteine >= (c.famiglie.includes('legumi') || r.ruolo !== 'secondo' ? 15 : 24), dove)
    if (r.ruolo === 'secondo') assert.equal(c.amidi.length, 0, dove)
    else assert.ok(c.verdura >= 70, dove)
  }
})

test('ce n’è abbastanza per ogni modo di mangiare', () => {
  const quante = (vietate: string[], buona: (c: Carta, r: Nostra) => boolean) =>
    NOSTRE.filter((r) => !porta(r).some((e) => vietate.includes(e)) && buona(laCarta(r), r)).length
  const vegano = ['non_vegano']
  const cena = (c: Carta, r: Nostra) =>
    r.ruolo === 'secondo' || (r.ruolo === 'piatto_unico' && !c.amidi.some((a) => a !== 'patate'))
  const pranzo = (_: Carta, r: Nostra) => r.ruolo === 'primo' || r.ruolo === 'piatto_unico'

  assert.ok(quante(['glutine'], cena) >= 40, `cene senza glutine ${quante(['glutine'], cena)}`)
  assert.ok(quante(['glutine'], pranzo) >= 20, `pranzi senza glutine ${quante(['glutine'], pranzo)}`)
  assert.ok(quante(['lattosio'], cena) >= 50, `cene senza lattosio ${quante(['lattosio'], cena)}`)
  assert.ok(quante(vegano, cena) >= 15, `cene vegane ${quante(vegano, cena)}`)
  assert.ok(quante(vegano, pranzo) >= 15, `pranzi vegani ${quante(vegano, pranzo)}`)

  for (const f of FAMIGLIE) {
    const n = NOSTRE.filter((r) => laCarta(r).famiglie[0] === f).length

    if (f !== 'salumi') assert.ok(n >= 4, `${f}: ${n}`)
  }
})

test('una riga scritta male si ferma subito', () => {
  assert.throws(() => leggiNostre('# x | secondo | 10 | X\nPollo tanto\nCuoci.\n'), /non capisco/)
  assert.throws(() => leggiNostre('# x | dolcetto | 10 | X\nMela 100\nCuoci.\n'), /ruolo/)
})

test('un piatto unico si riconosce dagli ingredienti, comunque lo chiami la fonte', () => {
  const si: [string, Record<string, number>, string][] = [
    ['Insalata di riso con tonno e verdure', { 'Riso basmati': 80, 'Tonno al naturale': 90, Zucchine: 100, Carote: 60 }, 'primo'],
    ['Merluzzo con patate e finocchi', { Merluzzo: 180, Patate: 200, Finocchi: 150 }, 'secondo'],
  ]
  const no: [string, Record<string, number>, string][] = [
    // Completa, ma la pasta resta un primo: la sera non la si vuole.
    ['Pasta con tonno e zucchine', { 'Pasta di semola': 80, 'Tonno al naturale': 90, Zucchine: 180 }, 'primo'],
    ['Risotto alle zucchine', { 'Riso Carnaroli': 80, Zucchine: 180, 'Parmigiano Reggiano': 20 }, 'primo'],
    ['Pollo e broccoli', { 'Petto di pollo': 160, Broccoli: 200 }, 'secondo'],
    // Il pane nelle polpette non e' la base di un pasto.
    ['Polpette con verdure', { 'Petto di pollo': 150, 'Pane integrale': 40, Zucchine: 200 }, 'secondo'],
    ['Riso e pollo', { 'Riso basmati': 80, 'Petto di pollo': 150 }, 'primo'],
  ]

  for (const [titolo, cosa, ruolo] of si) assert.ok(ePiattoUnico(carta(titolo, cosa, ruolo)), titolo)
  for (const [titolo, cosa, ruolo] of no) assert.ok(!ePiattoUnico(carta(titolo, cosa, ruolo)), titolo)
  assert.ok(!ePiattoUnico(null))
})

test('il pangrattato non fa di una teglia un piatto di cereali', () => {
  const teglia = carta('Teglia', { Merluzzo: 180, Patate: 200, Finocchi: 150, Pangrattato: 15 }, 'secondo')

  assert.ok(ePiattoUnico(teglia))
  assert.ok(!conCereale(teglia))
  assert.ok(conCereale(carta('Riso', { 'Riso basmati': 80, 'Petto di pollo': 100 })))
})
