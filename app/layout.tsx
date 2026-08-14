import type { Metadata } from 'next'
import './globals.css'
import Sidebar from '@/components/Sidebar'

export const metadata: Metadata = {
  title: 'Boucherie Taiba – Gestion fournisseurs',
  description: 'Suivi des livraisons et paiements fournisseurs',
  icons: {
    icon: "/logo.png",
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="bg-gray-50 text-gray-900 font-sans">
        <div className="flex min-h-screen">
          <Sidebar />
          {/* pt-14 on mobile to account for fixed top bar */}
          <main className="flex-1 p-4 pt-20 lg:pt-0 lg:p-8 overflow-auto">
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}
