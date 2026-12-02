'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Plus, UserPlus, ChevronRight } from 'lucide-react'
import ExportExcel from '@/components/ExportExcel'
import Stamp, { Loading } from '@/components/Stamp'
import { fmt, fmtShort } from '@/lib/format'

interface FournisseurSolde {
  id: string
  nom: string
  telephone: string | null
  solde_total: number
  nb_livraisons_en_cours: number
}

interface LivraisonResume {
  id: string
  fournisseur_nom: string
  date_livraison: string
  total_livraison: number
  reste_a_payer: number
  statut: string
}

export default function Dashboard() {
  const [fournisseurs, setFournisseurs] = useState<FournisseurSolde[]>([])
  const [aPayer, setAPayer] = useState<LivraisonResume[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/fournisseurs').then(r => r.json()),
      fetch('/api/livraisons').then(r => r.json()),
    ]).then(([f, l]) => {
      setFournisseurs(Array.isArray(f) ? f : [])
      setAPayer(Array.isArray(l) ? l.filter((lv: LivraisonResume) => lv.statut !== 'soldee') : [])
      setLoading(false)
    })
  }, [])

  if (loading) return <Loading />

  const totalDette = fournisseurs.reduce((s, f) => s + (Number(f.solde_total) || 0), 0)
  const debiteurs = fournisseurs
    .filter(f => f.solde_total > 0)
    .sort((a, b) => b.solde_total - a.solde_total)
  const max = debiteurs[0]?.solde_total || 1
  const today = new Date().toLocaleDateString('fr-MA', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="max-w-5xl">
      <header className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-[28px] leading-tight font-medium">Tableau de bord</h1>
          <p className="text-sm text-ink-3 mt-1 first-letter:uppercase">{today}</p>
        </div>
        <Link href="/livraisons/new" className="btn btn-primary h-11 px-5 max-sm:w-full">
          <Plus size={18} strokeWidth={1.75} />
          Nouvelle livraison
        </Link>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr] items-start">
        {/* Le total, comme en bas d'un ticket de caisse */}
        <section className="card p-6">
          <p className="text-sm text-ink-2">Dette fournisseurs</p>
          <p className="money text-[32px] sm:text-[40px] leading-none break-all font-medium text-accent mt-3">{fmt(totalDette)}</p>
          <p className="text-sm text-ink-3 mt-3">
            {aPayer.length} livraison{aPayer.length > 1 ? 's' : ''} à payer · {debiteurs.length} fournisseur
            {debiteurs.length > 1 ? 's' : ''}
          </p>

          <div className="border-t border-dashed border-ink/15 my-6" />

          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-sm font-medium">Par fournisseur</h2>
            <Link href="/fournisseurs" className="text-sm text-ink-2 hover:text-ink">Tout voir</Link>
          </div>

          {debiteurs.length === 0 ? (
            <p className="text-sm text-ink-3 py-6 text-center">Aucune dette en cours</p>
          ) : (
            <ul className="space-y-1">
              {debiteurs.slice(0, 6).map((f, i) => (
                <li key={f.id}>
                  <Link
                    href={`/livraisons?fournisseur=${f.id}`}
                    className="block -mx-2 px-2 py-2 rounded-[10px] hover:bg-raised/60 transition-colors"
                  >
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate">{f.nom}</span>
                      <span className="money shrink-0">{fmt(f.solde_total)}</span>
                    </div>
                    <div className="mt-2 h-1 rounded-full bg-raised overflow-hidden">
                      <div
                        className={`h-full rounded-full ${i === 0 ? 'bg-accent' : 'bg-ink/25'}`}
                        style={{ width: `${Math.max(4, (f.solde_total / max) * 100)}%` }}
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Livraisons à payer */}
        <section className="card p-2">
          <div className="flex items-baseline justify-between px-4 pt-4 pb-2">
            <h2 className="text-sm font-medium">À payer</h2>
            <Link href="/livraisons" className="text-sm text-ink-2 hover:text-ink">Tout voir</Link>
          </div>
          {aPayer.length === 0 ? (
            <p className="text-sm text-ink-3 py-10 text-center">Tout est soldé</p>
          ) : (
            <ul>
              {aPayer.slice(0, 7).map(l => (
                <li key={l.id}>
                  <Link
                    href={`/livraisons/${l.id}`}
                    className="flex items-center gap-3 px-4 py-3 rounded-[10px] hover:bg-raised/60 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{l.fournisseur_nom}</p>
                      <p className="text-xs text-ink-3 mt-0.5">{fmtShort(l.date_livraison)}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="money text-sm">{fmt(l.reste_a_payer)}</p>
                      <div className="mt-1"><Stamp statut={l.statut} /></div>
                    </div>
                    <ChevronRight size={16} strokeWidth={1.5} className="text-ink-3 shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="flex flex-wrap gap-2 mt-6">
        <Link href="/fournisseurs" className="btn btn-secondary">
          <UserPlus size={16} strokeWidth={1.5} />
          Ajouter un fournisseur
        </Link>
        <ExportExcel />
      </div>
    </div>
  )
}
