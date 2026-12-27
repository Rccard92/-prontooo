import type { Metadata } from 'next'
import { Bricolage_Grotesque, Figtree } from 'next/font/google'

import './globals.css'
import { RegistraSw } from './componenti/registra-sw'

const figtree = Figtree({
  subsets: ['latin'],
  variable: '--font-figtree',
  display: 'swap',
})

// Per il marchio, i titoli e i numeri grandi: largo, un po' storto, riconoscibile.
const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-bricolage',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'èProntooo',
  description: 'Pianifica la settimana, fai la lista, compra dove conviene.',
  applicationName: 'èProntooo',
  appleWebApp: { capable: true, title: 'èProntooo', statusBarStyle: 'default' },
  icons: {
    icon: [
      { url: '/favicon.png', sizes: '32x32', type: 'image/png' },
      { url: '/icona-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
}

export const viewport = {
  themeColor: '#e6f6cf',
  // Sul telefono l'app sta sotto la tacca e sopra la barra di casa.
  viewportFit: 'cover' as const,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${figtree.variable} ${bricolage.variable}`}>
      <body className="min-h-dvh antialiased">
        {children}
        <RegistraSw />
      </body>
    </html>
  )
}
