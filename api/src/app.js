const db = require('./db');

const express = require('express');
const path = require('path');
const cors = require('cors');

const advertsRoutes = require('./routes/adverts.routes');
const companiesRoutes = require('./routes/companies.routes');
const candidatesRoutes = require('./routes/candidates.routes');
const applicationsRoutes = require('./routes/applications.routes');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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


// Routes API
app.use('/api/adverts', advertsRoutes);
app.use('/api/companies', companiesRoutes);
app.use('/api/candidates', candidatesRoutes);
app.use('/api/applications', applicationsRoutes);


// 404 API
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

module.exports = app;
