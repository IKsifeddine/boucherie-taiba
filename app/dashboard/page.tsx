'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, TrendingDown, Truck, CheckCircle } from 'lucide-react'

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
  const [livraisons, setLivraisons] = useState<LivraisonResume[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/fournisseurs').then(r => r.json()),
      fetch('/api/livraisons').then(r => r.json()),
    ]).then(([f, l]) => {
      setFournisseurs(f)
      setLivraisons(l.filter((lv: LivraisonResume) => lv.statut !== 'soldee').slice(0, 8))
      setLoading(false)
    })
  }, [])

  const totalDette = fournisseurs.reduce((s, f) => s + (f.solde_total || 0), 0)
  const nbEnCours = livraisons.filter(l => l.statut !== 'soldee').length

  const fmt = (n: number) => n.toLocaleString('fr-MA', { maximumFractionDigits: 2 }) + ' dh'
  const fmtDate = (d: string) => new Date(d).toLocaleDateString('fr-MA', { day: '2-digit', month: 'short' })

  if (loading) return <div className="text-gray-400 text-sm pt-10 text-center">Chargement…</div>

  return (
    <div className="max-w-4xl">
      <h1 className="text-xl font-semibold text-gray-900 mb-6">Tableau de bord</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-1">Dette totale</p>
          <p className="text-2xl font-semibold text-red-600">{fmt(totalDette)}</p>
          <p className="text-xs text-gray-400 mt-1">tous fournisseurs</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-1">Livraisons en cours</p>
          <p className="text-2xl font-semibold text-amber-600">{nbEnCours}</p>
          <p className="text-xs text-gray-400 mt-1">non soldées</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-5 col-span-2 lg:col-span-1">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-1">Fournisseurs actifs</p>
          <p className="text-2xl font-semibold text-gray-800">{fournisseurs.filter(f => f.solde_total > 0).length}</p>
          <p className="text-xs text-gray-400 mt-1">avec solde à payer</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Soldes fournisseurs */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-medium text-gray-800 text-sm flex items-center gap-2">
              <TrendingDown size={16} className="text-red-500" />
              Soldes par fournisseur
            </h2>
            <Link href="/fournisseurs" className="text-xs text-blue-600 hover:underline">Voir tout</Link>
          </div>
          {fournisseurs.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">Aucun fournisseur encore</p>
          ) : (
            <div className="space-y-3">
              {fournisseurs.slice(0, 6).map(f => (
                <Link key={f.id} href={`/fournisseurs?id=${f.id}`} className="flex items-center justify-between group">
                  <div>
                    <p className="text-sm font-medium text-gray-800 group-hover:text-blue-600">{f.nom}</p>
                    <p className="text-xs text-gray-400">{f.nb_livraisons_en_cours} livraison(s) en cours</p>
                  </div>
                  <span className={`text-sm font-semibold ${f.solde_total > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {fmt(f.solde_total)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Livraisons non soldées */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-medium text-gray-800 text-sm flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-500" />
              Livraisons à payer
            </h2>
            <Link href="/livraisons" className="text-xs text-blue-600 hover:underline">Voir tout</Link>
          </div>
          {livraisons.length === 0 ? (
            <div className="text-center py-6">
              <CheckCircle className="mx-auto text-green-400 mb-2" size={28} />
              <p className="text-sm text-gray-400">Tout est soldé !</p>
            </div>
          ) : (
            <div className="space-y-3">
              {livraisons.map(l => (
                <Link key={l.id} href={`/livraisons/${l.id}`} className="flex items-center justify-between group">
                  <div>
                    <p className="text-sm font-medium text-gray-800 group-hover:text-blue-600">{l.fournisseur_nom}</p>
                    <p className="text-xs text-gray-400">
                      {fmtDate(l.date_livraison)} · total {fmt(l.total_livraison)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-semibold text-amber-600">{fmt(l.reste_a_payer)}</span>
                    <div>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                        l.statut === 'partielle'
                          ? 'bg-amber-50 text-amber-600'
                          : 'bg-red-50 text-red-600'
                      }`}>
                        {l.statut === 'partielle' ? 'partielle' : 'en cours'}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick action */}
      <div className="mt-6 flex gap-3">
        <Link href="/livraisons/new" className="inline-flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
          <Truck size={16} />
          Nouvelle livraison
        </Link>
        <Link href="/fournisseurs/new" className="inline-flex items-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
          Ajouter un fournisseur
        </Link>
      </div>
    </div>
  )
}
