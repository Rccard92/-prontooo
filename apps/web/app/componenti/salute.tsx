import { CONDIZIONI, chiaveRegola } from '@/lib/nutrizione/condizioni'
import { ATTENUAZIONI } from '@/lib/nutrizione/attenuazioni'
import { ALLERGIE, type Esclusione, SCELTE } from '@/lib/nutrizione/impostazioni'

import { Avviso } from './ui'

/**
 * Le due schermate che parlano di salute, scritte una volta sola.
 *
 * Le usano il benvenuto e il profilo. Sono la stessa cosa e devono restare la
 * stessa cosa: se le regole di Hashimoto si scrivono in due posti, prima o
 * poi in uno dei due ne manca una.
 */

/**
 * Le patologie, con le loro regole chiuse dentro finche' non le accendi.
 *
 * Prima le regole stavano sempre in vista e gia' spuntate, anche sotto una
 * condizione spenta: sembravano attive quando non lo erano. Adesso la
 * fisarmonica si apre quando spunti la patologia, e le regole dentro sono
 * gia' spuntate perche' quelle sono i suggerimenti - togliere una spunta li'
 * vuol dire "questa a me non convince", che e' una cosa diversa dal non aver
 * ancora scelto.
 *
 * Si apre senza una riga di JavaScript: la scheda guarda se dentro c'e' la sua
 * casella accesa (`:has`) e mostra il pannello. Questa pagina e' un componente server, e per
 * aprire un accordion non vale la pena di renderla altro.
 */
