'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, ChevronDown } from 'lucide-react'
import { fmt } from '@/lib/format'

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

  return (
    <div className="max-w-2xl">
      <h1 className="text-[28px] leading-tight font-medium mb-6">Nouvelle livraison</h1>

      <div className="card p-5 sm:p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
          <div>
            <label htmlFor="fournisseur" className="label">Fournisseur</label>
            <div className="relative">
              <select id="fournisseur" value={fournisseurId} onChange={e => setFournisseurId(e.target.value)} className="field pr-10">
                <option value="">Choisir un fournisseur</option>
                {fournisseurs.map(f => <option key={f.id} value={f.id}>{f.nom}</option>)}
              </select>
              <ChevronDown size={16} strokeWidth={1.5} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none" />
            </div>
          </div>
          <div>
            <label htmlFor="date" className="label">Date</label>
            <input id="date" type="date" value={date} onChange={e => setDate(e.target.value)} className="field" />
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-sm font-medium">Articles</h2>
            <span className="money text-xs text-ink-3">{lignes.length}</span>
          </div>

          <div className="space-y-3">
            {lignes.map((l, i) => (
              <div key={i} className="rounded-[12px] border border-line p-3 space-y-3">
                <div className="relative">
                  {l.isNew ? (
                    <input
                      autoFocus
                      value={l.nouveauNom || ''}
                      onChange={e => updateLigne(i, 'nouveauNom', e.target.value)}
                      placeholder="Nom du nouveau produit"
                      aria-label="Nom du nouveau produit"
                      className="field"
                    />
                  ) : (
                    <>
                      <select
                        value={l.produit_id}
                        onChange={e => selectProduit(i, e.target.value)}
                        aria-label="Produit"
                        className="field pr-10"
                      >
                        <option value="">Choisir un produit</option>
                        {produits.map(p => <option key={p.id} value={p.id}>{p.nom}</option>)}
                        <option value="__nouveau__">+ Nouveau produit</option>
                      </select>
                      <ChevronDown size={16} strokeWidth={1.5} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none" />
                    </>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor={`q${i}`} className="label">Quantité (kg)</label>
                    <input
                      id={`q${i}`}
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.1"
                      value={l.quantite_kg}
                      onChange={e => updateLigne(i, 'quantite_kg', e.target.value)}
                      placeholder="0"
                      className="field money"
                    />
                  </div>
                  <div>
                    <label htmlFor={`p${i}`} className="label">Prix / kg (dh)</label>
                    <input
                      id={`p${i}`}
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.5"
                      value={l.prix_par_kg}
                      onChange={e => updateLigne(i, 'prix_par_kg', e.target.value)}
                      placeholder="0"
                      className="field money"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between min-h-8">
                  <span className="money text-sm text-ink-2">
                    {l.quantite_kg && l.prix_par_kg
                      ? fmt((parseFloat(l.quantite_kg) || 0) * (parseFloat(l.prix_par_kg) || 0))
                      : ''}
                  </span>
                  {lignes.length > 1 && (
                    <button onClick={() => removeLigne(i)} className="btn btn-ghost h-8 px-2 text-ink-3 hover:text-accent">
                      <Trash2 size={14} strokeWidth={1.5} />
                      Retirer
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={addLigne}
            className="mt-3 w-full h-11 flex items-center justify-center gap-2 rounded-[12px] border border-dashed border-ink/20 text-sm text-ink-2 hover:border-ink/40 hover:text-ink transition-colors"
          >
            <Plus size={16} strokeWidth={1.5} />
            Ajouter un article
          </button>
        </div>

        <div className="border-t border-dashed border-ink/15 pt-4 flex items-baseline justify-between">
          <span className="text-sm text-ink-2">Total livraison</span>
          <span className="money text-[28px] font-medium">{fmt(total)}</span>
        </div>

        {error && <p className="text-sm text-accent bg-accent/5 px-3 py-2 rounded-[10px]">{error}</p>}

        <div className="flex gap-2">
          <button onClick={submit} disabled={saving} className="btn btn-primary flex-1 h-12 text-[15px]">
            {saving ? 'Enregistrement…' : 'Enregistrer la livraison'}
          </button>
          <button onClick={() => router.back()} className="btn btn-ghost h-12">
            Annuler
          </button>
        </div>
      </div>
    </div>
  )
}
