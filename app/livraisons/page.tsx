'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Plus, ChevronRight } from 'lucide-react'
import { Suspense } from 'react'

interface Livraison {
  id: string
  fournisseur_nom: string
  fournisseur_id: string
  date_livraison: string
  statut: string
  total_livraison: number
  total_paye: number
  reste_a_payer: number
}

const STATUT_LABEL: Record<string, { label: string; cls: string }> = {
  en_cours: { label: 'En cours', cls: 'bg-red-50 text-red-600' },
  partielle: { label: 'Partielle', cls: 'bg-amber-50 text-amber-600' },
  soldee: { label: 'Soldée', cls: 'bg-green-50 text-green-700' },
}

function LivraisonsContent() {
  const params = useSearchParams()
  const fournisseurFilter = params.get('fournisseur')

  const [livraisons, setLivraisons] = useState<Livraison[]>([])
  const [loading, setLoading] = useState(true)
  const [filtre, setFiltre] = useState<'tous' | 'en_cours' | 'partielle' | 'soldee'>('tous')

  useEffect(() => {
    fetch('/api/livraisons')
      .then(r => r.json())
      .then(d => { setLivraisons(d); setLoading(false) })
  }, [])

  const fmt = (n: number) => n.toLocaleString('fr-MA', { maximumFractionDigits: 2 }) + ' dh'
  const fmtDate = (d: string) => new Date(d).toLocaleDateString('fr-MA', { day: '2-digit', month: 'long', year: 'numeric' })

  const filtered = livraisons
    .filter(l => !fournisseurFilter || l.fournisseur_id === fournisseurFilter)
    .filter(l => filtre === 'tous' || l.statut === filtre)

  if (loading) return <div className="text-gray-400 text-sm pt-10 text-center">Chargement…</div>

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Livraisons</h1>
          {fournisseurFilter && livraisons.length > 0 && (
            <p className="text-sm text-gray-400 mt-0.5">
              Filtré par : {livraisons.find(l => l.fournisseur_id === fournisseurFilter)?.fournisseur_nom}
              <Link href="/livraisons" className="ml-2 text-blue-600 text-xs hover:underline">Tout voir</Link>
            </p>
          )}
        </div>
        <Link
          href="/livraisons/new"
          className="inline-flex items-center gap-2 bg-red-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
        >
          <Plus size={16} />
          Nouvelle livraison
        </Link>
      </div>

      {/* Filtres */}
      <div className="flex gap-2 mb-5">
        {(['tous', 'en_cours', 'partielle', 'soldee'] as const).map(s => (
          <button
            key={s}
            onClick={() => setFiltre(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              filtre === s
                ? 'bg-gray-800 text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {s === 'tous' ? 'Toutes' : STATUT_LABEL[s].label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-10 text-center">
          <p className="text-gray-400 text-sm">Aucune livraison trouvée.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-50">
          {filtered.map(l => {
            const s = STATUT_LABEL[l.statut] || STATUT_LABEL.en_cours
            return (
              <Link
                key={l.id}
                href={`/livraisons/${l.id}`}
                className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors group"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="font-medium text-gray-800 text-sm group-hover:text-blue-600">{l.fournisseur_nom}</p>
                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${s.cls}`}>{s.label}</span>
                  </div>
                  <p className="text-xs text-gray-400">{fmtDate(l.date_livraison)}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Total : {fmt(l.total_livraison)} · Payé : {fmt(l.total_paye)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {l.reste_a_payer > 0 && (
                    <span className="text-sm font-semibold text-amber-600">{fmt(l.reste_a_payer)} restant</span>
                  )}
                  <ChevronRight size={16} className="text-gray-300 group-hover:text-gray-500" />
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function LivraisonsPage() {
  return (
    <Suspense fallback={<div className="text-gray-400 text-sm pt-10 text-center">Chargement…</div>}>
      <LivraisonsContent />
    </Suspense>
  )
}
