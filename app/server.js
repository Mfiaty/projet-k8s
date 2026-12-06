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
app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});