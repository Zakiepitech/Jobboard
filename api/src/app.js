const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const db = require('./db');
const app = express();

const port = process.env.PORT || 3000;

// Dossier statique: ../public
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
console.log('📁 Static dir =', PUBLIC_DIR);

// Middlewares
app.use(express.json());
app.use(express.static(PUBLIC_DIR));

// Page d’accueil
app.get('/', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

/* ===========================
 *        COMPANIES CRUD
 * =========================== */
app.post('/api/companies', (req, res) => {
  const { name, city = null } = req.body;
  if (!name) return res.status(400).json({ error: 'name requis' });
  db.query('INSERT INTO companies (name, city) VALUES (?,?)', [name, city], (err, r) => {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ id: r.insertId });
  });
});

app.get('/api/companies', (_req, res) => {
  db.query('SELECT id, name, city FROM companies ORDER BY id DESC', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.get('/api/companies/:id', (req, res) => {
  db.query('SELECT id, name, city FROM companies WHERE id=? LIMIT 1', [req.params.id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!rows.length) return res.status(404).json({ error: 'Entreprise introuvable' });
    res.json(rows[0]);
  });
});

app.put('/api/companies/:id', (req, res) => {
  const allowed = ['name','city']; const sets=[]; const vals=[];
  for (const k of allowed) if (k in req.body){ sets.push(`${k}=?`); vals.push(req.body[k]); }
  if (!sets.length) return res.status(400).json({ error: 'Rien à modifier' });
  vals.push(req.params.id);
  db.query(`UPDATE companies SET ${sets.join(', ')} WHERE id=?`, vals, (err, r) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!r.affectedRows) return res.status(404).json({ error: 'Entreprise introuvable' });
    res.json({ ok: true });
  });
});

app.delete('/api/companies/:id', (req, res) => {
  db.query('DELETE FROM companies WHERE id=?', [req.params.id], (err, r) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!r.affectedRows) return res.status(404).json({ error: 'Entreprise introuvable' });
    res.json({ ok: true });
  });
});

/* ===========================
 *         ADVERTS CRUD
 * =========================== */
// CREATE
app.post('/api/adverts', (req, res) => {
  const {
    company_id, title, description,
    address = null, salary = null,
    contract_type = 'CDI', category = null, experience_level = null,
    team_size = null, work_schedule = null, perks = null
  } = req.body;
  if (!company_id || !title || !description) {
    return res.status(400).json({ error: 'company_id, title, description requis' });
  }
  const sql = `
    INSERT INTO advertissement
      (company_id,title,description,address,salary,contract_type,category,experience_level,team_size,work_schedule,perks)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)
  `;
  const p = [company_id,title,description,address,salary,contract_type,category,experience_level,team_size,work_schedule,perks];
  db.query(sql, p, (err, r) => {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ id: r.insertId });
  });
});

// READ (liste)
app.get('/api/adverts', (_req, res) => {
  const sql = `
    SELECT a.id,a.title,a.description,a.address,a.salary,
           c.name AS company_name,c.city AS company_city
    FROM advertissement a
    LEFT JOIN companies c ON a.company_id=c.id
    ORDER BY a.id DESC
  `;
  db.query(sql, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// READ (détail) — utilisé par "Learn more"
app.get('/api/adverts/:id', (req, res) => {
  const sql = `
    SELECT a.id,a.title,a.description,a.address,a.salary,
           a.contract_type,a.published_date,a.category,a.experience_level,
           a.team_size,a.work_schedule,a.perks,
           c.name AS company_name,c.city AS company_city
    FROM advertissement a
    LEFT JOIN companies c ON a.company_id=c.id
    WHERE a.id=? LIMIT 1
  `;
  db.query(sql, [req.params.id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!rows.length) return res.status(404).json({ error: 'Annonce introuvable' });
    res.json(rows[0]);
  });
});

// UPDATE
app.put('/api/adverts/:id', (req, res) => {
  const allowed = ['company_id','title','description','address','salary','contract_type','category','experience_level','team_size','work_schedule','perks'];
  const sets=[]; const vals=[];
  for (const k of allowed) if (k in req.body){ sets.push(`${k}=?`); vals.push(req.body[k]); }
  if (!sets.length) return res.status(400).json({ error: 'Rien à modifier' });
  vals.push(req.params.id);
  db.query(`UPDATE advertissement SET ${sets.join(', ')} WHERE id=?`, vals, (err, r) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!r.affectedRows) return res.status(404).json({ error: 'Annonce introuvable' });
    res.json({ ok: true });
  });
});

// DELETE
app.delete('/api/adverts/:id', (req, res) => {
  db.query('DELETE FROM advertissement WHERE id=?', [req.params.id], (err, r) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!r.affectedRows) return res.status(404).json({ error: 'Annonce introuvable' });
    res.json({ ok: true });
  });
});

/* ===========================
 *       APPLICATIONS (C+R)
 * =========================== */
app.post('/api/applications', (req, res) => {
  const { ad_id, person_id = null, applicant_name = null, applicant_email = null, message = null } = req.body;
  if (!ad_id) return res.status(400).json({ error: 'ad_id requis' });
  const sql = `
    INSERT INTO applications (ad_id,person_id,applicant_name,applicant_email,message)
    VALUES (?,?,?,?,?)
  `;
  db.query(sql, [ad_id,person_id,applicant_name,applicant_email,message], (err, r) => {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ id: r.insertId });
  });
});

app.get('/api/applications', (_req, res) => {
  const sql = `
    SELECT ap.id, ap.ad_id, ap.person_id, ap.applicant_name, ap.applicant_email, ap.message, ap.status, ap.email_sent, ap.email_count,
           a.title AS advert_title
    FROM applications ap
    JOIN advertissement a ON a.id=ap.ad_id
    ORDER BY ap.id DESC
  `;
  db.query(sql, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// 404 en dernier (APRÈS toutes les routes)
app.use((_req, res) => res.status(404).send('Not found'));

// Démarrage
app.listen(port, '0.0.0.0', () => {
  console.log(`✅ Serveur lancé sur http://localhost:${port}`);
});
