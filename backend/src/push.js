import { createHash } from 'node:crypto';
import { getDb } from './db.js';

export const tokenHash = (token) => createHash('sha256').update(token).digest('hex');
export const pushConfigured = () => Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT);

export async function pushSession(req, res, next) {
  const token = req.get('authorization')?.replace(/^Bearer /, '');
  if (!token) return res.status(401).json({ ok: false, error: 'Please log in again to enable notifications.' });
  try {
    const db = await getDb();
    const session = await db.collection('pushsessions').findOne({ tokenHash: tokenHash(token), expiresAt: { $gt: new Date() } });
    if (!session) return res.status(401).json({ ok: false, error: 'Session expired. Please log in again.' });
    req.pushUserId = session.userId;
    if (session.role && !req.accountRole) req.accountRole = session.role;
    next();
  } catch { res.status(500).json({ ok: false, error: 'Could not verify notification session.' }); }
}

