import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { createHash } from 'node:crypto';
import { getDb } from '../db.js';
import { callAssignees, callAccount } from '../serviceCallWorkflow.js';

const COLLECTION = process.env.MONGODB_PMS_COLLECTION || 'pmstasks';
const STATUSES = ['pending', 'in_progress', 'done'];
const pmsAdmin = role => ['admin', 'superadmin'].includes(role);
const staffRoles = ['employee', 'user', 'sales'];

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const isMonth = value => /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
const cloudinaryUrl = value => {
  try { const u = new URL(String(value)); return u.protocol === 'https:' && u.hostname === 'res.cloudinary.com' && !u.username && !u.password ? u.toString() : null; }
  catch { return null; }
};
const photoList = value => (Array.isArray(value) ? value : []).map(cloudinaryUrl).filter(Boolean).slice(0, 12);

// Derive the display status: a non-done task past its end date is overdue.
const withStatus = (row, day = today()) => ({ ...row, status: row.status === 'done' ? 'done' : row.endDate && row.endDate < day ? 'overdue' : row.status || 'pending' });

const TEXT = { customerName: 250, contactPerson: 160, phone: 30, equipmentName: 250, serialNumber: 160, location: 250, city: 120, notes: 4000 };
function validateTask(body) {
  const data = Object.fromEntries(Object.entries(TEXT).map(([key, max]) => {
    const value = String(body[key] ?? '').trim();
    if (value.length > max) throw new Error(`${key} is too long.`);
    return [key, value];
  }));
  if (!data.customerName || !data.equipmentName) throw new Error('Customer and equipment are required.');
  if (data.phone && !/^\+?[\d\s()-]{7,30}$/.test(data.phone)) throw new Error('Enter a valid phone number.');
  for (const key of ['startDate', 'endDate']) {
    const value = String(body[key] ?? '').trim();
    if (value && !isDate(value)) throw new Error('Enter valid start and end dates.');
    data[key] = value;
  }
  if (data.startDate && data.endDate && data.endDate < data.startDate) throw new Error('End date must be on or after start date.');
  data.month = isMonth(String(body.month ?? '').trim()) ? String(body.month).trim() : (data.startDate ? data.startDate.slice(0, 7) : today().slice(0, 7));
  return data;
}

const router = Router();

router.get('/engineers', async (req, res) => {
  if (!pmsAdmin(req.accountRole)) return res.status(403).json({ ok: false, error: 'Only administrators can assign engineers.' });
  try { res.json({ ok: true, rows: await callAssignees(await getDb(), req.query.q) }); }
  catch { res.status(500).json({ ok: false, error: 'Could not load engineers.' }); }
});

router.get('/', async (req, res) => {
  try {
    const db = await getDb(), day = today();
    const scope = pmsAdmin(req.accountRole) ? {} : { assignedToId: { $in: [String(req.accountUserId), new ObjectId(String(req.accountUserId))] } };
    const match = { ...scope };
    if (isMonth(String(req.query.month || ''))) match.month = String(req.query.month);
    if (req.query.engineerId && ObjectId.isValid(String(req.query.engineerId))) match.assignedToId = { $in: [String(req.query.engineerId), new ObjectId(String(req.query.engineerId))] };
    const q = String(req.query.q || '').trim().slice(0, 100);
    if (q) { const lit = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); match.$or = ['customerName', 'equipmentName', 'serialNumber', 'location', 'city', 'assignedTo'].map(k => ({ [k]: { $regex: lit, $options: 'i' } })); }
    const page = Math.min(100000, Math.max(1, Math.floor(Number(req.query.page) || 1)));
    const coll = db.collection(COLLECTION);
    const [all, rows] = await Promise.all([
      coll.find(match).project({ status: 1, endDate: 1 }).toArray(),
      coll.find(req.query.status === 'overdue' ? match : (STATUSES.includes(String(req.query.status)) ? { ...match, status: String(req.query.status) } : match)).sort({ endDate: 1, createdAt: -1 }).skip((page - 1) * 25).limit(25).toArray(),
    ]);
    const summary = { total: all.length, pending: 0, in_progress: 0, done: 0, overdue: 0 };
    for (const r of all) { const s = withStatus(r, day).status; summary[s] = (summary[s] || 0) + 1; }
    let list = rows.map(r => withStatus(r, day));
    if (req.query.status === 'overdue') list = list.filter(r => r.status === 'overdue');
    res.json({ ok: true, rows: list, total: req.query.status === 'overdue' ? list.length : (STATUSES.includes(String(req.query.status)) ? summary[String(req.query.status)] : summary.total), page, limit: 25, summary, today: day });
  } catch { res.status(500).json({ ok: false, error: 'Could not load PMS tasks.' }); }
});

async function assignFields(db, body, actor, now) {
  const id = String(body.assignedToId || '').trim();
  if (!id) return { assignedToId: null, assignedTo: '' };
  const account = await callAccount(db, id);
  if (!account || !staffRoles.includes(account.role) || ['inactive', 'disabled'].includes(account.status)) throw Object.assign(new Error('Choose an active engineer.'), { status: 400 });
  return { assignedToId: id, assignedTo: account.name, assignedAt: now, assignedBy: actor };
}

