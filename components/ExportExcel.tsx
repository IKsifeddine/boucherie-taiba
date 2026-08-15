'use client'
import { useState } from 'react'
import * as XLSX from 'xlsx'

export default function ExportExcel() {
  const [loading, setLoading] = useState(false)

  const generate = async () => {
    setLoading(true)
    try {
      const XLSX = await import('xlsx')

      // Fetch all data
      const res = await fetch('/api/export')
      const { fournisseurs, livraisons, lignes, paiements } = await res.json()

      const fmt = (n: number) => Number(n).toFixed(2) + ' dh'
      const fmtDate = (d: string) => d ? new Date(d).toLocaleDateString('fr-MA', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''

      const wb = XLSX.utils.book_new()

      // ── Onglet 1 : Fournisseurs & Soldes ──────────────
      const fournisseursData = [
        ['Fournisseur', 'Téléphone', 'Solde à payer', 'Livraisons en cours'],
        ...(fournisseurs || []).map((f: {
          nom: string
          telephone: string | null
          solde_total: number
          nb_livraisons_en_cours: number
        }) => [
          f.nom,
          f.telephone || '',
          Number(f.solde_total).toFixed(2),
          f.nb_livraisons_en_cours,
        ])
      ]
      const ws1 = XLSX.utils.aoa_to_sheet(fournisseursData)
      ws1['!cols'] = [{ wch: 20 }, { wch: 18 }, { wch: 16 }, { wch: 20 }]
      XLSX.utils.book_append_sheet(wb, ws1, 'Fournisseurs')

      // ── Onglet 2 : Livraisons ─────────────────────────
      const livraisonsData = [
        ['Date', 'Fournisseur', 'Statut', 'Total', 'Payé', 'Reste à payer', 'Articles'],
        ...(livraisons || []).map((l: {
          date_livraison: string
          fournisseur_nom: string
          statut: string
          total_livraison: number
          total_paye: number
          reste_a_payer: number
          id: string
        }) => {
          // Get lignes for this livraison
          const lignesLiv = (lignes || []).filter((lg: { livraison_id: string }) => lg.livraison_id === l.id)
          const articlesStr = lignesLiv.map((lg: {
            produit_nom: string
            quantite_kg: number
            prix_par_kg: number
            sous_total: number
          }) => `${lg.produit_nom} ${lg.quantite_kg}kg×${lg.prix_par_kg}dh`).join(' | ')
          return [
            fmtDate(l.date_livraison),
            l.fournisseur_nom,
            l.statut === 'soldee' ? 'Soldée' : l.statut === 'partielle' ? 'Partielle' : 'En cours',
            Number(l.total_livraison).toFixed(2),
            Number(l.total_paye).toFixed(2),
            Number(l.reste_a_payer).toFixed(2),
            articlesStr,
          ]
        })
      ]
      const ws2 = XLSX.utils.aoa_to_sheet(livraisonsData)
      ws2['!cols'] = [{ wch: 12 }, { wch: 18 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 50 }]
      XLSX.utils.book_append_sheet(wb, ws2, 'Livraisons')

      // ── Onglet 3 : Paiements ──────────────────────────
      const paiementsData = [
        ['Date paiement', 'Fournisseur', 'Date livraison', 'Montant', 'Note'],
        ...(paiements || []).map((p: {
          date_paiement: string
          montant: number
          note: string | null
          livraison: {
            date_livraison: string
            fournisseur: { nom: string }
          }
        }) => [
          fmtDate(p.date_paiement),
          p.livraison?.fournisseur?.nom || '',
          fmtDate(p.livraison?.date_livraison),
          Number(p.montant).toFixed(2),
          p.note || '',
        ])
      ]
      const ws3 = XLSX.utils.aoa_to_sheet(paiementsData)
      ws3['!cols'] = [{ wch: 14 }, { wch: 18 }, { wch: 14 }, { wch: 12 }, { wch: 30 }]
      XLSX.utils.book_append_sheet(wb, ws3, 'Paiements')

      // ── Télécharger ───────────────────────────────────
      const date = new Date().toLocaleDateString('fr-MA').replace(/\//g, '-')
      XLSX.writeFile(wb, `boucherie-taiba-export-${date}.xlsx`)

    } catch (e) {
      console.error('Export error:', e)
      alert('Erreur lors de la génération du fichier Excel')
    }
    setLoading(false)
  }

  return (
    <button
      onClick={generate}
      disabled={loading}
      className="inline-flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
    >
      {loading ? (
        <svg className="animate-spin" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" opacity=".3"/>
          <path d="M21 12a9 9 0 00-9-9"/>
        </svg>
      ) : (
        <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
          <path d="M14 2v6h6M8 13h8M8 17h5"/>
        </svg>
      )}
      {loading ? 'Export en cours…' : 'Exporter Excel'}
    </button>
  )
}
