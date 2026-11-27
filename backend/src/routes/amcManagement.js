import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../db.js';
import { calculateAmcPeriod, isValidIsoDate } from '../salesOrders.js';
import { amcDay, amcStatus, amcToday, saveAmcAction, validateAmcAction } from '../amcManagement.js';

const router = Router();
const collection = 'customerequipments';
const customers = process.env.MONGODB_CUSTOMERS_COLLECTION || 'customers';
const orders = process.env.MONGODB_SO_COLLECTION || 'orders';
const amcContract = { $regex: '^AMC$', $options: 'i' };
const ALLOWED_CONTRACTS = ['AMC', 'CMC', 'Value CMC', 'Warranty', 'Extended Warranty'];
const pageNumber = value => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Math.min(Number(value), 100000) : 1;
const literal = value => String(value || '').trim().slice(0, 250).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const string = input => ({ $convert: { input, to: 'string', onError: '', onNull: '' } });

export function amcListPipeline(query, today = amcToday()) {
  const start = new Date(today);
  const nearEnd = new Date(start.getTime() + 31 * 86400000);
  const search = literal(query.q);
  const searchMatch = search ? { $or: ['hospitalName', 'equipmentName', 'serialNumber', 'brand', 'contactPerson', 'contactNumber'].map(key => ({ [key]: { $regex: search, $options: 'i' } })) } : {};
  const statusMatch = query.tab === 'all' ? {} : query.tab === 'near_expiry' ? { endDate: { $gte: start, $lt: nearEnd } } : { endDate: { $ne: null, $lt: start } };
  const due = { amcFollowUpOn: { $ne: '', $lte: today } };
  const reqType = String(query.contractType || '').trim();
  const contractMatch = reqType === 'ALL'
    ? { contractType: { $in: ALLOWED_CONTRACTS } }
    : reqType && ALLOWED_CONTRACTS.includes(reqType)
    ? { contractType: { $regex: `^${literal(reqType)}$`, $options: 'i' } }
    : { contractType: amcContract };
  return [
    { $match: contractMatch },
    { $lookup: { from: customers, let: { customerId: '$customerId', hospital: string('$hospitalName') }, pipeline: [
      { $match: { $expr: { $or: [
        { $and: [{ $ne: [{ $ifNull: ['$$customerId', null] }, null] }, { $eq: ['$_id', '$$customerId'] }] },
        { $and: [{ $eq: [{ $ifNull: ['$$customerId', null] }, null] }, { $ne: ['$$hospital', ''] }, { $eq: [{ $toLower: string('$hospitalName') }, { $toLower: '$$hospital' }] }] },
      ] } } }, { $limit: 2 }, { $project: { hospitalName: 1, name: 1, contactPerson: 1, fullName: 1, mobile: 1, phone: 1 } },
    ], as: '_customers' } },
    // A legacy name match is used only when unambiguous, to avoid calling the wrong customer.
    { $set: { _customer: { $cond: [{ $eq: [{ $size: '$_customers' }, 1] }, { $arrayElemAt: ['$_customers', 0] }, {}] } } },
    { $lookup: { from: orders, localField: 'salesOrderId', foreignField: '_id', pipeline: [{ $project: { 'shippingAddress.phone': 1 } }, { $limit: 1 }], as: '_order' } },
    { $project: {
      hospitalName: { $ifNull: ['$hospitalName', { $ifNull: ['$_customer.hospitalName', '$_customer.name'] }] },
      equipmentName: { $ifNull: ['$equipment', '$equipmentName'] }, brand: { $ifNull: ['$make', '$brand'] },
      contactPerson: { $ifNull: ['$contactPerson', { $ifNull: ['$_customer.contactPerson', '$_customer.fullName'] }] },
      contactNumber: string({ $ifNull: ['$amcContactNumber', { $ifNull: ['$phone', { $ifNull: ['$mobile', { $ifNull: ['$_customer.mobile', { $ifNull: ['$_customer.phone', { $arrayElemAt: ['$_order.shippingAddress.phone', 0] }] }] }] }] }] }),
      serialNumber: 1, contractType: 1, amcStage: 1, amcLastContactAt: 1,
      amcFollowUpOn: { $ifNull: ['$amcFollowUpOn', ''] }, amcRevision: { $ifNull: ['$amcRevision', 0] },
      startDate: { $convert: { input: '$startDate', to: 'date', onError: null, onNull: null } },
      endDate: { $convert: { input: '$endDate', to: 'date', onError: null, onNull: null } },
    } },
    { $match: searchMatch },
    { $facet: {
      summary: [{ $group: { _id: null, all: { $sum: 1 },
        expired: { $sum: { $cond: [{ $and: [{ $ne: ['$endDate', null] }, { $lt: ['$endDate', start] }] }, 1, 0] } },
        near_expiry: { $sum: { $cond: [{ $and: [{ $gte: ['$endDate', start] }, { $lt: ['$endDate', nearEnd] }] }, 1, 0] } },
        due: { $sum: { $cond: [{ $and: [{ $ne: ['$amcFollowUpOn', ''] }, { $lte: ['$amcFollowUpOn', today] }] }, 1, 0] } },
      } }],
      rows: [{ $match: { ...statusMatch, ...(query.due === 'true' ? due : {}) } }, { $sort: { endDate: 1, _id: 1 } }, { $skip: (pageNumber(query.page) - 1) * 25 }, { $limit: 25 }],
      total: [{ $match: { ...statusMatch, ...(query.due === 'true' ? due : {}) } }, { $count: 'n' }],
    } },
  ];
}

