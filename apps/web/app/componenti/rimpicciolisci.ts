/**
 * Rimpicciolisce una foto **sul telefono**.
 *
 * Una foto da 12 megapixel pesa cinque mega: sulla rete del supermercato sono
 * venti secondi, e chi legge la rimpicciolirebbe comunque.
 *
 * `lato` e' il lato lungo oltre cui i dettagli non servono piu' a leggere.
 */
export async function rimpicciolisci(file: File, lato = 1568): Promise<Blob> {
  const originale = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scala = Math.min(1, lato / Math.max(originale.width, originale.height))
  const tela = document.createElement('canvas')

  tela.width = Math.round(originale.width * scala)
  tela.height = Math.round(originale.height * scala)
  tela.getContext('2d')!.drawImage(originale, 0, 0, tela.width, tela.height)
  originale.close()

  return new Promise((ok, no) =>
    tela.toBlob((b) => (b ? ok(b) : no(new Error('foto vuota'))), 'image/jpeg', 0.85),
  )
}
