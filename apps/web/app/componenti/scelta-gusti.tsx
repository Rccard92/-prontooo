'use client'

import { useState } from 'react'

import { Icona, type NomeIcona } from './icone'

const semplice = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

/**
 * Cosa non ti piace: prima i soliti sospetti, poi una ricerca, e in fondo
 * tutto il resto chiuso per categoria.
 *
 * Le caselle sono vere e stanno sempre nel modulo, anche quelle nascoste
 * dalla ricerca: quello che si salva e' quello che e' spuntato.
 */
export function SceltaGusti({
  scelti,
  insieme,
  gruppi,
  pesanti,
  tutte,
}: {
  scelti: string[]
  insieme: { id: string; nome: string; dentro: string[] }[]
  gruppi: { id: string; nome: string; icona: NomeIcona; voci: string[] }[]
  pesanti: { nome: string; n: number }[]
  tutte: number
}) {
  const [no, setNo] = useState(() => new Set(scelti))
  const [testo, setTesto] = useState('')
  const cerca = semplice(testo)

  const cambia = (nomi: string[], togli: boolean) =>
    setNo((prima) => {
      const dopo = new Set(prima)

      nomi.forEach((n) => (togli ? dopo.add(n) : dopo.delete(n)))

      return dopo
    })

  const visibili = new Set(gruppi.flatMap((g) => g.voci))
  const trova = (nome: string) => cerca === '' || semplice(nome).includes(cerca)
  const interi = insieme.filter((t) => t.dentro.every((n) => no.has(n)))
  const coperti = new Set(interi.flatMap((t) => t.dentro))
  const tolti = [
    ...interi.map((t) => ({ nome: t.nome, dentro: t.dentro })),
    ...[...no].filter((n) => visibili.has(n) && !coperti.has(n)).map((n) => ({ nome: n, dentro: [n] })),
  ]
  const costano = pesanti.filter((p) => no.has(p.nome)).sort((a, b) => b.n - a.n)

  return (
    <div>
      {/* Quello che hai tolto da un'altra parte (il merluzzo, se poi hai tolto
          tutto il pesce) qui non si vede, ma non si dimentica. */}
      {[...no]
        .filter((n) => !visibili.has(n))
        .map((n) => (
          <input key={n} type="hidden" name="evita" value={n} />
        ))}

      <div className="relative">
        <Icona
          nome="cerca"
          className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-fumo"
        />
        <input
          type="search"
          value={testo}
          onChange={(e) => setTesto(e.target.value)}
          // Invio qui cerca, non salva il modulo.
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.preventDefault()
          }}
          placeholder="Cerca un ingrediente"
          aria-label="Cerca un ingrediente che non ti piace"
          className="campo pl-12"
        />
      </div>

      {tolti.length > 0 ? (
        <div className="mt-4 rounded-[1.5rem] bg-lime-tenue p-4">
          <p className="cifre font-bold">
            {tolti.length === 1 ? 'Uno tolto' : `${tolti.length} tolti`}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {tolti.map((t) => (
              <button
                key={t.nome}
                type="button"
                onClick={() => cambia(t.dentro, false)}
                aria-label={`Rimetti ${t.nome}`}
                className="gettone bg-bosco px-3.5 whitespace-normal text-lime shadow-none"
              >
                {t.nome}
                <Icona nome="croce" className="size-4" strokeWidth={2.6} />
              </button>
            ))}
          </div>
          {costano.length > 0 ? (
            <p className="cifre mt-3 text-sm leading-snug text-fumo">
              {costano
                .slice(0, 2)
                .map((p) => `${p.nome}: ${p.n.toLocaleString('it-IT')} ricette`)
                .join(', ')}{' '}
              in meno, su {tutte.toLocaleString('it-IT')}. Se in mezzo ad altro lo mangi, conviene
              rimetterlo.
            </p>
          ) : null}
        </div>
      ) : null}

      <fieldset className={cerca ? 'hidden' : 'mt-6'}>
        <legend className="nome-campo">Quelli che si tolgono più spesso</legend>
        <div className="flex flex-wrap gap-2">
          {insieme.map((t) => (
            <label key={t.id} className="gettone">
              <input
                type="checkbox"
                name={`evita-insieme-${t.id}`}
                value="si"
                checked={t.dentro.every((n) => no.has(n))}
                onChange={(e) => cambia(t.dentro, e.target.checked)}
                className="sr-only"
              />
              {t.nome}
            </label>
          ))}
        </div>
        <p className="mt-3 text-sm leading-snug text-fumo">
          Se una cosa fa il piatto, la ricetta non te la propongo. Se insaporisce e basta, come
          l&rsquo;aglio nel soffritto, la ricetta resta e ti dico di farne a meno.
        </p>
      </fieldset>

      <div className={cerca ? 'mt-5' : 'mt-7'}>
        <p className={cerca ? 'sr-only' : 'nome-campo'}>Tutti gli altri</p>
        <div className="grid gap-2">
          {gruppi.map((g) => {
            const trovati = g.voci.filter(trova)
            const quanti = g.voci.filter((n) => no.has(n)).length

            return (
              <details
                key={g.id}
                open={cerca !== ''}
                className={`group/tipo rounded-[1.25rem] bg-bianco shadow-[inset_0_0_0_1.5px_var(--color-bordo)] ${trovati.length === 0 ? 'hidden' : ''}`}
              >
                <summary className="flex min-h-14 items-center gap-3 px-4">
                  <Icona nome={g.icona} className="size-5 text-basilico" />
                  <span className="flex-1 font-bold">{g.nome}</span>
                  {quanti > 0 ? (
                    <span className="cifre pillola bg-lime text-bosco">
                      {quanti === 1 ? '1 tolto' : `${quanti} tolti`}
                    </span>
                  ) : null}
                  <Icona
                    nome="giu"
                    className="size-4.5 text-fumo transition-transform group-open/tipo:rotate-180"
                    strokeWidth={2.2}
                  />
                </summary>
                <div className="flex flex-wrap gap-2 px-4 pt-1 pb-4">
                  {g.voci.map((nome) => (
                    <label
                      key={nome}
                      className={`gettone px-3.5 whitespace-normal ${trova(nome) ? '' : 'hidden'}`}
                    >
                      <input
                        type="checkbox"
                        name="evita"
                        value={nome}
                        checked={no.has(nome)}
                        onChange={(e) => cambia([nome], e.target.checked)}
                        className="sr-only"
                      />
                      {nome}
                    </label>
                  ))}
                </div>
              </details>
            )
          })}
        </div>
        {cerca && !gruppi.some((g) => g.voci.some(trova)) ? (
          <p className="rounded-[1.25rem] bg-bianco px-4 py-4 text-[0.9375rem] text-fumo">
            Questo non ce l&rsquo;ho in elenco. Prova con una parola più corta, o col nome più comune.
          </p>
        ) : null}
      </div>
    </div>
  )
}
