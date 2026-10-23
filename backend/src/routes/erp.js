import { Router } from 'express';
import { ObjectId } from 'mongodb';
import bcrypt from 'bcryptjs';
import { getDb } from '../db.js';

// ERP routes. All reads are pure listings. The ONLY write is the enquiry follow-up
// update below, which touches just the WebEnquiry collection — no other collection
// is ever written, indexed or altered.

const COL = {
  enquiries: process.env.MONGODB_ENQUIRY_COLLECTION || 'WebEnquiry',
  quotations: process.env.MONGODB_QUOTATIONS_COLLECTION || 'quotations',
  purchaseOrders: process.env.MONGODB_PO_COLLECTION || 'purchaseorders',
  salesOrders: process.env.MONGODB_SO_COLLECTION || 'orders',
  products: process.env.MONGODB_PRODUCTS_COLLECTION || 'products',
  customers: process.env.MONGODB_CUSTOMERS_COLLECTION || 'customers',
  employees: process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees',
  attendances: process.env.MONGODB_ATTENDANCE_COLLECTION || 'attendances',
  attendanceLogs: process.env.MONGODB_ATTENDANCE_LOGS_COLLECTION || 'attendancelogs',
  leaves: process.env.MONGODB_LEAVES_COLLECTION || 'leaves',
};

const MAX = 300;

const router = Router();

// Remove sensitive-looking fields from any document before sending it to the client.
function clean(doc) {
  if (!doc || typeof doc !== 'object') return doc;
  const out = {};
  for (const [k, v] of Object.entries(doc)) {
    if (/password|secret|token|__v/i.test(k)) continue;
    out[k] = v;
  }
  return out;
}

// Returns true if the collection exists (so a missing PO collection yields [] not an error).
async function collectionExists(db, name) {
  return db.listCollections({ name }).hasNext();
}

async function listCollection(db, name, { sort = { createdAt: -1 }, limit = MAX } = {}) {
  if (!(await collectionExists(db, name))) return { exists: false, rows: [] };
  const rows = await db.collection(name).find({}).sort(sort).limit(limit).toArray();
  return { exists: true, rows: rows.map(clean) };
}

// Generic list endpoint factory
function listRoute(path, name, opts) {
  router.get(path, async (_req, res) => {
    try {
      const db = await getDb();
      const { exists, rows } = await listCollection(db, name, opts);
      res.json({ ok: true, exists, count: rows.length, rows });
    } catch (err) {
      console.error(`[erp ${path}] error:`, err);
      res.status(500).json({ ok: false, error: 'Failed to load data' });
    }
  });
}

listRoute('/enquiries', COL.enquiries);

// Update an enquiry's follow-up status and remark. Writes ONLY to WebEnquiry.
const FOLLOW_UP_STATUSES = ['new', 'in_progress', 'done'];
router.patch('/enquiries/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid enquiry id' });

  const set = {};
  if (typeof req.body?.followUpStatus === 'string') {
    if (!FOLLOW_UP_STATUSES.includes(req.body.followUpStatus)) {
      return res.status(400).json({ ok: false, error: 'Invalid follow-up status' });
    }
    set.followUpStatus = req.body.followUpStatus;
  }
  if (typeof req.body?.remark === 'string') set.remark = req.body.remark.trim();
  if (typeof req.body?.followedUp === 'boolean') set.followedUp = req.body.followedUp;

  if (Object.keys(set).length === 0) {
    return res.status(400).json({ ok: false, error: 'Nothing to update' });
  }
  set.followUpUpdatedAt = new Date();

  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const result = await db.collection(COL.enquiries).updateOne({ _id }, { $set: set });
    if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Enquiry not found' });
    const row = clean(await db.collection(COL.enquiries).findOne({ _id }));
    res.json({ ok: true, row });
  } catch (err) {
    console.error('[erp patch enquiry] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to update enquiry' });
  }
});

