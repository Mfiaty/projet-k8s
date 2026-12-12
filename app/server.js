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

// Si la base redémarre, les connexions inactives du pool sont coupées et
// "pg" émet une erreur. Sans ce gestionnaire, Node s'arrêterait (crash).
// On la note simplement : le pool rouvrira une connexion à la prochaine requête.
pool.on('error', err => {
  console.error(`Connexion à la base perdue : ${err.message}`);
});

// Nom de la machine : dans Kubernetes, c'est le nom du Pod
const POD = os.hostname();
const DEMARRE_LE = new Date();
const VERSION = process.env.APP_VERSION || require('./package.json').version;
const CATEGORIES = ['Logement', 'Énergie', 'Téléphone', 'Abonnements', 'Assurance', 'Transport', 'Autre'];

const app = express();
app.disable('x-powered-by'); // ne pas annoncer qu'on utilise Express
app.use(express.json());     // pour lire le JSON envoyé par la page

// En-têtes de sécurité envoyés avec chaque réponse
app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// Sert les fichiers du dossier "public" (la page web)
app.use(express.static('public'));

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

// Infos pour la page : nom du Pod et catégories
app.get('/api/info', (req, res) => {
  res.json({ pod: POD, categories: CATEGORIES });
});

// Page Système : tout ce qu'il faut pour la démo Kubernetes
app.get('/api/systeme', async (req, res) => {
  const infos = {
    pod: POD,
    version: VERSION,
    node: process.version,
    demarre_le: DEMARRE_LE.toISOString(),
    uptime_s: Math.round(process.uptime()),
    memoire_mo: Math.round(process.memoryUsage().rss / 1048576),
    // Configuration reçue (le mot de passe n'est JAMAIS renvoyé)
    config: {
      DB_HOST: process.env.DB_HOST || '',
      DB_PORT: process.env.DB_PORT || '',
      DB_NAME: process.env.DB_NAME || '',
      DB_USER: process.env.DB_USER || '',
      DB_PASSWORD: process.env.DB_PASSWORD ? '••••••••' : '(vide)',
    },
    base: { connectee: false },
  };
  try {
    const debut = Date.now();
    const { rows } = await pool.query(`
      SELECT split_part(version(), ' ', 2) AS version,
             (SELECT COUNT(*)::int FROM factures) AS factures,
             pg_size_pretty(pg_database_size(current_database())) AS taille`);
    const parPod = await pool.query(`
      SELECT cree_par_pod AS pod, COUNT(*)::int AS nombre
        FROM factures WHERE cree_par_pod IS NOT NULL
       GROUP BY cree_par_pod ORDER BY MAX(cree_le) DESC LIMIT 6`);
    infos.base = { connectee: true, latence_ms: Date.now() - debut, ...rows[0], par_pod: parPod.rows };
  } catch (err) {
    infos.base.erreur = err.message;
  }
  res.json(infos);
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

// "2026-12" valide ? sinon le mois courant
function moisDemande(texte) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(texte || '') ? texte : new Date().toISOString().slice(0, 7);
}

// Factures récurrentes : quand on ouvre un mois (jusqu'au mois prochain),
// on recopie celles du mois précédent qui n'y sont pas encore.
async function genererRecurrentes(mois) {
  const [annee, numero] = mois.split('-').map(Number);
  const limite = new Date();
  limite.setMonth(limite.getMonth() + 1);
  if (new Date(annee, numero - 1, 1) > limite) return; // pas de génération dans le futur lointain

  await pool.query(`
    INSERT INTO factures (nom, montant, echeance, categorie, recurrente, note, cree_par_pod)
    SELECT p.nom, p.montant, (p.echeance + INTERVAL '1 month')::date, p.categorie, TRUE, p.note, $2
      FROM factures p
     WHERE p.recurrente
       AND to_char(p.echeance, 'YYYY-MM') = to_char(to_date($1, 'YYYY-MM') - INTERVAL '1 month', 'YYYY-MM')
       AND NOT EXISTS (
         SELECT 1 FROM factures f
          WHERE f.nom = p.nom AND to_char(f.echeance, 'YYYY-MM') = $1
       )`, [mois, POD]);
}

// LISTER les factures d'un mois : /api/factures?mois=2026-12
app.get('/api/factures', async (req, res) => {
  const mois = moisDemande(req.query.mois);
  try {
    await genererRecurrentes(mois);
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

// STATISTIQUES d'un mois : par catégorie + évolution sur 6 mois
app.get('/api/stats', async (req, res) => {
  const mois = moisDemande(req.query.mois);
  try {
    const parCategorie = await pool.query(`
      SELECT categorie, SUM(montant) AS total, COUNT(*)::int AS nombre
        FROM factures WHERE to_char(echeance, 'YYYY-MM') = $1
       GROUP BY categorie ORDER BY total DESC`, [mois]);
    const sixMois = await pool.query(`
      SELECT to_char(m, 'YYYY-MM') AS mois,
             COALESCE(SUM(f.montant), 0) AS total,
             COALESCE(SUM(f.montant) FILTER (WHERE f.payee), 0) AS paye
        FROM generate_series(to_date($1, 'YYYY-MM') - INTERVAL '5 months',
                             to_date($1, 'YYYY-MM'), INTERVAL '1 month') AS m
        LEFT JOIN factures f ON to_char(f.echeance, 'YYYY-MM') = to_char(m, 'YYYY-MM')
       GROUP BY m ORDER BY m`, [mois]);
    const plusChere = await pool.query(`
      SELECT nom, montant FROM factures
       WHERE to_char(echeance, 'YYYY-MM') = $1
       ORDER BY montant DESC LIMIT 1`, [mois]);
    res.json({
      mois,
      par_categorie: parCategorie.rows,
      six_mois: sixMois.rows,
      plus_chere: plusChere.rows[0] || null,
    });
  } catch (err) {
    res.status(500).json({ erreur: err.message });
  }
});

// ABONNEMENTS : la dernière version de chaque facture récurrente
app.get('/api/abonnements', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT DISTINCT ON (nom) id, nom, montant, categorie, echeance
        FROM factures WHERE recurrente
       ORDER BY nom, echeance DESC`);
    rows.sort((a, b) => b.montant - a.montant);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erreur: err.message });
  }
});

// ARRÊTER un abonnement (les factures déjà créées restent)
app.post('/api/abonnements/arreter', async (req, res) => {
  const nom = String(req.body.nom || '').trim();
  if (!nom) return res.status(400).json({ erreur: 'Nom manquant' });
  try {
    const { rowCount } = await pool.query(
      'UPDATE factures SET recurrente = FALSE WHERE nom = $1 AND recurrente', [nom]);
    res.json({ arretees: rowCount });
  } catch (err) {
    res.status(500).json({ erreur: err.message });
  }
});

const PORT = Number(process.env.PORT) || 3000;
let serveur = null;

// Démarre le serveur seulement une fois la base prête.
// Dans Kubernetes, la base peut démarrer après l'app : on réessaie.
async function start(essai = 1) {
  try {
    await initDb();
    serveur =app.listen(PORT, () => {
      console.log(`Serveur démarré sur http://localhost:${PORT} (pod ${POD})`);
    });
  } catch (err) {
    console.error(`Base injoignable (essai ${essai}) : ${err.message}`);
    if (essai >= 10) process.exit(1);
    setTimeout(() => start(essai + 1), 3000);
  }
}

start();


// Arrêt propre : quand Kubernetes (ou Docker) arrête le conteneur, il envoie
// le signal SIGTERM. On termine les requêtes en cours, on ferme les connexions
// à la base, puis on quitte. Sans ça, le Pod mettrait 30 s à s'arrêter.
function arreter(signal) {
  console.log(`${signal} reçu : arrêt propre…`);
  const fin = () => pool.end().finally(() => process.exit(0));
  if (serveur) serveur.close(fin);
  else fin();
  setTimeout(() => process.exit(1), 10000).unref(); // filet de sécurité
}
process.on('SIGTERM', () => arreter('SIGTERM'));
process.on('SIGINT', () => arreter('SIGINT'));
