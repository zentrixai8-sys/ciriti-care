import { DEFAULT_PAGE_ACCESS } from '../pageAccess.js';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { tokenHash } from '../push.js';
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
const EMPLOYEES = process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees';

const router = Router();

router.post('/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || email.length > 254 || !password) {
    return res.status(400).json({ ok: false, error: 'User ID or email and password are required' });
  }

  const verify = async (collection, defaultRole) => {
    const user = await collection.findOne(defaultRole === 'employee'
      ? { $or: [{ email }, { loginId: email }, { $expr: { $eq: [{ $toLower: { $ifNull: ['$empCode', ''] } }, email] } }] }
      : { email });
    const hash = user?.password || user?.passwordHash || '';
    if (!user || !hash || ['inactive', 'disabled'].includes(user.status)) return null;
    const valid = hash.startsWith('$2') ? await bcrypt.compare(password, hash) : password === hash;
    if (!valid) return null;
    return {
      id: String(user._id),
      email: user.email,
      name: user.fullName || user.username || user.name || '',
      phone: user.phone || '',
      role: user.role || defaultRole,
      department: user.department || '',
      pageAccess: Array.isArray(user.pageAccess) ? user.pageAccess : DEFAULT_PAGE_ACCESS,
      profilePicture: user.profilePicture || '',
    };
  };

  try {
    const db = await getDb();

    // Try client users, then admins, then employees (employees log in for attendance/leave).
    let account = await verify(db.collection(USERS), 'client');
    if (!account) account = await verify(db.collection(ADMINS), 'admin');
    if (!account) account = await verify(db.collection(EMPLOYEES), 'employee');

    if (!account) {
      return res.status(401).json({ ok: false, error: 'Invalid email or password' });
    }

    const pushToken = randomBytes(32).toString('hex');
    await db.collection('pushsessions').insertOne({ tokenHash: tokenHash(pushToken), userId: account.id, role: account.role, expiresAt: new Date(Date.now() + 30 * 86400000) });
    return res.status(200).json({ ok: true, user: { ...account, pushToken } });
  } catch (err) {
    console.error('[auth/login] error:', err);
    return res.status(500).json({ ok: false, error: 'Something went wrong. Please try again.' });
  }
});

// Update the logged-in account's profile picture. Identifies the account by email
// (users first, then admins) and ONLY sets the profilePicture field — nothing else.
router.patch('/account/photo', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const photo = String(req.body?.profilePicture || req.body?.photo || '').trim();
  if (!email) return res.status(400).json({ ok: false, error: 'Email is required' });
  if (!/^https?:\/\//i.test(photo)) return res.status(400).json({ ok: false, error: 'A valid image URL is required' });

  try {
    const db = await getDb();
    // Same lookup order as login: users → admins → employees.
    for (const coll of [USERS, ADMINS, EMPLOYEES]) {
      const r = await db.collection(coll).updateOne({ email }, { $set: { profilePicture: photo, updatedAt: new Date() } });
      if (r.matchedCount) {
        const u = await db.collection(coll).findOne({ email });
        return res.json({
          ok: true,
          user: {
            id: String(u._id),
            email: u.email,
            name: u.fullName || u.username || u.name || '',
            phone: u.phone || '',
            role: u.role || (coll === ADMINS ? 'admin' : coll === EMPLOYEES ? 'employee' : 'client'),
            profilePicture: u.profilePicture || '',
          },
        });
      }
    }
    return res.status(404).json({ ok: false, error: 'Account not found' });
  } catch (err) {
    console.error('[auth/account/photo] error:', err);
    return res.status(500).json({ ok: false, error: 'Failed to update profile picture' });
  }
});

export default router;