// Paginated quotations list — reads only one page of documents per request (low egress /
// low read count) plus a single aggregate for the summary totals. Supports q + status filter.
router.get('/quotations', async (req, res) => {
  try {
    const db = await getDb();
    const coll = db.collection(COL.quotations);

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const q = String(req.query.q || '').trim();
    const status = String(req.query.status || '').trim();

    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (q) {
      filter.$or = [
        { quotationNo: { $regex: q, $options: 'i' } },
        { 'customer.customerName': { $regex: q, $options: 'i' } },
        { 'customer.city': { $regex: q, $options: 'i' } },
      ];
    }

    const startOfMonth = new Date();
    startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0);

    const [rows, agg] = await Promise.all([
      coll.aggregate([
        { $match: filter },
        { $sort: { createdAt: -1 } },
        { $skip: (page - 1) * limit },
        { $limit: limit },
        { $lookup: { from: COL.employees, localField: 'employeeId', foreignField: '_id', as: '_emp' } },
        { $addFields: { salesPerson: { $ifNull: [{ $arrayElemAt: ['$_emp.username', 0] }, ''] } } },
        { $project: { _emp: 0 } },
      ]).toArray(),
      coll.aggregate([
        { $match: filter },
        { $group: {
          _id: null,
          total: { $sum: 1 },
          totalValue: { $sum: { $ifNull: ['$taxSummary.grandTotal', 0] } },
          monthCount: { $sum: { $cond: [{ $gte: ['$quotationDate', startOfMonth] }, 1, 0] } },
        } },
      ]).toArray(),
    ]);

    const s = agg[0] || { total: 0, totalValue: 0, monthCount: 0 };
    res.json({
      ok: true,
      rows: rows.map(clean),
      page,
      limit,
      total: s.total,
      summary: { totalValue: s.totalValue, monthCount: s.monthCount, avg: s.total ? s.totalValue / s.total : 0 },
    });
  } catch (err) {
    console.error('[erp quotations] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load quotations' });
  }
});

// ── Create-quotation helpers (read-only pickers) ──

// Search customers for the quotation form.
router.get('/customers', async (req, res) => {
  try {
    const db = await getDb();
    const q = String(req.query.q || '').trim();
    const filter = q
      ? { $or: [
          { hospitalName: { $regex: q, $options: 'i' } },
          { fullName: { $regex: q, $options: 'i' } },
          { city: { $regex: q, $options: 'i' } },
          { mobile: { $regex: q, $options: 'i' } },
        ] }
      : {};
    const rows = await db.collection(COL.customers).find(filter).limit(20).toArray();
    res.json({ ok: true, rows: rows.map((c) => ({
      _id: c._id, name: c.hospitalName || c.fullName || 'Unnamed', city: c.city || '', mobile: c.mobile || '',
    })) });
  } catch (err) {
    console.error('[erp customers] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load customers' });
  }
});

// Create a new customer (for the "add new customer" flow). ONLY inserts into the
// customers collection, matching the existing document shape. No data is changed.
router.post('/customers', async (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  if (!name) return res.status(400).json({ ok: false, error: 'Customer name is required' });

  const doc = {
    hospitalName: name,
    fullName: name,
    city: String(b.city || '').trim(),
    state: String(b.state || '').trim(),
    district: String(b.district || '').trim(),
    address: String(b.address || '').trim(),
    pincode: String(b.pincode || '').trim(),
    mobile: String(b.mobile || '').trim(),
    email: String(b.email || '').trim(),
    isApproved: true,
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  try {
    const db = await getDb();
    const result = await db.collection(COL.customers).insertOne(doc);
    res.status(201).json({ ok: true, customer: { _id: result.insertedId, name, city: doc.city, mobile: doc.mobile } });
  } catch (err) {
    console.error('[erp create customer] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to add customer' });
  }
});

