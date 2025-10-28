const jwt = require('jsonwebtoken');

// Lit et vérifie le JWT depuis le cookie "token"
function readToken(req) {
  // Only accept Authorization: Bearer <token> header for cookie-free flow
  const authHeader = req.headers?.authorization || req.get('Authorization');
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7);
  try { return jwt.verify(token, process.env.JWT_SECRET || 'dev-secret'); } catch { return null; }
}

// Attache req.user si un token valide est présent
exports.attachUser = (req, _res, next) => {
  const u = readToken(req);
  if (u) req.user = u;
  next();
};

// À utiliser sur les routes protégées
exports.authRequired = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'unauthorized' });
  next();
};
