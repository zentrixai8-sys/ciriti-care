import { Router } from 'express';
import { getDb } from '../db.js';
import { REPORT_COLLECTIONS, REPORTS, buildReport, reportAdmin, reportOptions } from '../reports.js';
const router = Router();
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
router.get('/:kind', async (req, res) => {
  try {
    const options = reportOptions(req.params.kind, req.query, req.accountRole, req.accountUserId);
    res.set('Cache-Control', 'no-store');
    res.json(await buildReport(await getDb(), req.params.kind, options));
  } catch (error) { errorResponse(res, error); }
});
export default router;
