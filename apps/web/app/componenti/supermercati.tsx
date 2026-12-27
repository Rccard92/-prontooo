import type { Supermercato } from '@prontooo/db'

import { INSEGNE } from '@/lib/offerte/insegne'

import { Insegna } from './insegna'

/**
 * Dove fai la spesa, uguale nel benvenuto e nel profilo.
 *
 * Le insegne col volantino unico sono tessere da toccare. Le altre si aprono:
 * serve il link del tuo negozio, e chiederlo subito e' piu' onesto che
 * mostrare i prezzi di un altro. Si aprono senza JavaScript, come le
 * condizioni di salute.
 */
export function SceltaSupermercati({ scelti }: { scelti: Supermercato[] }) {
  const per = new Map(scelti.map((s) => [s.insegna, s]))
  const unici = INSEGNE.filter((i) => !i.perNegozio)
  const diZona = INSEGNE.filter((i) => i.perNegozio)

  return (
    <div className="flex flex-col gap-7">
      <fieldset>
        <legend className="nome-campo">Stesso volantino ovunque</legend>
        <div className="grid grid-cols-3 gap-2.5">
          {unici.map((i) => (
            <label
              key={i.id}
              className="scelta relative min-h-28 flex-col justify-center gap-2 rounded-[1.5rem] px-2 text-center"
            >
              <input
                type="checkbox"
                name={`supermercato-${i.id}`}
                value="si"
                defaultChecked={per.has(i.nome)}
                className="spunta absolute top-2 right-2 size-5.5 opacity-0 checked:opacity-100"
              />
              <Insegna nome={i.nome} className="size-12" />
              <span className="text-[0.9375rem] font-bold">{i.nome}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="nome-campo mb-1">Cambiano da negozio a negozio</legend>
        <p className="mb-3 text-[0.9375rem] text-fumo">
          Per i prezzi veri mi serve il link del volantino del tuo negozio. Se non ce l&rsquo;hai,
          spunta lo stesso: lo aggiungi dopo.
        </p>
        <div className="flex flex-col gap-2">
          {diZona.map((i) => (
            <div key={i.id} className="scelta group flex-wrap gap-y-0">
              <label className="flex min-h-8 w-full items-center gap-3.5">
                <Insegna nome={i.nome} className="size-10 text-base" />
                <span className="flex-1 font-bold">{i.nome}</span>
                <input
                  type="checkbox"
                  name={`supermercato-${i.id}`}
                  value="si"
                  defaultChecked={per.has(i.nome)}
                  className="spunta"
                />
              </label>
              <div className="hidden w-full gap-3 pt-3 pb-1 group-has-[input:checked]:grid">
                <label>
                  <span className="nome-campo text-sm">Quale negozio</span>
                  <input
                    name={`negozio-${i.id}`}
                    maxLength={80}
                    autoComplete="off"
                    placeholder="Via Roma"
                    defaultValue={per.get(i.nome)?.negozio ?? ''}
                    className="campo"
                  />
                </label>
                <label>
                  <span className="nome-campo text-sm">Link del volantino</span>
                  <input
                    name={`link-${i.id}`}
                    maxLength={500}
                    inputMode="url"
                    autoCapitalize="none"
                    autoComplete="off"
                    placeholder={`${i.domini[0]}/…`}
                    defaultValue={per.get(i.nome)?.url ?? ''}
                    className="campo"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
