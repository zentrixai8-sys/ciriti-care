import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { createHash } from 'node:crypto';
import { getDb } from '../db.js';

const router = Router();
const collection = process.env.MONGODB_EXPENSES_COLLECTION || 'employeeexpenses';
const employees = process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees';
export const expenseEmployee = (role) => ['employee', 'user', 'sales'].includes(role);
export const expenseReviewer = (role) => ['admin', 'superadmin', 'hr', 'accounts'].includes(role);
const round = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100;
export function validateExpense(body, employeeId, now = new Date()) {
  if (!ObjectId.isValid(employeeId)) throw new Error('Invalid employee');
  if (!/^[a-zA-Z0-9-]{16,80}$/.test(body.requestId || '')) throw new Error('Reopen the expense form and try again.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date || '') || isNaN(new Date(body.date).getTime()) || new Date(body.date).toISOString().slice(0, 10) !== body.date) throw new Error('Enter a valid expense date.');
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  if (body.date > today) throw new Error('Expense date cannot be in the future.');
  if (!['login', 'logout'].includes(body.expenseType)) throw new Error('Select check-in or check-out.');
  if (!['Cash', 'UPI', 'Card', 'Bank Transfer', 'Other'].includes(body.paymentMethod)) throw new Error('Choose a payment method.');
  if (!Array.isArray(body.expenseList) || !body.expenseList.length || body.expenseList.length > 50) throw new Error('Add 1 to 50 expense items.');
  const expenseList = body.expenseList.map((item) => {
    const name = String(item.name || '').trim(), amount = Number(item.amount);
    if (!name || name.length > 200 || !Number.isFinite(amount) || round(amount) <= 0 || amount > 10000000) throw new Error('Every item needs a name and a positive amount.');
    return { _id: new ObjectId(), name, amount: round(amount) };
  });
  const grandTotal = round(expenseList.reduce((sum, item) => sum + item.amount, 0));
  if (grandTotal <= 0) throw new Error('Expense total must be greater than zero.');
  const _id = new ObjectId(createHash('sha256').update(`expense:${employeeId}:${body.requestId}`).digest('hex').slice(0, 24));
  return { _id, employeeId: new ObjectId(employeeId), expenseType: body.expenseType, date: new Date(body.date), time: now.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }), grandTotal, expenseList, locationName: String(body.locationName || '').trim().slice(0, 500), latitude: '', longitude: '', status: 'Pending', paymentMethod: body.paymentMethod, createdAt: now, updatedAt: now, __v: 0 };
}

const statuses = ['Pending', 'Approved', 'Rejected', 'Paid', 'Unreviewed'];
export function expensePipeline(req) {
  const q = req.query || {}, match = {};
  if (expenseEmployee(req.accountRole)) match.employeeId = { $in: [new ObjectId(req.accountUserId), String(req.accountUserId)] };
  else if (q.employeeId) {
    if (!ObjectId.isValid(String(q.employeeId))) throw new Error('Invalid employee');
    match.employeeId = { $in: [new ObjectId(String(q.employeeId)), String(q.employeeId)] };
  }
  if (q.includeEmpty !== 'true') match.$or = [{ grandTotal: { $gt: 0 } }, { 'expenseList.0': { $exists: true } }];
  const after = {};
  if (q.status) { if (!statuses.includes(q.status)) throw new Error('Invalid status'); after.displayStatus = q.status; }
  if (q.from || q.to) {
    const valid = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(new Date(v).getTime()) && new Date(v).toISOString().slice(0, 10) === v;
    if (q.from && !valid(q.from) || q.to && !valid(q.to) || q.from && q.to && q.from > q.to) throw new Error('Invalid date range');
    after.date = { ...(q.from ? { $gte: new Date(q.from) } : {}), ...(q.to ? { $lt: new Date(new Date(q.to).getTime() + 86400000) } : {}) };
  }
  const page = Math.max(1, Math.min(100000, Math.floor(Number(q.page) || 1)));
  if (q.q) {
    const escaped = String(q.q).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    after.$or = ['employeeName', 'expenseList.name', 'locationName'].map((field) => ({ [field]: { $regex: escaped, $options: 'i' } }));
  }
  return [
    { $match: match },
    { $addFields: { displayStatus: { $switch: { branches: statuses.filter((status) => status !== 'Unreviewed').map((status) => ({ case: { $eq: [{ $toLower: { $ifNull: ['$status', ''] } }, status.toLowerCase()] }, then: status })), default: 'Unreviewed' } }, date: { $convert: { input: '$date', to: 'date', onError: null, onNull: null } }, grandTotal: { $convert: { input: '$grandTotal', to: 'double', onError: 0, onNull: 0 } }, _employeeKey: { $convert: { input: '$employeeId', to: 'objectId', onError: null, onNull: null } } } },
    { $lookup: { from: employees, localField: '_employeeKey', foreignField: '_id', pipeline: [{ $project: { username: 1, name: 1, empCode: 1 } }], as: '_employee' } },
    { $addFields: { employeeName: { $ifNull: [{ $arrayElemAt: ['$_employee.username', 0] }, { $arrayElemAt: ['$_employee.name', 0] }] }, empCode: { $arrayElemAt: ['$_employee.empCode', 0] } } },
    { $match: after },
    { $project: { _employee: 0, _employeeKey: 0 } },
    { $facet: { rows: [{ $sort: { date: -1, createdAt: -1, _id: -1 } }, { $skip: (page - 1) * 25 }, { $limit: 25 }], total: [{ $count: 'n' }], summary: [{ $group: { _id: null, amount: { $sum: '$grandTotal' }, paid: { $sum: { $cond: [{ $eq: ['$displayStatus', 'Paid'] }, '$grandTotal', 0] } }, pending: { $sum: { $cond: [{ $in: ['$displayStatus', ['Pending', 'Unreviewed', 'Approved']] }, '$grandTotal', 0] } } } }] } },
  ];
}

