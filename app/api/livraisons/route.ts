import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET() {
  const { data, error } = await supabase
    .from('livraisons_avec_totaux')
    .select('*')
    .order('date_livraison', { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: Request) {
  const body = await req.json()
  // body: { fournisseur_id, date_livraison, lignes: [{produit_id, produit_nom, quantite_kg, prix_par_kg}] }

  // 1. Créer la livraison
  const { data: livraison, error: errLiv } = await supabase
    .from('livraisons')
    .insert({
      fournisseur_id: body.fournisseur_id,
      date_livraison: body.date_livraison,
    })
    .select()
    .single()

  if (errLiv) return NextResponse.json({ error: errLiv.message }, { status: 500 })

  // 2. Insérer les lignes
  const lignes = body.lignes.map((l: {
    produit_id?: string
    produit_nom: string
    quantite_kg: number
    prix_par_kg: number
  }) => ({
    livraison_id: livraison.id,
    produit_id: l.produit_id || null,
    produit_nom: l.produit_nom,
    quantite_kg: l.quantite_kg,
    prix_par_kg: l.prix_par_kg,
  }))

  const { error: errLignes } = await supabase
    .from('lignes_livraison')
    .insert(lignes)

  if (errLignes) return NextResponse.json({ error: errLignes.message }, { status: 500 })

  return NextResponse.json({ id: livraison.id })
}
