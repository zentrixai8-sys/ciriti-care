import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../db.js';

const router = Router();
const collection = 'customerequipment';
const types = ['AMC', 'CMC', 'Value CMC', 'Warranty', 'Extended Warranty'];
const fields = ['hospitalName', 'contactPerson', 'equipmentName', 'brand', 'serialNumber', 'contractType', 'startDate', 'endDate'];
function validate(body) {
  const record = Object.fromEntries(fields.map((key) => [key, String(body?.[key] ?? '').trim()]));
  if (fields.some((key) => record[key].length > 250)) throw new Error('Fields must be 250 characters or fewer.');
  if (!record.hospitalName || !record.equipmentName || !record.serialNumber) throw new Error('Hospital, equipment and serial number are required.');
  if (!types.includes(record.contractType)) throw new Error('Select a valid contract type.');
  for (const key of ['startDate', 'endDate']) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(record[key]) || Number.isNaN(Date.parse(record[key])) || new Date(record[key]).toISOString().slice(0, 10) !== record[key]) throw new Error('Enter valid start and end dates.');
  }
  if (record.endDate < record.startDate) throw new Error('End date must be on or after start date.');
  return record;
}
const escape = (value) => String(value || '').trim().slice(0, 250).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
router.get('/', async (req, res) => {
  try {
    const requested = Number(req.query.page);
    const page = Number.isSafeInteger(requested) && requested > 0 ? Math.min(requested, 1000000) : 1;
    const filter = {};
    for (const key of ['hospitalName', 'equipmentName', 'brand']) if (req.query[key]) filter[key] = { $regex: escape(req.query[key]), $options: 'i' };
    if (req.query.contractType) filter.contractType = String(req.query.contractType);
    const coll = (await getDb()).collection(collection);
    const [rows, total] = await Promise.all([
      coll.find(filter, { projection: Object.fromEntries([...fields, 'createdAt'].map((key) => [key, 1])) }).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 25).limit(25).toArray(),
      coll.countDocuments(filter),
    ]);
    res.json({ ok: true, rows, total, page, limit: 25 });
  } catch { res.status(500).json({ ok: false, error: 'Could not load customer equipment.' }); }
});
router.post('/', async (req, res) => {
  let record;
  try { record = validate(req.body); } catch (err) { return res.status(400).json({ ok: false, error: err.message }); }
  try {
    const now = new Date();
    const result = await (await getDb()).collection(collection).insertOne({ ...record, createdAt: now, updatedAt: now });
    res.status(201).json({ ok: true, id: result.insertedId });
  } catch { res.status(500).json({ ok: false, error: 'Could not save equipment.' }); }
});
router.patch('/:id', async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid equipment ID.' });
  let record;
  try { record = validate(req.body); } catch (err) { return res.status(400).json({ ok: false, error: err.message }); }
  try {
    const result = await (await getDb()).collection(collection).updateOne({ _id: new ObjectId(req.params.id) }, { $set: { ...record, updatedAt: new Date() } });
    if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Equipment not found.' });
    res.json({ ok: true });
  } catch { res.status(500).json({ ok: false, error: 'Could not update equipment.' }); }
});
router.delete('/:id', async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid equipment ID.' });
  try {
    const result = await (await getDb()).collection(collection).deleteOne({ _id: new ObjectId(req.params.id) });
    if (!result.deletedCount) return res.status(404).json({ ok: false, error: 'Equipment not found.' });
    res.json({ ok: true });
  } catch { res.status(500).json({ ok: false, error: 'Could not delete equipment.' }); }
});
export default router;
