'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, TrendingDown, Truck, CheckCircle } from 'lucide-react'
import ExportExcel from '@/components/ExportExcel'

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
      setFournisseurs(Array.isArray(f) ? f : [])
      setLivraisons(Array.isArray(l) ? l.filter((lv: LivraisonResume) => lv.statut !== 'soldee').slice(0, 8) : [])
      setLoading(false)
    })
  }, [])

  const totalDette = fournisseurs.reduce((s, f) => s + (f.solde_total || 0), 0)
  const nbEnCours = livraisons.length

  const fmt = (n: number) => n.toLocaleString('fr-MA', { maximumFractionDigits: 2 }) + ' dh'
  const fmtDate = (d: string) => new Date(d).toLocaleDateString('fr-MA', { day: '2-digit', month: 'short' })

  if (loading) return <div className="text-gray-400 text-sm pt-10 text-center">Chargement…</div>

  return (
    <div className="max-w-2xl">
      <h1 className="text-lg font-semibold text-gray-900 mb-4">Tableau de bord</h1>

      {/* Stats — 3 cards bien lisibles sur mobile */}
      <div className="grid grid-cols-3 gap-2 mb-5">
        <div className="bg-white rounded-xl border border-gray-100 p-3 text-center">
          <p className="text-xs text-gray-400 mb-1 leading-tight">Dette totale</p>
          <p className="text-base font-bold text-red-600 leading-tight">{fmt(totalDette)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-3 text-center">
          <p className="text-xs text-gray-400 mb-1 leading-tight">En cours</p>
          <p className="text-base font-bold text-amber-600">{nbEnCours}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-3 text-center">
          <p className="text-xs text-gray-400 mb-1 leading-tight">Fournisseurs</p>
          <p className="text-base font-bold text-gray-800">{fournisseurs.filter(f => f.solde_total > 0).length}</p>
        </div>
      </div>

      {/* Action rapide — grand bouton bien tactile */}
      <Link
        href="/livraisons/new"
        className="flex items-center justify-center gap-2 w-full bg-red-600 text-white py-4 rounded-xl text-base font-semibold hover:bg-red-700 transition-colors mb-5"
      >
        <Truck size={20} />
        Nouvelle livraison
      </Link>

      {/* Soldes fournisseurs */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-medium text-gray-800 text-sm flex items-center gap-2">
            <TrendingDown size={15} className="text-red-500" />
            Soldes fournisseurs
          </h2>
          <Link href="/fournisseurs" className="text-xs text-blue-600">Voir tout</Link>
        </div>
        {fournisseurs.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Aucun fournisseur</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {fournisseurs.slice(0, 6).map(f => (
              <Link key={f.id} href={`/livraisons?fournisseur=${f.id}`}
                className="flex items-center justify-between py-3 group">
                <div>
                  <p className="text-sm font-medium text-gray-800 group-hover:text-blue-600">{f.nom}</p>
                  <p className="text-xs text-gray-400">{f.nb_livraisons_en_cours} livraison(s)</p>
                </div>
                <span className={`text-sm font-bold ${f.solde_total > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {fmt(f.solde_total)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Livraisons à payer */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 mb-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-medium text-gray-800 text-sm flex items-center gap-2">
            <AlertTriangle size={15} className="text-amber-500" />
            À payer
          </h2>
          <Link href="/livraisons" className="text-xs text-blue-600">Voir tout</Link>
        </div>
        {livraisons.length === 0 ? (
          <div className="text-center py-6">
            <CheckCircle className="mx-auto text-green-400 mb-2" size={28} />
            <p className="text-sm text-gray-400">Tout est soldé !</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {livraisons.map(l => (
              <Link key={l.id} href={`/livraisons/${l.id}`}
                className="flex items-center justify-between py-3 group">
                <div>
                  <p className="text-sm font-medium text-gray-800 group-hover:text-blue-600">{l.fournisseur_nom}</p>
                  <p className="text-xs text-gray-400">{fmtDate(l.date_livraison)} · {fmt(l.total_livraison)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-amber-600">{fmt(l.reste_a_payer)}</p>
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                    l.statut === 'partielle' ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600'
                  }`}>
                    {l.statut === 'partielle' ? 'partielle' : 'en cours'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Actions secondaires */}
      <div className="flex gap-2">
        <Link href="/fournisseurs"
          className="flex-1 flex items-center justify-center py-3 rounded-xl text-sm text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors">
          Ajouter fournisseur
        </Link>
        <ExportExcel />
      </div>
    </div>
  )
}
