'use client'
import { useEffect, useState } from 'react'
import { Printer, Banknote } from 'lucide-react'
import Link from 'next/link'

interface Paiement {
  id: string
  montant: number
  date_paiement: string
  note: string | null
  livraison: {
    date_livraison: string
    fournisseur: { nom: string }
  }
}

export default function PaiementsPage() {
  const [paiements, setPaiements] = useState<Paiement[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/paiements')
      .then(r => r.json())
      .then(d => { setPaiements(d); setLoading(false) })
  }, [])

  const fmt = (n: number) => n.toLocaleString('fr-MA', { maximumFractionDigits: 2 }) + ' dh'
  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString('fr-MA', { day: '2-digit', month: 'long', year: 'numeric' })

  const totalMois = paiements
    .filter(p => {
      const d = new Date(p.date_paiement)
      const now = new Date()
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    })
    .reduce((s, p) => s + p.montant, 0)

  const printRecu = (pid: string) => window.open(`/api/recu?paiement_id=${pid}`, '_blank')

  if (loading) return <div className="text-gray-400 text-sm pt-10 text-center">Chargement…</div>

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Paiements</h1>
        <div className="text-right">
          <p className="text-xs text-gray-400">Payé ce mois</p>
          <p className="text-lg font-semibold text-green-600">{fmt(totalMois)}</p>
        </div>
      </div>

      {paiements.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-10 text-center">
          <Banknote className="mx-auto text-gray-200 mb-3" size={36} />
          <p className="text-gray-400 text-sm">Aucun paiement enregistré.</p>
          <p className="text-gray-300 text-xs mt-1">Les paiements apparaissent ici depuis la page d'une livraison.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-50">
          {paiements.map(p => (
            <div key={p.id} className="flex items-center justify-between px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-gray-800">{fmt(p.montant)}</p>
                  <span className="text-xs text-gray-400">·</span>
                  <p className="text-sm text-gray-600">{p.livraison?.fournisseur?.nom}</p>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">
                  {fmtDate(p.date_paiement)}
                  {p.note ? ` · ${p.note}` : ''}
                </p>
                <p className="text-xs text-gray-300 mt-0.5">
                  Livraison du {fmtDate(p.livraison?.date_livraison)}
                </p>
              </div>
              <button
                onClick={() => printRecu(p.id)}
                title="Imprimer le reçu"
                className="text-gray-300 hover:text-blue-500 transition-colors p-1"
              >
                <Printer size={17} />
              </button>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-gray-300 text-center mt-4">
        Les 50 derniers paiements · Pour ajouter un paiement, ouvrez une{' '}
        <Link href="/livraisons" className="text-blue-400 hover:underline">livraison</Link>
      </p>
    </div>
  )
}
