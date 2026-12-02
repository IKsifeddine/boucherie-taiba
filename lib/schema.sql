-- ============================================================
-- SCHÉMA BASE DE DONNÉES – Application Boucherie
-- À exécuter dans l'éditeur SQL de Supabase
-- ============================================================

-- 1. PRODUITS (liste prédéfinie enrichissable)
CREATE TABLE produits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom text NOT NULL,
  unite text NOT NULL DEFAULT 'kg',
  created_at timestamptz DEFAULT now()
);

-- Produits de départ
INSERT INTO produits (nom, unite) VALUES
  ('Tajine', 'kg'),
  ('Viande sans os', 'kg'),
  ('Côtelettes', 'kg'),
  ('Foie', 'kg'),
  ('Poulet entier', 'kg'),
  ('Escalope', 'kg'),
  ('Merguez', 'kg');

-- 2. FOURNISSEURS
CREATE TABLE fournisseurs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom text NOT NULL,
  telephone text,
  created_at timestamptz DEFAULT now()
);

-- 3. LIVRAISONS
CREATE TABLE livraisons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fournisseur_id uuid NOT NULL REFERENCES fournisseurs(id) ON DELETE CASCADE,
  date_livraison date NOT NULL DEFAULT CURRENT_DATE,
  statut text NOT NULL DEFAULT 'en_cours' CHECK (statut IN ('en_cours', 'partielle', 'soldee')),
  created_at timestamptz DEFAULT now()
);

-- 4. LIGNES DE LIVRAISON (multi-articles par livraison)
CREATE TABLE lignes_livraison (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  livraison_id uuid NOT NULL REFERENCES livraisons(id) ON DELETE CASCADE,
  produit_id uuid REFERENCES produits(id) ON DELETE SET NULL,
  produit_nom text NOT NULL, -- stocké en dur au cas où le produit est supprimé
  quantite_kg numeric(10,2) NOT NULL CHECK (quantite_kg > 0),
  prix_par_kg numeric(10,2) NOT NULL CHECK (prix_par_kg > 0),
  sous_total numeric(10,2) GENERATED ALWAYS AS (quantite_kg * prix_par_kg) STORED
);

-- 5. PAIEMENTS
CREATE TABLE paiements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  livraison_id uuid NOT NULL REFERENCES livraisons(id) ON DELETE CASCADE,
  montant numeric(10,2) NOT NULL CHECK (montant > 0),
  date_paiement date NOT NULL DEFAULT CURRENT_DATE,
  note text,
  created_at timestamptz DEFAULT now()
);

-- ============================================================
-- VUES UTILES
-- ============================================================

-- Vue : livraisons avec totaux calculés
CREATE OR REPLACE VIEW livraisons_avec_totaux AS
SELECT
  l.id,
  l.fournisseur_id,
  l.date_livraison,
  l.statut,
  l.created_at,
  f.nom AS fournisseur_nom,
  f.telephone AS fournisseur_telephone,
  COALESCE(SUM(ll.sous_total), 0) AS total_livraison,
  COALESCE((SELECT SUM(p.montant) FROM paiements p WHERE p.livraison_id = l.id), 0) AS total_paye,
  COALESCE(SUM(ll.sous_total), 0) - COALESCE((SELECT SUM(p.montant) FROM paiements p WHERE p.livraison_id = l.id), 0) AS reste_a_payer
FROM livraisons l
JOIN fournisseurs f ON f.id = l.fournisseur_id
LEFT JOIN lignes_livraison ll ON ll.livraison_id = l.id
GROUP BY l.id, f.nom, f.telephone;

-- Vue : solde total par fournisseur
CREATE OR REPLACE VIEW soldes_fournisseurs AS
SELECT
  f.id,
  f.nom,
  f.telephone,
  COALESCE(SUM(lv.reste_a_payer), 0) AS solde_total,
  COUNT(CASE WHEN lv.reste_a_payer > 0 THEN 1 END) AS nb_livraisons_en_cours
FROM fournisseurs f
LEFT JOIN livraisons_avec_totaux lv ON lv.fournisseur_id = f.id
GROUP BY f.id, f.nom, f.telephone
ORDER BY solde_total DESC;

-- ============================================================
-- FONCTION : mise à jour automatique du statut livraison
-- ============================================================
CREATE OR REPLACE FUNCTION update_statut_livraison()
RETURNS TRIGGER AS $$
DECLARE
  v_total numeric;
  v_paye numeric;
BEGIN
  SELECT COALESCE(SUM(ll.sous_total), 0) INTO v_total
  FROM lignes_livraison ll WHERE ll.livraison_id = NEW.livraison_id;

  SELECT COALESCE(SUM(p.montant), 0) INTO v_paye
  FROM paiements p WHERE p.livraison_id = NEW.livraison_id;

  UPDATE livraisons SET statut =
    CASE
      WHEN v_paye = 0 THEN 'en_cours'
      WHEN v_paye >= v_total THEN 'soldee'
      ELSE 'partielle'
    END
  WHERE id = NEW.livraison_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_statut_livraison
AFTER INSERT OR UPDATE OR DELETE ON paiements
FOR EACH ROW EXECUTE FUNCTION update_statut_livraison();

-- ============================================================
-- SÉCURITÉ : RLS activé, aucune policy publique.
-- L'app accède aux données uniquement via la clé service_role (serveur).
-- ============================================================
ALTER TABLE produits          ENABLE ROW LEVEL SECURITY;
ALTER TABLE fournisseurs      ENABLE ROW LEVEL SECURITY;
ALTER TABLE livraisons        ENABLE ROW LEVEL SECURITY;
ALTER TABLE lignes_livraison  ENABLE ROW LEVEL SECURITY;
ALTER TABLE paiements         ENABLE ROW LEVEL SECURITY;

-- Les vues contournent RLS par défaut : les rendre dépendantes des droits de l'appelant
ALTER VIEW livraisons_avec_totaux SET (security_invoker = true);
ALTER VIEW soldes_fournisseurs    SET (security_invoker = true);
REVOKE ALL ON livraisons_avec_totaux, soldes_fournisseurs FROM anon, authenticated;