router.get('/', async (req, res) => {
  if (!expenseEmployee(req.accountRole) && !expenseReviewer(req.accountRole)) return res.status(403).json({ ok: false, error: 'Access denied' });
  try {
    const pipeline = expensePipeline(req);
    const [result] = await (await getDb()).collection(collection).aggregate(pipeline).toArray();
    res.json({ ok: true, rows: result?.rows || [], total: result?.total?.[0]?.n || 0, summary: result?.summary?.[0] || { amount: 0, paid: 0, pending: 0 }, page: Math.max(1, Math.floor(Number(req.query.page) || 1)), limit: 25 });
  } catch (error) { res.status(400).json({ ok: false, error: error.message || 'Could not load expenses' }); }
});

router.post('/', async (req, res) => {
  if (!expenseEmployee(req.accountRole)) return res.status(403).json({ ok: false, error: 'Employees can submit expenses from their own account.' });
  try {
    const record = validateExpense(req.body || {}, req.accountUserId);
    await (await getDb()).collection(collection).updateOne({ _id: record._id }, { $setOnInsert: record }, { upsert: true });
    res.status(201).json({ ok: true });
  } catch (error) { res.status(400).json({ ok: false, error: error.message || 'Could not submit expense' }); }
});

router.patch('/:id/status', async (req, res) => {
  if (!expenseReviewer(req.accountRole)) return res.status(403).json({ ok: false, error: 'Admin review required' });
  if (!ObjectId.isValid(req.params.id) || !['Approved', 'Rejected', 'Paid'].includes(req.body?.status)) return res.status(400).json({ ok: false, error: 'Invalid decision' });
  try {
    const coll = (await getDb()).collection(collection);
    const record = await coll.findOne({ _id: new ObjectId(req.params.id) });
    if (!record) return res.status(404).json({ ok: false, error: 'Expense not found' });
    const current = String(record.status || '').toLowerCase();
    if (current === req.body.status.toLowerCase()) return res.json({ ok: true });
    if (current === 'paid' || req.body.status === 'Paid' && current !== 'approved' || current === 'rejected' || current === 'approved' && req.body.status !== 'Paid') return res.status(409).json({ ok: false, error: 'This expense has already been reviewed. Refresh and try again.' });
    if (!(Number(record.grandTotal) > 0)) return res.status(400).json({ ok: false, error: 'Empty expense entries cannot be approved or paid.' });
    const result = await coll.updateOne({ _id: record._id, status: record.status === undefined ? { $exists: false } : record.status }, { $set: { status: req.body.status, reviewedBy: req.accountUserId, reviewedAt: new Date(), reviewNote: String(req.body.note || '').trim().slice(0, 1000), updatedAt: new Date() } });
    if (!result.matchedCount) return res.status(409).json({ ok: false, error: 'Expense changed. Refresh and try again.' });
    res.json({ ok: true });
  } catch { res.status(500).json({ ok: false, error: 'Could not review expense' }); }
});
export default router;