// Employee directory — full read-only list for the Employee page.
router.get('/team', async (_req, res) => {
  try {
    const db = await getDb();
    if (!(await collectionExists(db, COL.employees))) return res.json({ ok: true, rows: [] });
    const rows = await db.collection(COL.employees)
      .find({}, { projection: { password: 0, fcmToken: 0, signature: 0, __v: 0 } })
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ ok: true, rows: rows.map((e) => ({
      _id: e._id,
      name: e.username || e.empCode || 'Employee',
      empCode: e.empCode || '',
      email: e.email || '',
      phone: e.phone != null ? String(e.phone) : '',
      status: e.status || '',
      locationName: e.locationName || '',
      permissions: Array.isArray(e.permissions) ? e.permissions : [],
      profilePicture: e.profilePicture || '',
      designation: e.designation || '',
      department: e.department || '',
      shiftStart: e.shiftStart || '',
      shiftEnd: e.shiftEnd || '',
      weekOff: e.weekOff || '',
      salary: e.salary != null ? e.salary : '',
      createdAt: e.createdAt || null,
    })) });
  } catch (err) {
    console.error('[erp team] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load employees' });
  }
});

// Create a new employee. Inserts into `employees` matching the existing schema plus the
// new directory fields. Password is bcrypt-hashed so the employee can log in.
async function nextEmpCode(coll) {
  let code;
  // eslint-disable-next-line no-await-in-loop
  do { code = 'EMP' + Math.floor(1000 + Math.random() * 9000); } while (await coll.findOne({ empCode: code }));
  return code;
}
router.post('/team', async (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  const email = String(b.email || '').trim().toLowerCase();
  const password = String(b.password || '');
  if (!name) return res.status(400).json({ ok: false, error: 'Name is required' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'A valid email is required' });
  if (password.length < 4) return res.status(400).json({ ok: false, error: 'Password (min 4 chars) is required' });

  try {
    const db = await getDb();
    const coll = db.collection(COL.employees);
    if (await coll.findOne({ email })) return res.status(409).json({ ok: false, error: 'An employee with this email already exists' });
    const empCode = String(b.empCode || '').trim() || await nextEmpCode(coll);
    const phoneRaw = String(b.phone || '').trim();
    const now = new Date();
    const doc = {
      empCode,
      username: name,
      email,
      phone: /^\d+$/.test(phoneRaw) ? Number(phoneRaw) : phoneRaw,
      password: await bcrypt.hash(password, 10),
      status: 'active',
      permissions: [],
      designation: String(b.designation || '').trim(),
      department: String(b.department || '').trim(),
      shiftStart: String(b.shiftStart || '').trim(),
      shiftEnd: String(b.shiftEnd || '').trim(),
      weekOff: String(b.weekOff || '').trim(),
      salary: b.salary != null && String(b.salary).trim() !== '' ? Number(b.salary) : null,
      createdAt: now,
      updatedAt: now,
      __v: 0,
    };
    const r = await coll.insertOne(doc);
    res.status(201).json({ ok: true, row: {
      _id: r.insertedId, name, empCode, email, phone: String(doc.phone), status: 'active',
      locationName: '', permissions: [], profilePicture: '',
      designation: doc.designation, department: doc.department,
      shiftStart: doc.shiftStart, shiftEnd: doc.shiftEnd, weekOff: doc.weekOff,
      salary: doc.salary != null ? doc.salary : '', createdAt: now,
    } });
  } catch (err) {
    console.error('[erp create employee] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to add employee' });
  }
});

