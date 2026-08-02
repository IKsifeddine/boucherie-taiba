'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Users, Truck, Banknote } from 'lucide-react'
import Image from 'next/image'

const nav = [
  { href: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { href: '/fournisseurs', label: 'Fournisseurs', icon: Users },
  { href: '/livraisons', label: 'Livraisons', icon: Truck },
  { href: '/paiements', label: 'Paiements', icon: Banknote },
]

export default function Sidebar() {
  const pathname = usePathname()
  return (
    <aside className="w-56 bg-white border-r border-gray-100 flex flex-col min-h-screen">
      <div className="px-4 py-4 border-b border-gray-100 flex items-center gap-3">
        <Image src="/logo.png" alt="Boucherie Taiba" width={40} height={40} className="object-contain" />
        <div>
          <p className="font-semibold text-gray-900 text-sm leading-tight">Boucherie</p>
          <p className="text-xs text-amber-700 font-medium">Taiba طيبة</p>
        </div>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                active
                  ? 'bg-red-50 text-red-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Icon size={17} />
              {label}
            </Link>
          )
        })}
      </nav>
      <div className="px-5 py-4 border-t border-gray-100">
        <p className="text-xs text-gray-400">v1.0</p>
      </div>
    </aside>
  )
}
