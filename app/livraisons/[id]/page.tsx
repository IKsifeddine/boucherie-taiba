'use client'
import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Printer, Plus, Trash2, CheckCircle } from 'lucide-react'

interface LivraisonDetail {
  id: string
  fournisseur_nom: string
  fournisseur_telephone: string | null
  date_livraison: string
  statut: string
  total_livraison: number
  total_paye: number
  reste_a_payer: number
}
interface Ligne { id: string; produit_nom: string; quantite_kg: number; prix_par_kg: number; sous_total: number }
interface Paiement { id: string; montant: number; date_paiement: string; note: string | null }

const STATUT: Record<string, { label: string; cls: string }> = {
  en_cours: { label: 'En cours', cls: 'bg-red-50 text-red-600' },
  partielle: { label: 'Partielle', cls: 'bg-amber-50 text-amber-600' },
  soldee: { label: 'Soldée', cls: 'bg-green-50 text-green-700' },
}

function WhatsAppIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  )
}

export default function LivraisonDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [livraison, setLivraison] = useState<LivraisonDetail | null>(null)
  const [lignes, setLignes] = useState<Ligne[]>([])
  const [paiements, setPaiements] = useState<Paiement[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)

  const [showPay, setShowPay] = useState(false)
  const [montant, setMontant] = useState('')
  const [datePay, setDatePay] = useState(new Date().toISOString().split('T')[0])
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  const load = () =>
    fetch(`/api/livraisons/${id}`)
      .then(r => r.json())
      .then(d => {
        setLivraison(d.livraison)
        setLignes(d.lignes || [])
        setPaiements(d.paiements || [])
        setLoading(false)
      })

  useEffect(() => { load() }, [id])

  const addPaiement = async () => {
    if (!montant || parseFloat(montant) <= 0) return
    setSaving(true)
    await fetch('/api/paiements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        livraison_id: id,
        montant: parseFloat(montant),
        date_paiement: datePay,
        note: note.trim() || null,
      }),
    })
    setMontant(''); setNote(''); setShowPay(false); setSaving(false)
    load()
  }

  const deletePaiement = async (pid: string) => {
    if (!confirm('Supprimer ce paiement ?')) return
    await fetch(`/api/paiements/${pid}`, { method: 'DELETE' })
    load()
  }

  const deleteLivraison = async () => {
    if (!confirm('Supprimer cette livraison et tous ses paiements ? Cette action est irréversible.')) return
    setDeleting(true)
    const res = await fetch(`/api/livraisons/${id}`, { method: 'DELETE' })
    if (res.ok) {
      router.push('/livraisons')
    } else {
      alert('Erreur lors de la suppression')
      setDeleting(false)
    }
  }

  // Ouvre le reçu dans un nouvel onglet
  const openRecu = (pid: string) => {
    const a = document.createElement('a')
    a.href = `/api/recu?paiement_id=${pid}`
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  const sendWhatsApp = (paiement: Paiement) => {
    if (!livraison) return
    const telephone = livraison.fournisseur_telephone?.replace(/\s/g, '') || ''
    const fmtDate = (d: string) => new Date(d).toLocaleDateString('fr-MA', { day: '2-digit', month: 'long', year: 'numeric' })
    const soldeRestant = livraison.reste_a_payer

    const lignes_msg = lignes.map(l =>
      `  - ${l.produit_nom} : ${l.quantite_kg} kg x ${fmt(l.prix_par_kg)} = ${fmt(l.sous_total)}`
    ).join('\n')

    const message = [
      `*Recu de paiement - Boucherie Taiba*`,
      `_________________________________`,
      ``,
      `Fournisseur : *${livraison.fournisseur_nom}*`,
      `Date livraison : ${fmtDate(livraison.date_livraison)}`,
      ``,
      `Articles livres :`,
      lignes_msg,
      ``,
      `Total livraison  : ${fmt(livraison.total_livraison)}`,
      `Versement recu   : *${fmt(paiement.montant)}*`,
      `Date paiement    : ${fmtDate(paiement.date_paiement)}`,
      paiement.note ? `Note             : ${paiement.note}` : null,
      `Reste a payer    : *${fmt(soldeRestant)}*`,
      ``,
      soldeRestant === 0
        ? `Livraison entierement soldee`
        : `Paiement partiel - reste ${fmt(soldeRestant)}`,
      `_________________________________`,
      `Boucherie Taiba`,
    ].filter(l => l !== null).join('\n')

    const encoded = encodeURIComponent(message)
    const phone = telephone.startsWith('0') ? '212' + telephone.slice(1) : telephone
    const url = phone
      ? `https://wa.me/${phone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`

    const a = document.createElement('a')
    a.href = url
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  const fmt = (n: number) => n.toLocaleString('fr-MA', { maximumFractionDigits: 2 }) + ' dh'
  const fmtDate = (d: string) => new Date(d).toLocaleDateString('fr-MA', { day: '2-digit', month: 'long', year: 'numeric' })

  if (loading) return <div className="text-gray-400 text-sm pt-10 text-center">Chargement…</div>
  if (!livraison) return <div className="text-red-500 text-sm pt-10 text-center">Livraison introuvable</div>

  const s = STATUT[livraison.statut] || STATUT.en_cours

  return (
    <div className="max-w-2xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="text-gray-400 hover:text-gray-600">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-semibold text-gray-900 truncate">{livraison.fournisseur_nom}</h1>
          <p className="text-sm text-gray-400">{fmtDate(livraison.date_livraison)}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${s.cls}`}>{s.label}</span>
          <button
            onClick={deleteLivraison}
            disabled={deleting}
            title="Supprimer la livraison"
            className="text-gray-300 hover:text-red-500 transition-colors p-1"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {/* Résumé financier */}
      <div className="grid grid-cols-3 gap-2 mb-5">
        <div className="bg-white rounded-xl border border-gray-100 p-3 text-center">
          <p className="text-xs text-gray-400 mb-1">Total</p>
          <p className="text-base font-semibold text-gray-900">{fmt(livraison.total_livraison)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-3 text-center">
          <p className="text-xs text-gray-400 mb-1">Payé</p>
          <p className="text-base font-semibold text-green-600">{fmt(livraison.total_paye)}</p>
        </div>
        <div className={`rounded-xl border p-3 text-center ${livraison.reste_a_payer === 0 ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
          <p className="text-xs text-gray-400 mb-1">Reste</p>
          <p className={`text-base font-semibold ${livraison.reste_a_payer === 0 ? 'text-green-600' : 'text-red-600'}`}>
            {fmt(livraison.reste_a_payer)}
          </p>
        </div>
      </div>

      {/* Articles */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 mb-4">
        <h2 className="text-sm font-medium text-gray-700 mb-3">Articles livrés</h2>
        <div className="divide-y divide-gray-50">
          {/* Header desktop */}
          <div className="hidden sm:grid grid-cols-4 pb-2 text-xs text-gray-400">
            <span className="col-span-2">Produit</span>
            <span className="text-right">Qté × Prix</span>
            <span className="text-right">Sous-total</span>
          </div>
          {lignes.map(l => (
            <div key={l.id} className="py-2.5">
              {/* Mobile layout */}
              <div className="sm:hidden flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-gray-800">{l.produit_nom}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{l.quantite_kg} kg × {fmt(l.prix_par_kg)}</p>
                </div>
                <p className="text-sm font-semibold text-gray-800">{fmt(l.sous_total)}</p>
              </div>
              {/* Desktop layout */}
              <div className="hidden sm:grid grid-cols-4 text-sm">
                <span className="col-span-2 font-medium text-gray-800">{l.produit_nom}</span>
                <span className="text-right text-gray-400">{l.quantite_kg} kg × {fmt(l.prix_par_kg)}</span>
                <span className="text-right font-medium text-gray-800">{fmt(l.sous_total)}</span>
              </div>
            </div>
          ))}
          <div className="flex justify-between pt-2.5 text-sm font-semibold text-gray-900">
            <span>Total</span>
            <span>{fmt(livraison.total_livraison)}</span>
          </div>
        </div>
      </div>

      {/* Paiements */}
      <div className="bg-white rounded-xl border border-gray-100 p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-medium text-gray-700">Paiements reçus</h2>
          {livraison.statut !== 'soldee' && (
            <button
              onClick={() => setShowPay(!showPay)}
              className="inline-flex items-center gap-1.5 bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-red-700 transition-colors"
            >
              <Plus size={14} />
              Paiement
            </button>
          )}
        </div>

        {showPay && (
          <div className="bg-gray-50 rounded-lg p-4 mb-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Montant (dh) *</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={montant}
                  onChange={e => setMontant(e.target.value)}
                  placeholder={`Max ${fmt(livraison.reste_a_payer)}`}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none bg-white"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Date</label>
                <input
                  type="date"
                  value={datePay}
                  onChange={e => setDatePay(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none bg-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Note (optionnel)</label>
              <input
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="ex: espèces"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={addPaiement}
                disabled={saving || !montant}
                className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {saving ? 'Enregistrement…' : 'Confirmer'}
              </button>
              <button onClick={() => setShowPay(false)} className="text-sm text-gray-500 px-3">
                Annuler
              </button>
            </div>
          </div>
        )}

        {paiements.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Aucun paiement encore</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {paiements.map(p => (
              <div key={p.id} className="py-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-green-700">{fmt(p.montant)}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{fmtDate(p.date_paiement)}{p.note ? ` · ${p.note}` : ''}</p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {/* WhatsApp - toujours visible */}
                    <button
                      onClick={() => sendWhatsApp(p)}
                      className="flex items-center gap-1 text-white bg-green-500 hover:bg-green-600 transition-colors px-2 py-1.5 rounded-lg text-xs font-medium"
                    >
                      <WhatsAppIcon size={13} />
                      <span className="hidden sm:inline">WhatsApp</span>
                    </button>
                    {/* Reçu */}
                    <button
                      onClick={() => openRecu(p.id)}
                      className="flex items-center gap-1 text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors px-2 py-1.5 rounded-lg text-xs"
                    >
                      <Printer size={13} />
                      <span className="hidden sm:inline">Reçu</span>
                    </button>
                    {/* Supprimer paiement */}
                    <button
                      onClick={() => deletePaiement(p.id)}
                      className="text-gray-300 hover:text-red-400 transition-colors p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {livraison.statut === 'soldee' && (
          <div className="flex items-center gap-2 text-green-700 text-sm pt-3 mt-2 border-t border-gray-50">
            <CheckCircle size={16} />
            Livraison entièrement soldée
          </div>
        )}
      </div>

      {/* Supprimer livraison */}
      <div className="mt-6 pt-4 border-t border-gray-100">
        <button
          onClick={deleteLivraison}
          disabled={deleting}
          className="text-xs text-red-400 hover:text-red-600 transition-colors disabled:opacity-50"
        >
          {deleting ? 'Suppression…' : 'Supprimer cette livraison'}
        </button>
      </div>
    </div>
  )
}
