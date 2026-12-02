'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Plus, Phone, ChevronRight } from 'lucide-react'
import { Loading } from '@/components/Stamp'
import { fmt } from '@/lib/format'

interface Fournisseur {
  id: string
  nom: string
  telephone: string | null
  solde_total: number
  nb_livraisons_en_cours: number
}

export default function FournisseursPage() {
  const [fournisseurs, setFournisseurs] = useState<Fournisseur[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [nom, setNom] = useState('')
  const [telephone, setTelephone] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = () =>
    fetch('/api/fournisseurs')
      .then(r => r.json())
      .then(d => { setFournisseurs(Array.isArray(d) ? d : []); setLoading(false) })

  useEffect(() => { load() }, [])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nom.trim()) return
    setError('')
    setSaving(true)
    try {
      const res = await fetch('/api/fournisseurs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nom: nom.trim(), telephone: telephone.trim() }),
      })
      const data = await res.json()
      if (!res.ok || data.error) {
        setError(data.error || "Erreur lors de l'enregistrement")
        setSaving(false)
        return
      }
      setNom(''); setTelephone(''); setShowForm(false); setError('')
      load()
    } catch {
      setError('Erreur réseau, vérifiez votre connexion')
    }
    setSaving(false)
  }

  if (loading) return <Loading />

  return (
    <div className="max-w-3xl">
      <header className="flex items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[28px] leading-tight font-medium">Fournisseurs</h1>
          <p className="text-sm text-ink-3 mt-1">{fournisseurs.length} enregistré{fournisseurs.length > 1 ? 's' : ''}</p>
        </div>
        {!showForm && (
          <button onClick={() => setShowForm(true)} className="btn btn-primary">
            <Plus size={16} strokeWidth={1.75} />
            Ajouter
          </button>
        )}
      </header>

      {showForm && (
        <form onSubmit={save} className="card p-5 mb-5">
          <h2 className="text-sm font-medium mb-4">Nouveau fournisseur</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nom" className="label">Nom</label>
              <input id="nom" value={nom} onChange={e => setNom(e.target.value)} placeholder="Rachid" autoFocus className="field" />
            </div>
            <div>
              <label htmlFor="tel" className="label">Téléphone (optionnel)</label>
              <input id="tel" type="tel" value={telephone} onChange={e => setTelephone(e.target.value)} placeholder="06 12 34 56 78" className="field" />
            </div>
          </div>
          {error && <p className="text-sm text-accent bg-accent/5 px-3 py-2 rounded-[10px] mt-4">{error}</p>}
          <div className="flex gap-2 mt-5">
            <button type="submit" disabled={saving || !nom.trim()} className="btn btn-primary">
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
            <button type="button" onClick={() => { setShowForm(false); setError('') }} className="btn btn-ghost">
              Annuler
            </button>
          </div>
        </form>
      )}

      {fournisseurs.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-sm text-ink-3">Aucun fournisseur pour l’instant</p>
        </div>
      ) : (
        <ul className="card p-2">
          {fournisseurs.map(f => (
            <li key={f.id}>
              <Link
                href={`/livraisons?fournisseur=${f.id}`}
                className="flex items-center gap-4 px-4 py-3.5 rounded-[10px] hover:bg-raised/60 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] truncate">{f.nom}</p>
                  <p className="text-xs text-ink-3 mt-1 flex items-center gap-3">
                    {f.telephone && (
                      <span className="money inline-flex items-center gap-1">
                        <Phone size={12} strokeWidth={1.5} /> {f.telephone}
                      </span>
                    )}
                    <span>{f.nb_livraisons_en_cours} livraison{f.nb_livraisons_en_cours > 1 ? 's' : ''} à payer</span>
                  </p>
                </div>
                {f.solde_total > 0 ? (
                  <span className="money text-[15px] shrink-0">{fmt(f.solde_total)}</span>
                ) : (
                  <span className="text-sm text-pos shrink-0">À jour</span>
                )}
                <ChevronRight size={16} strokeWidth={1.5} className="text-ink-3 shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
