/** Quanto puo' pesare un volantino caricato a mano, tutto insieme. */
export const MASSIMO_VOLANTINO = 60 * 1024 * 1024

export const TIPI_VOLANTINO = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']

/** Oltre, il modello non guarda l'immagine. */
export const MASSIMO_FOTO = 5 * 1024 * 1024

/** Cosa non va in quello che hai scelto, o null. Lo stesso sul telefono e qui. */
export function problemaDei(file: { size: number; type: string }[]): string | null {
  if (file.length === 0) return 'Scegli il PDF o le foto del volantino.'
  if (file.some((f) => !TIPI_VOLANTINO.includes(f.type))) return 'Va bene un PDF, o foto JPG e PNG.'
  if (file.filter((f) => f.type === 'application/pdf').length > 1) return 'Un PDF alla volta.'

  const pesa = file.reduce((t, f) => t + f.size, 0)

  return pesa > MASSIMO_VOLANTINO
    ? `Pesa ${Math.round(pesa / 1024 / 1024)} MB, e arrivo fino a ${MASSIMO_VOLANTINO / 1024 / 1024}.`
    : null
}
