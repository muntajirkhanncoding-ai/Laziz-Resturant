import crypto from 'node:crypto';
import { db } from './db.js';

const SECRET = process.env.LAZIZ_SECRET || 'laziz-restaurant-dev-secret-change-me';
const TOKEN_TTL = 1000 * 60 * 60 * 24 * 7; // 7 days

const b64url = (value) =>
  Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');

export function signToken(user) {
  const header = b64url({ alg: 'HS256', typ: 'JWT' });
  const payload = b64url({
    sub: user.id,
    name: user.name,
    role: user.role,
    iat: Date.now(),
    exp: Date.now() + TOKEN_TTL,
  });
  const signature = crypto
    .createHmac('sha256', SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  return `${header}.${payload}.${signature}`;
}

export function verifyToken(token) {
  try {
    const [header, payload, signature] = String(token).split('.');
    if (!header || !payload || !signature) return null;
    const expected = crypto
      .createHmac('sha256', SECRET)
      .update(`${header}.${payload}`)
      .digest('base64url');
    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

export function requireAuth(roles = []) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.replace(/^Bearer\s+/i, '');
    const payload = token ? verifyToken(token) : null;
    if (!payload) return res.status(401).json({ error: 'Authentication required' });

    const user = db().users.find((u) => u.id === payload.sub);
    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'This account is no longer active' });
    }
    if (roles.length && !roles.includes(user.role)) {
      return res.status(403).json({ error: 'You do not have permission for this action' });
    }
    req.user = user;
    next();
  };
}

export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || '',
  };
}
