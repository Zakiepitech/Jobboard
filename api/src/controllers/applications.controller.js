const db = require('../db');

// POST /api/applications
// body attendu : { ad_id, applicant_name?, applicant_email, phone?, message? }
exports.create = async (req, res) => {
  try {
    const { ad_id, applicant_name, applicant_email, phone, message } = req.body;

    if (!ad_id) return res.status(400).json({ error: 'ad_id required' });
    if (!applicant_email) return res.status(400).json({ error: 'applicant_email required' });

    // Pas de colonne "phone" dans la table -> on l'ajoute en bas du message
    const msg = [message || '', phone ? `\n\nPhone: ${phone}` : ''].join('');

    const [r] = await db.query(
      `INSERT INTO applications (ad_id, person_id, applicant_name, applicant_email, message, status, email_sent, email_count)
       VALUES (?,?,?,?,?, 'new', 0, 0)`,
      [ad_id, null, applicant_name ?? null, applicant_email, msg]
    );

    const [rows] = await db.query(`SELECT * FROM applications WHERE id = ?`, [r.insertId]);
    return res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'DB error', detail: e.sqlMessage || e.message });
  }
};
