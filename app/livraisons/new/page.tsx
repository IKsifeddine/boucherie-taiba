'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, ChevronDown } from 'lucide-react'

interface Fournisseur { id: string; nom: string }
interface Produit { id: string; nom: string; unite: string }
interface Ligne {
  produit_id: string
  produit_nom: string
  quantite_kg: string
  prix_par_kg: string
  isNew?: boolean
  nouveauNom?: string
}

export default function NouvelleLivraison() {
  const router = useRouter()
  const [fournisseurs, setFournisseurs] = useState<Fournisseur[]>([])
  const [produits, setProduits] = useState<Produit[]>([])
  const [fournisseurId, setFournisseurId] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [lignes, setLignes] = useState<Ligne[]>([
    { produit_id: '', produit_nom: '', quantite_kg: '', prix_par_kg: '' }
  ])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      fetch('/api/fournisseurs').then(r => r.json()),
      fetch('/api/produits').then(r => r.json()),
    ]).then(([f, p]) => { setFournisseurs(Array.isArray(f) ? f : []); setProduits(Array.isArray(p) ? p : []) })
  }, [])

  const total = lignes.reduce((s, l) => {
    return s + (parseFloat(l.quantite_kg) || 0) * (parseFloat(l.prix_par_kg) || 0)
  }, 0)

  const addLigne = () =>
    setLignes(prev => [...prev, { produit_id: '', produit_nom: '', quantite_kg: '', prix_par_kg: '' }])

  const removeLigne = (i: number) =>
    setLignes(prev => prev.filter((_, idx) => idx !== i))

  const updateLigne = (i: number, field: keyof Ligne, val: string) =>
    setLignes(prev => prev.map((l, idx) => idx === i ? { ...l, [field]: val } : l))

  const selectProduit = (i: number, val: string) => {
    if (val === '__nouveau__') {
      setLignes(prev => prev.map((l, idx) =>
        idx === i ? { ...l, produit_id: '', produit_nom: '', isNew: true, nouveauNom: '' } : l
      ))
    } else {
      const p = produits.find(p => p.id === val)
      setLignes(prev => prev.map((l, idx) =>
        idx === i ? { ...l, produit_id: val, produit_nom: p?.nom || '', isNew: false } : l
      ))
    }
  }

  const submit = async () => {
    if (!fournisseurId) { setError('Choisissez un fournisseur'); return }
    if (lignes.some(l => !l.produit_nom && !l.nouveauNom)) { setError('Tous les articles doivent avoir un nom'); return }
    if (lignes.some(l => !l.quantite_kg || !l.prix_par_kg)) { setError('Remplissez quantité et prix pour chaque article'); return }
    setError(''); setSaving(true)

    const lignesFinales = await Promise.all(lignes.map(async l => {
      if (l.isNew && l.nouveauNom) {
        const res = await fetch('/api/produits', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nom: l.nouveauNom.trim() }),
        })
        const np = await res.json()
        return { produit_id: np.id, produit_nom: np.nom, quantite_kg: parseFloat(l.quantite_kg), prix_par_kg: parseFloat(l.prix_par_kg) }
      }
      return { produit_id: l.produit_id || null, produit_nom: l.produit_nom, quantite_kg: parseFloat(l.quantite_kg), prix_par_kg: parseFloat(l.prix_par_kg) }
    }))

    const res = await fetch('/api/livraisons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fournisseur_id: fournisseurId, date_livraison: date, lignes: lignesFinales }),
    })
    const data = await res.json()
    setSaving(false)
    if (data.id) router.push(`/livraisons/${data.id}`)
    else setError(data.error || 'Erreur')
  }

  const fmt = (n: number) => n.toLocaleString('fr-MA', { maximumFractionDigits: 2 }) + ' dh'

  return (
    <div className="max-w-2xl">
      <h1 className="text-lg font-semibold text-gray-900 mb-4">Nouvelle livraison</h1>

      <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-4">

        {/* Fournisseur */}
        <div>
          <label className="block text-xs text-gray-500 mb-1.5 font-medium">Fournisseur *</label>
          <div className="relative">
            <select
              value={fournisseurId}
              onChange={e => setFournisseurId(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3.5 text-base focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none bg-white appearance-none"
            >
              <option value="">Choisir un fournisseur…</option>
              {fournisseurs.map(f => <option key={f.id} value={f.id}>{f.nom}</option>)}
            </select>
            <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {/* Date */}
        <div>
          <label className="block text-xs text-gray-500 mb-1.5 font-medium">Date</label>
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-3.5 text-base focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none"
          />
        </div>

        {/* Articles */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-xs text-gray-500 font-medium uppercase tracking-wide">Articles</label>
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{lignes.length}</span>
          </div>

          <div className="space-y-3">
            {lignes.map((l, i) => (
              <div key={i} className="bg-gray-50 rounded-xl p-3 space-y-2.5">
                {/* Produit */}
                <div className="relative">
                  {l.isNew ? (
                    <input
                      autoFocus
                      value={l.nouveauNom || ''}
                      onChange={e => updateLigne(i, 'nouveauNom', e.target.value)}
                      placeholder="Nom du nouveau produit"
                      className="w-full border border-blue-300 rounded-xl px-4 py-3 text-base focus:ring-2 focus:ring-blue-200 outline-none bg-white"
                    />
                  ) : (
                    <>
                      <select
                        value={l.produit_id}
                        onChange={e => selectProduit(i, e.target.value)}
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none bg-white appearance-none"
                      >
                        <option value="">Choisir un produit…</option>
                        {produits.map(p => <option key={p.id} value={p.id}>{p.nom}</option>)}
                        <option value="__nouveau__">+ Nouveau produit</option>
                      </select>
                      <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    </>
                  )}
                </div>

                {/* Quantité + Prix côte à côte */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Quantité (kg)</label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.1"
                      value={l.quantite_kg}
                      onChange={e => updateLigne(i, 'quantite_kg', e.target.value)}
                      placeholder="0"
                      className="w-full border border-gray-200 rounded-xl px-3 py-3 text-base focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Prix / kg (dh)</label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.5"
                      value={l.prix_par_kg}
                      onChange={e => updateLigne(i, 'prix_par_kg', e.target.value)}
                      placeholder="0"
                      className="w-full border border-gray-200 rounded-xl px-3 py-3 text-base focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none bg-white"
                    />
                  </div>
                </div>

                {/* Sous-total + supprimer */}
                <div className="flex items-center justify-between pt-1">
                  {l.quantite_kg && l.prix_par_kg ? (
                    <span className="text-sm font-semibold text-gray-800">
                      = {fmt((parseFloat(l.quantite_kg) || 0) * (parseFloat(l.prix_par_kg) || 0))}
                    </span>
                  ) : (
                    <span />
                  )}
                  {lignes.length > 1 && (
                    <button
                      onClick={() => removeLigne(i)}
                      className="flex items-center gap-1 text-xs text-red-400 hover:text-red-600 transition-colors py-1 px-2"
                    >
                      <Trash2 size={13} />
                      Supprimer
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Ajouter article */}
          <button
            onClick={addLigne}
            className="mt-3 w-full flex items-center justify-center gap-2 border-2 border-dashed border-gray-200 rounded-xl py-3 text-sm text-gray-500 hover:border-red-300 hover:text-red-500 transition-colors"
          >
            <Plus size={16} />
            Ajouter un article
          </button>
        </div>

        {/* Total */}
        <div className="bg-gray-50 rounded-xl px-4 py-3 flex justify-between items-center">
          <span className="text-sm text-gray-500 font-medium">Total livraison</span>
          <span className="text-2xl font-bold text-gray-900">{fmt(total)}</span>
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 px-4 py-3 rounded-xl">{error}</p>
        )}

        {/* Boutons */}
        <div className="flex gap-3 pt-1">
          <button
            onClick={submit}
            disabled={saving}
            className="flex-1 bg-red-600 text-white py-4 rounded-xl text-base font-semibold hover:bg-red-700 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Enregistrement…' : 'Enregistrer la livraison'}
          </button>
          <button
            onClick={() => router.back()}
            className="px-5 py-4 rounded-xl text-sm text-gray-500 bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            Annuler
          </button>
        </div>
      </div>
    </div>
  )
}
