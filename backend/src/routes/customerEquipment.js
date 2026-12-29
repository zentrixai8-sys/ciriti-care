import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../db.js';

const router = Router();
const collection = 'customerequipments';
const customerCollection = process.env.MONGODB_CUSTOMERS_COLLECTION || 'customers';

// Match the established database schema; the API keeps the page's field names.
function storedRecord(record) {
  const { equipmentName, brand, startDate, endDate, ...rest } = record;
  return { ...rest, equipment: equipmentName, make: brand, startDate: startDate ? new Date(startDate) : null, endDate: endDate ? new Date(endDate) : null };
}

export function equipmentPipeline(filter, page) {
  return [
    { $lookup: { from: customerCollection, localField: 'customerId', foreignField: '_id', pipeline: [{ $project: { hospitalName: 1, fullName: 1, name: 1, contactPerson: 1 } }], as: '_customer' } },
    { $project: {
      hospitalName: { $ifNull: ['$hospitalName', { $ifNull: [{ $arrayElemAt: ['$_customer.hospitalName', 0] }, { $arrayElemAt: ['$_customer.name', 0] }] }] },
      contactPerson: { $ifNull: ['$contactPerson', { $ifNull: [{ $arrayElemAt: ['$_customer.fullName', 0] }, { $arrayElemAt: ['$_customer.contactPerson', 0] }] }] },
      equipmentName: { $ifNull: ['$equipment', '$equipmentName'] }, brand: { $ifNull: ['$make', '$brand'] },
      serialNumber: 1, contractType: 1, createdAt: 1,
      startDate: { $convert: { input: '$startDate', to: 'date', onError: null, onNull: null } },
      endDate: { $convert: { input: '$endDate', to: 'date', onError: null, onNull: null } },
    } },
    { $match: filter },
    { $facet: {
      rows: [{ $sort: { createdAt: -1, _id: -1 } }, { $skip: (page - 1) * 25 }, { $limit: 25 }],
      total: [{ $count: 'count' }],
      summary: [
        { $group: { _id: null, hospitals: { $addToSet: '$hospitalName' }, brands: { $addToSet: '$brand' } } },
        { $project: {
          _id: 0,
          hospitals: { $size: { $setDifference: ['$hospitals', [null, '']] } },
          brands: { $size: { $setDifference: ['$brands', [null, '']] } },
        } },
      ],
    } },
  ];
}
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
export function equipmentFilters(query) {
  const filter = {};
  for (const key of ['hospitalName', 'equipmentName', 'brand', 'serialNumber']) if (query[key]) filter[key] = { $regex: escape(query[key]), $options: 'i' };
  if (query.contractType) filter.contractType = String(query.contractType);
  return filter;
}
router.get('/', async (req, res) => {
  try {
    const requested = Number(req.query.page);
    const page = Number.isSafeInteger(requested) && requested > 0 ? Math.min(requested, 1000000) : 1;
    const filter = equipmentFilters(req.query);
    const coll = (await getDb()).collection(collection);
    const [result] = await coll.aggregate(equipmentPipeline(filter, page)).toArray();
    const day = (value) => value instanceof Date && !Number.isNaN(value.getTime()) ? value.toISOString().slice(0, 10) : '';
    const rows = (result?.rows || []).map((row) => ({ ...row, hospitalName: row.hospitalName || '', contactPerson: row.contactPerson || '', equipmentName: row.equipmentName || '', brand: row.brand || '', startDate: day(row.startDate), endDate: day(row.endDate) }));
    res.json({ ok: true, rows, total: result?.total?.[0]?.count || 0, summary: result?.summary?.[0] || { hospitals: 0, brands: 0 }, page, limit: 25 });
  } catch { res.status(500).json({ ok: false, error: 'Could not load customer equipment.' }); }
});
router.post('/', async (req, res) => {
  let record;
  try { record = validate(req.body); } catch (err) { return res.status(400).json({ ok: false, error: err.message }); }
  try {
    const now = new Date();
    const result = await (await getDb()).collection(collection).insertOne({ ...storedRecord(record), createdAt: now, updatedAt: now });
    res.status(201).json({ ok: true, id: result.insertedId });
  } catch { res.status(500).json({ ok: false, error: 'Could not save equipment.' }); }
});
router.patch('/:id', async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid equipment ID.' });
  let record;
  try { record = validate(req.body); } catch (err) { return res.status(400).json({ ok: false, error: err.message }); }
  try {
    const result = await (await getDb()).collection(collection).updateOne({ _id: new ObjectId(req.params.id) }, { $set: { ...storedRecord(record), updatedAt: new Date() } });
    if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Equipment not found.' });
    res.json({ ok: true });
  } catch { res.status(500).json({ ok: false, error: 'Could not update equipment.' }); }
});
router.patch('/:id/serial-number', async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid equipment ID.' });
  const serialNumber = String(req.body?.serialNumber ?? '').trim().slice(0, 160);
  if (!serialNumber) return res.status(400).json({ ok: false, error: 'Serial number is required.' });
  try {
    const result = await (await getDb()).collection(collection).updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: { serialNumber, updatedAt: new Date() } }
    );
    if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Equipment not found.' });
    res.json({ ok: true, serialNumber });
  } catch { res.status(500).json({ ok: false, error: 'Could not update serial number.' }); }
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
