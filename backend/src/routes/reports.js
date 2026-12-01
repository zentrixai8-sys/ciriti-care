import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../db.js';
import { REPORT_COLLECTIONS, REPORTS, buildReport, reportAdmin, reportOptions, visitsReport } from '../reports.js';
const router = Router();
const SUBMISSIONS_COL = 'visit_report_submissions';
const errorResponse = (res, error) => res.status([400, 403, 404, 413].includes(error.status) ? error.status : 500).json({ ok: false, error: error.status ? error.message : 'Could not generate the report. Please try again.' });
router.get('/options', async (req, res) => {
  try {
    reportOptions('travel', {}, req.accountRole, req.accountUserId);
    const admin = reportAdmin(req.accountRole), db = await getDb();
    const rows = admin ? await db.collection(REPORT_COLLECTIONS.employees).find({}, { projection: { username: 1, name: 1, empCode: 1 } }).sort({ username: 1, _id: 1 }).limit(5001).toArray() : [];
    if (rows.length > 5000) return res.status(413).json({ ok: false, error: 'Employee directory is too large. Please contact support.' });
    res.json({ ok: true, employees: rows.map(row => ({ _id: String(row._id), name: row.username || row.name || 'Employee', empCode: row.empCode || '' })), reports: Object.entries(REPORTS).filter(([key]) => admin || key !== 'performance').map(([key, value]) => ({ key, title: value.title })) });
  } catch (error) { errorResponse(res, error); }
});
router.get('/visits/submissions', async (req, res) => {
  try {
    const admin = reportAdmin(req.accountRole);
    const db = await getDb();
    const month = String(req.query.month || '').trim();
    const filter = {};
    if (month) filter.month = month;
    if (!admin) filter.employeeId = String(req.accountUserId || '');
    else if (req.query.employeeId) filter.employeeId = String(req.query.employeeId);
    const rows = await db.collection(SUBMISSIONS_COL).find(filter).sort({ submittedAt: -1 }).limit(200).toArray();
    res.json({ ok: true, rows });
  } catch (error) { errorResponse(res, error); }
});
router.post('/visits/submit', async (req, res) => {
  try {
    const body = req.body || {};
    const options = reportOptions('visits', { month: body.month, employeeId: req.accountUserId }, req.accountRole, req.accountUserId);
    const db = await getDb();
    const empId = String(req.accountUserId || options.employeeId || '');
    if (!empId) return res.status(400).json({ ok: false, error: 'Employee account is required to submit visit report.' });
    const empDoc = ObjectId.isValid(empId)
      ? await db.collection(REPORT_COLLECTIONS.employees).findOne({ _id: new ObjectId(empId) }, { projection: { username: 1, name: 1, empCode: 1 } })
      : null;
    const report = await visitsReport(db, { ...options, employeeId: empId, export: true });
    const sumMap = Object.fromEntries((report.summary || []).map(s => [s.key, s.value]));
    const now = new Date();
    const doc = {
      month: options.month,
      employeeId: empId,
      employeeName: empDoc?.username || empDoc?.name || req.accountName || 'Employee',
      empCode: empDoc?.empCode || '',
      planned: Number(sumMap.planned || 0),
      completed: Number(sumMap.completed || 0),
      pending: Number(sumMap.pending || 0),
      completionRate: Number(sumMap.completionRate || 0),
      note: String(body.note || '').trim().slice(0, 500),
      status: 'Submitted',
      submittedAt: now,
      updatedAt: now,
    };
    const row = await db.collection(SUBMISSIONS_COL).findOneAndUpdate(
      { month: options.month, employeeId: empId },
      { $set: doc, $setOnInsert: { createdAt: now } },
      { upsert: true, returnDocument: 'after' }
    );
    res.json({ ok: true, row });
  } catch (error) { errorResponse(res, error); }
});
router.patch('/visits/submissions/:id/review', async (req, res) => {
  try {
    if (!reportAdmin(req.accountRole)) return res.status(403).json({ ok: false, error: 'Only admin can mark visit reports as reviewed.' });
    const { id } = req.params;
    if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid submission id.' });
    const db = await getDb();
    const row = await db.collection(SUBMISSIONS_COL).findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { status: 'Reviewed', reviewedAt: new Date(), reviewedBy: req.accountName || 'Admin', updatedAt: new Date() } },
      { returnDocument: 'after' }
    );
    if (!row) return res.status(404).json({ ok: false, error: 'Submission not found.' });
    res.json({ ok: true, row });
  } catch (error) { errorResponse(res, error); }
});
router.get('/:kind', async (req, res) => {
  try {
    const options = reportOptions(req.params.kind, req.query, req.accountRole, req.accountUserId);
    res.set('Cache-Control', 'no-store');
    res.json(await buildReport(await getDb(), req.params.kind, options));
  } catch (error) { errorResponse(res, error); }
});
export default router;
