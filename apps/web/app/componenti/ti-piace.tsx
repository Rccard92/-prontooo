import { rispondiIngrediente } from '../azioni-giornata'
import { Icona } from './icone'
import { Invia } from './invia'

/**
 * Una domanda sola, su un ingrediente che non ti ho mai chiesto.
 *
 * Il si' lo ricorda, il no cambia subito il piatto. Funziona senza una riga di
 * JavaScript: sono due moduli.
 */
export function TiPiace({
  nome,
  children,
  altre = 0,
  className = '',
}: {
  nome: string
  /** Dove sta: "E' dentro la zuppa di domani". */
  children: React.ReactNode
  /** Quante domande restano dopo questa. */
  altre?: number
  className?: string
}) {
  return (
    <section
      aria-label="Una domanda"
      className={`rounded-[1.75rem] bg-limone-tenue p-5 text-inchiostro ${className}`}
    >
      <h2 className="font-marchio text-xl leading-tight font-bold tracking-[-0.02em]">{nome}: ti piace?</h2>
      <p className="mt-1.5 text-[0.9375rem] leading-snug">{children}</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <form action={rispondiIngrediente}>
          <input type="hidden" name="ingrediente" value={nome} />
          <input type="hidden" name="risposta" value="si" />
          <Invia attesa="Salvo…" className="bottone w-full px-3">
            <Icona nome="spunta" className="size-4.5" strokeWidth={2.6} />
            Sì
          </Invia>
        </form>
        <form action={rispondiIngrediente}>
          <input type="hidden" name="ingrediente" value={nome} />
          <input type="hidden" name="risposta" value="no" />
          <Invia attesa="Cambio…" className="bottone-chiaro min-h-13 w-full px-3 whitespace-nowrap">
            <Icona nome="cambia" className="size-4.5" />
            No, cambialo
          </Invia>
        </form>
      </div>
      {altre > 0 ? (
        <p className="cifre mt-3 text-sm text-fumo">
          {altre === 1 ? 'Poi ce n’è un’altra.' : `Poi ce ne sono altre ${altre}.`}
        </p>
      ) : null}
    </section>
  )
}
