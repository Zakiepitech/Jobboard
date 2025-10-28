const express = require('express');
const router = express.Router();
const db = require('../db');

router.post('/company', async (req, res) => {
  const { name, city } = req.body;
  try {
    const [existing] = await db.query(`SELECT id FROM companies WHERE name = ?`, [name]);
    if (existing.length) return res.status(400).json({ error: 'Entreprise déjà existante' });

    await db.query(`INSERT INTO companies (name, city) VALUES (?, ?)`, [name, city]);
    res.json({ ok: true });
  } catch (e) {
    console.error('Erreur /credentials/company:', e);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.post('/candidate', async (req, res) => {
  const { name, email, password_hash, phone } = req.body;
  try {
    const [existing] = await db.query(`SELECT id FROM people WHERE email = ?`, [email]);
    if (existing.length) return res.status(400).json({ error: 'Email déjà utilisé' });

    await db.query(`
      INSERT INTO people (name, email, password_hash, phone, role)
      VALUES (?, ?, ?, ?, 'candidate')
    `, [name, email, password_hash, phone]);

    res.json({ ok: true });
  } catch (e) {
    console.error('Erreur /credentials/candidate:', e);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;