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

const rowCls =
  'flex w-full items-center gap-2.5 h-10 lg:h-9 px-2.5 rounded-[10px] text-sm transition-colors duration-150'

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <Image src="/logo.png" alt="" width={32} height={32} className="object-contain" />
      <div className="leading-tight">
        <p className="text-[15px] font-semibold text-ink">Taiba</p>
        <p className="text-xs text-ink-3">Boucherie · طيبة</p>
      </div>
    </div>
  )
}

export default function Sidebar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    window.location.href = '/login'
  }

  // Pas de menu tant qu'on n'est pas connecté
  if (pathname.startsWith('/login')) return null

  const navLinks = (
    <div className="space-y-0.5">
      {nav.map(({ href, label, icon: Icon }) => {
        const active = pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            aria-current={active ? 'page' : undefined}
            className={`${rowCls} ${
              active ? 'bg-raised text-ink font-medium' : 'text-ink-2 hover:bg-raised/60 hover:text-ink'
            }`}
          >
            <Icon size={18} strokeWidth={1.5} className={active ? 'text-accent' : 'text-ink-3'} />
            {label}
          </Link>
        )
      })}
    </div>
  )

  const logoutButton = (
    <button onClick={logout} className={`${rowCls} text-ink-2 hover:bg-raised/60 hover:text-ink`}>
      <LogOut size={18} strokeWidth={1.5} className="text-ink-3" />
      Se déconnecter
    </button>
  )

  return (
    <>
      {/* Barre du haut mobile */}
      <div className="lg:hidden fixed inset-x-0 top-0 z-30 h-14 bg-card/95 backdrop-blur border-b border-line flex items-center justify-between px-4">
        <Brand />
        <button onClick={() => setOpen(!open)} aria-label="Menu" className="icon-btn">
          {open ? <X size={20} strokeWidth={1.5} /> : <Menu size={20} strokeWidth={1.5} />}
        </button>
      </div>

      {/* Voile mobile */}
      <div
        onClick={() => setOpen(false)}
        className={`lg:hidden fixed inset-0 z-20 bg-ink/20 transition-opacity duration-200 ${
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Tiroir mobile */}
      <div
        className={`lg:hidden fixed top-14 bottom-0 left-0 z-30 w-64 bg-card border-r border-line flex flex-col p-3
          transition-transform duration-300 ease-soft ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <nav className="flex-1">
          {navLinks}
        </nav>
        <div className="border-t border-line pt-3">
          {logoutButton}
        </div>
      </div>

      {/* Barre latérale ordinateur */}
      <aside className="hidden lg:flex sticky top-0 h-screen w-60 shrink-0 bg-card border-r border-line flex-col p-3">
        <div className="px-2 pt-2 pb-6">
          <Brand />
        </div>
        <nav className="flex-1">
          {navLinks}
        </nav>
        <div className="border-t border-line pt-3">
          {logoutButton}
        </div>
      </aside>
    </>
  )
}
