import { DEFAULT_PAGE_ACCESS, ALL_PAGE_ACCESS } from '../pageAccess.js';
import { Router } from 'express';
import { ObjectId } from 'mongodb';
import bcrypt from 'bcryptjs';
import { getDb } from '../db.js';
import { validateQuotationSignature } from '../quotationSignature.js';
import { saveUploadedBuffer } from '../fileStorage.js';
const router = Router();
const employees = process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees';
const roles = ['user', 'admin', 'superadmin'];
const escape = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
router.use((req, res, next) => (['admin', 'superadmin'].includes(req.accountRole) || (req.accountRole === 'hr' && req.method === 'GET' && req.path === '/departments')) ? next() : res.status(403).json({ ok: false, error: 'Only administrators can manage users.' }));
const departmentCollection = 'departments';
const defaultDepartments = ['HR', 'Sales', 'Accounts', 'Store', 'Service', 'Delivery'];
let departmentSetup;
async function departmentsReady(db) {
  if (!departmentSetup) departmentSetup = db.collection(departmentCollection).bulkWrite(defaultDepartments.map((name) => ({ updateOne: { filter: { _id: name.toLowerCase() }, update: { $setOnInsert: { name, createdAt: new Date() } }, upsert: true } })))
    .catch((err) => { departmentSetup = undefined; throw err; });
  await departmentSetup;
}
router.get('/departments', async (_req, res) => {
  try { const db = await getDb(); await departmentsReady(db); const rows = await db.collection(departmentCollection).find({}, { projection: { name: 1 } }).sort({ name: 1 }).toArray(); res.json({ ok: true, rows }); }
  catch { res.status(500).json({ ok: false, error: 'Could not load departments.' }); }
});
router.post('/departments', async (req, res) => {
  const name = String(req.body?.name || '').trim().replace(/\s+/g, ' ');
  if (!name || name.length > 150) return res.status(400).json({ ok: false, error: 'Enter a department name (maximum 150 characters).' });
  try {
    const db = await getDb(); await departmentsReady(db);
    const coll = db.collection(departmentCollection), key = name.toLowerCase();
    await coll.updateOne({ _id: key }, { $setOnInsert: { name, createdAt: new Date() } }, { upsert: true });
    const row = await coll.findOne({ _id: key }, { projection: { name: 1 } });
    res.json({ ok: true, row });
  } catch { res.status(500).json({ ok: false, error: 'Could not save department.' }); }
});
router.get('/', async (req, res) => {
  try {
    const n = Number(req.query.page), page = Number.isSafeInteger(n) && n > 0 ? Math.min(n, 100000) : 1;
    const text = escape(String(req.query.q || '').trim().slice(0, 100));
    const filter = text ? { $or: ['email', 'name', 'fullName', 'username', 'empCode', 'department', 'loginId'].map((key) => ({ [key]: { $regex: text, $options: 'i' } })) } : {};
    const [result] = await (await getDb()).collection(employees).aggregate([
      { $match: filter },
      { $project: { email: 1, empCode: 1, department: 1, signatureUrl: { $ifNull: ['$signatureUrl', ''] }, pageAccess: { $ifNull: ['$pageAccess', { $literal: DEFAULT_PAGE_ACCESS }] }, name: { $ifNull: ['$username', { $ifNull: ['$fullName', '$name'] }] }, userId: { $ifNull: ['$loginId', { $ifNull: ['$empCode', '$email'] }] }, role: { $ifNull: ['$role', 'employee'] }, status: { $ifNull: ['$status', 'active'] }, source: { $literal: 'employees' }, passwordSet: { $or: [{ $gt: [{ $strLenCP: { $ifNull: ['$password', ''] } }, 0] }, { $gt: [{ $strLenCP: { $ifNull: ['$passwordHash', ''] } }, 0] }] } } },
      { $facet: { rows: [{ $sort: { empCode: 1, _id: 1 } }, { $skip: (page - 1) * 25 }, { $limit: 25 }], total: [{ $count: 'count' }] } },
    ]).toArray();
    res.json({ ok: true, rows: result?.rows || [], total: result?.total?.[0]?.count || 0 });
  } catch { res.status(500).json({ ok: false, error: 'Could not load employees.' }); }
});
router.post('/', (_req, res) => res.status(400).json({ ok: false, error: 'Add the employee in HR first, then configure their login here.' }));
router.patch('/:source/:id', async (req, res) => {
  if (req.params.source !== 'employees' || !ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Select an existing employee.' });
  const pageAccess = req.body?.pageAccess ?? DEFAULT_PAGE_ACCESS;
  if (!Array.isArray(pageAccess) || pageAccess.some((page) => !ALL_PAGE_ACCESS.includes(page))) return res.status(400).json({ ok: false, error: 'Invalid page access selection.' });
  const role = String(req.body?.role || ''), status = String(req.body?.status || ''), department = String(req.body?.department || '').trim(), loginId = String(req.body?.userId || '').trim().toLowerCase(), password = String(req.body?.password || '');
  if (!roles.includes(role) || !['active', 'inactive'].includes(status) || !/^[a-z0-9][a-z0-9._@+-]{2,99}$/.test(loginId) || department.length > 150) return res.status(400).json({ ok: false, error: 'Select a valid role, status and User ID (3–100 letters, numbers, dots, @, +, - or underscores).' });
  if (password && (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72)) return res.status(400).json({ ok: false, error: 'Password must be at least 8 characters and at most 72 bytes.' });
  try {
    const db = await getDb(), coll = db.collection(employees), id = new ObjectId(req.params.id);
    const existing = await coll.findOne({ _id: id }, { projection: { role: 1, password: 1, passwordHash: 1 } });
    if (!existing) return res.status(404).json({ ok: false, error: 'Employee not found.' });
    if (['admin', 'superadmin'].includes(existing.role)) return res.status(403).json({ ok: false, error: 'Administrator accounts are protected.' });
    if (!existing.password && !existing.passwordHash && !password) return res.status(400).json({ ok: false, error: 'Set a password to enable employee login.' });
    const exact = { $regex: '^' + escape(loginId) + '$', $options: 'i' };
    for (const name of [...new Set([employees, process.env.MONGODB_USERS_COLLECTION || 'users', process.env.MONGODB_ADMINS_COLLECTION || 'admins'])]) {
      const duplicate = await db.collection(name).findOne({ ...(name === employees ? { _id: { $ne: id } } : {}), $or: [{ loginId: exact }, { email: exact }, ...(name === employees ? [{ empCode: exact }] : [])] }, { projection: { _id: 1 } });
      if (duplicate) return res.status(409).json({ ok: false, error: 'This User ID is already used. Choose a unique ID.' });
    }
    const update = { pageAccess: [...new Set(pageAccess)], loginId, department, role, status, updatedAt: new Date() };
    if (password) update.password = await bcrypt.hash(password, 12);
    const ops = { $set: update };
    if (req.body?.signature) {
      const validatedSig = validateQuotationSignature(req.body.signature);
      if (validatedSig) {
        const { url } = await saveUploadedBuffer({
          buffer: Buffer.from(validatedSig.imageData.split(',')[1], 'base64'),
          folder: 'user-signatures',
          originalName: 'signature.png',
          contentType: 'image/png',
        });
        update.signatureUrl = url;
      }
    } else if (req.body?.signature === null) {
      ops.$unset = { signatureUrl: '' };
    }
    await coll.updateOne({ _id: id }, ops);
    await db.collection('pushsessions').deleteMany({ userId: String(id) });
    res.json({ ok: true });
  } catch { res.status(500).json({ ok: false, error: 'Could not save employee login.' }); }
});
export default router;
