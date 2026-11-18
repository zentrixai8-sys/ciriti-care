import { Router } from 'express';
import { getDb } from '../db.js';
import { EMPTY_GPS_SUMMARY, visitGpsPipeline, visitGpsQuery, visitGpsScope } from '../visitGps.js';

const router = Router();
const visits = process.env.MONGODB_VISITS_COLLECTION || 'visits';
const employees = process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees';
let visitGpsIndex;
router.get('/', async (req, res) => {
  let options;
  try { options = visitGpsQuery(req.query); } catch (error) { return res.status(400).json({ ok: false, error: error.message }); }
  try {
    const db = await getDb();
    if (!(await db.listCollections({ name: visits }, { nameOnly: true }).hasNext())) return res.json({ ok: true, rows: [], mobiles: [], total: 0, page: options.page, limit: options.limit, summary: { ...EMPTY_GPS_SUMMARY }, employeeDistances: [] });
    if (!visitGpsIndex) visitGpsIndex = db.collection(visits).createIndex({ visitId: 1 }, { sparse: true }).catch(error => { visitGpsIndex = undefined; throw error; });
    await visitGpsIndex;
    const [result] = await db.collection(visits).aggregate(visitGpsPipeline(options, { visits, employees }, visitGpsScope(req.accountRole, req.accountUserId)), { allowDiskUse: true, maxTimeMS: 20000 }).toArray();
    res.json({ ok: true, rows: (result?.rows || []).map(row => ({ ...row, mapLink: `https://www.google.com/maps?q=${row.latitude},${row.longitude}` })),
      mobiles: (result?.mobiles || []).map(row => row._id), total: result?.total?.[0]?.count || 0,
      page: options.page, limit: options.limit, summary: result?.summary?.[0] || { ...EMPTY_GPS_SUMMARY }, employeeDistances: result?.employeeDistances || [],
    });
  } catch { res.status(500).json({ ok: false, error: 'Failed to load visit GPS. Please try again.' }); }
});
export default router;
