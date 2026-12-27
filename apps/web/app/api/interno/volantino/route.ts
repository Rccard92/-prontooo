import { NextResponse } from 'next/server'

import { eLaChiave, statoChiave } from '@/lib/chiave'
import { importaPagine, importaVolantino } from '@/lib/offerte/archivio'
import type { Pagina } from '@/lib/offerte/leggi-pagine'

export const dynamic = 'force-dynamic'

/** Un volantino grosso e' decine di pagine: il limite sta largo ma c'e'. */
const MASSIMO = 40 * 1024 * 1024

/** Le pagine viaggiano in base64 e la richiesta al modello si ferma a 32 MB. */
const MASSIMO_PAGINE = 20 * 1024 * 1024

const TIPI: Pagina['tipo'][] = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']

/**
 * Riceve un volantino dal worker e lo mette in catalogo.
 *
 * Arriva in due modi. Con la chiave Anthropic arrivano le **pagine**, qualcuna
 * per volta, e si leggono guardandole. Senza arriva il PDF intero, e se ne
 * cava il testo che c'e'.
 *
 * Il worker scarica il PDF - lui ha la rete - e lo passa qui, perche' il
 * parser dei volantini vive nel web e deve restare uno solo. E' la stessa
 * divisione delle ricette: il worker decide **cosa** raccogliere, il web sa
 * **come** leggerlo.
 */
export async function POST(richiesta: Request) {
  const atteso = process.env.SEGRETO_INTERNO

  if (!atteso) {
    return NextResponse.json({ ok: false, motivo: 'rotta non configurata' }, { status: 503 })
  }

  if (richiesta.headers.get('x-segreto-interno') !== atteso) {
    return NextResponse.json({ ok: false, motivo: 'non autorizzato' }, { status: 401 })
  }

  let modulo: FormData

  try {
    modulo = await richiesta.formData()
  } catch {
    return NextResponse.json({ ok: false, motivo: 'corpo non leggibile' }, { status: 400 })
  }

  const testo = (campo: string): string | null => {
    const valore = modulo.get(campo)

    return typeof valore === 'string' && valore.trim().length > 0 ? valore.trim() : null
  }

  const meta = {
    insegna: testo('insegna') ?? 'Altro',
    puntoVendita: testo('puntoVendita'),
    validoDal: testo('validoDal'),
    validoAl: testo('validoAl'),
    nomeFile: testo('nomeFile'),
    fonte: testo('fonte'),
    chiave: testo('chiave'),
  }

  const pagine = modulo.getAll('pagina').filter((f): f is File => f instanceof File && f.size > 0)

  if (pagine.length > 0) {
    const chiave = await statoChiave()

    if (chiave !== 'buona') {
      return NextResponse.json({ ok: false, motivo: `chiave Anthropic: ${chiave}` }, { status: 503 })
    }

    const buone = pagine.filter((f) => (TIPI as string[]).includes(f.type))

    if (buone.length !== pagine.length || pagine.length > 6 || meta.chiave === null) {
      return NextResponse.json({ ok: false, motivo: 'pagine non valide' }, { status: 400 })
    }
    if (buone.reduce((t, f) => t + f.size, 0) > MASSIMO_PAGINE) {
      return NextResponse.json({ ok: false, motivo: 'pagine troppo pesanti' }, { status: 413 })
    }

    try {
      const esito = await importaPagine(
        await Promise.all(
          buone.map(async (f) => ({
            dati: Buffer.from(await f.arrayBuffer()).toString('base64'),
            tipo: f.type as Pagina['tipo'],
          })),
        ),
        { ...meta, chiave: meta.chiave },
      )

      return NextResponse.json({ ok: true, ...esito })
    } catch (errore) {
      console.error('lettura delle pagine fallita:', errore)

      return NextResponse.json(
        { ok: false, motivo: eLaChiave(errore) ? 'chiave rifiutata' : 'lettura fallita' },
        { status: eLaChiave(errore) ? 503 : 502 },
      )
    }
  }

  const file = modulo.get('volantino')

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ ok: false, motivo: 'manca il PDF' }, { status: 400 })
  }

  if (file.size > MASSIMO) {
    return NextResponse.json({ ok: false, motivo: 'PDF troppo grande' }, { status: 413 })
  }

  try {
    const esito = await importaVolantino(await file.arrayBuffer(), {
      ...meta,
      nomeFile: meta.nomeFile ?? file.name,
    })

    // Zero offerte non e' un errore di trasporto: e' un volantino che il
    // lettore non ha saputo leggere, e va detto con parole diverse.
    return NextResponse.json({ ok: true, ...esito }, { status: esito.quante > 0 ? 200 : 422 })
  } catch (errore) {
    console.error('import del volantino fallito:', errore)

    return NextResponse.json({ ok: false, motivo: 'import fallito' }, { status: 500 })
  }
}