export function Condizioni({
  accese,
  regoleSpente,
}: {
  accese: string[]
  regoleSpente: string[]
}) {
  return (
    <div className="flex flex-col gap-2.5">
      {CONDIZIONI.map((c) => (
        <div key={c.id} className="scelta group flex-wrap gap-y-0">
          <label htmlFor={`condizione-${c.id}`} className="flex w-full items-center gap-3.5 select-none">
            <span className="min-w-0 flex-1">
              <span className="block leading-snug font-bold">{c.nome}</span>
              <span className="mt-0.5 block text-sm leading-snug text-fumo">{c.spiega}</span>
            </span>
            <input
              type="checkbox"
              id={`condizione-${c.id}`}
              name={`condizione-${c.id}`}
              value="si"
              defaultChecked={accese.includes(c.id)}
              data-condizione
              className="spunta"
            />
          </label>

          <div className="hidden w-full pt-4 pb-1 group-has-[[data-condizione]:checked]:block">
            <p className="nome-campo text-sm">Cosa cambia nel piano</p>

            <div className="flex flex-col gap-2">
              {c.regole.map((r) => (
                <label key={r.id} className="flex items-start gap-3 rounded-[1rem] bg-bianco p-3">
                  <input
                    type="checkbox"
                    name={`regola-${chiaveRegola(c.id, r.id)}`}
                    value="si"
                    defaultChecked={!regoleSpente.includes(chiaveRegola(c.id, r.id))}
                    className="spunta size-6"
                  />
                  <span className="min-w-0">
                    <span className="block text-[0.9375rem] leading-snug font-bold">{r.cosaFa}</span>
                    <span className="mt-0.5 block text-sm leading-snug text-fumo">{r.quantoSiSa}</span>
                  </span>
                </label>
              ))}
            </div>

            {(c.esclusioniSuggerite ?? []).map((e) => (
              <Avviso key={e.etichetta} className="mt-2.5 text-sm">
                {e.perche}
              </Avviso>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

/**
 * Allergie e intolleranze da una parte, scelte dall'altra: si leggono in due
 * modi diversi, anche se nel piano fanno la stessa cosa.
 *
 * Cosa togliere - e, per due etichette, cosa fare invece di toglierlo.
 *
 * Il glutine e il lattosio non sono come il pesce. Fra "mangio tutto" e "via
 * per sempre" c'e' il caso piu' comune di tutti: gli esami dicono che non sei
 * celiaco ma quando esageri con pasta e pane stai gonfio, oppure il lattosio
 * ti da' fastidio ma la mozzarella senza lattosio sta al banco accanto.
 *
 * Per quelle due la domanda ha tre risposte invece di due. Per tutte le altre
 * resta la casella, perche' una via di mezzo fra "mangio il pesce" e "non
 * mangio il pesce" non esiste.
 */
export function CosaTogliere({
  esclusioni,
  attenuazioni,
  suggerite = [],
}: {
  esclusioni: string[]
  attenuazioni: string[]
  /** Etichette che una condizione accesa propone: si evidenziano, non si spuntano. */
  suggerite?: { etichetta: string; perche: string; condizione: string }[]
}) {
  const blocco = (titolo: string, voci: Esclusione[]) => (
    <fieldset>
      <legend className="nome-campo">{titolo}</legend>
      <div className="flex flex-col gap-2.5">{voci.map(riga)}</div>
    </fieldset>
  )

  return (
    <div className="grid gap-7">
      {blocco('Mi fanno male', ALLERGIE)}
      {blocco('Come scelgo di mangiare', SCELTE)}
    </div>
  )

  function riga(e: Esclusione) {
    const proposta = suggerite.find((s) => s.etichetta === e.id)
    const viaDiMezzo = ATTENUAZIONI.find((a) => a.etichetta === e.id)

    const intestazione = (
      <span className="min-w-0 flex-1">
        <span className="block leading-snug font-bold">{e.nome}</span>
        <span className="mt-0.5 block text-sm leading-snug text-fumo">{e.spiega}</span>
        {proposta ? (
          <span className="mt-2 block rounded-[0.875rem] bg-limone-tenue px-3 py-2 text-sm leading-snug">
            <strong>{proposta.condizione}:</strong> {proposta.perche}
          </span>
        ) : null}
      </span>
    )

    if (!viaDiMezzo) {
      return (
        <label key={e.id} className="scelta">
          {intestazione}
          <input
            type="checkbox"
            name={`esclusione-${e.id}`}
            value="si"
            defaultChecked={esclusioni.includes(e.id)}
            className="spunta"
          />
        </label>
      )
    }

    // Tre risposte: normale, la via di mezzo, via per sempre. Il valore
    // sta su un gruppo di radio perche' sono davvero alternative - non
    // si puo' insieme ridurre il glutine e non averlo.
    const scelto = esclusioni.includes(e.id)
      ? 'togli'
      : attenuazioni.includes(e.id)
        ? 'attenua'
        : 'no'

    const opzioni = [
      { id: 'no', nome: 'Lo mangio', spiega: 'Nessun cambiamento.' },
      { id: 'attenua', nome: viaDiMezzo.nome, spiega: viaDiMezzo.cosaFa },
      { id: 'togli', nome: 'Toglilo del tutto', spiega: 'Non comparirà mai, da nessuna parte.' },
    ]

    return (
      <fieldset key={e.id} className="rounded-controllo bg-fondo p-4">
        <legend className="sr-only">{e.nome}</legend>
        <div className="flex">{intestazione}</div>

        <div className="mt-3 flex flex-col gap-2">
          {opzioni.map((o) => (
            <label key={o.id} className="scelta px-3.5">
              <span className="min-w-0 flex-1">
                <span className="block text-[0.9375rem] leading-snug font-bold">{o.nome}</span>
                <span className="block text-sm leading-snug text-fumo">{o.spiega}</span>
              </span>
              <input
                type="radio"
                name={`modo-${e.id}`}
                value={o.id}
                defaultChecked={scelto === o.id}
                className="spunta"
              />
            </label>
          ))}
        </div>

        <p className="mt-3 text-sm leading-snug text-fumo">{viaDiMezzo.quantoSiSa}</p>
      </fieldset>
    )
  }
}
