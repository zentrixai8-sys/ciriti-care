import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../db.js';

// Authentication routes.
//
// POST /api/login  — body: { email, password }
//   200 { ok: true, user: { email, name, phone, role } }
//   400 bad input · 401 wrong credentials · 500 server error
//
// Authenticates against the existing (already-live) collections:
//   - `users`  → { email, password: "<bcrypt>", fullName, phone, status, ... }  (role: "client")
//   - `admins` → { email, password: "<bcrypt>", name, phone, role, ... }
// Looked up in `users` first, then `admins`. A `passwordHash` field and a legacy
// plain-text `password` are also accepted as fallbacks.

const USERS = process.env.MONGODB_USERS_COLLECTION || 'users';
const ADMINS = process.env.MONGODB_ADMINS_COLLECTION || 'admins';

const router = Router();

router.post('/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
    return res.status(400).json({ ok: false, error: 'Email and password are required' });
  }

  const verify = async (collection, defaultRole) => {
    const user = await collection.findOne({ email });
    const hash = user?.password || user?.passwordHash || '';
    if (!user || !hash) return null;
    const valid = hash.startsWith('$2') ? await bcrypt.compare(password, hash) : password === hash;
    if (!valid) return null;
    return {
      email: user.email,
      name: user.fullName || user.name || '',
      phone: user.phone || '',
      role: user.role || defaultRole,
    };
  };

  try {
    const db = await getDb();

    // Try the client users first, then fall back to admins.
    let account = await verify(db.collection(USERS), 'client');
    if (!account) account = await verify(db.collection(ADMINS), 'admin');

    if (!account) {
      return res.status(401).json({ ok: false, error: 'Invalid email or password' });
    }

    return res.status(200).json({ ok: true, user: account });
  } catch (err) {
    console.error('[auth/login] error:', err);
    return res.status(500).json({ ok: false, error: 'Something went wrong. Please try again.' });
  }
});

export default router;
