import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../db.js';
import { isEmployee } from '../leaveChanges.js';

const router = Router();
const collection = process.env.MONGODB_VISITS_COLLECTION || 'visits';
const salesVisitsCollection = process.env.MONGODB_SALES_VISITS_COLLECTION || 'salesvisits';
const employeesCollection = process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees';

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

/**
 * Parse legacy Indian locale timestamp strings like "29/4/2026, 11:06:58 am" (IST)
 * or ISO dates into a Date object.
 */
export function parseLegacyDateTime(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const str = String(value).trim();
  if (!str) return null;
  const m = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (m) {
    const day = Number(m[1]);
    const month = Number(m[2]);
    const year = Number(m[3]);
    let hour = Number(m[4]);
    const min = Number(m[5]);
    const sec = Number(m[6] || 0);
    const ampm = (m[7] || '').toLowerCase();
    if (ampm === 'pm' && hour < 12) hour += 12;
    if (ampm === 'am' && hour === 12) hour = 0;
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}+05:30`;
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const direct = new Date(str);
  return Number.isNaN(direct.getTime()) ? null : direct;
}

function formatDurationMs(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '';
  const totalSec = Math.round(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildLegacySalesTaskMatch(source, role, userId) {
  const candidates = Array.from(
    new Set(
      [source.customerName, source.doctorName, source.personName]
        .map((v) => String(v || '').trim())
        .filter((v) => v.length >= 2),
    ),
  );
  const phoneDigits = String(source.contactNumber || '').replace(/\D/g, '').slice(-10);

  const orClauses = [];
  for (const cand of candidates) {
    const rx = new RegExp(`^\\s*${escapeRegex(cand)}\\s*$`, 'i');
    orClauses.push({ customerName: rx }, { title: rx });
  }
  if (phoneDigits.length >= 8) {
    orClauses.push({ customerPhone: { $regex: escapeRegex(phoneDigits) } });
  }
  if (!orClauses.length) return null;

  const filter = { $or: orClauses };
  if (isEmployee(role)) {
    filter.employeeId = { $in: [new ObjectId(userId), String(userId)] };
  }
  return filter;
}

export function mapLegacySalesTaskToHistory(doc, empMap = new Map()) {
  const startDt = parseLegacyDateTime(doc.isStartedTime) || (doc.dueDate ? new Date(doc.dueDate) : doc.createdAt ? new Date(doc.createdAt) : null);
  const endDt = parseLegacyDateTime(doc.isEndedTime);
  const historyDate = startDt || (doc.createdAt ? new Date(doc.createdAt) : new Date(0));
  const empId = doc.employeeId ? String(doc.employeeId) : '';
  const empName = empMap.get(empId) || '';
  const remarksList = Array.isArray(doc.remarkAndDate)
    ? doc.remarkAndDate.map((r) => String(r?.remark || '').trim()).filter(Boolean)
    : [];
  const discussion = remarksList.join(' | ') || String(doc.remark || '').trim();
  const duration = startDt && endDt ? formatDurationMs(endDt.getTime() - startDt.getTime()) : '';
  const completed = Boolean(doc.isTaskCompleted) || String(doc.status || '').toLowerCase().includes('completed');

  return {
    _id: `salestask-${String(doc._id)}`,
    source: 'salestasks',
    customerName: String(doc.title || doc.customerName || '').trim(),
    doctorName: String(doc.customerName || '').trim(),
    personName: String(doc.customerName || '').trim(),
    contactNumber: String(doc.customerPhone || '').trim(),
    employeeName: empName || 'Sales Executive',
    salesPersonName: empName || 'Sales Executive',
    date: doc.dueDate || doc.createdAt || null,
    historyDate: historyDate.toISOString(),
    status: completed ? 'completed' : 'in_progress',
    legacyStatus: String(doc.status || ''),
    arriveDateTime: startDt ? startDt.toISOString() : undefined,
    outDateTime: endDt ? endDt.toISOString() : undefined,
    stayDuration: duration,
    purpose: [doc.title, doc.status].filter(Boolean).join(' · ') || 'Sales Meeting',
    discussionPoint: discussion || 'No discussion notes recorded.',
    remark: discussion,
    address: String(doc.locationName || doc.customerAddress || '').replace(/\s+/g, ' ').trim(),
    createdAt: doc.createdAt || doc.dueDate || null,
  };
}

router.get('/:id/history', async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid visit.' });
  try {
    const db = await getDb();
    const visits = db.collection(collection);
    const scope = isEmployee(req.accountRole) ? { employeeId: { $in: [new ObjectId(req.accountUserId), String(req.accountUserId)] } } : {};
    const proj = { customerName: 1, doctorName: 1, personName: 1, contactNumber: 1 };

    let source = await visits.findOne({ _id: new ObjectId(req.params.id), ...scope }, { projection: proj });
    if (!source) {
      source = await db.collection(salesVisitsCollection).findOne({ _id: new ObjectId(req.params.id), ...scope }, { projection: proj });
    }
    if (!source) return res.status(404).json({ ok: false, error: 'Visit not found.' });
    if (!String(source.customerName || '').trim()) return res.status(400).json({ ok: false, error: 'Client name is unavailable.' });

    const match = clientHistoryMatch(source, req.accountRole, req.accountUserId);
    const page = Math.min(10000, Math.max(1, Math.floor(Number(req.query.page) || 1)));
    const limit = 20;

    const newRowsRaw = await visits
      .aggregate([
        { $match: match },
        { $addFields: { historyDate: { $ifNull: ['$arriveDateTime', { $ifNull: ['$departDateTime', { $ifNull: ['$date', '$createdAt'] }] }] } } },
        { $sort: { historyDate: -1, _id: -1 } },
        { $limit: 500 },
        { $lookup: { from: collection, let: { key: { $toString: '$_id' }, objectKey: '$_id' }, pipeline: [{ $match: { $expr: { $or: [{ $eq: ['$visitId', '$$key'] }, { $eq: ['$visitId', '$$objectKey'] }] } } }, { $sort: { createdAt: -1 } }, { $limit: 1 }, { $project: { personName: 1, contactNumber: 1, purpose: 1, discussionPoint: 1, checkoutDateTime: 1 } }], as: 'legacy' } },
        { $project: { customerName: 1, doctorName: 1, salesPersonName: 1, employeeName: 1, date: 1, historyDate: 1, status: 1, arriveDateTime: 1, departDateTime: 1, outDateTime: 1, createdAt: 1, personName: 1, contactNumber: 1, purpose: 1, discussionPoint: 1, nextMeetingDate: 1, remark: 1, stayDuration: 1, address: 1, city: 1, legacy: 1 } },
      ])
      .toArray();

    const newRows = newRowsRaw.map(({ legacy, ...row }) => {
      const old = legacy?.[0] || {};
      return {
        ...row,
        _id: String(row._id),
        personName: row.personName || old.personName,
        contactNumber: row.contactNumber || old.contactNumber,
        purpose: row.purpose || old.purpose,
        discussionPoint: row.discussionPoint || old.discussionPoint,
        outDateTime: row.outDateTime || old.checkoutDateTime,
      };
    });

    // Also pull matching historical meetings from `salestasks` (legacy UI data)
    let legacyRows = [];
    const hasSalesTasks = (await db.listCollections({ name: 'salestasks' }).toArray()).length > 0;
    const legacyMatch = hasSalesTasks ? buildLegacySalesTaskMatch(source, req.accountRole, req.accountUserId) : null;
    if (legacyMatch) {
      const [taskDocs, empDocs] = await Promise.all([
        db.collection('salestasks').find(legacyMatch, { projection: { products: 0 } }).sort({ dueDate: -1, _id: -1 }).limit(300).toArray(),
        db.collection(employeesCollection).find({}, { projection: { username: 1, fullName: 1, name: 1, empCode: 1 } }).toArray(),
      ]);
      const empMap = new Map(empDocs.map((e) => [String(e._id), String(e.username || e.fullName || e.name || e.empCode || '').trim()]));
      legacyRows = taskDocs.map((doc) => mapLegacySalesTaskToHistory(doc, empMap));
    }

    const combined = [...newRows, ...legacyRows].sort(
      (a, b) => new Date(b.historyDate || b.date || b.createdAt || 0).getTime() - new Date(a.historyDate || a.date || a.createdAt || 0).getTime(),
    );

    const total = combined.length;
    const rows = combined.slice((page - 1) * limit, page * limit);
    res.json({ ok: true, clientName: source.customerName, total, page, limit, rows });
  } catch {
    res.status(500).json({ ok: false, error: 'Could not load client visit history.' });
  }
});

export default router;
