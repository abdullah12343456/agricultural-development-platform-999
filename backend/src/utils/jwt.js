import jwt from 'jsonwebtoken';

function requiredEnv(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

export function signAccessToken(payload) {
  const secret = requiredEnv('JWT_ACCESS_SECRET');
  const expiresIn = process.env.JWT_ACCESS_EXPIRES_IN || '15m';
  return jwt.sign(payload, secret, { expiresIn });
}

export function signRefreshToken(payload) {
  const secret = requiredEnv('JWT_REFRESH_SECRET');
  // refresh token expiry is enforced by DB expiresAt as well
  return jwt.sign(payload, secret, { expiresIn: '365d' });
}

export function verifyAccessToken(token) {
  const secret = requiredEnv('JWT_ACCESS_SECRET');
  return jwt.verify(token, secret);
}

export function verifyRefreshToken(token) {
  const secret = requiredEnv('JWT_REFRESH_SECRET');
  return jwt.verify(token, secret);
}
