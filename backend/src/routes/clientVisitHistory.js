import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../db.js';
import { isEmployee } from '../leaveChanges.js';

const router = Router();
const collection = process.env.MONGODB_VISITS_COLLECTION || 'visits';
export function clientHistoryMatch(source, role, userId) {
  const name = String(source.customerName || '').trim();
  if (!name) throw new Error('Client name is unavailable for this visit.');
  const filter = {
    $expr: { $eq: [{ $toLower: { $trim: { input: { $ifNull: ['$customerName', ''] } } } }, name.toLowerCase()] },
    $or: [{ status: 'completed' }, { departDateTime: { $type: 'date' } }, { arriveDateTime: { $type: 'date' } }, { outDateTime: { $type: 'date' } }, { departDateTime: { $type: 'string', $ne: '' } }, { arriveDateTime: { $type: 'string', $ne: '' } }, { outDateTime: { $type: 'string', $ne: '' } }],
  };
  if (isEmployee(role)) filter.employeeId = { $in: [new ObjectId(userId), String(userId)] };
  return filter;
}
router.get('/:id/history', async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid visit.' });
  try {
    const db = await getDb(), visits = db.collection(collection);
    const source = await visits.findOne({ _id: new ObjectId(req.params.id), ...(isEmployee(req.accountRole) ? { employeeId: { $in: [new ObjectId(req.accountUserId), String(req.accountUserId)] } } : {}) }, { projection: { customerName: 1 } });
    if (!source) return res.status(404).json({ ok: false, error: 'Visit not found.' });
    if (!String(source.customerName || '').trim()) return res.status(400).json({ ok: false, error: 'Client name is unavailable.' });
    const match = clientHistoryMatch(source, req.accountRole, req.accountUserId);
    const page = Math.min(10000, Math.max(1, Math.floor(Number(req.query.page) || 1))), limit = 20;
    const [result] = await visits.aggregate([
      { $match: match },
      { $addFields: { historyDate: { $ifNull: ['$arriveDateTime', { $ifNull: ['$departDateTime', { $ifNull: ['$date', '$createdAt'] }] }] } } },
      { $facet: { total: [{ $count: 'n' }], rows: [
        { $sort: { historyDate: -1, _id: -1 } }, { $skip: (page - 1) * limit }, { $limit: limit },
        { $lookup: { from: collection, let: { key: { $toString: '$_id' }, objectKey: '$_id' }, pipeline: [{ $match: { $expr: { $or: [{ $eq: ['$visitId', '$$key'] }, { $eq: ['$visitId', '$$objectKey'] }] } } }, { $sort: { createdAt: -1 } }, { $limit: 1 }, { $project: { personName: 1, contactNumber: 1, purpose: 1, discussionPoint: 1, checkoutDateTime: 1 } }], as: 'legacy' } },
        { $project: { customerName: 1, doctorName: 1, salesPersonName: 1, employeeName: 1, date: 1, historyDate: 1, status: 1, arriveDateTime: 1, departDateTime: 1, outDateTime: 1, createdAt: 1, personName: 1, contactNumber: 1, purpose: 1, discussionPoint: 1, nextMeetingDate: 1, remark: 1, stayDuration: 1, address: 1, city: 1, legacy: 1 } },
      ] } },
    ]).toArray();
    const rows = (result?.rows || []).map(({ legacy, ...row }) => {
      const old = legacy?.[0] || {};
      return { ...row, _id: String(row._id), personName: row.personName || old.personName, contactNumber: row.contactNumber || old.contactNumber, purpose: row.purpose || old.purpose, discussionPoint: row.discussionPoint || old.discussionPoint, outDateTime: row.outDateTime || old.checkoutDateTime };
    });
    res.json({ ok: true, clientName: source.customerName, total: result?.total?.[0]?.n || 0, page, limit, rows });
  } catch { res.status(500).json({ ok: false, error: 'Could not load client visit history.' }); }
});
export default router;
