'use client'
import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Printer, Plus, Trash2 } from 'lucide-react'
import Stamp, { Loading } from '@/components/Stamp'
import { fmt, fmtDate } from '@/lib/format'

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


  if (loading) return <Loading />
  if (!livraison) return <p className="pt-16 text-center text-sm text-accent">Livraison introuvable</p>

  const solde = Number(livraison.reste_a_payer) === 0

  return (
    <div className="max-w-3xl">
      <button onClick={() => router.back()} className="btn btn-ghost -ml-3 mb-4 h-9 px-3">
        <ArrowLeft size={16} strokeWidth={1.5} />
        Retour
      </button>

      {/* Le bon de livraison */}
      <section className="card p-6 sm:p-8 mb-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm text-ink-3">Bon de livraison</p>
            <h1 className="text-[28px] leading-tight font-medium truncate mt-1">{livraison.fournisseur_nom}</h1>
            <p className="text-sm text-ink-2 mt-1">
              {fmtDate(livraison.date_livraison)}
              {livraison.fournisseur_telephone && (
                <span className="money text-ink-3"> · {livraison.fournisseur_telephone}</span>
              )}
            </p>
          </div>
          <div className="pt-1 shrink-0"><Stamp statut={livraison.statut} /></div>
        </div>

        <div className="border-t border-dashed border-ink/15 mt-6 mb-2" />

        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-ink-3">
              <th className="text-left font-normal py-2">Article</th>
              <th className="text-right font-normal py-2 hidden sm:table-cell">Quantité</th>
              <th className="text-right font-normal py-2 hidden sm:table-cell">Prix / kg</th>
              <th className="text-right font-normal py-2">Montant</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map(l => (
              <tr key={l.id} className="border-t border-line">
                <td className="py-3 pr-3">
                  {l.produit_nom}
                  <span className="money block text-xs text-ink-3 mt-0.5 sm:hidden">
                    {l.quantite_kg} kg × {fmt(l.prix_par_kg)}
                  </span>
                </td>
                <td className="money text-right text-ink-2 py-3 hidden sm:table-cell">{l.quantite_kg} kg</td>
                <td className="money text-right text-ink-2 py-3 hidden sm:table-cell">{fmt(l.prix_par_kg)}</td>
                <td className="money text-right py-3">{fmt(l.sous_total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-t border-dashed border-ink/15 mt-2 pt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-ink-2">Total</span>
            <span className="money">{fmt(livraison.total_livraison)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-2">Déjà payé</span>
            <span className="money">{fmt(livraison.total_paye)}</span>
          </div>
          <div className="flex items-baseline justify-between pt-2">
            <span className="font-medium">Reste à payer</span>
            <span className={`money text-[28px] font-medium ${solde ? 'text-pos' : 'text-accent'}`}>
              {fmt(livraison.reste_a_payer)}
            </span>
          </div>
        </div>
      </section>

      {/* Paiements */}
      <section className="card p-2">
        <div className="flex items-center justify-between px-4 pt-3 pb-2">
          <h2 className="text-sm font-medium">Paiements reçus</h2>
          {livraison.statut !== 'soldee' && !showPay && (
            <button onClick={() => setShowPay(true)} className="btn btn-primary h-9 px-3">
              <Plus size={16} strokeWidth={1.75} />
              Ajouter un paiement
            </button>
          )}
        </div>

        {showPay && (
          <form
            onSubmit={e => { e.preventDefault(); addPaiement() }}
            className="m-2 p-4 rounded-[10px] bg-raised/60 space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="montant" className="label">Montant (dh)</label>
                <input
                  id="montant"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.5"
                  value={montant}
                  onChange={e => setMontant(e.target.value)}
                  placeholder={String(livraison.reste_a_payer)}
                  autoFocus
                  className="field money"
                />
              </div>
              <div>
                <label htmlFor="datePay" className="label">Date</label>
                <input id="datePay" type="date" value={datePay} onChange={e => setDatePay(e.target.value)} className="field" />
              </div>
            </div>
            <div>
              <label htmlFor="note" className="label">Note (optionnel)</label>
              <input id="note" value={note} onChange={e => setNote(e.target.value)} placeholder="Espèces" className="field" />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={saving || !montant} className="btn btn-primary">
                {saving ? 'Enregistrement…' : 'Confirmer'}
              </button>
              <button type="button" onClick={() => setShowPay(false)} className="btn btn-ghost">Annuler</button>
            </div>
          </form>
        )}

        {paiements.length === 0 ? (
          <p className="text-sm text-ink-3 text-center py-8">Aucun paiement pour l’instant</p>
        ) : (
          <ul>
            {paiements.map(p => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-3 border-t border-line first:border-t-0">
                <div className="flex-1 min-w-0">
                  <p className="money text-[15px]">{fmt(p.montant)}</p>
                  <p className="text-xs text-ink-3 mt-0.5 truncate">
                    {fmtDate(p.date_paiement)}{p.note ? ` · ${p.note}` : ''}
                  </p>
                </div>
                <button onClick={() => sendWhatsApp(p)} className="btn btn-secondary h-9 px-3 shrink-0">
                  <WhatsAppIcon size={15} />
                  <span className="hidden sm:inline">WhatsApp</span>
                </button>
                <button onClick={() => openRecu(p.id)} aria-label="Reçu" title="Reçu" className="icon-btn shrink-0">
                  <Printer size={18} strokeWidth={1.5} />
                </button>
                <button
                  onClick={() => deletePaiement(p.id)}
                  aria-label="Supprimer le paiement"
                  title="Supprimer le paiement"
                  className="icon-btn shrink-0 hover:text-accent"
                >
                  <Trash2 size={16} strokeWidth={1.5} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-8 pt-4 border-t border-line">
        <button
          onClick={deleteLivraison}
          disabled={deleting}
          className="text-sm text-ink-3 hover:text-accent transition-colors disabled:opacity-50"
        >
          {deleting ? 'Suppression…' : 'Supprimer cette livraison'}
        </button>
      </div>
    </div>
  )
}