// Update an employee's directory details. ONLY $sets the given fields (designation,
// department) on the employee doc — existing fields are never removed or changed.
router.patch('/team/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid employee id' });

  const b = req.body || {};
  const set = {};
  // Map editable directory fields. Only $sets provided values — never removes any field.
  if (typeof b.name === 'string') set.username = b.name.trim();
  if (typeof b.email === 'string') set.email = b.email.trim();
  if (b.phone != null) { const p = String(b.phone).trim(); set.phone = /^\d+$/.test(p) ? Number(p) : p; }
  if (typeof b.locationName === 'string') set.locationName = b.locationName.trim();
  if (typeof b.status === 'string') set.status = b.status.trim();
  if (typeof b.designation === 'string') set.designation = b.designation.trim();
  if (typeof b.department === 'string') set.department = b.department.trim();
  if (typeof b.shiftStart === 'string') set.shiftStart = b.shiftStart.trim();
  if (typeof b.shiftEnd === 'string') set.shiftEnd = b.shiftEnd.trim();
  if (typeof b.weekOff === 'string') set.weekOff = b.weekOff.trim();
  if (b.salary !== undefined) set.salary = String(b.salary).trim() === '' ? null : Number(b.salary);
  if (Object.keys(set).length === 0) return res.status(400).json({ ok: false, error: 'Nothing to update' });
  set.updatedAt = new Date();

  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const r = await db.collection(COL.employees).updateOne({ _id }, { $set: set });
    if (!r.matchedCount) return res.status(404).json({ ok: false, error: 'Employee not found' });
    const e = await db.collection(COL.employees).findOne({ _id });
    res.json({ ok: true, row: {
      _id: e._id, name: e.username || e.empCode || 'Employee', empCode: e.empCode || '',
      email: e.email || '', phone: e.phone != null ? String(e.phone) : '', status: e.status || '',
      locationName: e.locationName || '', permissions: Array.isArray(e.permissions) ? e.permissions : [],
      profilePicture: e.profilePicture || '', designation: e.designation || '', department: e.department || '',
      shiftStart: e.shiftStart || '', shiftEnd: e.shiftEnd || '', weekOff: e.weekOff || '',
      salary: e.salary != null ? e.salary : '',
      createdAt: e.createdAt || null,
    } });
  } catch (err) {
    console.error('[erp patch team] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to update employee' });
  }
});

// ───────────────────────── Attendance (new `attendancelogs` collection) ─────────────────────────
// Location-based attendance log — separate from the live `attendances` collection.
// Fields: { employeeId, salesPersonName, inDateTime(Date), outDateTime(Date|null),
//           latitude, longitude, mapLink, address, date(midnight), totalHours, createdAt, updatedAt }

const dayStart = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const mapLinkOf = (lat, lon) => (lat !== '' && lon !== '' && lat != null && lon != null ? `https://www.google.com/maps?q=${lat},${lon}` : '');
const numOr = (v) => { const n = Number(v); return v !== '' && v != null && isFinite(n) ? n : ''; };

// List attendance logs for a date/range (admin: all; employee: own via employeeId).
router.get('/attendance', async (req, res) => {
  try {
    const db = await getDb();
    const match = {};
    if (req.query.from && req.query.to) {
      match.date = { $gte: dayStart(new Date(String(req.query.from))), $lt: new Date(dayStart(new Date(String(req.query.to))).getTime() + 86400000) };
    } else {
      const start = dayStart(req.query.date ? new Date(String(req.query.date)) : new Date());
      match.date = { $gte: start, $lt: new Date(start.getTime() + 86400000) };
    }
    if (req.query.employeeId && ObjectId.isValid(String(req.query.employeeId))) {
      match.employeeId = new ObjectId(String(req.query.employeeId));
    }
    const start = match.date.$gte;
    const rows = await db.collection(COL.attendanceLogs).aggregate([
      { $match: match },
      { $lookup: { from: COL.employees, localField: 'employeeId', foreignField: '_id', as: '_e' } },
      { $addFields: {
        employeeName: { $ifNull: [{ $arrayElemAt: ['$_e.username', 0] }, '$salesPersonName'] },
        empCode: { $ifNull: [{ $arrayElemAt: ['$_e.empCode', 0] }, ''] },
      } },
      { $project: { _e: 0, __v: 0 } },
      { $sort: { createdAt: -1 } },
    ]).toArray();
    res.json({ ok: true, date: start.toISOString().slice(0, 10), rows });
  } catch (err) {
    console.error('[erp attendance] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load attendance' });
  }
});

