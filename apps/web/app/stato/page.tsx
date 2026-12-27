import { count, desc } from 'drizzle-orm'

import { allergeni, battiti, db } from '@prontooo/db'

import { type StatoChiave, statoChiave } from '@/lib/chiave'

import type { NomeIcona } from '../componenti/icone'
import { Bollo, Pagina, Testata } from '../componenti/ui'

export const dynamic = 'force-dynamic'

type Voce = {
  nome: string
  valore: string
  esito: 'ok' | 'attesa' | 'rotto'
}

const orologio = new Intl.DateTimeFormat('it-IT', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Rome',
})

async function leggiStato(): Promise<Voce[]> {
  try {
    const connessione = db()

    const [conteggio] = await connessione.select({ n: count() }).from(allergeni)
    const [ultimo] = await connessione
      .select()
      .from(battiti)
      .orderBy(desc(battiti.registratoIl))
      .limit(1)

    return [
      {
        nome: 'Database Postgres',
        valore: `collegato, ${conteggio?.n ?? 0} allergeni in tabella`,
        esito: 'ok',
      },
      ultimo
        ? {
            nome: 'Worker di ingestione',
            valore: `ultimo giro ${orologio.format(ultimo.registratoIl)}`,
            esito: 'ok',
          }
        : {
            nome: 'Worker di ingestione',
            valore: 'non ha ancora lasciato un battito',
            esito: 'attesa',
          },
    ]
  } catch (errore) {
    // Il dettaglio resta nei log di Railway: un errore di connessione contiene
    // host e utente del database, e non e' roba da mettere su una pagina.
    console.error('lettura stato impianto fallita:', errore)

    return [
      { nome: 'Database Postgres', valore: 'non risponde, guarda i log', esito: 'rotto' },
      { nome: 'Worker di ingestione', valore: 'non verificabile senza database', esito: 'attesa' },
    ]
  }
}

const segno: Record<Voce['esito'], { icona: NomeIcona; luce: string }> = {
  ok: { icona: 'spunta', luce: 'bg-basilico text-bianco' },
  attesa: { icona: 'orologio', luce: 'bg-limone text-inchiostro' },
  rotto: { icona: 'croce', luce: 'bg-pomodoro text-bianco' },
}

function Riga({ voce }: { voce: Voce }) {
  return (
    <div className="flex min-h-18 items-center gap-3.5 px-4 py-3">
      <Bollo icona={segno[voce.esito].icona} luce={segno[voce.esito].luce} />
      <div className="min-w-0">
        <dt className="font-bold">{voce.nome}</dt>
        <dd className="cifre text-[0.9375rem] text-fumo">{voce.valore}</dd>
      </div>
    </div>
  )
}

const CHIAVE: Record<StatoChiave, Voce> = {
  buona: { nome: 'Lettura con Anthropic', valore: 'accesa', esito: 'ok' },
  manca: { nome: 'Lettura con Anthropic', valore: 'spenta, manca la chiave', esito: 'attesa' },
  rifiutata: {
    nome: 'Lettura con Anthropic',
    valore: 'chiave rifiutata: niente foto, volantini e ricette nuove',
    esito: 'rotto',
  },
}

export default async function Stato() {
  const [voci, chiave] = await Promise.all([leggiStato(), statoChiave()])
  const stato = [...voci, CHIAVE[chiave]]

  return (
    <Pagina>
      <Testata
        titolo="Stato dell’impianto"
        sotto="Non è l’app: è la prova che quello che sta sotto regge."
      />
      <dl className="scheda mt-5 divide-y divide-bordo overflow-hidden">
        <Riga voce={{ nome: 'Applicazione web', valore: 'in linea', esito: 'ok' }} />
        {stato.map((voce) => (
          <Riga key={voce.nome} voce={voce} />
        ))}
      </dl>
    </Pagina>
  )
}
