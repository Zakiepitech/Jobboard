const db = require('../db');

function buildUpdate(body, allowed) {
  const fields = [], values = [];
  for (const k of allowed) if (body[k] !== undefined) { fields.push(`${k} = ?`); values.push(body[k]); }
  return { setClause: fields.join(', '), values };
}

// GET /api/adverts?limit&offset
exports.list = async (req, res) => {
  try {
    const limit  = Math.min(parseInt(req.query.limit || '10', 10), 100);
    const offset = Math.max(parseInt(req.query.offset || '0', 10), 0);

    const [rows] = await db.query(`
      SELECT a.id, a.company_id, a.title, a.description, a.address, a.salary, a.contract_type,
             a.published_date, a.category, a.experience_level,
             c.name AS company_name, c.city AS company_city
      FROM advertissement a
      LEFT JOIN companies c ON c.id = a.company_id
      ORDER BY a.id DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);

    const [[cnt]] = await db.query(`SELECT COUNT(*) AS total FROM advertissement`);
    res.json({ items: rows, total: cnt.total, limit, offset });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// GET /api/adverts/:id
exports.getById = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT a.id, a.company_id, a.title, a.description, a.address, a.salary, a.contract_type,
             a.published_date, a.category, a.experience_level,
             c.name AS company_name, c.city AS company_city
      FROM advertissement a
      LEFT JOIN companies c ON c.id = a.company_id
      WHERE a.id = ?
    `, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error:'Not found' });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// POST /api/adverts
exports.create = async (req, res) => {
  try {
    const {
      company_id, title, description,
      address, salary, contract_type, category, experience_level
    } = req.body;

    // Allow authenticated company users to post without supplying company_id
    // If the JWT payload doesn't contain company_id (e.g. just created company), read it from DB
    let cid = company_id || null;
    if (!cid && req.user && req.user.id) {
      try {
        const [urows] = await db.query('SELECT company_id FROM people WHERE id = ?', [req.user.id]);
        if (urows && urows[0] && urows[0].company_id) cid = urows[0].company_id;
      } catch (e) {
        console.error('Failed to read user company_id:', e.message || e);
      }
    }
    if (!cid || !title || !description)
      return res.status(400).json({ error:'company_id, title, description required' });

    const [r] = await db.query(`
      INSERT INTO advertissement
        (company_id, title, description, address, salary, contract_type, category, experience_level)
      VALUES (?,?,?,?,?,?,?,?)
    `, [
      cid, title, description,
      address ?? null, salary ?? null, contract_type ?? 'CDI', category ?? null, experience_level ?? null
    ]);

    const [rows] = await db.query(`
      SELECT a.id, a.company_id, a.title, a.description, a.address, a.salary, a.contract_type,
             a.published_date, a.category, a.experience_level
      FROM advertissement a WHERE a.id = ?
    `, [r.insertId]);

    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// PATCH /api/adverts/:id
exports.update = async (req, res) => {
  try {
    const { setClause, values } = buildUpdate(req.body, [
      'company_id','title','description','address','salary','contract_type','category','experience_level'
    ]);
    if (!setClause) return res.status(400).json({ error:'no valid fields' });

    values.push(req.params.id);
    const [r] = await db.query(`UPDATE advertissement SET ${setClause} WHERE id = ?`, values);
    if (r.affectedRows === 0) return res.status(404).json({ error:'Not found' });

    const [rows] = await db.query(`SELECT * FROM advertissement WHERE id = ?`, [req.params.id]);
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// DELETE /api/adverts/:id
exports.remove = async (req, res) => {
  try {
    const [r] = await db.query(`DELETE FROM advertissement WHERE id = ?`, [req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ error:'Not found' });
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};
