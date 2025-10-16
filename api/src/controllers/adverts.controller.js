function buildUpdate(body, allowed) {
  const fields = [], values = [];
  for (const k of allowed) if (body[k] !== undefined) { fields.push(`${k} = ?`); values.push(body[k]); }
  return { setClause: fields.join(', '), values };
}

const db = require('../db');

function buildUpdate(body, allowed) {
  const fields = [], values = [];
  for (const k of allowed) if (body[k] !== undefined) { fields.push(`${k} = ?`); values.push(body[k]); }
  return { setClause: fields.join(', '), values };
}

// GET /api/adverts?q=...
exports.list = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (q) {
      const like = `%${q}%`;
      const [rows] = await db.query(
        `SELECT id, company_id, title, description, address, salary, contract_type, published_date, category, experience_level
         FROM advertissement
         WHERE title LIKE ? OR description LIKE ? OR address LIKE ? OR category LIKE ? OR experience_level LIKE ?
         ORDER BY id DESC`,
        [like, like, like, like, like]
      );
      return res.json(rows);
    }
    const [rows] = await db.query(
      `SELECT id, company_id, title, description, address, salary, contract_type, published_date, category, experience_level
       FROM advertissement
       ORDER BY id DESC`
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'DB error', detail: e.sqlMessage || e.message });
  }
};

// GET /api/adverts/:id
exports.getById = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, company_id, title, description, address, salary, contract_type, published_date, category, experience_level
       FROM advertissement WHERE id = ?`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'DB error', detail: e.sqlMessage || e.message });
  }
};

// POST /api/adverts
exports.create = async (req, res) => {
  try {
    const { company_id, title, description, address, salary, contract_type, category, experience_level } = req.body;
    if (!company_id || !title || !description) {
      return res.status(400).json({ error: 'company_id, title, description required' });
    }
    const [r] = await db.query(
      `INSERT INTO advertissement (company_id, title, description, address, salary, contract_type, category, experience_level)
       VALUES (?,?,?,?,?,?,?,?)`,
      [company_id, title, description, address ?? null, salary ?? null, contract_type ?? 'CDI', category ?? null, experience_level ?? null]
    );
    const [rows] = await db.query(`SELECT * FROM advertissement WHERE id = ?`, [r.insertId]);
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'DB error', detail: e.sqlMessage || e.message });
  }
};

// PATCH /api/adverts/:id
exports.update = async (req, res) => {
  try {
    const allowed = ['company_id','title','description','address','salary','contract_type','category','experience_level'];
    const { setClause, values } = buildUpdate(req.body, allowed);
    if (!setClause) return res.status(400).json({ error: 'no valid fields' });
    values.push(req.params.id);

    const [r] = await db.query(`UPDATE advertissement SET ${setClause} WHERE id = ?`, values);
    if (r.affectedRows === 0) return res.status(404).json({ error: 'Not found' });

    const [rows] = await db.query(`SELECT * FROM advertissement WHERE id = ?`, [req.params.id]);
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'DB error', detail: e.sqlMessage || e.message });
  }
};

// DELETE /api/adverts/:id
exports.remove = async (req, res) => {
  try {
    const [r] = await db.query(`DELETE FROM advertissement WHERE id = ?`, [req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'DB error', detail: e.sqlMessage || e.message });
  }
};