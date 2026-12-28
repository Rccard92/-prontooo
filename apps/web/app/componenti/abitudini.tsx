import type { Abitudini } from '@/lib/giornata/abitudini'
import { GIORNI } from '@/lib/profilo/leggi'

/** La sera della pizza e il pranzo della domenica. Uguale nel benvenuto e nel profilo. */
export function LeTueAbitudini({ scelte }: { scelte: Abitudini }) {
  const pizza = scelte.pizza ?? null

  return (
    <div className="grid gap-5">
      <fieldset>
        <legend className="nome-campo">La sera della pizza</legend>
        <div className="grid grid-cols-4 gap-1.5">
          {[null, ...GIORNI.keys()].map((giorno) => (
            <label key={giorno ?? 'mai'} className="gettone min-h-12 justify-center rounded-[1rem] px-0 text-sm font-bold">
              <input
                type="radio"
                name="pizza"
                value={giorno === null ? 'mai' : String(giorno)}
                defaultChecked={giorno === pizza}
                aria-label={giorno === null ? 'Mai' : GIORNI[giorno]}
                className="sr-only"
              />
              {giorno === null ? 'Mai' : GIORNI[giorno]!.slice(0, 3)}
            </label>
          ))}
        </div>
        <p className="mt-2.5 text-[0.9375rem] text-fumo">
          Quel giorno gli altri pasti sono più leggeri, così il conto torna lo stesso.
        </p>
      </fieldset>

      <label className="scelta">
        <span className="min-w-0 flex-1">
          <span className="block font-bold">Il pranzo della domenica</span>
          <span className="block text-[0.9375rem] leading-snug text-fumo">
            Un primo e un secondo a pranzo, e la sera leggeri.
          </span>
        </span>
        <input type="checkbox" name="domenica" value="si" defaultChecked={scelte.domenica === true} className="spunta" />
      </label>
    </div>
  )
}
