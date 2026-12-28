import Link from 'next/link'

import { Vuoto } from './componenti/ui'

export default function NonTrovata() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-5 py-10">
      <Vuoto
        icona="cerca"
        titolo="Questa pagina non c’è"
        testo="Forse è stata cancellata, o il link è vecchio."
      >
        <Link href="/" className="bottone bottone-lime w-full">
          Torna a oggi
        </Link>
      </Vuoto>
    </main>
  )
}
