import assert from 'node:assert/strict'
import { test } from 'node:test'

import { cottureDi } from './cotture'

test('fritto davvero', () => {
  assert.deepEqual(cottureDi('Polpette', ['Friggete le polpette in abbondante olio di semi.']), ['fritto'])
  assert.deepEqual(cottureDi('Alici', ['Scolatele e servite.'], ['500 g alici', 'Olio di semi per friggere']), ['fritto'])
  assert.deepEqual(cottureDi('Cotoletta alla milanese', ['Passate la carne nel pane e cuocete nel burro.']), ['fritto'])
  assert.deepEqual(cottureDi('Zucchine in pastella', ['Friggetele poche alla volta.']), ['fritto', 'pastella'])
  assert.deepEqual(cottureDi('Parmigiana', ['Friggete le melanzane.', 'Infornate a 200 gradi.']), ['forno', 'fritto'])
})

test('sembra fritto e non lo e’', () => {
  assert.deepEqual(cottureDi('Pasta al sugo', ['Preparate il soffritto.', 'Friggete un attimo l’aglio.']), [])
  assert.deepEqual(cottureDi('Frittata di zucchine', ['Cuocete la frittata in padella.']), [])
  assert.deepEqual(cottureDi('Cotolette di melanzane al forno', ['Infornate a 200 gradi.']), ['forno'])
  assert.deepEqual(cottureDi('Cotolette di pollo', ['Infornate per 20 minuti.']), ['forno'])
  assert.deepEqual(cottureDi('Patatine in friggitrice ad aria', ['Cuocete nella friggitrice ad aria a 200 gradi.']), [
    'friggitrice_aria',
  ])
})

test('la carta forno non e’ il forno', () => {
  assert.deepEqual(cottureDi('Tramezzini', ['Appoggiateli su un foglio di carta da forno.', 'Carta forno sopra.']), [])
  assert.deepEqual(cottureDi('Lasagne', ['In una teglia da forno fate gli strati.', 'Cuocete in forno a 180 °C.']), ['forno'])
})

test('gli altri strumenti', () => {
  assert.deepEqual(cottureDi('Vellutata', ['Frullate tutto col minipimer.']), ['frullatore'])
  assert.deepEqual(cottureDi('Risotto Bimby', ['Mettete nel boccale.']), ['robot'])
  assert.deepEqual(cottureDi('Branzino', ['Cuocete a vapore 12 minuti.']), ['vapore'])
  assert.deepEqual(cottureDi('Tagliata', ['Scaldate la bistecchiera.']), ['griglia'])
  assert.deepEqual(cottureDi('Risotto', ['Sciogliete il burro nel microonde.', 'Tostate il riso in padella.']), [])
  assert.deepEqual(cottureDi('Patate al microonde', ['Cuocete 8 minuti alla massima potenza.']), ['microonde'])
  assert.deepEqual(cottureDi('Fagioli', ['Cuocete nella pentola a pressione.']), ['pressione'])
})
