function buildUpdate(body, allowed) {
  const fields = [], values = [];
  for (const k of allowed) if (body[k] !== undefined) { fields.push(`${k} = ?`); values.push(body[k]); }
  return { setClause: fields.join(', '), values };
}

// api/src/controllers/companies.controller.js
const db = require('../db');

function buildUpdate(body, allowed) {
  const fields = [];
  const values = [];
  for (const k of allowed) {
    if (body[k] !== undefined) {
      fields.push(`${k} = ?`);
      values.push(body[k]);
    }
  }
  return { setClause: fields.join(', '), values };
}

// GET /api/companies
exports.list = async (_req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, city FROM companies ORDER BY id DESC`
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'DB error', detail: e.sqlMessage || e.message });
  }
};

// GET /api/companies/:id
exports.getById = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, city FROM companies WHERE id = ?`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'DB error', detail: e.sqlMessage || e.message });
  }
};

// POST /api/companies
exports.create = async (req, res) => {
  try {
    const { name, city } = req.body;
    if (!name) return res.status(400).json({ error: 'name required' });

    const [r] = await db.query(
      `INSERT INTO companies (name, city) VALUES (?, ?)`,
      [name, city ?? null]
    );

    const [rows] = await db.query(
      `SELECT id, name, city FROM companies WHERE id = ?`,
      [r.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'DB error', detail: e.sqlMessage || e.message });
  }
};

// PATCH /api/companies/:id
exports.update = async (req, res) => {
  try {
    const { setClause, values } = buildUpdate(req.body, ['name', 'city']);
    if (!setClause) return res.status(400).json({ error: 'no valid fields' });

    values.push(req.params.id);

    const [r] = await db.query(
      `UPDATE companies SET ${setClause} WHERE id = ?`,
      values
    );
    if (r.affectedRows === 0) return res.status(404).json({ error: 'Not found' });

    const [rows] = await db.query(
      `SELECT id, name, city FROM companies WHERE id = ?`,
      [req.params.id]
    );
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'DB error', detail: e.sqlMessage || e.message });
  }
};

// DELETE /api/companies/:id
exports.remove = async (req, res) => {
  try {
    const [r] = await db.query(
      `DELETE FROM companies WHERE id = ?`,
      [req.params.id]
    );
    if (r.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'DB error', detail: e.sqlMessage || e.message });
  }
};