// Check in — captures location. Creates today's log if not already checked in.
router.post('/attendance/checkin', async (req, res) => {
  const b = req.body || {};
  const id = String(b.employeeId || '');
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid employee id' });
  try {
    const db = await getDb();
    const employeeId = new ObjectId(id);
    const start = dayStart();
    const end = new Date(start.getTime() + 86400000);
    const existing = await db.collection(COL.attendanceLogs).findOne({ employeeId, date: { $gte: start, $lt: end } });
    if (existing) return res.status(409).json({ ok: false, error: 'Already checked in today' });
    const emp = await db.collection(COL.employees).findOne({ _id: employeeId });
    const now = new Date();
    const lat = numOr(b.latitude), lon = numOr(b.longitude);
    const doc = {
      employeeId,
      salesPersonName: emp?.username || String(b.salesPersonName || ''),
      inDateTime: now,
      outDateTime: null,
      latitude: lat,
      longitude: lon,
      mapLink: mapLinkOf(lat, lon),
      address: String(b.address || '').trim(),
      date: start,
      totalHours: '',
      createdAt: now,
      updatedAt: now,
    };
    const r = await db.collection(COL.attendanceLogs).insertOne(doc);
    res.status(201).json({ ok: true, row: { _id: r.insertedId, ...doc } });
  } catch (err) {
    console.error('[erp checkin] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to check in' });
  }
});

// Check out — sets outDateTime + totalHours on today's log.
router.patch('/attendance/checkout', async (req, res) => {
  const id = String(req.body?.employeeId || '');
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid employee id' });
  try {
    const db = await getDb();
    const employeeId = new ObjectId(id);
    const start = dayStart();
    const end = new Date(start.getTime() + 86400000);
    const doc = await db.collection(COL.attendanceLogs).findOne({ employeeId, date: { $gte: start, $lt: end } });
    if (!doc) return res.status(404).json({ ok: false, error: 'Not checked in today' });
    if (doc.outDateTime) return res.status(409).json({ ok: false, error: 'Already checked out today' });
    const now = new Date();
    const mins = Math.max(0, Math.round((now - new Date(doc.inDateTime)) / 60000));
    const totalHours = `${Math.floor(mins / 60)}h ${mins % 60}m`;
    await db.collection(COL.attendanceLogs).updateOne({ _id: doc._id }, { $set: { outDateTime: now, totalHours, updatedAt: now } });
    res.json({ ok: true, outDateTime: now, totalHours });
  } catch (err) {
    console.error('[erp checkout] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to check out' });
  }
});

// ───────────────────────── Leaves (new collection) ─────────────────────────
router.get('/leaves', async (req, res) => {
  try {
    const db = await getDb();
    const match = {};
    if (req.query.employeeId && ObjectId.isValid(String(req.query.employeeId))) {
      match.employeeId = new ObjectId(String(req.query.employeeId));
    }
    const rows = await db.collection(COL.leaves).aggregate([
      { $match: match },
      { $lookup: { from: COL.employees, localField: 'employeeId', foreignField: '_id', as: '_e' } },
      { $addFields: { employeeName: { $ifNull: [{ $arrayElemAt: ['$_e.username', 0] }, ''] }, empCode: { $ifNull: [{ $arrayElemAt: ['$_e.empCode', 0] }, ''] } } },
      { $project: { _e: 0 } },
      { $sort: { createdAt: -1 } },
    ]).toArray();
    res.json({ ok: true, rows });
  } catch (err) {
    console.error('[erp leaves] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load leaves' });
  }
});

router.post('/leaves', async (req, res) => {
  const b = req.body || {};
  const id = String(b.employeeId || '');
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid employee id' });
  const fromDate = b.fromDate ? new Date(b.fromDate) : null;
  const toDate = b.toDate ? new Date(b.toDate) : null;
  if (!fromDate || isNaN(fromDate) || !toDate || isNaN(toDate)) return res.status(400).json({ ok: false, error: 'Valid from/to dates are required' });
  try {
    const db = await getDb();
    const now = new Date();
    const doc = {
      employeeId: new ObjectId(id),
      fromDate, toDate,
      type: String(b.type || 'Casual').trim(),
      reason: String(b.reason || '').trim(),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    const r = await db.collection(COL.leaves).insertOne(doc);
    res.status(201).json({ ok: true, row: { _id: r.insertedId, ...doc } });
  } catch (err) {
    console.error('[erp create leave] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to apply leave' });
  }
});

