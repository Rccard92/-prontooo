import { utenteConProfilo } from '@/lib/accesso/sessione'
import { luogoPerReparto } from '@/lib/dispensa/modello'
import { oggi } from '@/lib/giornata/componi'
import { leggiAlimenti } from '@/lib/profilo/leggi'

import { Pagina, Testata } from '../../componenti/ui'

import { Aggiungi } from './aggiungi'

export const dynamic = 'force-dynamic'

export default async function PaginaAggiungi() {
  await utenteConProfilo()

  const vocabolario = (await leggiAlimenti()).map((a) => ({
    id: a.id,
    nome: a.nome,
    unita: a.unita,
    luogo: luogoPerReparto(a.reparto),
  }))

  return (
    <Pagina attiva="dispensa">
      <Testata
        torna={{ href: '/dispensa', nome: 'Torna alla dispensa' }}
        titolo="Cosa metti via"
        sotto="Una cosa dopo l’altra: salvi e resti qui."
      />
      <Aggiungi vocabolario={vocabolario} oggi={oggi()} />
    </Pagina>
  )
}
