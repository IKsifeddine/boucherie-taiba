import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import fs from 'fs'
import path from 'path'

export async function GET(req: NextRequest) {
  const paiementId = req.nextUrl.searchParams.get('paiement_id')
  if (!paiementId) return NextResponse.json({ error: 'Manque paiement_id' }, { status: 400 })

  const { data: paiement } = await supabase
    .from('paiements')
    .select('*, livraison:livraisons(id, date_livraison, fournisseur:fournisseurs(nom, telephone))')
    .eq('id', paiementId)
    .single()

  if (!paiement) return NextResponse.json({ error: 'Paiement introuvable' }, { status: 404 })

  const { data: livraison } = await supabase
    .from('livraisons_avec_totaux')
    .select('total_livraison, total_paye, reste_a_payer')
    .eq('id', paiement.livraison_id)
    .single()

  // Logo en base64
  let logoBase64 = ''
  try {
    const logoPath = path.join(process.cwd(), 'public', 'logo.png')
    const logoBuffer = fs.readFileSync(logoPath)
    logoBase64 = `data:image/png;base64,${logoBuffer.toString('base64')}`
  } catch {}

  const html = buildRecuHtml(paiement, livraison, logoBase64)

  return new NextResponse(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}

function buildRecuHtml(paiement: {
  id: string
  montant: number
  date_paiement: string
  note: string | null
  livraison: {
    id: string
    date_livraison: string
    fournisseur: { nom: string; telephone: string | null }
  }
}, livraison: {
  total_livraison: number
  total_paye: number
  reste_a_payer: number
} | null, logoBase64: string) {
  const fmt = (n: number) => n.toLocaleString('fr-MA', { minimumFractionDigits: 2 }) + ' dh'
  const fmtDate = (d: string) => new Date(d).toLocaleDateString('fr-MA', { day: '2-digit', month: 'long', year: 'numeric' })
  const num = paiement.id.slice(-6).toUpperCase()
  const solde = livraison?.reste_a_payer ?? 0

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>Reçu #${num} – Boucherie Taiba</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; font-size: 14px; color: #1a1a1a; padding: 40px; max-width: 620px; margin: auto; }
  .header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 20px; margin-bottom: 24px; border-bottom: 2px solid #8B1A1A; }
  .brand { display: flex; align-items: center; gap: 14px; }
  .brand img { width: 70px; height: 70px; object-fit: contain; }
  .brand-text .name { font-size: 20px; font-weight: bold; color: #1a1a1a; letter-spacing: .03em; }
  .brand-text .arabic { font-size: 18px; color: #8B1A1A; }
  .brand-text .sub { font-size: 11px; color: #888; margin-top: 2px; }
  .recu-info { text-align: right; }
  .recu-info .label { font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: .05em; }
  .recu-info .num { font-size: 22px; font-weight: bold; color: #1a1a1a; }
  .recu-info .date { font-size: 12px; color: #666; margin-top: 4px; }
  .section { margin-bottom: 20px; }
  .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: #888; border-bottom: 1px solid #eee; padding-bottom: 6px; margin-bottom: 12px; }
  .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f5f5f5; font-size: 13px; }
  .row:last-child { border-bottom: none; }
  .row .label { color: #555; }
  .row .val { font-weight: 500; }
  .total-box { background: #fdf8f8; border: 1.5px solid #8B1A1A; border-radius: 10px; padding: 20px 24px; margin-top: 24px; }
  .total-box .label { font-size: 12px; color: #888; margin-bottom: 6px; }
  .total-box .montant { font-size: 32px; font-weight: bold; color: #8B1A1A; }
  .total-box .note { font-size: 12px; color: #888; margin-top: 8px; font-style: italic; }
  .reste-row { display: flex; justify-content: space-between; align-items: center; margin-top: 16px; padding-top: 14px; border-top: 1px solid #e8d0d0; }
  .reste-label { font-size: 13px; color: #555; }
  .reste-val { font-size: 16px; font-weight: bold; color: ${solde === 0 ? '#16a34a' : '#d97706'}; }
  .solde-badge { display: inline-block; margin-top: 8px; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; background: ${solde === 0 ? '#dcfce7' : '#fef3c7'}; color: ${solde === 0 ? '#16a34a' : '#d97706'}; }
  .footer { margin-top: 40px; text-align: center; font-size: 11px; color: #bbb; border-top: 1px solid #eee; padding-top: 16px; }
  .gold { color: #B8860B; }
  @media print {
    body { padding: 20px; }
    .no-print { display: none; }
  }
</style>
</head>
<body>

<div class="header">
  <div class="brand">
    ${logoBase64 ? `<img src="${logoBase64}" alt="Logo Taiba" />` : ''}
    <div class="brand-text">
      <div class="name">TAIBA <span class="gold">طيبة</span></div>
      <div class="arabic"></div>
      <div class="sub">Boucherie · Gestion fournisseurs</div>
    </div>
  </div>
  <div class="recu-info">
    <div class="label">Reçu de paiement</div>
    <div class="num">#${num}</div>
    <div class="date">${fmtDate(paiement.date_paiement)}</div>
  </div>
</div>

<div class="section">
  <div class="section-title">Fournisseur</div>
  <div class="row"><span class="label">Nom</span><span class="val">${paiement.livraison.fournisseur.nom}</span></div>
  ${paiement.livraison.fournisseur.telephone ? `<div class="row"><span class="label">Téléphone</span><span class="val">${paiement.livraison.fournisseur.telephone}</span></div>` : ''}
</div>

<div class="section">
  <div class="section-title">Livraison concernée</div>
  <div class="row"><span class="label">Date de livraison</span><span class="val">${fmtDate(paiement.livraison.date_livraison)}</span></div>
  ${livraison ? `<div class="row"><span class="label">Total livraison</span><span class="val">${fmt(livraison.total_livraison)}</span></div>
  <div class="row"><span class="label">Total déjà payé</span><span class="val">${fmt(livraison.total_paye)}</span></div>` : ''}
</div>

<div class="total-box">
  <div class="label">Montant de ce versement</div>
  <div class="montant">${fmt(paiement.montant)}</div>
  ${paiement.note ? `<div class="note">${paiement.note}</div>` : ''}
  ${livraison ? `
  <div class="reste-row">
    <span class="reste-label">Reste à payer</span>
    <span class="reste-val">${fmt(solde)}</span>
  </div>
  <div>
    <span class="solde-badge">${solde === 0 ? '✓ Livraison entièrement soldée' : '⏳ Paiement partiel'}</span>
  </div>` : ''}
</div>

<div class="footer">
  Boucherie Taiba · Reçu n°${num} · Généré le ${new Date().toLocaleDateString('fr-MA')}
</div>

<script>window.onload = () => window.print();</script>
</body>
</html>`
}
