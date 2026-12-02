'use client'
import { useEffect, useState, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Plus, ChevronRight, X } from 'lucide-react'
import Stamp, { STATUTS, Loading } from '@/components/Stamp'
import { fmt, fmtDate } from '@/lib/format'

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

const FILTRES = ['tous', 'en_cours', 'partielle', 'soldee'] as const

function LivraisonsContent() {
  const params = useSearchParams()
  const fournisseurFilter = params.get('fournisseur')

  const [livraisons, setLivraisons] = useState<Livraison[]>([])
  const [loading, setLoading] = useState(true)
  const [filtre, setFiltre] = useState<(typeof FILTRES)[number]>('tous')

  useEffect(() => {
    fetch('/api/livraisons')
      .then(r => r.json())
      .then(d => { setLivraisons(Array.isArray(d) ? d : []); setLoading(false) })
  }, [])

  const filtered = livraisons
    .filter(l => !fournisseurFilter || l.fournisseur_id === fournisseurFilter)
    .filter(l => filtre === 'tous' || l.statut === filtre)

  if (loading) return <Loading />

  const nomFiltre = livraisons.find(l => l.fournisseur_id === fournisseurFilter)?.fournisseur_nom

  return (
    <div className="max-w-3xl">
      <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[28px] leading-tight font-medium">Livraisons</h1>
          {nomFiltre ? (
            <Link
              href="/livraisons"
              className="inline-flex items-center gap-1.5 mt-2 h-7 pl-2.5 pr-2 rounded-[6px] bg-raised text-sm text-ink-2 hover:text-ink"
            >
              {nomFiltre}
              <X size={14} strokeWidth={1.5} />
            </Link>
          ) : (
            <p className="text-sm text-ink-3 mt-1">{livraisons.length} au total</p>
          )}
        </div>
        <Link href="/livraisons/new" className="btn btn-primary max-sm:w-full">
          <Plus size={16} strokeWidth={1.75} />
          Nouvelle livraison
        </Link>
      </header>

      <div className="inline-flex p-1 rounded-[12px] bg-raised mb-5 max-w-full overflow-x-auto">
        {FILTRES.map(s => (
          <button
            key={s}
            onClick={() => setFiltre(s)}
            className={`h-8 px-3 rounded-[8px] text-sm whitespace-nowrap transition-colors duration-150 ${
              filtre === s ? 'bg-card text-ink font-medium shadow-[0_1px_2px_rgba(31,27,22,0.08)]' : 'text-ink-2 hover:text-ink'
            }`}
          >
            {s === 'tous' ? 'Toutes' : STATUTS[s].label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-sm text-ink-3">Aucune livraison</p>
        </div>
      ) : (
        <ul className="card p-2">
          {filtered.map(l => (
            <li key={l.id}>
              <Link
                href={`/livraisons/${l.id}`}
                className="flex items-center gap-4 px-4 py-3.5 rounded-[10px] hover:bg-raised/60 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] truncate">{l.fournisseur_nom}</p>
                  <p className="text-xs text-ink-3 mt-1">
                    {fmtDate(l.date_livraison)} · <span className="money">{fmt(l.total_livraison)}</span>
                  </p>
                </div>
                <div className="text-right shrink-0">
                  {l.reste_a_payer > 0 ? (
                    <p className="money text-[15px]">{fmt(l.reste_a_payer)}</p>
                  ) : (
                    <p className="money text-[15px] text-ink-3">{fmt(l.total_livraison)}</p>
                  )}
                  <div className="mt-1"><Stamp statut={l.statut} /></div>
                </div>
                <ChevronRight size={16} strokeWidth={1.5} className="text-ink-3 shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function LivraisonsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <LivraisonsContent />
    </Suspense>
  )
}
