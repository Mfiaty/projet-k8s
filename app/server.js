const express = require('express');
const { Pool } = require('pg');

// Connexion à la base : les infos viennent des variables d'environnement
const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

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

const app = express();

app.get('/', (req, res) => {
  res.send('Bonjour, Billcare fonctionne !');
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


const PORT = 3000;

// Démarre le serveur seulement une fois la base prête.
// Dans Kubernetes, la base peut démarrer après l'app : on réessaie.
async function start(essai = 1) {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`Serveur démarré sur http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error(`Base injoignable (essai ${essai}) : ${err.message}`);
    if (essai >= 10) process.exit(1);
    setTimeout(() => start(essai + 1), 3000);
  }
}

start();