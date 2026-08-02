export type Fournisseur = {
  id: string
  nom: string
  telephone: string | null
  created_at: string
  // computed
  solde_total?: number
}

export type Produit = {
  id: string
  nom: string
  unite: string
}

export type StatutLivraison = 'en_cours' | 'partielle' | 'soldee'

export type Livraison = {
  id: string
  fournisseur_id: string
  date_livraison: string
  statut: StatutLivraison
  created_at: string
  // relations
  fournisseur?: Fournisseur
  lignes?: LigneLivraison[]
  paiements?: Paiement[]
  // computed
  total_livraison?: number
  total_paye?: number
  reste_a_payer?: number
}

export type LigneLivraison = {
  id: string
  livraison_id: string
  produit_id: string
  quantite_kg: number
  prix_par_kg: number
  sous_total: number
  // relations
  produit?: Produit
}

export type Paiement = {
  id: string
  livraison_id: string
  montant: number
  date_paiement: string
  note: string | null
  created_at: string
  // relations
  livraison?: Livraison
}
