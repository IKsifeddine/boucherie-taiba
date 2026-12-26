'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Plus, Phone, Pencil, Trash2 } from 'lucide-react'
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
  // null : fermé, 'new' : ajout, sinon id du fournisseur en cours de modification
  const [editing, setEditing] = useState<string | null>(null)
  const [nom, setNom] = useState('')
  const [telephone, setTelephone] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = () =>
    fetch('/api/fournisseurs')
      .then(r => r.json())
      .then(d => { setFournisseurs(Array.isArray(d) ? d : []); setLoading(false) })

  useEffect(() => { load() }, [])

  const openForm = (f?: Fournisseur) => {
    setEditing(f?.id ?? 'new')
    setNom(f?.nom ?? '')
    setTelephone(f?.telephone ?? '')
    setError('')
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nom.trim()) return
    setError('')
    setSaving(true)
    try {
      const res = await fetch(editing === 'new' ? '/api/fournisseurs' : `/api/fournisseurs/${editing}`, {
        method: editing === 'new' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nom: nom.trim(), telephone: telephone.trim() }),
      })
      const data = await res.json()
      if (!res.ok || data.error) {
        setError(data.error || "Erreur lors de l'enregistrement")
        setSaving(false)
        return
      }
      setEditing(null)
      load()
    } catch {
      setError('Erreur réseau, vérifiez votre connexion')
    }
    setSaving(false)
  }

  const remove = async () => {
    // le nom enregistré, pas celui en cours de saisie
    const f = fournisseurs.find(f => f.id === editing)
    if (!confirm(`Supprimer le fournisseur ${f?.nom} ?`)) return
    setError('')
    setSaving(true)
    try {
      let res = await fetch(`/api/fournisseurs/${editing}`, { method: 'DELETE' })
      if (res.status === 409) {
        const { livraisons } = await res.json()
        if (!confirm(
          `Attention : ce fournisseur a ${livraisons} livraison${livraisons > 1 ? 's' : ''}. ` +
          'Elles seront supprimées avec tous leurs paiements. Cette action est irréversible. Continuer ?'
        )) {
          setSaving(false)
          return
        }
        res = await fetch(`/api/fournisseurs/${editing}?avec_livraisons=1`, { method: 'DELETE' })
      }
      if (res.ok) {
        setEditing(null)
        load()
      } else {
        const data = await res.json()
        setError(data.error || 'Erreur lors de la suppression')
      }
    } catch {
      setError('Erreur réseau, vérifiez votre connexion')
    }
    setSaving(false)
  }

  if (loading) return <Loading />

  const form = (
    <form onSubmit={save} className={editing === 'new' ? 'card p-5 mb-5' : 'p-4'}>
      <h2 className="text-sm font-medium mb-4">{editing === 'new' ? 'Nouveau fournisseur' : 'Modifier le fournisseur'}</h2>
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
      <div className="flex flex-wrap gap-2 mt-5">
        <button type="submit" disabled={saving || !nom.trim()} className="btn btn-primary">
          {saving ? 'Enregistrement…' : 'Enregistrer'}
        </button>
        <button type="button" onClick={() => setEditing(null)} className="btn btn-ghost">
          Annuler
        </button>
        {editing !== 'new' && (
          <button type="button" onClick={remove} disabled={saving} className="btn btn-ghost text-accent hover:text-accent max-sm:w-full sm:ml-auto">
            <Trash2 size={16} strokeWidth={1.5} />
            Supprimer
          </button>
        )}
      </div>
    </form>
  )

  return (
    <div className="max-w-3xl">
      <header className="flex items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[28px] leading-tight font-medium">Fournisseurs</h1>
          <p className="text-sm text-ink-3 mt-1">{fournisseurs.length} enregistré{fournisseurs.length > 1 ? 's' : ''}</p>
        </div>
        {editing !== 'new' && (
          <button onClick={() => openForm()} className="btn btn-primary">
            <Plus size={16} strokeWidth={1.75} />
            Ajouter
          </button>
        )}
      </header>

      {editing === 'new' && form}

      {fournisseurs.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-sm text-ink-3">Aucun fournisseur pour l’instant</p>
        </div>
      ) : (
        <ul className="card p-2">
          {fournisseurs.map(f => editing === f.id ? (
            <li key={f.id}>{form}</li>
          ) : (
            <li key={f.id} className="flex items-center gap-1">
              <Link
                href={`/livraisons?fournisseur=${f.id}`}
                className="flex flex-1 min-w-0 items-center gap-4 px-4 py-3.5 rounded-[10px] hover:bg-raised/60 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] truncate">{f.nom}</p>
                  <p className="text-xs text-ink-3 mt-1 flex flex-wrap items-center gap-x-3 whitespace-nowrap">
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
              </Link>
              <button
                onClick={() => openForm(f)}
                aria-label={`Modifier ou supprimer ${f.nom}`}
                title="Modifier ou supprimer"
                className="icon-btn shrink-0"
              >
                <Pencil size={16} strokeWidth={1.5} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
