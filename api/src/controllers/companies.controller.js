const db = require('../db');
const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET || 'dev-secret';

function buildUpdate(body, allowed) {
  const fields = [], values = [];
  for (const k of allowed) if (body[k] !== undefined) { fields.push(`${k} = ?`); values.push(body[k]); }
  return { setClause: fields.join(', '), values };
}

// GET /api/companies?limit&offset
exports.list = async (req, res) => {
  try {
    const limit  = Math.min(parseInt(req.query.limit || '10', 10), 100);
    const offset = Math.max(parseInt(req.query.offset || '0', 10), 0);

    const [rows] = await db.query(
      `SELECT id, name, city
       FROM companies
       ORDER BY id DESC
       LIMIT ? OFFSET ?`, [limit, offset]
    );
    const [[cnt]] = await db.query(`SELECT COUNT(*) AS total FROM companies`);
    res.json({ items: rows, total: cnt.total, limit, offset });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// GET /api/companies/:id
exports.getById = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, city FROM companies WHERE id = ?`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error:'Not found' });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// POST /api/companies
exports.create = async (req, res) => {
  try {
    const { name, city } = req.body;
    if (!name) return res.status(400).json({ error:'name required' });

    const [r] = await db.query(
      `INSERT INTO companies (name, city) VALUES (?,?)`,
      [name, city ?? null]
    );
    const [rows] = await db.query(
      `SELECT id, name, city FROM companies WHERE id = ?`,
      [r.insertId]
    );
    // If the request is authenticated, link the newly created company to the user
    try {
      if (req.user && req.user.id) {
        await db.query(`UPDATE people SET company_id = ? WHERE id = ?`, [r.insertId, req.user.id]);

        // Rebuild user payload from DB (includes company_id) and re-issue token cookie
        try {
          const [urows] = await db.query(
            'SELECT id, name, email, phone, role, company_id FROM people WHERE id = ?',
            [req.user.id]
          );
          if (urows && urows[0]) {
            const userPayload = {
              id: urows[0].id,
              name: urows[0].name,
              email: urows[0].email,
              phone: urows[0].phone,
              role: urows[0].role,
              company_id: urows[0].company_id
            };
            const token = jwt.sign(userPayload, SECRET, { expiresIn: '7d' });
            // Return token in JSON response instead of setting cookie (cookie-free flow)
            // Client should persist token (e.g., localStorage) and send Authorization header on subsequent requests
            res.locals.reissuedToken = token;
          }
        } catch (e) {
          console.error('Failed to re-issue token after linking company:', e.message || e);
        }
      }
    } catch (linkErr) {
      // non-fatal linking error
      console.error('Failed to link company to user:', linkErr);
    }

  // include reissued token in response when available
  const resp = { company: rows[0] };
  if (res.locals && res.locals.reissuedToken) resp.token = res.locals.reissuedToken;
  res.status(201).json(resp);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// PATCH /api/companies/:id
exports.update = async (req, res) => {
  try {
    const { setClause, values } = buildUpdate(req.body, ['name','city']);
    if (!setClause) return res.status(400).json({ error:'no valid fields' });

    values.push(req.params.id);
    const [r] = await db.query(`UPDATE companies SET ${setClause} WHERE id = ?`, values);
    if (r.affectedRows === 0) return res.status(404).json({ error:'Not found' });

    const [rows] = await db.query(`SELECT id, name, city FROM companies WHERE id = ?`, [req.params.id]);
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// DELETE /api/companies/:id
exports.remove = async (req, res) => {
  try {
    const [r] = await db.query(`DELETE FROM companies WHERE id = ?`, [req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ error:'Not found' });
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};
