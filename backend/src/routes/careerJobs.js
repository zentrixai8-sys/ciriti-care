import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../db.js';
const router = Router();
const projection = { title: 1, department: 1, category: 1, location: 1, experience: 1, type: 1, description: 1, responsibilities: 1, qualifications: 1, status: 1 };
export async function publicCareerJobs(_req, res) {
  try {
    const rows = await (await getDb()).collection('pushjobs').find({ recordType: 'career', status: 'published' }, { projection }).sort({ createdAt: -1 }).limit(100).toArray();
    res.json({ ok: true, rows: rows.map((row) => ({ ...row, id: String(row._id) })) });
  } catch { res.status(500).json({ ok: false, error: 'Could not load openings.' }); }
}
router.get('/', async (_req, res) => {
  try { const rows = await (await getDb()).collection('pushjobs').find({ recordType: 'career' }, { projection }).sort({ createdAt: -1 }).limit(100).toArray(); res.json({ ok: true, rows }); }
  catch { res.status(500).json({ ok: false, error: 'Could not load jobs.' }); }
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
