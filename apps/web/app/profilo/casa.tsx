import type { Casa } from '@/lib/casa/archivio'

import { CodiceInvito } from './codice'
import { apriCasa, entra, esci } from './casa-azioni'

const campo =
  'rounded-controllo min-w-0 flex-1 border border-bordo bg-fondo px-3 py-2 text-base text-inchiostro outline-none focus:border-basilico'

export function CasaCondivisa({ casa, errore }: { casa: Casa | null; errore: boolean }) {
  return (
    <section id="casa" className="scheda mt-6 p-5">
      <h2 className="font-marchio text-xl text-inchiostro">{casa ? casa.nome : 'La casa'}</h2>

      {casa ? (
        <>
          <p className="mt-1 text-sm text-fumo">
            {casa.persone.length > 1
              ? `Ci abitate in ${casa.persone.length}: ${casa.persone.map((p) => p.nome).join(', ')}. Dispensa, spesa e ricette scritte da voi sono in comune.`
              : 'Per ora ci sei solo tu. Passa questo codice a chi abita con te: lo scrive nel suo profilo.'}
          </p>
          <div className="mt-3">
            <CodiceInvito codice={casa.codice} />
          </div>
          <p className="mt-3 text-sm text-fumo">
            Peso, salute, ricette tenute e giornate restano di ognuno.
          </p>
          <form action={esci} className="mt-3">
            <button type="submit" className="text-sm font-semibold text-pomodoro">
              {casa.persone.length > 1 ? 'Esci: la dispensa resta a loro' : 'Chiudi la casa'}
            </button>
          </form>
        </>
      ) : (
        <>
          <p className="mt-1 text-sm text-fumo">
            Con chi abita con te dividi dispensa e spesa: la lista somma i piani di tutti, e quello
            che uno finisce sparisce anche all&rsquo;altro.
          </p>
          <form action={apriCasa} className="mt-4 flex gap-2">
            <input name="nome" defaultValue="Casa" aria-label="Nome della casa" maxLength={40} className={campo} />
            <button type="submit" className="bottone-chiaro">
              Crea la casa
            </button>
          </form>
          <form action={entra} className="mt-3 flex gap-2">
            <input
              name="codice"
              required
              autoComplete="off"
              autoCapitalize="characters"
              placeholder="Codice ricevuto"
              aria-label="Codice della casa"
              className={`${campo} cifre uppercase`}
            />
            <button type="submit" className="bottone-chiaro">
              Entra
            </button>
          </form>
          {errore ? (
            <p role="alert" className="mt-2 text-sm font-semibold text-pomodoro">
              Questo codice non apre nessuna casa. Ricontrolla le lettere.
            </p>
          ) : null}
        </>
      )}
    </section>
  )
}