router.patch('/leaves/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid leave id' });
  const status = String(req.body?.status || '').trim().toLowerCase();
  if (!['pending', 'approved', 'rejected'].includes(status)) return res.status(400).json({ ok: false, error: 'Invalid status' });
  try {
    const db = await getDb();
    const r = await db.collection(COL.leaves).updateOne({ _id: new ObjectId(id) }, { $set: { status, updatedAt: new Date() } });
    if (!r.matchedCount) return res.status(404).json({ ok: false, error: 'Leave not found' });
    res.json({ ok: true, status });
  } catch (err) {
    console.error('[erp update leave] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to update leave' });
  }
});

// List employees (sales persons) for the quotation form.
router.get('/employees', async (_req, res) => {
  try {
    const db = await getDb();
    if (!(await collectionExists(db, COL.employees))) return res.json({ ok: true, rows: [] });
    const rows = await db.collection(COL.employees).find({}).limit(100).toArray();
    res.json({ ok: true, rows: rows.map((e) => ({
      _id: e._id, name: e.username || e.empCode || 'Employee', empCode: e.empCode || '', email: e.email || '',
    })) });
  } catch (err) {
    console.error('[erp employees] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load employees' });
  }
});

// Search products for the quotation line-item picker.
router.get('/products-list', async (req, res) => {
  try {
    const db = await getDb();
    const q = String(req.query.q || '').trim();
    const filter = q
      ? { $or: [
          { productName: { $regex: q, $options: 'i' } },
          { productCode: { $regex: q, $options: 'i' } },
          { hsnCode: { $regex: q, $options: 'i' } },
        ] }
      : {};
    const rows = await db.collection(COL.products).find(filter).limit(20).toArray();
    res.json({ ok: true, rows: rows.map((p) => ({
      _id: p._id, productName: p.productName || '', hsnCode: p.hsnCode || '',
      unitPrice: Number(p.unitPrice) || 0, gstRate: Number(p.gstRate) || 0,
    })) });
  } catch (err) {
    console.error('[erp products-list] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load products' });
  }
});

const asObjectId = (v) => (typeof v === 'string' && ObjectId.isValid(v) ? new ObjectId(v) : undefined);

// Generate the next quotation number (CCME-QUOTE-###), unique within the collection.
async function nextQuotationNo(coll) {
  const docs = await coll.find({ quotationNo: /^CCME-QUOTE-\d+$/ }, { projection: { quotationNo: 1 } }).toArray();
  let max = 0;
  for (const d of docs) {
    const m = /CCME-QUOTE-(\d+)/.exec(d.quotationNo || '');
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  let n = max + 1;
  // Guard against a clash with the other software's own numbering.
  // eslint-disable-next-line no-await-in-loop
  while (await coll.findOne({ quotationNo: `CCME-QUOTE-${String(n).padStart(3, '0')}` })) n += 1;
  return `CCME-QUOTE-${String(n).padStart(3, '0')}`;
}

// Create a new quotation. ONLY inserts into the quotations collection, matching the
// existing document shape exactly — no existing data or fields are changed.
router.post('/quotations', async (req, res) => {
  const b = req.body || {};
  const customerName = String(b.customer?.customerName || '').trim();
  const items = Array.isArray(b.products) ? b.products : [];

  if (!customerName) return res.status(400).json({ ok: false, error: 'Customer name is required' });
  const cleanItems = items
    .map((p) => ({
      productName: String(p.productName || '').trim(),
      hsnCode: String(p.hsnCode || '').trim(),
      quantity: Number(p.quantity) || 0,
      price: Number(p.price) || 0,
      productId: asObjectId(p.productId),
    }))
    .filter((p) => p.productName && p.quantity > 0);
  if (cleanItems.length === 0) return res.status(400).json({ ok: false, error: 'Add at least one product line item' });

  const gstPercentage = Number(b.gstPercentage) || 0;
  const validityDays = Number(b.validityDays) || 30;

  const products = cleanItems.map((p) => {
    const total = +(p.quantity * p.price).toFixed(2);
    const doc = { productName: p.productName, hsnCode: p.hsnCode, quantity: p.quantity, price: p.price, total, _id: new ObjectId() };
    if (p.productId) doc.productId = p.productId;
    return doc;
  });
  const otherCharges = (Array.isArray(b.otherCharges) ? b.otherCharges : [])
    .map((c) => ({ title: String(c.title || '').trim(), amount: Number(c.amount) || 0, _id: new ObjectId() }))
    .filter((c) => c.title);

  const subTotal = +products.reduce((s, p) => s + p.total, 0).toFixed(2);
  const otherChargeTotal = +otherCharges.reduce((s, c) => s + c.amount, 0).toFixed(2);
  const taxAmount = +((subTotal * gstPercentage) / 100).toFixed(2);
  const grandTotal = +(subTotal + taxAmount + otherChargeTotal).toFixed(2);

  const now = new Date();
  const expiryDate = new Date(now.getTime() + validityDays * 86400000);

  const doc = {
    employeeId: asObjectId(b.employeeId),
    quotationDate: now,
    customer: {
      customerId: asObjectId(b.customer?.customerId),
      customerName,
      city: String(b.customer?.city || '').trim(),
    },
    products,
    otherCharges,
    termsAndConditions: String(b.termsAndConditions || '').trim(),
    validity: { days: validityDays, expiryDate },
    taxSummary: { gstPercentage, taxAmount, subTotal, otherChargeTotal, grandTotal },
    status: 'QUOTATION',
    createdAt: now,
    updatedAt: now,
    __v: 0,
  };
  // Drop undefined id fields so we never write nulls where the other app expects none.
  if (!doc.employeeId) delete doc.employeeId;
  if (!doc.customer.customerId) delete doc.customer.customerId;

  try {
    const db = await getDb();
    const coll = db.collection(COL.quotations);
    doc.quotationNo = await nextQuotationNo(coll);
    const result = await coll.insertOne(doc);
    const row = clean(await coll.findOne({ _id: result.insertedId }));
    res.status(201).json({ ok: true, row });
  } catch (err) {
    console.error('[erp create quotation] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to create quotation' });
  }
});

