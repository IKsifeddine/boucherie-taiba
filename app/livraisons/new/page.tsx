'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2 } from 'lucide-react'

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
    ]).then(([f, p]) => { setFournisseurs(f); setProduits(p) })
  }, [])

  const total = lignes.reduce((s, l) => {
    const q = parseFloat(l.quantite_kg) || 0
    const p = parseFloat(l.prix_par_kg) || 0
    return s + q * p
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

    // Si nouveau produit → créer d'abord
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
      <h1 className="text-xl font-semibold text-gray-900 mb-6">Nouvelle livraison</h1>

      <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-5">
        {/* Fournisseur + date */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1.5">Fournisseur *</label>
            <select
              value={fournisseurId}
              onChange={e => setFournisseurId(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none bg-white"
            >
              <option value="">Choisir…</option>
              {fournisseurs.map(f => <option key={f.id} value={f.id}>{f.nom}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1.5">Date *</label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none"
            />
          </div>
        </div>

        {/* Articles */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-xs text-gray-500 font-medium uppercase tracking-wide">Articles</label>
            <span className="text-xs text-gray-400">{lignes.length} article(s)</span>
          </div>

          <div className="space-y-3">
            {/* Header */}
            <div className="grid grid-cols-12 gap-2 text-xs text-gray-400 px-1">
              <div className="col-span-5">Produit</div>
              <div className="col-span-3">Quantité (kg)</div>
              <div className="col-span-3">Prix / kg</div>
              <div className="col-span-1"></div>
            </div>

            {lignes.map((l, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-start">
                <div className="col-span-5">
                  {l.isNew ? (
                    <input
                      autoFocus
                      value={l.nouveauNom || ''}
                      onChange={e => updateLigne(i, 'nouveauNom', e.target.value)}
                      placeholder="Nom du produit"
                      className="w-full border border-blue-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-200 outline-none"
                    />
                  ) : (
                    <select
                      value={l.produit_id}
                      onChange={e => selectProduit(i, e.target.value)}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none bg-white"
                    >
                      <option value="">Choisir…</option>
                      {produits.map(p => <option key={p.id} value={p.id}>{p.nom}</option>)}
                      <option value="__nouveau__">+ Nouveau produit</option>
                    </select>
                  )}
                </div>
                <div className="col-span-3">
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={l.quantite_kg}
                    onChange={e => updateLigne(i, 'quantite_kg', e.target.value)}
                    placeholder="0"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none"
                  />
                </div>
                <div className="col-span-3">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={l.prix_par_kg}
                    onChange={e => updateLigne(i, 'prix_par_kg', e.target.value)}
                    placeholder="0 dh"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none"
                  />
                </div>
                <div className="col-span-1 flex items-center pt-2">
                  {lignes.length > 1 && (
                    <button onClick={() => removeLigne(i)} className="text-gray-300 hover:text-red-400 transition-colors">
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>

                {/* Sous-total */}
                {l.quantite_kg && l.prix_par_kg && (
                  <div className="col-span-11 text-right text-xs text-gray-400 -mt-1 pr-1">
                    = {fmt((parseFloat(l.quantite_kg) || 0) * (parseFloat(l.prix_par_kg) || 0))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            onClick={addLigne}
            className="mt-3 inline-flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700"
          >
            <Plus size={15} />
            Ajouter un article
          </button>
        </div>

        {/* Total */}
        <div className="border-t border-gray-100 pt-4 flex justify-between items-center">
          <span className="text-sm text-gray-500">Total livraison</span>
          <span className="text-xl font-semibold text-gray-900">{fmt(total)}</span>
        </div>

        {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

        <div className="flex gap-3 pt-1">
          <button
            onClick={submit}
            disabled={saving}
            className="bg-red-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Enregistrement…' : 'Enregistrer la livraison'}
          </button>
          <button
            onClick={() => router.back()}
            className="text-sm text-gray-500 hover:text-gray-700 px-3"
          >
            Annuler
          </button>
        </div>
      </div>
    </div>
  )
}
