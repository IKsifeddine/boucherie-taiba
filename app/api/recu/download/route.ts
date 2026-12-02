import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { esc } from '@/lib/html'
import { LOGO_BASE64 } from '@/lib/logo-base64'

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

  try {
    const chromium = (await import('@sparticuz/chromium')).default
    const puppeteer = (await import('puppeteer-core')).default

    const browser = await puppeteer.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: true,
    })

    const page = await browser.newPage()
    const html = buildRecuHtml(paiement, livraison)
    await page.setContent(html, { waitUntil: 'load' })

    const pdf = await page.pdf({
      format: 'A4',
      margin: { top: '20mm', bottom: '20mm', left: '20mm', right: '20mm' },
      printBackground: true,
    })

    await browser.close()

    const num = paiement.id.slice(-6).toUpperCase()
    return new NextResponse(Buffer.from(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="recu-taiba-${num}.pdf"`,
      },
    })
  } catch (err) {
    console.error('PDF generation error:', err)
    // Fallback: return printable HTML
    const html = buildRecuHtml(paiement, livraison)
    return new NextResponse(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  }
}

function buildRecuHtml(paiement: {
  id: string; montant: number; date_paiement: string; note: string | null
  livraison: { id: string; date_livraison: string; fournisseur: { nom: string; telephone: string | null } }
}, livraison: { total_livraison: number; total_paye: number; reste_a_payer: number } | null) {
  const fmt = (n: number) => n.toLocaleString('fr-MA', { minimumFractionDigits: 2 }) + ' dh'
  const fmtDate = (d: string) => new Date(d).toLocaleDateString('fr-MA', { day: '2-digit', month: 'long', year: 'numeric' })
  const num = paiement.id.slice(-6).toUpperCase()
  const solde = livraison?.reste_a_payer ?? 0

  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; font-size: 13px; color: #1a1a1a; }
  .header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 16px; margin-bottom: 20px; border-bottom: 2px solid #8B1A1A; }
  .brand { display: flex; align-items: center; gap: 12px; }
  .brand img { width: 60px; height: 60px; object-fit: contain; }
  .section { margin-bottom: 16px; }
  .section-title { font-size: 10px; text-transform: uppercase; color: #888; border-bottom: 1px solid #eee; padding-bottom: 5px; margin-bottom: 10px; }
  .row { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #f5f5f5; font-size: 12px; }
  .row:last-child { border-bottom: none; }
  .total-box { background: #fdf8f8; border: 1.5px solid #8B1A1A; border-radius: 8px; padding: 16px 20px; margin-top: 20px; }
  .montant { font-size: 28px; font-weight: bold; color: #8B1A1A; }
  .reste-row { display: flex; justify-content: space-between; margin-top: 12px; padding-top: 12px; border-top: 1px solid #e8d0d0; font-size: 12px; }
  .badge { display: inline-block; margin-top: 6px; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; background: ${solde === 0 ? '#dcfce7' : '#fef3c7'}; color: ${solde === 0 ? '#16a34a' : '#d97706'}; }
  .footer { margin-top: 30px; text-align: center; font-size: 10px; color: #bbb; border-top: 1px solid #eee; padding-top: 12px; }
</style></head><body>
  <div class="header">
    <div class="brand">
      <img src="${LOGO_BASE64}" alt="Logo" />
      <div>
        <div style="font-size:18px;font-weight:bold">TAIBA <span style="color:#B8860B">طيبة</span></div>
        <div style="font-size:10px;color:#888;margin-top:2px">Boucherie · Gestion fournisseurs</div>
      </div>
    </div>
    <div style="text-align:right">
      <div style="font-size:10px;color:#888;text-transform:uppercase">Recu de paiement</div>
      <div style="font-size:20px;font-weight:bold">#${num}</div>
      <div style="font-size:11px;color:#666;margin-top:3px">${fmtDate(paiement.date_paiement)}</div>
    </div>
  </div>
  <div class="section">
    <div class="section-title">Fournisseur</div>
    <div class="row"><span style="color:#555">Nom</span><span style="font-weight:500">${esc(paiement.livraison.fournisseur.nom)}</span></div>
    ${paiement.livraison.fournisseur.telephone ? `<div class="row"><span style="color:#555">Telephone</span><span style="font-weight:500">${esc(paiement.livraison.fournisseur.telephone)}</span></div>` : ''}
  </div>
  <div class="section">
    <div class="section-title">Livraison</div>
    <div class="row"><span style="color:#555">Date</span><span style="font-weight:500">${fmtDate(paiement.livraison.date_livraison)}</span></div>
    ${livraison ? `
    <div class="row"><span style="color:#555">Total livraison</span><span style="font-weight:500">${fmt(livraison.total_livraison)}</span></div>
    <div class="row"><span style="color:#555">Deja paye</span><span style="font-weight:500">${fmt(livraison.total_paye)}</span></div>` : ''}
  </div>
  <div class="total-box">
    <div style="font-size:11px;color:#888;margin-bottom:4px">Versement recu</div>
    <div class="montant">${fmt(paiement.montant)}</div>
    ${paiement.note ? `<div style="font-size:11px;color:#888;margin-top:6px;font-style:italic">${esc(paiement.note)}</div>` : ''}
    ${livraison ? `
    <div class="reste-row"><span>Reste a payer</span><span style="font-weight:bold;color:${solde === 0 ? '#16a34a' : '#d97706'}">${fmt(solde)}</span></div>
    <div><span class="badge">${solde === 0 ? 'Livraison entierement soldee' : 'Paiement partiel'}</span></div>` : ''}
  </div>
  <div class="footer">Boucherie Taiba · Recu n°${num} · ${new Date().toLocaleDateString('fr-MA')}</div>
</body></html>`
}
