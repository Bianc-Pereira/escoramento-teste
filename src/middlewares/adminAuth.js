const { timingSafeEqual } = require('node:crypto');
const { hashAccessToken } = require('../utils/requestAccess');

module.exports = function adminAuth(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const expected = process.env.ADMIN_API_KEY;
  const provided = req.get('x-admin-key') || req.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];

  if (!expected || !provided || !timingSafeEqual(
    Buffer.from(hashAccessToken(expected), 'hex'),
    Buffer.from(hashAccessToken(provided), 'hex'),
  )) {
    return res.status(401).json({ error: 'Não autorizado' });
  }
  return next();
};