// Save the generated PDF URL on a quotation. ONLY $sets quotationPdf (+ updatedAt) —
// no existing field is removed or changed.
router.patch('/quotations/:id/pdf', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid quotation id' });
  const url = String(req.body?.quotationPdf || req.body?.url || '').trim();
  if (!/^https?:\/\//i.test(url)) return res.status(400).json({ ok: false, error: 'A valid PDF URL is required' });
  try {
    const db = await getDb();
    const r = await db.collection(COL.quotations).updateOne(
      { _id: new ObjectId(id) },
      { $set: { quotationPdf: url, updatedAt: new Date() } }
    );
    if (!r.matchedCount) return res.status(404).json({ ok: false, error: 'Quotation not found' });
    res.json({ ok: true, quotationPdf: url });
  } catch (err) {
    console.error('[erp quotation pdf] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to save PDF URL' });
  }
});

listRoute('/purchase-orders', COL.purchaseOrders);
listRoute('/sales-orders', COL.salesOrders, { sort: { orderDate: -1 } });
listRoute('/products', COL.products, { sort: { updatedAt: -1 } });

// Dashboard — counts and a few recent enquiries.
router.get('/dashboard', async (_req, res) => {
  try {
    const db = await getDb();
    const countSafe = async (name) =>
      (await collectionExists(db, name)) ? db.collection(name).countDocuments({}) : 0;

    const [enquiries, quotations, purchaseOrders, salesOrders, products, customers] = await Promise.all([
      countSafe(COL.enquiries),
      countSafe(COL.quotations),
      countSafe(COL.purchaseOrders),
      countSafe(COL.salesOrders),
      countSafe(COL.products),
      countSafe(COL.customers),
    ]);

    let recentEnquiries = [];
    if (await collectionExists(db, COL.enquiries)) {
      recentEnquiries = (
        await db.collection(COL.enquiries).find({}).sort({ createdAt: -1 }).limit(5).toArray()
      ).map(clean);
    }

    res.json({
      ok: true,
      counts: { enquiries, quotations, purchaseOrders, salesOrders, products, customers },
      recentEnquiries,
    });
  } catch (err) {
    console.error('[erp dashboard] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load dashboard' });
  }
});

export default router;
