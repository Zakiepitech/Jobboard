const db = require('../db');

function buildUpdate(body, allowed) {
  const fields = [], values = [];
  for (const k of allowed) if (body[k] !== undefined) { fields.push(`${k} = ?`); values.push(body[k]); }
  return { setClause: fields.join(', '), values };
}

// GET /api/candidates?limit&offset
exports.list = async (req, res) => {
  try {
    const limit  = Math.min(parseInt(req.query.limit || '10', 10), 100);
    const offset = Math.max(parseInt(req.query.offset || '0', 10), 0);

    const [rows] = await db.query(
      `SELECT id, name, email, phone, role
       FROM people
       ORDER BY id DESC
       LIMIT ? OFFSET ?`,
      [limit, offset]
    );
    const [[cnt]] = await db.query(`SELECT COUNT(*) AS total FROM people`);
    res.json({ items: rows, total: cnt.total, limit, offset });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// GET /api/candidates/:id
exports.getById = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, email, phone, role FROM people WHERE id = ?`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error:'Not found' });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// POST /api/candidates
// (création "admin" d'un user sans mot de passe -> password_hash = NULL)
exports.create = async (req, res) => {
  try {
    const { name, email, phone, role } = req.body;
    if (!email) return res.status(400).json({ error:'email required' });

    const [r] = await db.query(
      `INSERT INTO people (name, email, password_hash, phone, role)
       VALUES (?,?,?,?,?)`,
      [name ?? null, email, null, phone ?? null, role ?? null]
    );

    const [rows] = await db.query(
      `SELECT id, name, email, phone, role FROM people WHERE id = ?`,
      [r.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// PATCH /api/candidates/:id
exports.update = async (req, res) => {
  try {
    const { setClause, values } = buildUpdate(req.body, ['name','email','phone','role']);
    if (!setClause) return res.status(400).json({ error:'no valid fields' });

    values.push(req.params.id);
    const [r] = await db.query(`UPDATE people SET ${setClause} WHERE id = ?`, values);
    if (r.affectedRows === 0) return res.status(404).json({ error:'Not found' });

    const [rows] = await db.query(`SELECT id, name, email, phone, role FROM people WHERE id = ?`, [req.params.id]);
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// DELETE /api/candidates/:id
exports.remove = async (req, res) => {
  try {
    const [r] = await db.query(`DELETE FROM people WHERE id = ?`, [req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ error:'Not found' });
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};
