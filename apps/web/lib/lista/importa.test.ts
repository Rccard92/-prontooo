import assert from 'node:assert/strict'
import { it } from 'node:test'

import { testoDelPdf } from './importa'
import { leggiDieta } from './pdf'

/** Il PDF piu' piccolo che sta in piedi: una pagina, una riga per ogni testo. */
function unPdf(righe: string[]): ArrayBuffer {
  const testo = `BT /F1 12 Tf ${righe.map((r, i) => `1 0 0 1 50 ${780 - i * 20} Tm (${r}) Tj`).join(' ')} ET`
  const oggetti = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${testo.length} >>\nstream\n${testo}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let file = '%PDF-1.4\n'
  const dove = oggetti.map((o, i) => {
    const qui = file.length
    file += `${i + 1} 0 obj\n${o}\nendobj\n`
    return qui
  })
  const tabella = file.length

  file += `xref\n0 6\n0000000000 65535 f \n${dove.map((d) => `${String(d).padStart(10, '0')} 00000 n \n`).join('')}`
  file += `trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${tabella}\n%%EOF`

  return new TextEncoder().encode(file).buffer as ArrayBuffer
}

it('di un PDF legge i giorni e i pasti: le righe restano righe', async () => {
  const testo = await testoDelPdf(
    unPdf(['LUNEDI', 'COLAZIONE', '- Yogurt greco 5% 150g o Skyr 150g', 'PRANZO', '- Riso basmati 70g', 'MARTEDI', 'CENA', '- Merluzzo 200g']),
  )
  const esito = leggiDieta(testo)

  assert.equal(esito.giorniTrovati, 2)
  assert.deepEqual(
    esito.voci.map((v) => `${v.fascia} ${v.testo} ${v.quantita}`),
    ['colazione Yogurt greco 5% 150', 'colazione Skyr 150', 'pranzo Riso basmati 70', 'cena Merluzzo 200'],
  )
})
