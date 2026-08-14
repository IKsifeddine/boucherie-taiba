import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET() {
  // Fetch all data
  const [
    { data: fournisseurs },
    { data: livraisons },
    { data: lignes },
    { data: paiements },
  ] = await Promise.all([
    supabase.from('soldes_fournisseurs').select('*').order('nom'),
    supabase.from('livraisons_avec_totaux').select('*').order('date_livraison', { ascending: false }),
    supabase.from('lignes_livraison').select('*, produit:produits(nom)'),
    supabase.from('paiements').select('*, livraison:livraisons(date_livraison, fournisseur:fournisseurs(nom))').order('date_paiement', { ascending: false }),
  ])

  return NextResponse.json({ fournisseurs, livraisons, lignes, paiements })
}
