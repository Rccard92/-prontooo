'use client'

/**
 * L'ultima rete: si e' rotta anche la cornice, quindi niente fogli di stile e
 * niente componenti. I colori sono scritti a mano, gli stessi di globals.css.
 */
export default function ErroreGlobale({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  const bottone = {
    display: 'block',
    width: '100%',
    minHeight: 52,
    border: 0,
    borderRadius: 26,
    background: '#C8F25C',
    color: '#0A2E20',
    font: 'inherit',
    fontWeight: 700,
    cursor: 'pointer',
  } as const

  return (
    <html lang="it">
      <body
        style={{
          margin: 0,
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          background: '#0A2E20',
          color: '#fff',
          fontFamily: 'system-ui, sans-serif',
          fontSize: 17,
          lineHeight: 1.45,
        }}
      >
        <title>èProntooo</title>
        <main style={{ maxWidth: 360, padding: 24, textAlign: 'center' }}>
          <h1 style={{ fontSize: 28, lineHeight: 1.1 }}>Si è rotto qualcosa</h1>
          <p>Quello che avevi già salvato c’è ancora. Riprova.</p>
          <button type="button" onClick={() => retry()} style={bottone}>
            Riprova
          </button>
          {error.digest ? <p style={{ opacity: 0.7, fontSize: 14 }}>Guasto {error.digest}</p> : null}
        </main>
      </body>
    </html>
  )
}
