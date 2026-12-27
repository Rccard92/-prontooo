import { utenteConProfilo } from '@/lib/accesso/sessione'
import { leggiAlimenti } from '@/lib/profilo/leggi'

import { Pagina, Testata } from '../../componenti/ui'

import { LeggiFoto } from './leggi'

export const dynamic = 'force-dynamic'

export default async function PaginaFoto() {
  await utenteConProfilo()

  return (
    <Pagina attiva="dispensa">
      <Testata
        torna={{ href: '/dispensa', nome: 'Torna alla dispensa' }}
        titolo="Fotografa"
        sotto="Una foto e leggo cosa c’è. Niente entra in dispensa finché non lo confermi."
      />
      <LeggiFoto vocabolario={(await leggiAlimenti()).map((a) => a.nome)} />
    </Pagina>
  )
}
