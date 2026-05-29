import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../db/pool.js';

export function signToken(user) {
  return jwt.sign(
    { sub: user.id, tenantId: user.tenant_id, role: user.role, email: user.email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Missing bearer token' });

    const payload = jwt.verify(token, env.jwtSecret);
    const user = await query(
      'SELECT id, tenant_id, email, full_name, role FROM users WHERE id = $1',
      [payload.sub]
    );
    if (!user.rowCount) return res.status(401).json({ error: 'User not found' });

    req.user = user.rows[0];
    req.tenantId = user.rows[0].tenant_id;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}
