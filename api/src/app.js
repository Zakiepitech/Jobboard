const path = require('path');
require('dotenv').config();                  // charge .env au démarrage

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser'); // <-- NEW
const db = require('./db');

const { attachUser } = require('./middleware/auth');
const authRoutes = require('./routes/auth.routes');
const advertsRoutes = require('./routes/adverts.routes');
const companiesRoutes = require('./routes/companies.routes');
const candidatesRoutes = require('./routes/candidates.routes');
const applicationsRoutes = require('./routes/applications.routes');


// (Task 6 - quand tu auras créé les fichiers d'auth)
// const { attachUser } = require('./middleware/auth');
// const authRoutes = require('./routes/auth.routes');

const app = express();

// Middlewares globaux
app.use(cookieParser());                      // <-- NEW: lit req.cookies
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(attachUser);
app.use('/api/auth', authRoutes);

// Sert le front statique
app.use(express.static(path.join(__dirname, '..', 'public')));

// Health
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/db/ping', async (_req, res) => {
  try {
    const [rows] = await db.query('SELECT 1 AS ok');
    res.json(rows[0]); // => { ok: 1 }
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.code || 'DB_ERROR', detail: e.sqlMessage || e.message });
  }
});

app.get('/api/db/debug/schema', async (_req, res) => {
  try {
    const [dbname] = await db.query('SELECT DATABASE() AS db');
    const [cols] = await db.query('SHOW COLUMNS FROM people');
    res.json({ db: dbname[0].db, people_columns: cols.map(c => c.Field) });
  } catch (e) {
    res.status(500).json({ error: e.code || 'DB_ERROR', detail: e.sqlMessage || e.message });
  }
});

// Debug: return cookies received by the server (helps check if browser sent the token)
app.get('/api/debug/cookies', (req, res) => {
  try {
    res.json(req.cookies || {});
  } catch (e) {
    res.status(500).json({ error: 'internal', detail: e.message });
  }
});


// Routes API
app.use('/api/adverts', advertsRoutes);
app.use('/api/companies', companiesRoutes);
app.use('/api/candidates', candidatesRoutes);
app.use('/api/applications', applicationsRoutes);
// app.use('/api/auth', authRoutes);          // (Task 6) login/signup/me

// 404 API
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

module.exports = app;
