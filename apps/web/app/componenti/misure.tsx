/** I dati del corpo, uguali nel benvenuto e nel profilo. */
export function Sesso({ scelto }: { scelto: string | undefined }) {
  return (
    <fieldset>
      <legend className="nome-campo">Sesso</legend>
      <div className="grid grid-cols-2 gap-3">
        {[
          ['uomo', 'Uomo'],
          ['donna', 'Donna'],
        ].map(([valore, nome]) => (
          <label key={valore} className="scelta">
            <span className="flex-1 font-bold">{nome}</span>
            <input
              type="radio"
              name="sesso"
              value={valore}
              required
              defaultChecked={scelto === valore}
              className="spunta"
            />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Un numero grande con la sua unita' accanto. Senza `min` accetta i decimali. */
export function Misura({
  nome,
  etichetta,
  unita,
  valore,
  min,
  max,
}: {
  nome: string
  etichetta: string
  unita: string
  valore: number | undefined
  min?: number
  max?: number
}) {
  return (
    <label className="block">
      <span className="nome-campo">{etichetta}</span>
      <span className="relative block">
        <input
          type={min === undefined ? 'text' : 'number'}
          inputMode={min === undefined ? 'decimal' : 'numeric'}
          name={nome}
          min={min}
          max={max}
          required
          defaultValue={valore ?? ''}
          className="campo cifre min-h-16 pr-14 font-marchio text-2xl font-bold tracking-[-0.02em]"
        />
        <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-[0.9375rem] font-semibold text-fumo">
          {unita}
        </span>
      </span>
    </label>
  )
}
