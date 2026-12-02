'use client'
import { useEffect, useState } from 'react'
import { Printer } from 'lucide-react'
import Link from 'next/link'
import { Loading } from '@/components/Stamp'
import { fmt, fmtDate } from '@/lib/format'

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
      .then(d => { setPaiements(Array.isArray(d) ? d : []); setLoading(false) })
  }, [])

  const now = new Date()
  const totalMois = paiements
    .filter(p => {
      const d = new Date(p.date_paiement)
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    })
    .reduce((s, p) => s + Number(p.montant), 0)
  const mois = now.toLocaleDateString('fr-MA', { month: 'long' })

  const printRecu = (pid: string) => window.open(`/api/recu?paiement_id=${pid}`, '_blank')

  if (loading) return <Loading />

  return (
    <div className="max-w-3xl">
      <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <h1 className="text-[28px] leading-tight font-medium">Paiements</h1>
        <div className="sm:text-right">
          <p className="text-sm text-ink-3">Versé en {mois}</p>
          <p className="money text-2xl font-medium mt-1">{fmt(totalMois)}</p>
        </div>
      </header>

      {paiements.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-sm text-ink-3">Aucun paiement enregistré</p>
          <p className="text-sm text-ink-3 mt-1">Ajoutez un paiement depuis la page d’une livraison</p>
        </div>
      ) : (
        <ul className="card p-2">
          {paiements.map(p => (
            <li key={p.id} className="flex items-center gap-4 px-4 py-3.5">
              <div className="flex-1 min-w-0">
                <p className="text-[15px] truncate">{p.livraison?.fournisseur?.nom}</p>
                <p className="text-xs text-ink-3 mt-1 truncate">
                  {fmtDate(p.date_paiement)}
                  {p.note ? ` · ${p.note}` : ''}
                  {p.livraison?.date_livraison ? ` · livraison du ${fmtDate(p.livraison.date_livraison)}` : ''}
                </p>
              </div>
              <span className="money text-[15px] shrink-0">{fmt(p.montant)}</span>
              <button onClick={() => printRecu(p.id)} aria-label="Imprimer le reçu" title="Imprimer le reçu" className="icon-btn shrink-0">
                <Printer size={18} strokeWidth={1.5} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-ink-3 text-center mt-4">
        Les 50 derniers paiements · Pour en ajouter un, ouvrez une{' '}
        <Link href="/livraisons" className="text-ink-2 underline underline-offset-2 hover:text-ink">livraison</Link>
      </p>
    </div>
  )
}
