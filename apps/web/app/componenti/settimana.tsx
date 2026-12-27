import { GIORNI } from '@/lib/profilo/leggi'

/** I sette giorni da spuntare, in una riga sola. */
export function GiorniFuori({ scelti }: { scelti: number[] }) {
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {GIORNI.map((g, i) => (
        <label key={g} title={g} className="gettone min-h-12 rounded-[1rem] px-0 text-sm font-bold">
          <input
            type="checkbox"
            name={`fuori-${i}`}
            value="si"
            defaultChecked={scelti.includes(i)}
            aria-label={g}
            className="sr-only"
          />
          {g.slice(0, 3)}
        </label>
      ))}
    </div>
  )
}
