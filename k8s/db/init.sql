CREATE TABLE IF NOT EXISTS factures (
  id SERIAL PRIMARY KEY,
  nom TEXT NOT NULL,
  montant NUMERIC(10,2) NOT NULL CHECK (montant > 0),
  echeance DATE NOT NULL,
  categorie TEXT NOT NULL DEFAULT 'Autre',
  payee BOOLEAN NOT NULL DEFAULT FALSE,
  payee_le DATE,
  recurrente BOOLEAN NOT NULL DEFAULT FALSE,
  note TEXT,
  cree_par_pod TEXT,
  cree_le TIMESTAMP NOT NULL DEFAULT NOW()
);
INSERT INTO factures (nom, montant, echeance, categorie, recurrente) VALUES
('Loyer', 430.00, '2026-12-05', 'Logement', TRUE),
('Électricité', 134.50, '2026-12-04', 'Énergie', FALSE),
('Netflix', 13.49, '2026-12-20', 'Abonnements', TRUE);