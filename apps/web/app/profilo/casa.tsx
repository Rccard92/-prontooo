import type { Casa } from '@/lib/casa/archivio'

import { Avviso, Riquadro } from '../componenti/ui'
import { apriCasa, entra, esci } from './casa-azioni'
import { CodiceInvito } from './codice'

export function CasaCondivisa({ casa, errore }: { casa: Casa | null; errore: boolean }) {
  if (casa) {
    const insieme = casa.persone.length > 1

    return (
      <Riquadro id="casa" titolo={casa.nome} icona="casa">
        <ul className="mb-4 flex flex-wrap gap-2">
          {casa.persone.map((p, i) => (
            <li key={p.id} className="flex items-center gap-2 rounded-full bg-fondo py-1 pr-4 pl-1 font-bold">
              <span
                aria-hidden="true"
                className={`foglia flex size-9 items-center justify-center font-marchio ${
                  ['luce-colazione', 'luce-pranzo', 'luce-merenda', 'luce-cena'][i % 4]
                }`}
              >
                {p.nome.slice(0, 1).toUpperCase()}
              </span>
              {p.nome}
            </li>
          ))}
        </ul>
        <p className="text-[0.9375rem] text-fumo">
          {insieme
            ? `Ci abitate in ${casa.persone.length}. Dispensa, spesa e ricette scritte da voi sono in comune; peso, salute e giornate restano di ognuno.`
            : 'Per ora ci sei solo tu. Passa questo codice a chi abita con te: lo scrive nel suo profilo.'}
        </p>
        <div className="mt-4">
          <CodiceInvito codice={casa.codice} />
        </div>
        <form action={esci} className="mt-2">
          <button type="submit" className="bottone-testo text-pomodoro">
            {insieme ? 'Esci: la dispensa resta a loro' : 'Chiudi la casa'}
          </button>
        </form>
      </Riquadro>
    )
  }

  return (
    <Riquadro
      id="casa"
      titolo="La casa"
      icona="casa"
      spiega="Con chi abita con te dividi dispensa e spesa: la lista somma i piani di tutti, e quello che uno finisce sparisce anche all’altro."
    >
      <form action={apriCasa} className="flex items-end gap-2">
        <label className="min-w-0 flex-1">
          <span className="nome-campo">Come si chiama</span>
          <input name="nome" defaultValue="Casa" maxLength={40} className="campo" />
        </label>
        <button type="submit" className="bottone-chiaro min-h-13">
          Crea la casa
        </button>
      </form>
      <form action={entra} className="mt-4 flex items-end gap-2">
        <label className="min-w-0 flex-1">
          <span className="nome-campo">Hai già un codice?</span>
          <input
            name="codice"
            required
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="ABCD2345"
            className="campo cifre uppercase"
          />
        </label>
        <button type="submit" className="bottone-chiaro min-h-13">
          Entra
        </button>
      </form>
      {errore ? (
        <Avviso tono="rosso" className="mt-3">
          Questo codice non apre nessuna casa. Ricontrolla le lettere.
        </Avviso>
      ) : null}
    </Riquadro>
  )
}
