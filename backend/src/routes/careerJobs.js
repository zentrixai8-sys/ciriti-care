import { applicationCollection, applicationStatuses, validateApplication } from '../careerApplications.js';
import rateLimit from 'express-rate-limit';
﻿import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../db.js';
const router = Router();
router.use((req, res, next) => ['admin', 'superadmin', 'hr'].includes(req.accountRole) ? next() : res.status(403).json({ ok: false, error: 'HR access required.' }));
export const careerApplicationLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });
export async function submitCareerApplication(req, res) {
  let data; try { data = validateApplication(req.body || {}); } catch (error) { return res.status(400).json({ ok: false, error: error.message }); }
  try {
    const db = await getDb();
    const job = data.jobId ? await db.collection('pushjobs').findOne({ _id: new ObjectId(data.jobId), recordType: 'career', status: 'published' }, { projection: { title: 1, department: 1 } }) : null;
    if (data.jobId && !job) return res.status(400).json({ ok: false, error: 'This opening is no longer accepting applications.' });
    const now = new Date();
    await db.collection(applicationCollection).updateOne({ _id: data._id }, { $setOnInsert: { ...data, jobTitle: job?.title || 'General application', department: job?.department || '', status: 'new', reviewNote: '', createdAt: now, updatedAt: now } }, { upsert: true });
    res.status(201).json({ ok: true, id: String(data._id) });
  } catch { res.status(500).json({ ok: false, error: 'Could not save your application. Please try again.' }); }
}
const projection = { title: 1, department: 1, category: 1, location: 1, experience: 1, type: 1, description: 1, responsibilities: 1, qualifications: 1, status: 1 };
export async function publicCareerJobs(_req, res) {
  try {
    const rows = await (await getDb()).collection('pushjobs').find({ recordType: 'career', status: 'published' }, { projection }).sort({ createdAt: -1 }).limit(100).toArray();
    res.json({ ok: true, rows: rows.map((row) => ({ ...row, id: String(row._id) })) });
  } catch { res.status(500).json({ ok: false, error: 'Could not load openings.' }); }
}
router.get('/', async (_req, res) => {
  try {
    const db = await getDb();
    const [rows, counts, jobs, applications, shortlisted] = await Promise.all([
      db.collection('pushjobs').find({ recordType: 'career' }, { projection }).sort({ createdAt: -1 }).limit(100).toArray(),
      db.collection(applicationCollection).aggregate([{ $group: { _id: '$jobId', count: { $sum: 1 } } }]).toArray(),
      db.collection('pushjobs').aggregate([{ $match: { recordType: 'career' } }, { $group: { _id: '$status', count: { $sum: 1 } } }]).toArray(),
      db.collection(applicationCollection).countDocuments({}),
      db.collection(applicationCollection).countDocuments({ status: { $in: ['shortlisted', 'interview', 'selected'] } }),
    ]);
    const byId = new Map(counts.map(row => [String(row._id), row.count]));
    const byStatus = Object.fromEntries(jobs.map(row => [row._id, row.count]));
    res.json({ ok: true, rows: rows.map(row => ({ ...row, applicationCount: byId.get(String(row._id)) || 0 })), stats: { totalJobs: jobs.reduce((sum, row) => sum + row.count, 0), published: byStatus.published || 0, applications, shortlisted, general: byId.get('null') || 0 } });
  } catch { res.status(500).json({ ok: false, error: 'Could not load jobs.' }); }
});
router.get('/applications', async (req, res) => {
  const filter = {};
  if (req.query.jobId === 'general') filter.jobId = null;
  else if (req.query.jobId) { if (!ObjectId.isValid(String(req.query.jobId))) return res.status(400).json({ ok: false, error: 'Invalid job.' }); filter.jobId = String(req.query.jobId); }
  if (req.query.status) { if (!applicationStatuses.includes(String(req.query.status))) return res.status(400).json({ ok: false, error: 'Invalid application status.' }); filter.status = String(req.query.status); }
  const q = String(req.query.q || '').trim().slice(0, 100);
  if (q) { const literal = Array.from(q).map(char => '.^$*+?()[]{}|\\'.includes(char) ? '\\' + char : char).join(''); filter.$or = ['name', 'email', 'phone', 'city', 'jobTitle'].map(key => ({ [key]: { $regex: literal, $options: 'i' } })); }
  const page = Math.min(10000, Math.max(1, Math.floor(Number(req.query.page) || 1))), limit = 25;
  try { const collection = (await getDb()).collection(applicationCollection); const [rows, total] = await Promise.all([collection.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).toArray(), collection.countDocuments(filter)]); res.json({ ok: true, rows, total, page, limit }); }
  catch { res.status(500).json({ ok: false, error: 'Could not load applicants.' }); }
});
router.patch('/applications/:id', async (req, res) => {
  if (!ObjectId.isValid(req.params.id) || !applicationStatuses.includes(req.body?.status) || String(req.body?.reviewNote || '').length > 5000) return res.status(400).json({ ok: false, error: 'Enter a valid status and review note.' });
  try { const result = await (await getDb()).collection(applicationCollection).updateOne({ _id: new ObjectId(req.params.id) }, { $set: { status: req.body.status, reviewNote: String(req.body.reviewNote || '').trim(), updatedAt: new Date() } }); if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Application not found.' }); res.json({ ok: true }); }
  catch { res.status(500).json({ ok: false, error: 'Could not update application.' }); }
});

function record(body) {
  const row = { recordType: 'career' };
  for (const key of ['title', 'department', 'category', 'location', 'experience', 'type', 'description', 'status']) row[key] = String(body?.[key] || '').trim();
  for (const key of ['responsibilities', 'qualifications']) row[key] = Array.isArray(body?.[key]) ? body[key].map(String).map((v) => v.trim()).filter(Boolean).slice(0, 30) : [];
  if (['title', 'department', 'location', 'experience', 'type', 'description'].some((key) => !row[key] || row[key].length > 5000)) throw new Error('Fill all required fields (maximum 5000 characters).');
  if (!['biomedical', 'sales', 'operations', 'fresher'].includes(row.category) || !['draft', 'published', 'closed'].includes(row.status)) throw new Error('Invalid category or status.');
  if ([...row.responsibilities, ...row.qualifications].some((v) => v.length > 1000)) throw new Error('Each list item must be 1000 characters or fewer.');
  return row;
}
for (const method of ['post', 'patch']) router[method](method === 'post' ? '/' : '/:id', async (req, res) => {
  if (method === 'patch' && !ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid job ID.' });
  let data; try { data = record(req.body); } catch (err) { return res.status(400).json({ ok: false, error: err.message }); }
  try {
    const coll = (await getDb()).collection('pushjobs'); const now = new Date();
    if (method === 'post') await coll.insertOne({ ...data, createdAt: now, updatedAt: now });
    else { const result = await coll.updateOne({ _id: new ObjectId(req.params.id), recordType: 'career' }, { $set: { ...data, updatedAt: now } }); if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Job not found.' }); }
    res.json({ ok: true });
  } catch { res.status(500).json({ ok: false, error: 'Could not save job.' }); }
});
export default router;
