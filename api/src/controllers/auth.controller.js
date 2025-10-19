const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');

const SECRET = process.env.JWT_SECRET || 'dev-secret';

function setCookie(res, payload) {
  const token = jwt.sign(payload, SECRET, { expiresIn: '7d' });
  res.cookie('token', token, {
    httpOnly: true, sameSite: 'lax', secure: false, path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

exports.signup = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!email) return res.status(400).json({ error: 'email required' });
    if (!password) return res.status(400).json({ error: 'password required' });

    const hash = await bcrypt.hash(password, 10);
    const [r] = await db.query(
      `INSERT INTO people (name, email, password_hash, phone, role) VALUES (?,?,?,?, 'candidate')`,
      [name ?? null, email, hash, phone ?? null]
    );

    const [rows] = await db.query(`SELECT id, name, email, phone, role FROM people WHERE id = ?`, [r.insertId]);
    const user = rows[0];
    setCookie(res, user);
    res.status(201).json(user);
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
    setCookie(res, user);
    res.json(user);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.code || 'DB_ERROR', detail: e.sqlMessage || e.message });
  }
};

exports.logout = (_req, res) => {
  res.clearCookie('token', { path: '/' });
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
