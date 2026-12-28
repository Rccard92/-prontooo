'use client'

import { useState } from 'react'

import { MASSIMO_FOTO, problemaDei } from '@/lib/offerte/limiti'

import { rimpicciolisci } from '../componenti/rimpicciolisci'

/** Il lato di una pagina di volantino: i prezzi al chilo sono scritti piccoli. */
const LATO_PAGINA = 2200

/**
 * Il campo del volantino. Dice subito se non va bene, prima di far partire
 * trenta mega, e rimpicciolisce le foto. Senza JavaScript resta un campo file
 * e i controlli li fa il server.
 */
export function CampoVolantino() {
  const [detto, setDetto] = useState<{ testo: string; male: boolean } | null>(null)

  async function scelto(campo: HTMLInputElement) {
    let file = [...(campo.files ?? [])]
    const problema = problemaDei(file)

    campo.setCustomValidity(problema ?? '')
    if (problema) return setDetto(file.length === 0 ? null : { testo: problema, male: true })

    if (file.some((f) => f.type !== 'application/pdf' && f.size > MASSIMO_FOTO / 5)) {
      try {
        file = await Promise.all(
          file.map(async (f) =>
            f.type === 'application/pdf'
              ? f
              : new File([await rimpicciolisci(f, LATO_PAGINA)], f.name.replace(/\.\w+$/, '.jpg'), {
                  type: 'image/jpeg',
                }),
          ),
        )

        const scatola = new DataTransfer()

        for (const f of file) scatola.items.add(f)
        campo.files = scatola.files
      } catch {
        // Le foto partono come sono: il server dice se pesano troppo.
      }
    }

    const mega = file.reduce((t, f) => t + f.size, 0) / 1024 / 1024

    setDetto({
      male: false,
      testo:
        mega > 8
          ? `Sono ${Math.round(mega)} MB: tieni aperta la pagina finché non è partito, meglio col wifi.`
          : 'Va bene, puoi mandarlo.',
    })
  }

  return (
    <label>
      <span className="nome-campo">Il PDF o le foto</span>
      <input
        type="file"
        name="volantino"
        accept="application/pdf,image/jpeg,image/png,image/webp"
        multiple
        required
        onChange={(e) => void scelto(e.currentTarget)}
        className="campo cursor-pointer px-3 text-[0.9375rem] text-fumo file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-basilico-tenue file:px-4 file:py-1.5 file:font-bold file:text-basilico-scuro"
      />
      <span
        aria-live="polite"
        className={`mt-1.5 block text-sm ${detto?.male ? 'font-bold text-pomodoro' : 'text-fumo'}`}
      >
        {detto?.testo ?? 'Fino a 60 MB. Ne leggo le prime 32 pagine.'}
      </span>
    </label>
  )
}
