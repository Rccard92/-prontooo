import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // packages/db viene pubblicato come sorgente TypeScript, non compilato
  transpilePackages: ['@prontooo/db'],
  // il monorepo sta due livelli sopra: serve a Next per tracciare i file
  outputFileTracingRoot: new URL('../../', import.meta.url).pathname,
  poweredByHeader: false,
  // Un volantino in PDF pesa trenta o quaranta mega. I limiti sono due e il
  // piu' basso vince in silenzio: il proxy tronca il corpo a dieci mega e chi
  // legge il modulo se lo trova a meta'. Vanno tenuti insieme, un po' sopra
  // MASSIMO_VOLANTINO (lib/offerte/limiti.ts).
  experimental: {
    serverActions: { bodySizeLimit: '65mb' },
    proxyClientMaxBodySize: '65mb',
  },
}

export default nextConfig
