const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');

const SECRET = process.env.JWT_SECRET || 'dev-secret';

function setToken(payload) {
  const token = jwt.sign(payload, SECRET, { expiresIn: '7d' });
  return token;
}

exports.signup = async (req, res) => {
  try {
  const { name, email, password, phone, role } = req.body;
    if (!email) return res.status(400).json({ error: 'email required' });
    if (!password) return res.status(400).json({ error: 'password required' });

    const hash = await bcrypt.hash(password, 10);
    const finalRole = role || 'candidate';
    const [r] = await db.query(
      `INSERT INTO people (name, email, password_hash, phone, role) VALUES (?,?,?,?,?)`,
      [name ?? null, email, hash, phone ?? null, finalRole]
    );

    const [rows] = await db.query(`SELECT id, name, email, phone, role FROM people WHERE id = ?`, [r.insertId]);
    const user = rows[0];
  const token = setToken(user);
  res.status(201).json({ user, token });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'email already exists' });
    console.error(e);
    res.status(500).json({ error: e.code || 'DB_ERROR', detail: e.sqlMessage || e.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });

    const [rows] = await db.query(`SELECT * FROM people WHERE email = ?`, [email]);
    const u = rows[0];
    if (!u) return res.status(401).json({ error: 'invalid credentials' });

    const ok = await bcrypt.compare(password, u.password_hash || '');
    if (!ok) return res.status(401).json({ error: 'invalid credentials' });

  const user = { id: u.id, email: u.email, name: u.name, role: u.role, phone: u.phone };
  const token = setToken(user);
  res.json({ user, token });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.code || 'DB_ERROR', detail: e.sqlMessage || e.message });
  }
};

exports.logout = (_req, res) => {
  // cookie-free flow: client should remove token from localStorage
  res.json({ ok: true });
};

exports.me = (req, res) => {
  res.json(req.user); // authRequired a déjà vérifié
};

exports.updateMe = async (req, res) => {
  try {
    const id = req.user.id;
    const { name, phone, password } = req.body;
    const fields = [], values = [];

    if (name !== undefined)  { fields.push('name = ?'); values.push(name); }
    if (phone !== undefined) { fields.push('phone = ?'); values.push(phone); }
    if (password) {
      const hash = await bcrypt.hash(password, 10);
      fields.push('password_hash = ?'); values.push(hash);
    }
    if (!fields.length) return res.status(400).json({ error: 'no valid fields' });

    values.push(id);
    await db.query(`UPDATE people SET ${fields.join(', ')} WHERE id = ?`, values);

    const [rows] = await db.query(`SELECT id, name, email, phone, role FROM people WHERE id = ?`, [id]);
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.code || 'DB_ERROR', detail: e.sqlMessage || e.message });
  }
};

// POST /api/auth/register-company
// Creates a company admin user and a company in one request, links them and issues the final token
exports.registerCompany = async (req, res) => {
  try {
    const { company_name, company_city, name, email, password, phone } = req.body;
    if (!company_name) return res.status(400).json({ error: 'company_name required' });
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });

    // create user (role=company)
    const hash = await require('bcrypt').hash(password, 10);
    const finalRole = 'company';
    const [rUser] = await db.query(
      `INSERT INTO people (name, email, password_hash, phone, role) VALUES (?,?,?,?,?)`,
      [name ?? null, email, hash, phone ?? null, finalRole]
    );

    // create company
    const [rComp] = await db.query(`INSERT INTO companies (name, city) VALUES (?,?)`, [company_name, company_city ?? null]);

    // link user -> company
    await db.query(`UPDATE people SET company_id = ? WHERE id = ?`, [rComp.insertId, rUser.insertId]);

    // read fresh user and issue token with company_id
    const [urows] = await db.query('SELECT id, name, email, phone, role, company_id FROM people WHERE id = ?', [rUser.insertId]);
    const userPayload = urows && urows[0] ? urows[0] : null;
  let token = null;
  if (userPayload) token = setToken(userPayload);
  const [crows] = await db.query('SELECT id, name, city FROM companies WHERE id = ?', [rComp.insertId]);
  res.status(201).json({ user: userPayload, company: crows[0], token });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'email or company already exists' });
    console.error(e);
    res.status(500).json({ error: e.code || 'DB_ERROR', detail: e.sqlMessage || e.message });
  }
};