router.post('/', async (req, res) => {
  if (!pmsAdmin(req.accountRole)) return res.status(403).json({ ok: false, error: 'Only administrators can add PMS tasks.' });
  let data;
  try { data = validateTask(req.body || {}); } catch (e) { return res.status(400).json({ ok: false, error: e.message }); }
  try {
    const db = await getDb(), now = new Date();
    const assign = await assignFields(db, req.body || {}, req.accountUserId, now);
    const creator = await callAccount(db, req.accountUserId);
    const result = await db.collection(COLLECTION).insertOne({ ...data, ...assign, status: 'pending', prePhotos: [], postPhotos: [], companyReportUrl: '', createdBy: req.accountUserId, createdByName: creator?.name || 'Admin', createdAt: now, updatedAt: now });
    res.status(201).json({ ok: true, id: result.insertedId });
  } catch (e) { res.status(e.status || 500).json({ ok: false, error: e.status ? e.message : 'Could not save PMS task.' }); }
});

// Bulk import of the monthly PMS list (rows already parsed from Excel on the client).
router.post('/import', async (req, res) => {
  if (!pmsAdmin(req.accountRole)) return res.status(403).json({ ok: false, error: 'Only administrators can import PMS tasks.' });
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : null;
  if (!rows || !rows.length) return res.status(400).json({ ok: false, error: 'No rows to import.' });
  if (rows.length > 2000) return res.status(400).json({ ok: false, error: 'Import up to 2,000 rows at a time.' });
  try {
    const db = await getDb(), now = new Date(), coll = db.collection(COLLECTION);
    const creator = await callAccount(db, req.accountUserId);
    let imported = 0, skipped = 0; const errors = [];
    const ops = [];
    rows.forEach((row, index) => {
      let data; try { data = validateTask(row); } catch (e) { skipped++; if (errors.length < 20) errors.push(`Row ${index + 1}: ${e.message}`); return; }
      // Stable id so re-importing the same sheet does not duplicate tasks.
      const key = [data.month, (data.serialNumber || data.customerName + '|' + data.equipmentName).toLowerCase()].join(':');
      const _id = new ObjectId(createHash('sha256').update('pms:' + key).digest('hex').slice(0, 24));
      ops.push({ updateOne: { filter: { _id }, update: { $setOnInsert: { ...data, assignedToId: null, assignedTo: '', status: 'pending', prePhotos: [], postPhotos: [], companyReportUrl: '', createdBy: req.accountUserId, createdByName: creator?.name || 'Admin', createdAt: now, updatedAt: now } }, upsert: true } });
    });
    if (ops.length) { const r = await coll.bulkWrite(ops, { ordered: false }); imported = r.upsertedCount || 0; skipped += ops.length - imported; }
    res.json({ ok: true, imported, skipped, errors });
  } catch { res.status(500).json({ ok: false, error: 'Could not import PMS tasks.' }); }
});

router.patch('/:id', async (req, res) => {
  if (!pmsAdmin(req.accountRole)) return res.status(403).json({ ok: false, error: 'Only administrators can edit PMS tasks.' });
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid task.' });
  let data;
  try { data = validateTask(req.body || {}); } catch (e) { return res.status(400).json({ ok: false, error: e.message }); }
  const status = STATUSES.includes(String(req.body?.status)) ? String(req.body.status) : undefined;
  try {
    const db = await getDb(), now = new Date();
    const assign = await assignFields(db, req.body || {}, req.accountUserId, now);
    const result = await db.collection(COLLECTION).updateOne({ _id: new ObjectId(req.params.id) }, { $set: { ...data, ...assign, ...(status ? { status } : {}), updatedAt: now } });
    if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Task not found.' });
    res.json({ ok: true });
  } catch (e) { res.status(e.status || 500).json({ ok: false, error: e.status ? e.message : 'Could not update task.' }); }
});

// Engineer (or admin) records PMS proof and marks the task done or in progress.
router.patch('/:id/complete', async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid task.' });
  const markDone = req.body?.status !== 'in_progress';
  const notes = String(req.body?.notes || '').trim().slice(0, 4000);
  const prePhotos = photoList(req.body?.prePhotos);
  const postPhotos = photoList(req.body?.postPhotos);
  const companyReportUrl = req.body?.companyReportUrl ? cloudinaryUrl(req.body.companyReportUrl) || '' : '';
  if (markDone && !postPhotos.length) return res.status(400).json({ ok: false, error: 'Attach at least one post-service photo to mark PMS done.' });
  try {
    const db = await getDb(), now = new Date();
    const scope = pmsAdmin(req.accountRole) ? {} : { assignedToId: { $in: [String(req.accountUserId), new ObjectId(String(req.accountUserId))] } };
    const actor = await callAccount(db, req.accountUserId);
    const set = { prePhotos, postPhotos, companyReportUrl, notes, status: markDone ? 'done' : 'in_progress', updatedAt: now, ...(markDone ? { completedAt: now, completedBy: req.accountUserId, completedByName: actor?.name || 'Engineer' } : {}) };
    const result = await db.collection(COLLECTION).updateOne({ _id: new ObjectId(req.params.id), ...scope }, { $set: set });
    if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Task not found or not assigned to you.' });
    res.json({ ok: true });
  } catch { res.status(500).json({ ok: false, error: 'Could not save PMS proof.' }); }
});

router.delete('/:id', async (req, res) => {
  if (!pmsAdmin(req.accountRole)) return res.status(403).json({ ok: false, error: 'Only administrators can delete PMS tasks.' });
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid task.' });
  try {
    const result = await (await getDb()).collection(COLLECTION).deleteOne({ _id: new ObjectId(req.params.id) });
    if (!result.deletedCount) return res.status(404).json({ ok: false, error: 'Task not found.' });
    res.json({ ok: true });
  } catch { res.status(500).json({ ok: false, error: 'Could not delete task.' }); }
});

export default router;
