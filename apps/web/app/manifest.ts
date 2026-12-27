import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'èProntooo',
    short_name: 'èProntooo',
    description: 'Pianifica la settimana, fai la lista, compra dove conviene.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F2F8F0',
    theme_color: '#0A7D48',
    lang: 'it',
    orientation: 'portrait',
    icons: [
      { src: '/icona-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icona-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icona-piena.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    // "Condividi" da un sito di ricette porta il link qui dentro. GET, e la
    // pagina non salva niente da sola: riempie il campo e aspetta il tocco.
    share_target: {
      action: '/importa',
      method: 'GET',
      enctype: 'application/x-www-form-urlencoded',
      params: { title: 'titolo', text: 'testo', url: 'url' },
    },
    shortcuts: [
      { name: 'La spesa', short_name: 'Spesa', url: '/spesa' },
      { name: 'La dispensa', short_name: 'Dispensa', url: '/dispensa' },
    ],
  }
}
