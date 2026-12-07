const { createHash, randomBytes } = require('node:crypto');

function hashAccessToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function createRequestAccess() {
  const accessToken = randomBytes(32).toString('base64url');

  return {
    code: `LOC-${randomBytes(8).toString('hex').toUpperCase()}`,
    accessToken,
    accessTokenHash: hashAccessToken(accessToken),
  };
}

module.exports = { createRequestAccess, hashAccessToken };
