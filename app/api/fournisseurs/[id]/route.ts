import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const nom = typeof body.nom === 'string' ? body.nom.trim() : ''
  if (!nom) return NextResponse.json({ error: 'Le nom est obligatoire' }, { status: 400 })

  const { data, error } = await supabase
    .from('fournisseurs')
    .update({ nom, telephone: body.telephone || null })
    .eq('id', id)
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  // La suppression efface en cascade livraisons et paiements : refusée sans accord explicite
  if (new URL(req.url).searchParams.get('avec_livraisons') !== '1') {
    const { count, error } = await supabase
      .from('livraisons')
      .select('id', { count: 'exact', head: true })
      .eq('fournisseur_id', id)
    if (error || count === null) {
      return NextResponse.json({ error: error?.message || 'Vérification des livraisons impossible' }, { status: 500 })
    }
    if (count > 0) return NextResponse.json({ livraisons: count }, { status: 409 })
  }

  const { error } = await supabase.from('fournisseurs').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
