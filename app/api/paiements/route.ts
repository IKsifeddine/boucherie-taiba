import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET() {
  const { data, error } = await supabase
    .from('paiements')
    .select('*, livraison:livraisons(date_livraison, fournisseur:fournisseurs(nom))')
    .order('date_paiement', { ascending: false })
    .limit(50)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: Request) {
  const body = await req.json()
  const { data, error } = await supabase
    .from('paiements')
    .insert({
      livraison_id: body.livraison_id,
      montant: body.montant,
      date_paiement: body.date_paiement,
      note: body.note || null,
    })
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