router.get('/', async (req, res) => {
  try {
    const today = amcToday();
    const [data] = await (await getDb()).collection(collection).aggregate(amcListPipeline(req.query, today)).toArray();
    res.json({ ok: true, today, page: pageNumber(req.query.page), limit: 25, total: data?.total?.[0]?.n || 0,
      summary: { all: 0, expired: 0, near_expiry: 0, due: 0, ...data?.summary?.[0], _id: undefined },
      rows: (data?.rows || []).map(row => ({ ...row, startDate: amcDay(row.startDate), endDate: amcDay(row.endDate), status: amcStatus(row.endDate, today) })),
    });
  } catch { res.status(500).json({ ok: false, error: 'Could not load AMC records. Please try again.' }); }
});

router.post('/', async (req, res) => {
  const body = req.body || {};
  const field = key => String(body[key] ?? '').trim();
  const record = Object.fromEntries(['hospitalName', 'contactPerson', 'contactNumber', 'equipmentName', 'brand', 'serialNumber'].map(key => [key, field(key)]));
  if (Object.values(record).some(value => value.length > 250)) return res.status(400).json({ ok: false, error: 'Fields must be 250 characters or fewer.' });
  if (!record.hospitalName || !record.equipmentName || !record.serialNumber) return res.status(400).json({ ok: false, error: 'Customer, equipment and serial number are required.' });
  const digits = record.contactNumber.replace(/\D/g, '');
  if (record.contactNumber && (!/^\+?[\d ()-]{7,40}$/.test(record.contactNumber) || digits.length < 7 || digits.length > 15)) return res.status(400).json({ ok: false, error: 'Enter a valid contact number.' });
  let period;
  try {
    if (!isValidIsoDate(body.startDate) || body.startDate < '1900-01-01' || body.startDate > '9994-12-31') throw new Error('Enter a valid AMC start date.');
    period = calculateAmcPeriod(body.startDate, Number(body.years));
  } catch (error) { return res.status(400).json({ ok: false, error: error.message || 'Enter valid AMC dates.' }); }
  try {
    const now = new Date();
    const { contactNumber, equipmentName, brand, ...rest } = record;
    const result = await (await getDb()).collection(collection).insertOne({
      ...rest, equipment: equipmentName, make: brand, contractType: 'AMC',
      ...(contactNumber ? { amcContactNumber: contactNumber } : {}),
      startDate: new Date(period.startDate), endDate: new Date(period.endDate), amcYears: period.years,
      amcRevision: 0, amcEvents: [], createdAt: now, updatedAt: now,
    });
    res.status(201).json({ ok: true, id: result.insertedId });
  } catch { res.status(500).json({ ok: false, error: 'Could not save AMC record. Please try again.' }); }
});

router.get('/:id/history', async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid AMC ID.' });
  try {
    const page = pageNumber(req.query.page);
    const [record] = await (await getDb()).collection(collection).aggregate([
      { $match: { _id: new ObjectId(req.params.id), contractType: amcContract } },
      { $project: { initialContract: { $ifNull: ['$amcInitialContract', { startDate: '$startDate', endDate: '$endDate', recordedAt: '$createdAt' }] },
        events: { $slice: [{ $reverseArray: { $ifNull: ['$amcEvents', []] } }, (page - 1) * 20, 20] }, total: { $size: { $ifNull: ['$amcEvents', []] } },
      } },
    ]).toArray();
    if (!record) return res.status(404).json({ ok: false, error: 'AMC record not found.' });
    res.json({ ok: true, events: record.events, total: record.total, page, initialContract: { ...record.initialContract, startDate: amcDay(record.initialContract?.startDate), endDate: amcDay(record.initialContract?.endDate) } });
  } catch { res.status(500).json({ ok: false, error: 'Could not load AMC history.' }); }
});

for (const action of ['activity', 'renew']) router.patch(`/:id/${action}`, async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid AMC ID.' });
  try { validateAmcAction(req.body, action); } catch (error) { return res.status(400).json({ ok: false, error: error.message }); }
  try {
    const db = await getDb();
    const records = db.collection(collection);
    const record = await records.findOne({ _id: new ObjectId(req.params.id), contractType: amcContract }, { projection: {
      contractType: 1, startDate: 1, endDate: 1, updatedAt: 1, createdAt: 1, amcRevision: 1, amcInitialContract: 1,
      amcEvents: { $elemMatch: { requestId: req.body.requestId } },
    } });
    if (!record) return res.status(404).json({ ok: false, error: 'AMC record not found.' });
    const source = ['employee', 'user', 'sales'].includes(req.accountRole) ? process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees' : process.env.MONGODB_ADMINS_COLLECTION || 'admins';
    let staff = await db.collection(source).findOne({ _id: new ObjectId(req.accountUserId) }, { projection: { username: 1, name: 1, fullName: 1 } });
    if (!staff) staff = await db.collection(process.env.MONGODB_USERS_COLLECTION || 'users').findOne({ _id: new ObjectId(req.accountUserId) }, { projection: { username: 1, name: 1, fullName: 1 } });
    const actor = { id: req.accountUserId, name: staff?.name || staff?.username || staff?.fullName || 'Staff' };
    const result = await saveAmcAction(records, record, req.body, action, actor);
    res.json({ ok: true, ...result });
  } catch (error) {
    const status = [400, 409].includes(error.status) ? error.status : 500;
    res.status(status).json({ ok: false, error: status === 500 ? 'Could not save AMC changes. Please try again.' : error.message });
  }
});

export default router;
