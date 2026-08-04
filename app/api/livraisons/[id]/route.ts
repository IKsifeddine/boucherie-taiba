import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const [{ data: livraison }, { data: lignes }, { data: paiements }] = await Promise.all([
    supabase.from('livraisons_avec_totaux').select('*').eq('id', id).single(),
    supabase.from('lignes_livraison').select('*, produit:produits(nom, unite)').eq('livraison_id', id),
    supabase.from('paiements').select('*').eq('livraison_id', id).order('date_paiement'),
  ])

  return NextResponse.json({ livraison, lignes, paiements })
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { error } = await supabase.from('livraisons').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
