'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Users, Truck, Banknote, Menu, X, LogOut } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'

const nav = [
  { href: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { href: '/fournisseurs', label: 'Fournisseurs', icon: Users },
  { href: '/livraisons', label: 'Livraisons', icon: Truck },
  { href: '/paiements', label: 'Paiements', icon: Banknote },
]

export default function Sidebar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    window.location.href = '/login'
  }

  const NavLinks = () => (
    <>
      {nav.map(({ href, label, icon: Icon }) => {
        const active = pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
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
    </>
  )

  return (
    <>
      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 bg-white border-b border-gray-100 flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <Image src="/logo.png" alt="Taiba" width={32} height={32} className="object-contain" />
          <span className="font-semibold text-sm text-gray-900">Boucherie Taiba</span>
        </div>
        <button onClick={() => setOpen(!open)} className="text-gray-600 p-1">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile overlay */}
      {open && (
        <div
          className="lg:hidden fixed inset-0 z-20 bg-black/30"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <div className={`lg:hidden fixed top-0 left-0 bottom-0 z-40 w-64 bg-white shadow-xl transform transition-transform duration-200 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="px-4 py-4 border-b border-gray-100 flex items-center gap-3 mt-12">
          <Image src="/logo.png" alt="Taiba" width={40} height={40} className="object-contain" />
          <div>
            <p className="font-semibold text-gray-900 text-sm">Boucherie</p>
            <p className="text-xs text-amber-700 font-medium">Taiba طيبة</p>
          </div>
        </div>
        <nav className="px-3 py-4 space-y-1">
          <NavLinks />
        </nav>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-56 bg-white border-r border-gray-100 flex-col min-h-screen">
        <div className="px-4 py-4 border-b border-gray-100 flex items-center gap-3">
          <Image src="/logo.png" alt="Boucherie Taiba" width={40} height={40} className="object-contain" />
          <div>
            <p className="font-semibold text-gray-900 text-sm leading-tight">Boucherie</p>
            <p className="text-xs text-amber-700 font-medium">Taiba طيبة</p>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          <NavLinks />
        </nav>
        <div className="px-5 py-4 border-t border-gray-100">
          <p className="text-xs text-gray-400">v1.0</p>
        </div>
      </aside>
    </>
  )
}
