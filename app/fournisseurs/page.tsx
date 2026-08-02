'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Plus, Phone, ChevronRight } from 'lucide-react'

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

  const save = async () => {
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
        setError(data.error || "Erreur lors de l'enregistrement. Les tables existent dans Supabase ?")
        setSaving(false)
        return
      }
      setNom(''); setTelephone(''); setShowForm(false); setError('')
      load()
    } catch {
      setError('Erreur réseau — vérifiez votre connexion')
    }
    setSaving(false)
  }

  const fmt = (n: number) => n.toLocaleString('fr-MA', { maximumFractionDigits: 2 }) + ' dh'

  if (loading) return <div className="text-gray-400 text-sm pt-10 text-center">Chargement…</div>

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Fournisseurs</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 bg-red-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
        >
          <Plus size={16} />
          Ajouter
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-100 p-5 mb-5">
          <h2 className="font-medium text-gray-800 text-sm mb-4">Nouveau fournisseur</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Nom *</label>
              <input
                value={nom}
                onChange={e => setNom(e.target.value)}
                placeholder="ex: Rachid"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Téléphone</label>
              <input
                value={telephone}
                onChange={e => setTelephone(e.target.value)}
                placeholder="ex: 06 12 34 56 78"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none"
              />
            </div>
            {error && (
              <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
            )}
            <div className="flex gap-2 pt-1">
              <button
                onClick={save}
                disabled={saving || !nom.trim()}
                className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {saving ? 'Enregistrement…' : 'Enregistrer'}
              </button>
              <button onClick={() => { setShowForm(false); setError('') }} className="text-sm text-gray-500 hover:text-gray-700 px-3">
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {fournisseurs.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-10 text-center">
          <p className="text-gray-400 text-sm">Aucun fournisseur. Commencez par en ajouter un.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-50">
          {fournisseurs.map(f => (
            <Link
              key={f.id}
              href={`/livraisons?fournisseur=${f.id}`}
              className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors group"
            >
              <div>
                <p className="font-medium text-gray-800 text-sm group-hover:text-blue-600">{f.nom}</p>
                {f.telephone && (
                  <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                    <Phone size={11} /> {f.telephone}
                  </p>
                )}
                <p className="text-xs text-gray-400 mt-0.5">{f.nb_livraisons_en_cours} livraison(s) en cours</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-sm font-semibold ${f.solde_total > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {fmt(f.solde_total)}
                </span>
                <ChevronRight size={16} className="text-gray-300 group-hover:text-gray-500" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}