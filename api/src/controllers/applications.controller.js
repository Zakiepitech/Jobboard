const db = require('../db');

// GET /api/applications?limit&offset
exports.list = async (req, res) => {
  try {
    const limit  = Math.min(parseInt(req.query.limit || '10', 10), 100);
    const offset = Math.max(parseInt(req.query.offset || '0', 10), 0);

    const [rows] = await db.query(`
      SELECT id, ad_id, person_id, applicant_name, applicant_email, message,
             status, email_sent, email_count
      FROM applications
      ORDER BY id DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);

    const [[cnt]] = await db.query(`SELECT COUNT(*) AS total FROM applications`);
    res.json({ items: rows, total: cnt.total, limit, offset });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// GET /api/applications/:id
exports.getById = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT id, ad_id, person_id, applicant_name, applicant_email, message,
             status, email_sent, email_count
      FROM applications WHERE id = ?
    `, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error:'Not found' });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// POST /api/applications
// - si req.user existe: person_id = user.id, name/email pris du user, les champs form peuvent être omis
// - sinon: applicant_name + applicant_email requis
exports.create = async (req, res) => {
  try {
    const { ad_id } = req.body;
    if (!ad_id) return res.status(400).json({ error:'ad_id required' });

    let person_id = null, applicant_name = null, applicant_email = null;
    let { message } = req.body;

    if (req.user) {
      person_id      = req.user.id;
      applicant_name = req.user.name ?? null;
      applicant_email= req.user.email ?? null;
      if (!message) message = null;
    } else {
      applicant_name  = (req.body.applicant_name || '').trim();
      applicant_email = (req.body.applicant_email || '').trim();
      if (!applicant_name || !applicant_email)
        return res.status(400).json({ error:'name and email required (or login first)' });
    }

    const [r] = await db.query(`
      INSERT INTO applications (ad_id, person_id, applicant_name, applicant_email, message)
      VALUES (?,?,?,?,?)
    `, [ad_id, person_id, applicant_name, applicant_email, message ?? null]);

    const [rows] = await db.query(`SELECT * FROM applications WHERE id = ?`, [r.insertId]);
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// PATCH /api/applications/:id
exports.update = async (req, res) => {
  try {
    const allowed = ['ad_id','person_id','applicant_name','applicant_email','message','status','email_sent','email_count'];
    const fields = [], values = [];
    for (const k of allowed) if (req.body[k] !== undefined) { fields.push(`${k} = ?`); values.push(req.body[k]); }
    if (!fields.length) return res.status(400).json({ error:'no valid fields' });

    values.push(req.params.id);
    const [r] = await db.query(`UPDATE applications SET ${fields.join(', ')} WHERE id = ?`, values);
    if (r.affectedRows === 0) return res.status(404).json({ error:'Not found' });

    const [rows] = await db.query(`SELECT * FROM applications WHERE id = ?`, [req.params.id]);
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

// DELETE /api/applications/:id
exports.remove = async (req, res) => {
  try {
    const [r] = await db.query(`DELETE FROM applications WHERE id = ?`, [req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ error:'Not found' });
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error:'DB error', detail:e.sqlMessage || e.message });
  }
};

