import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { esc } from '@/lib/html'
import { LOGO_BASE64 } from '@/lib/logo-base64'

export async function GET(req: NextRequest) {
  const paiementId = req.nextUrl.searchParams.get('paiement_id')
  const mode = req.nextUrl.searchParams.get('mode') || 'print' // print | download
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

  const html = buildRecuHtml(paiement, livraison, mode)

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
} | null, mode: string) {
  const fmt = (n: number) => n.toLocaleString('fr-MA', { minimumFractionDigits: 2 }) + ' dh'
  const fmtDate = (d: string) => new Date(d).toLocaleDateString('fr-MA', { day: '2-digit', month: 'long', year: 'numeric' })
  const num = paiement.id.slice(-6).toUpperCase()
  const solde = livraison?.reste_a_payer ?? 0
  const filename = `recu-taiba-${num}.pdf`

  // Auto-action based on mode
  const autoScript = mode === 'download'
    ? `
      window.onload = () => {
        // Use print dialog with save as PDF hint
        document.title = '${filename}';
        window.print();
      };
    `
    : `window.onload = () => { window.print(); };`

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${mode === 'download' ? filename : 'Recu #' + num + ' - Boucherie Taiba'}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; font-size: 14px; color: #1a1a1a; background: #f5f5f5; }

  /* Toolbar - visible only on screen, not in print */
  .toolbar {
    display: flex;
    justify-content: center;
    gap: 12px;
    padding: 16px;
    background: #1a1a1a;
    position: sticky;
    top: 0;
    z-index: 10;
  }
  .btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 20px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    border: none;
    text-decoration: none;
  }
  .btn-print { background: #fff; color: #1a1a1a; }
  .btn-download { background: #8B1A1A; color: #fff; }
  .btn:hover { opacity: 0.9; }

  /* Receipt card */
  .page { max-width: 620px; margin: 24px auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.10); }
  .receipt { padding: 40px; }

  .header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 20px; margin-bottom: 24px; border-bottom: 2px solid #8B1A1A; }
  .brand { display: flex; align-items: center; gap: 14px; }
  .brand img { width: 70px; height: 70px; object-fit: contain; }
  .brand-text .name { font-size: 20px; font-weight: bold; color: #1a1a1a; }
  .brand-text .arabic { font-size: 15px; color: #8B1A1A; }
  .brand-text .sub { font-size: 11px; color: #888; margin-top: 2px; }
  .recu-info { text-align: right; }
  .recu-info .label { font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: .05em; }
  .recu-info .num { font-size: 22px; font-weight: bold; color: #1a1a1a; }
  .recu-info .date { font-size: 12px; color: #666; margin-top: 4px; }

  .section { margin-bottom: 20px; }
  .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: #888; border-bottom: 1px solid #eee; padding-bottom: 6px; margin-bottom: 12px; }
  .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f5f5f5; font-size: 13px; }
  .row:last-child { border-bottom: none; }
  .row .lbl { color: #555; }
  .row .val { font-weight: 500; }

  .total-box { background: #fdf8f8; border: 1.5px solid #8B1A1A; border-radius: 10px; padding: 20px 24px; margin-top: 24px; }
  .total-box .t-label { font-size: 12px; color: #888; margin-bottom: 6px; }
  .total-box .montant { font-size: 32px; font-weight: bold; color: #8B1A1A; }
  .total-box .t-note { font-size: 12px; color: #888; margin-top: 8px; font-style: italic; }
  .reste-row { display: flex; justify-content: space-between; align-items: center; margin-top: 16px; padding-top: 14px; border-top: 1px solid #e8d0d0; }
  .reste-val { font-size: 16px; font-weight: bold; color: ${solde === 0 ? '#16a34a' : '#d97706'}; }
  .solde-badge { display: inline-block; margin-top: 8px; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; background: ${solde === 0 ? '#dcfce7' : '#fef3c7'}; color: ${solde === 0 ? '#16a34a' : '#d97706'}; }

  .footer { margin-top: 32px; text-align: center; font-size: 11px; color: #bbb; border-top: 1px solid #eee; padding-top: 16px; }

  /* Mobile */
  @media (max-width: 640px) {
    .page { margin: 0; border-radius: 0; box-shadow: none; }
    .receipt { padding: 24px 16px; }
    .header { flex-direction: column; align-items: flex-start; gap: 12px; }
    .recu-info { text-align: left; }
    .toolbar { gap: 8px; padding: 12px; }
    .btn { padding: 8px 14px; font-size: 13px; }
    .total-box .montant { font-size: 26px; }
  }

  /* Print */
  @media print {
    body { background: #fff; }
    .toolbar { display: none; }
    .page { margin: 0; border-radius: 0; box-shadow: none; }
    .receipt { padding: 20px; }
  }
</style>
</head>
<body>

<!-- Toolbar -->
<div class="toolbar">
  <button class="btn btn-print" onclick="window.print()">
    <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6z"/></svg>
    Imprimer
  </button>
  <button class="btn btn-download" onclick="downloadPDF()">
    <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
    Telecharger PDF
  </button>
</div>

<!-- Receipt -->
<div class="page">
  <div class="receipt">
    <div class="header">
      <div class="brand">
        <img src="${LOGO_BASE64}" alt="Logo Taiba" />
        <div class="brand-text">
          <div class="name">TAIBA <span style="color:#B8860B">طيبة</span></div>
          <div class="sub">Boucherie · Gestion fournisseurs</div>
        </div>
      </div>
      <div class="recu-info">
        <div class="label">Recu de paiement</div>
        <div class="num">#${num}</div>
        <div class="date">${fmtDate(paiement.date_paiement)}</div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Fournisseur</div>
      <div class="row"><span class="lbl">Nom</span><span class="val">${esc(paiement.livraison.fournisseur.nom)}</span></div>
      ${paiement.livraison.fournisseur.telephone ? `<div class="row"><span class="lbl">Telephone</span><span class="val">${esc(paiement.livraison.fournisseur.telephone)}</span></div>` : ''}
    </div>

    <div class="section">
      <div class="section-title">Livraison concernee</div>
      <div class="row"><span class="lbl">Date de livraison</span><span class="val">${fmtDate(paiement.livraison.date_livraison)}</span></div>
      ${livraison ? `
      <div class="row"><span class="lbl">Total livraison</span><span class="val">${fmt(livraison.total_livraison)}</span></div>
      <div class="row"><span class="lbl">Total deja paye</span><span class="val">${fmt(livraison.total_paye)}</span></div>` : ''}
    </div>

    <div class="total-box">
      <div class="t-label">Montant de ce versement</div>
      <div class="montant">${fmt(paiement.montant)}</div>
      ${paiement.note ? `<div class="t-note">${esc(paiement.note)}</div>` : ''}
      ${livraison ? `
      <div class="reste-row">
        <span style="font-size:13px;color:#555">Reste a payer</span>
        <span class="reste-val">${fmt(solde)}</span>
      </div>
      <div><span class="solde-badge">${solde === 0 ? 'Livraison entierement soldee' : 'Paiement partiel'}</span></div>` : ''}
    </div>

    <div class="footer">
      Boucherie Taiba · Recu n°${num} · Genere le ${new Date().toLocaleDateString('fr-MA')}
    </div>
  </div>
</div>

<script>
  function downloadPDF() {
    window.location.href = '/api/recu/download?paiement_id=' + new URLSearchParams(window.location.search).get('paiement_id');
  }
  ${autoScript}
</script>
</body>
</html>`
}
