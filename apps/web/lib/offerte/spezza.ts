import { PDFDocument } from '@cantoo/pdf-lib'

/**
 * Un volantino in PDF spezzato in PDF piccoli.
 *
 * Un volantino vero pesa trenta o quaranta mega e il modello ne accetta
 * trentadue per richiesta, gia' in base64. Quindi si manda qualche pagina per
 * volta, e un blocco che pesa ancora troppo si divide a meta'.
 */
export const PAGINE_INSIEME = 4
export const PAGINE_MASSIME = 32
const MASSIMO_BLOCCO = 18 * 1024 * 1024

/** Il motivo e' gia' scritto per chi legge: si mostra cosi' com'e'. */
export class PdfIlleggibile extends Error {}

export async function spezzaPdf(
  dati: ArrayBuffer | Uint8Array,
  massimoBlocco = MASSIMO_BLOCCO,
): Promise<Uint8Array[]> {
  let intero: PDFDocument

  try {
    // Molti volantini sono "protetti" con la password vuota: si aprono uguale.
    intero = await PDFDocument.load(dati, { password: '', updateMetadata: false })
  } catch {
    throw new PdfIlleggibile('Questo PDF è rovinato o protetto. Prova con le foto delle pagine.')
  }

  const quante = Math.min(intero.getPageCount(), PAGINE_MASSIME)
  const pezzi: Uint8Array[] = []

  async function ritaglia(da: number, a: number): Promise<void> {
    const pezzo = await PDFDocument.create()
    const pagine = await pezzo.copyPages(
      intero,
      Array.from({ length: a - da }, (_, i) => da + i),
    )

    for (const pagina of pagine) pezzo.addPage(pagina)

    const scritto = await pezzo.save()

    if (scritto.byteLength <= massimoBlocco) {
      pezzi.push(scritto)
    } else if (a - da > 1) {
      const meta = Math.floor((da + a) / 2)

      await ritaglia(da, meta)
      await ritaglia(meta, a)
    }
    // Una pagina sola oltre il limite si salta: le altre valgono lo stesso.
  }

  for (let i = 0; i < quante; i += PAGINE_INSIEME) {
    await ritaglia(i, Math.min(i + PAGINE_INSIEME, quante))
  }

  if (pezzi.length === 0) {
    throw new PdfIlleggibile('Le pagine di questo PDF sono troppo pesanti. Prova con le foto.')
  }

  return pezzi
}
