import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // packages/db viene pubblicato come sorgente TypeScript, non compilato
  transpilePackages: ['@prontooo/db'],
  // il monorepo sta due livelli sopra: serve a Next per tracciare i file
  outputFileTracingRoot: new URL('../../', import.meta.url).pathname,
  poweredByHeader: false,
  // Le foto arrivano gia' rimpicciolite dal telefono, ma il limite predefinito
  // e' un mega e uno scontrino lungo lo passa.
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
}

export default nextConfig
