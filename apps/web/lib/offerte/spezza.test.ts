import assert from 'node:assert/strict'
import { test } from 'node:test'

import { PDFDocument } from '@cantoo/pdf-lib'

import { PAGINE_MASSIME, PdfIlleggibile, spezzaPdf } from './spezza'

async function pdf(pagine: number): Promise<Uint8Array> {
  const d = await PDFDocument.create()

  for (let i = 0; i < pagine; i += 1) d.addPage([200, 300]).drawText(`pagina ${i + 1}`, { x: 20, y: 150 })

  return d.save()
}

const conta = async (p: Uint8Array) => (await PDFDocument.load(p)).getPageCount()

test('un volantino si spezza in blocchi da quattro pagine', async () => {
  const pezzi = await spezzaPdf(await pdf(10))

  assert.deepEqual(await Promise.all(pezzi.map(conta)), [4, 4, 2])
})

test('oltre il massimo ci si ferma: ogni pagina costa', async () => {
  const pezzi = await spezzaPdf(await pdf(PAGINE_MASSIME + 9))
  const pagine = (await Promise.all(pezzi.map(conta))).reduce((t, n) => t + n, 0)

  assert.equal(pagine, PAGINE_MASSIME)
})

test('un blocco troppo pesante si divide', async () => {
  const quattro = (await spezzaPdf(await pdf(4)))[0]!.byteLength
  const pezzi = await spezzaPdf(await pdf(4), quattro - 1)

  assert.ok(pezzi.length > 1)
  assert.equal((await Promise.all(pezzi.map(conta))).reduce((t, n) => t + n, 0), 4)
})

test('un file che non e’ un PDF lo dice', async () => {
  await assert.rejects(spezzaPdf(new TextEncoder().encode('ciao')), PdfIlleggibile)
})
