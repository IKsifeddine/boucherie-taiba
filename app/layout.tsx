import type { Metadata } from 'next'
import { IBM_Plex_Sans, IBM_Plex_Mono } from 'next/font/google'
import './globals.css'
import Sidebar from '@/components/Sidebar'

const sans = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-plex-sans' })
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-plex-mono' })

export const metadata: Metadata = {
  title: 'Boucherie Taiba – Gestion fournisseurs',
  description: 'Suivi des livraisons et paiements fournisseurs',
  icons: {
    icon: '/logo.png',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${sans.variable} ${mono.variable}`}>
      <body className="bg-page text-ink font-sans antialiased">
        <div className="flex min-h-screen">
          <Sidebar />
          {/* pt-20 sur mobile pour la barre du haut fixe */}
          <main className="flex-1 min-w-0 px-4 pt-20 pb-12 lg:px-10 lg:pt-10">
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}
