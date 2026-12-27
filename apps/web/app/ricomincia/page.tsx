import { revalidatePath } from 'next/cache'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { ricomincia } from '@/lib/accesso/ricomincia'
import { utenteCorrente, utenteObbligatorio } from '@/lib/accesso/sessione'

import { Invia } from '../componenti/invia'
import { Avviso, Pagina, Riquadro, Testata } from '../componenti/ui'

export const dynamic = 'force-dynamic'

async function cancellaTutto(dati: FormData) {
  'use server'

  const utenteId = await utenteObbligatorio()

  if (dati.get('sicuro') !== 'si') redirect('/ricomincia?manca=1')

  await ricomincia(utenteId)
  revalidatePath('/', 'layout')
  redirect('/benvenuto/corpo')
}

export default async function Ricomincia({
  searchParams,
}: {
  searchParams: Promise<{ manca?: string }>
}) {
  const utente = await utenteCorrente()

  if (!utente) redirect('/entra')

  const manca = (await searchParams).manca === '1'

  return (
    <Pagina attiva="profilo">
      <Testata
        titolo="Ricomincia da zero"
        torna={{ href: '/profilo', nome: 'Profilo' }}
        sotto={`Cancella quello che c’è nel pannello di ${utente.nome} e ti riporta alla prima schermata, come se ti fossi appena iscritto.`}
      />

      <Riquadro titolo="Sparisce" icona="cestino" className="mt-5">
        <p>
          Il profilo, il peso, la salute, i supermercati, le ricette tenute e scartate, le giornate, la
          dispensa, la spesa, i prezzi, le ricette che hai scritto tu e i promemoria.
        </p>
      </Riquadro>
      <Riquadro titolo="Resta" icona="lucchetto" className="mt-4">
        <p>
          Il tuo accesso con email e password, il catalogo delle ricette, i volantini e i pannelli
          degli altri. Se dividi la casa con qualcuno, la dispensa comune resta a loro.
        </p>
      </Riquadro>

      <form action={cancellaTutto} className="mt-6 grid gap-4">
        <label className="scelta">
          <span className="flex-1 font-bold">Ho capito: non si può tornare indietro.</span>
          <input type="checkbox" name="sicuro" value="si" className="spunta" />
        </label>
        {manca ? <Avviso tono="rosso">Spunta la casella per confermare.</Avviso> : null}
        <Invia attesa="Cancello…" className="bottone w-full bg-pomodoro bg-none">
          Cancella tutto e ricomincia
        </Invia>
      </form>
      <p className="mt-2 text-center">
        <Link href="/profilo" className="bottone-testo">
          Lascia tutto com&rsquo;è
        </Link>
      </p>
    </Pagina>
  )
}
