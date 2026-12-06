const express = require('express');
const os = require('os');
const { Pool, types } = require('pg');

// Dates renvoyées telles quelles (sans décalage de fuseau horaire)
types.setTypeParser(1082, v => v);
// Montants renvoyés en nombre (et pas en texte)
types.setTypeParser(1700, v => Number(v));

// Connexion à la base : les infos viennent des variables d'environnement
const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

// Nom de la machine : dans Kubernetes, c'est le nom du Pod
const POD = os.hostname();
const CATEGORIES = ['Logement', 'Énergie', 'Téléphone', 'Abonnements', 'Assurance', 'Transport', 'Autre'];

const app = express();
app.use(express.json()); // pour lire le JSON envoyé par la page

// Crée la table au démarrage si elle n'existe pas
async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS factures (
      id           SERIAL PRIMARY KEY,
      nom          TEXT          NOT NULL,
      montant      NUMERIC(10,2) NOT NULL CHECK (montant > 0),
      echeance     DATE          NOT NULL,
      categorie    TEXT          NOT NULL DEFAULT 'Autre',
      payee        BOOLEAN       NOT NULL DEFAULT FALSE,
      payee_le     DATE,
      recurrente   BOOLEAN       NOT NULL DEFAULT FALSE,
      note         TEXT,
      cree_par_pod TEXT,
      cree_le      TIMESTAMP     NOT NULL DEFAULT NOW()
    )
  `);
}

// Vérifie les champs reçus. "partiel" = modification d'une partie seulement.
function valider(body, partiel = false) {
  const erreurs = {};
  const v = {};

  if (!partiel || body.nom !== undefined) {
    const nom = String(body.nom ?? '').trim();
    if (!nom) erreurs.nom = 'Donne un nom à la facture.';
    else if (nom.length > 80) erreurs.nom = '80 caractères maximum.';
    else v.nom = nom;
  }
  if (!partiel || body.montant !== undefined) {
    const m = Number(String(body.montant ?? '').replace(',', '.'));
    if (!Number.isFinite(m) || m <= 0) erreurs.montant = 'Le montant doit être supérieur à 0.';
    else v.montant = Math.round(m * 100) / 100;
  }
  if (!partiel || body.echeance !== undefined) {
    const d = String(body.echeance ?? '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || isNaN(Date.parse(d))) erreurs.echeance = 'Choisis une date d’échéance.';
    else v.echeance = d;
  }
  if (!partiel || body.categorie !== undefined) {
    v.categorie = CATEGORIES.includes(body.categorie) ? body.categorie : 'Autre';
  }
  if (body.payee !== undefined) v.payee = Boolean(body.payee);
  if (body.recurrente !== undefined) v.recurrente = Boolean(body.recurrente);
  if (body.note !== undefined) v.note = String(body.note ?? '').trim();

  return { erreurs, valeurs: v };
}

// Sert les fichiers du dossier "public" (la page web)
app.use(express.static('public'));

// Infos pour la page : nom du Pod et catégories
app.get('/api/info', (req, res) => {
  res.json({ pod: POD, categories: CATEGORIES });
});

// Vérifie que l'app arrive à joindre la base
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'ok' });
  } catch (err) {
    res.status(500).json({ status: 'erreur', db: err.message });
  }
});

// LISTER les factures d'un mois : /api/factures?mois=2026-12
app.get('/api/factures', async (req, res) => {
  const mois = /^\d{4}-\d{2}$/.test(req.query.mois || '')
    ? req.query.mois
    : new Date().toISOString().slice(0, 7);
  try {
    const { rows } = await pool.query(
      `SELECT * FROM factures
        WHERE to_char(echeance, 'YYYY-MM') = $1
        ORDER BY payee, echeance, id`,
      [mois]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erreur: err.message });
  }
});

// AJOUTER une facture
app.post('/api/factures', async (req, res) => {
  const { erreurs, valeurs: v } = valider(req.body);
  if (Object.keys(erreurs).length) return res.status(400).json({ erreurs });
  try {
    const { rows } = await pool.query(
      `INSERT INTO factures (nom, montant, echeance, categorie, recurrente, note, cree_par_pod)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [v.nom, v.montant, v.echeance, v.categorie, v.recurrente ?? false, v.note || null, POD]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ erreur: err.message });
  }
});

// MODIFIER une facture (un ou plusieurs champs)
app.put('/api/factures/:id', async (req, res) => {
  const { erreurs, valeurs: v } = valider(req.body, true);
  if (Object.keys(erreurs).length) return res.status(400).json({ erreurs });
  try {
    const { rows } = await pool.query(
      `UPDATE factures SET
         nom        = COALESCE($1, nom),
         montant    = COALESCE($2, montant),
         echeance   = COALESCE($3, echeance),
         categorie  = COALESCE($4, categorie),
         payee      = COALESCE($5, payee),
         payee_le   = CASE WHEN $5 IS TRUE AND NOT payee THEN CURRENT_DATE
                           WHEN $5 IS FALSE THEN NULL
                           ELSE payee_le END,
         recurrente = COALESCE($6, recurrente),
         note       = CASE WHEN $7::text IS NULL THEN note ELSE NULLIF($7, '') END
       WHERE id = $8 RETURNING *`,
      [v.nom ?? null, v.montant ?? null, v.echeance ?? null, v.categorie ?? null,
       v.payee ?? null, v.recurrente ?? null, v.note ?? null, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ erreur: 'Facture introuvable' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ erreur: err.message });
  }
});

// SUPPRIMER une facture
app.delete('/api/factures/:id', async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM factures WHERE id = $1', [req.params.id]);
    if (!rowCount) return res.status(404).json({ erreur: 'Facture introuvable' });
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ erreur: err.message });
  }
});

const PORT = 3000;

// Démarre le serveur seulement une fois la base prête.
// Dans Kubernetes, la base peut démarrer après l'app : on réessaie.
async function start(essai = 1) {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`Serveur démarré sur http://localhost:${PORT} (pod ${POD})`);
    });
  } catch (err) {
    console.error(`Base injoignable (essai ${essai}) : ${err.message}`);
    if (essai >= 10) process.exit(1);
    setTimeout(() => start(essai + 1), 3000);
  }
}

start();