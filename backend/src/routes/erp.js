import { workflowAccess, saveWorkflowChange } from '../orderWorkflowPersistence.js';
import { validateQuotationSignature, quotationSignatureSnapshot, canSignQuotation, resolveQuotationSalesperson } from '../quotationSignature.js';
import { findQuotationProducts } from '../quotationProducts.js';
import masterRoutes from './master.js';
import { MASTER_COLLECTION } from '../productMaster.js';
import { quotationMasterSnapshots } from '../quotationMaster.js';
import trainingVideosRoutes from './trainingVideos.js';
import storeManagementRoutes from './storeManagement.js';
import pmsRoutes from './pms.js';
import reportsRoutes from './reports.js';
import { applyLeaveStatus, recoverLeaveStatusPush } from '../leaveStatusPush.js';
import { callRouter, callBreakdown } from './calls.js';
import { meetingDate, nextMeetingPlan } from '../nextMeeting.js';
import clientVisitHistoryRoutes from './clientVisitHistory.js';
import expenseRoutes from './expenses.js';
import {
  buildEmployeeOrder,
  applyApproval,
  applyDelivery,
  applyInstallationDetails,
  applyInstallationFinalize,
  computeOrderWorkflow,
  targetActualPipeline,
} from '../salesOrders.js';
import { isEmployee, leaveChanges, resolveLeaveChange, leaveDecisionNotice } from '../leaveChanges.js';
import userManagementRoutes from './userManagement.js';
import careerJobsRoutes from './careerJobs.js';
import customerEquipmentRoutes from './customerEquipment.js';
import {
  KNOWN_UPLOAD_FOLDERS,
  createUploadHandler,
  isCloudinaryAssetUrl,
  listCloudinaryFiles,
  listFolderFiles,
  publicBaseUrl,
  rawUploadParser,
  saveUploadedBuffer,
} from '../fileStorage.js';
import amcManagementRoutes from './amcManagement.js';
import orthopaedicImplantRoutes from './orthopaedicImplant.js';
import contractCollectionRoutes from './contractCollection.js';
import visitGpsRoutes from './visitGps.js';
import { normalizeDepartmentDashboard, resolveDepartmentConfig } from '../departmentDashboard.js';
import { Router } from 'express';
import { departmentAccess } from '../access.js';
import { ObjectId } from 'mongodb';
import bcrypt from 'bcryptjs';
import { getDb } from '../db.js';
import { pushConfigured, pushSession } from '../push.js';
import { sendVisitPush, sendLeavePush, sendTaskPush, drainPushQueue, queuePushEvent } from '../pushQueue.js';

// ERP routes. All reads are pure listings. The ONLY write is the enquiry follow-up
// update below, which touches just the WebEnquiry collection — no other collection
// is ever written, indexed or altered.

const COL = {
  enquiries: process.env.MONGODB_ENQUIRY_COLLECTION || 'WebEnquiry',
  quotations: process.env.MONGODB_QUOTATIONS_COLLECTION || 'quotations',
  purchaseOrders: process.env.MONGODB_PO_COLLECTION || 'purchaseorders',
  salesOrders: process.env.MONGODB_SO_COLLECTION || 'orders',
  products: process.env.MONGODB_PRODUCTS_COLLECTION || 'products',
  catalogProducts: process.env.MONGODB_CATALOG_COLLECTION || 'catalog_products',
  productParts: process.env.MONGODB_PRODUCT_PARTS_COLLECTION || 'productparts',
  customers: process.env.MONGODB_CUSTOMERS_COLLECTION || 'customers',
  employees: process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees',
  attendances: process.env.MONGODB_ATTENDANCE_COLLECTION || 'attendances',
  attendanceLogs: process.env.MONGODB_ATTENDANCE_LOGS_COLLECTION || 'attendancelogs',
  leaves: process.env.MONGODB_LEAVES_COLLECTION || 'leaves',
  expenses: process.env.MONGODB_EXPENSES_COLLECTION || 'employeeexpenses',
  // Brand-new collection for the sales field-visit / follow-up tracker. Nothing else
  // in the database is touched — this collection is created on first insert only.
  salesVisits: process.env.MONGODB_SALES_VISITS_COLLECTION || 'salesvisits',
  // Brand-new collection for Real-Time GPS logs & Excel upload. Created on first insert only.
  gpsLogs: process.env.MONGODB_GPS_LOGS_COLLECTION || 'gpslogs',
  // Dedicated collection for morning/evening follow-up plans (separate from GPS-tracked salesvisits).
  followUps: process.env.MONGODB_FOLLOW_UPS_COLLECTION || 'followups',
  // Dedicated collection for completed visit records with person details.
  visits: process.env.MONGODB_VISITS_COLLECTION || 'visits',
  // Broadcast notices for real-time notifications to sales reps.
  broadcasts: process.env.MONGODB_BROADCASTS_COLLECTION || 'broadcasts',
  // Dedicated collection for tax invoices / bills. Created on first insert only.
  billings: process.env.MONGODB_BILLINGS_COLLECTION || 'billings',
  // Seller details printed on every tax invoice (single document).
  companySettings: process.env.MONGODB_COMPANY_SETTINGS_COLLECTION || 'companysettings',
  // Admin-set sales targets (new-client / amount, per daily/weekly/monthly/yearly).
  // Created on first insert only; actuals are computed live from the orders collection.
  targets: process.env.MONGODB_TARGETS_COLLECTION || 'targets',
  // Generated salary slips / payroll records. Created on first insert only.
  payslips: process.env.MONGODB_PAYSLIPS_COLLECTION || 'payslips',
  // Global app settings (e.g. auto out-punch). Single doc per key.
  appSettings: process.env.MONGODB_APP_SETTINGS_COLLECTION || 'appsettings',
  // In-app notification feed (attendance, tasks, edit/delete approvals…).
  notifications: process.env.MONGODB_NOTIFICATIONS_COLLECTION || 'notifications',
  // One-time tasks assigned by admin to employees (e.g. "meet Dr. X").
  tasks: process.env.MONGODB_TASKS_COLLECTION || 'onetimetasks',
  // Reusable Terms & Conditions templates (Terms & Conditions, Shipping, Warranty, etc.).
  terms: process.env.MONGODB_TERMS_COLLECTION || 'terms',
  // Legacy / field delivery tasks collection.
  deliveries: process.env.MONGODB_DELIVERIES_COLLECTION || 'deliveries',
};

const MAX = 300;

const router = Router();
router.use(departmentAccess);

router.use('/training-videos', trainingVideosRoutes);
router.use('/store-management', storeManagementRoutes);
router.use('/reports', reportsRoutes);
router.use('/user-management', userManagementRoutes);
router.use('/career-jobs', careerJobsRoutes);
router.use('/customer-equipment', customerEquipmentRoutes);
router.use('/master', masterRoutes);
router.use('/amc-management', amcManagementRoutes);
router.use('/orthopaedic-implants', orthopaedicImplantRoutes);
router.use('/contract-collection', contractCollectionRoutes);
router.use('/expenses', expenseRoutes);
router.use('/service-calls', callRouter('service'));
router.use('/workshop-calls', callRouter('workshop'));
router.use('/pms', pmsRoutes);
router.use('/visits/gps', visitGpsRoutes);
router.use('/visits', clientVisitHistoryRoutes);

// Small polling payloads: never send complete records or tracking histories.
async function liveMeetingRows(db) {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + 1);
  return db.collection(COL.visits).find({ status: { $in: ['started', 'arrived'] }, date: { $gte: start, $lt: end } }, {
    projection: { employeeName: 1, salesPersonName: 1, customerName: 1, arriveAddress: 1, departAddress: 1, address: 1, city: 1, departDateTime: 1, status: 1, arriveLatitude: 1, arriveLongitude: 1, arriveMapLink: 1, departLatitude: 1, departLongitude: 1, departMapLink: 1 },
  }).sort({ departDateTime: -1 }).limit(50).toArray();
}

router.get('/live-meetings', async (_req, res) => {
  try { res.json({ ok: true, rows: await liveMeetingRows(await getDb()) }); }
  catch { res.status(500).json({ ok: false, error: 'Could not load live meetings' }); }
});

router.get('/notification-summary', async (req, res) => {
  const employeeId = isEmployee(req.accountRole) ? req.accountUserId : req.query.employeeId;
  if (employeeId && !ObjectId.isValid(String(employeeId))) return res.status(400).json({ ok: false, error: 'Invalid employee id' });
  try {
    const db = await getDb();
    // Respect the admin's notification on/off settings.
    const notif = (await db.collection(COL.appSettings).findOne({ key: 'notifications' }))?.notifications || {};
    const on = (k) => notif[k] !== false;
    const leaveMatch = employeeId ? { employeeId: new ObjectId(String(employeeId)), status: { $in: ['approved', 'rejected'] } } : { status: 'pending' };
    leaveMatch.deletedAt = { $exists: false };
    const [leaves, visits, enquiries, tasks, leaveDecisions, expenses, serviceResults, serviceRequests, notices] = await Promise.all([
      on('leave') ? db.collection(COL.leaves).aggregate([
        { $match: leaveMatch }, { $sort: { createdAt: -1 } }, { $limit: 30 },
        { $lookup: { from: COL.employees, localField: 'employeeId', foreignField: '_id', pipeline: [{ $project: { username: 1 } }], as: '_employee' } },
        { $project: { type: 1, status: 1, fromDate: 1, toDate: 1, halfDay: 1, session: 1, createdAt: 1, updatedAt: 1, employeeName: { $ifNull: [{ $arrayElemAt: ['$_employee.username', 0] }, 'Employee'] } } },
      ]).toArray() : [],
      (employeeId || !on('visit')) ? [] : liveMeetingRows(db),
      (employeeId || !on('enquiry')) ? [] : db.collection(COL.enquiries).find({ followUpStatus: { $in: ['new', null, ''] } }, { projection: { name: 1, product: 1, phone: 1, createdAt: 1 } }).sort({ createdAt: -1 }).limit(30).toArray(),
      (employeeId && on('oneTimeTask')) ? db.collection(COL.tasks).find({ assignedToId: new ObjectId(String(employeeId)), status: 'pending' }, { projection: { doctorName: 1, hospital: 1, purpose: 1, createdAt: 1 } }).sort({ createdAt: -1 }).limit(30).toArray() : [],
      employeeId ? db.collection(COL.notifications).find({ recipientId: String(employeeId), entity: 'leave-result' }, { projection: { title: 1, body: 1, decision: 1, action: 1, createdAt: 1 } }).sort({ createdAt: -1 }).limit(30).toArray() : [],
      db.collection(COL.expenses).find(employeeId ? { employeeId: { $in: [new ObjectId(String(employeeId)), String(employeeId)] }, grandTotal: { $gt: 0 }, status: { $in: ['Approved', 'Rejected', 'Paid'] } } : { grandTotal: { $gt: 0 }, status: 'Pending' }, { projection: { employeeId: 1, grandTotal: 1, date: 1, status: 1, updatedAt: 1, createdAt: 1, reviewNote: 1 } }).sort({ updatedAt: -1 }).limit(20).toArray(),
      employeeId ? db.collection(COL.notifications).find({ recipientId: String(employeeId), entity: 'service-result' }, { projection: { title: 1, body: 1, page: 1, createdAt: 1 } }).sort({ createdAt: -1 }).limit(30).toArray() : [],
      employeeId ? [] : db.collection(process.env.MONGODB_SERVICE_CALLS_COLLECTION || 'servicecalls').find({ assignmentStatus: 'requested' }, { projection: { customerName: 1, equipmentName: 1, requestedAssigneeName: 1, requestedAt: 1, createdAt: 1 } }).sort({ requestedAt: -1 }).limit(30).toArray(),
      !employeeId ? db.collection(COL.notifications).find({ recipientId: { $exists: false }, status: { $in: ['pending', 'unread'] }, category: { $nin: Object.keys(notif).filter(key => !on(key)) } }, { projection: { title: 1, body: 1, createdAt: 1 } }).sort({ createdAt: -1 }).limit(30).toArray() : [],
    ]);
    const state = await db.collection('notificationstates').findOne({ _id: req.accountUserId });
    res.json({ ok: true, leaves, visits, enquiries, tasks, leaveDecisions, expenses, serviceResults, serviceRequests, notices, dismissedIds: state?.dismissedIds || [] });
  } catch { res.status(500).json({ ok: false, error: 'Could not load notifications' }); }
});

router.post('/notification-summary/dismiss', async (req, res) => {
  const ids = req.body?.ids;
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 100 || ids.some((id) => typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,180}$/.test(id))) return res.status(400).json({ ok: false, error: 'Select valid notifications' });
  try {
    const db = await getDb();
    await db.collection('notificationstates').updateOne({ _id: req.accountUserId }, { $addToSet: { dismissedIds: { $each: [...new Set(ids)] } }, $set: { updatedAt: new Date() } }, { upsert: true });
    res.json({ ok: true });
  } catch { res.status(500).json({ ok: false, error: 'Could not delete notifications. Please try again.' }); }
});

router.get('/push/config', (_req, res) => res.json({ ok: true, publicKey: pushConfigured() ? process.env.VAPID_PUBLIC_KEY : null }));
router.post('/push/subscribe', pushSession, async (req, res) => {
  const subscription = req.body?.subscription;
  // Only known browser push services may receive outbound requests.
  let endpoint;
  try { endpoint = new URL(subscription?.endpoint); } catch { return res.status(400).json({ ok: false, error: 'Invalid subscription' }); }
  const allowed = ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com', 'notify.windows.com'];
  if (endpoint.protocol !== 'https:' || endpoint.port || endpoint.username || endpoint.password || !allowed.some((host) => endpoint.hostname === host || endpoint.hostname.endsWith(`.${host}`)) || !/^[A-Za-z0-9_-]{80,100}$/.test(subscription?.keys?.p256dh || '') || !/^[A-Za-z0-9_-]{20,30}$/.test(subscription?.keys?.auth || '')) return res.status(400).json({ ok: false, error: 'Invalid push service or keys' });
  if (!pushConfigured()) return res.status(503).json({ ok: false, error: 'Push notifications are not configured.' });
  try {
    const db = await getDb();
    await db.collection('pushsubscriptions').updateOne({ 'subscription.endpoint': endpoint.href }, { $set: { userId: req.pushUserId, subscription: { endpoint: endpoint.href, keys: subscription.keys }, receiptUrl: req.protocol + '://' + req.get('host') + '/api/push/receipt', updatedAt: new Date() } }, { upsert: true });
    await db.collection('pushevents').updateMany({ status: 'pending', scheduled: { $ne: true }, $or: [{ 'target.userIds': req.pushUserId }, ...(['admin', 'superadmin', 'hr'].includes(req.accountRole) ? [{ 'target.admins': true }] : [])] }, { $set: { nextAttemptAt: new Date() } });
    void drainPushQueue().catch((err) => console.error('[push] Pending notifications will retry:', err.message));
    res.json({ ok: true });
  } catch { res.status(500).json({ ok: false, error: 'Could not save subscription' }); }
});

router.post('/push/test', pushSession, async (req, res) => {
  try {
    const delayMs = req.body?.background === true ? 30000 : 0;
    await queuePushEvent(`test-${req.pushUserId}-${new ObjectId().toString()}`, { userIds: [req.pushUserId] }, { title: 'Criti Care notifications are ready', body: 'This device can receive background notifications.', tag: 'push-test', page: 'dashboard' }, delayMs);
    res.json({ ok: true });
  } catch { res.status(500).json({ ok: false, error: 'Could not queue test notification' }); }
});
router.post('/push/unsubscribe', pushSession, async (req, res) => {
  try {
    const db = await getDb();
    await db.collection('pushsubscriptions').deleteOne({ userId: req.pushUserId, 'subscription.endpoint': req.body?.endpoint });
    res.json({ ok: true });
  } catch { res.status(500).json({ ok: false, error: 'Could not remove subscription' }); }
});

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

router.delete('/enquiries/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid enquiry id' });
  try {
    const db = await getDb();
    const result = await db.collection(COL.enquiries).deleteOne({ _id: new ObjectId(id) });
    if (!result.deletedCount) return res.status(404).json({ ok: false, error: 'Enquiry not found' });
    res.json({ ok: true, deleted: result.deletedCount });
  } catch (err) {
    console.error('[erp delete enquiry] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to delete enquiry' });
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
        { $addFields: { salesPerson: { $ifNull: [{ $arrayElemAt: ['$_emp.username', 0] }, { $ifNull: [{ $arrayElemAt: ['$_emp.name', 0] }, { $ifNull: [{ $arrayElemAt: ['$_emp.fullName', 0] }, ''] }] }] } } },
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
      _id: c._id, name: c.hospitalName || c.fullName || 'Unnamed', city: c.city || '', mobile: c.mobile != null ? String(c.mobile) : '',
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

// ───────────────────────── CUSTOMER DIRECTORY ─────────────────────────
// Full CRUD for the Customers module. `GET /customers` above stays untouched —
// it is the lightweight picker the quotation form depends on.

const CUSTOMER_FIELDS = ['city', 'state', 'district', 'address', 'pincode', 'mobile', 'email', 'gstin', 'contactPerson'];

const shapeCustomer = (c) => ({
  _id: c._id,
  name: c.hospitalName || c.fullName || 'Unnamed',
  hospitalName: c.hospitalName || '',
  fullName: c.fullName || '',
  city: c.city || '',
  state: c.state || '',
  district: c.district || '',
  address: c.address || '',
  // Most rows store these as numbers in Mongo; the API contract says string.
  pincode: c.pincode != null ? String(c.pincode) : '',
  mobile: c.mobile != null ? String(c.mobile) : '',
  email: c.email || '',
  gstin: c.gstin || '',
  contactPerson: c.contactPerson || '',
  status: c.status || 'active',
  isApproved: c.isApproved !== false,
  createdAt: c.createdAt || null,
});

function customerDirectoryFilter(query) {
  const q = String(query.q || '').trim(), city = String(query.city || '').trim(), status = String(query.status || '').trim();
  const filter = {};
  if (status && status !== 'all') filter.status = status;
  if (city && city !== 'all') filter.city = city;
  if (q) {
    const rx = { $regex: q, $options: 'i' };
    filter.$or = ['hospitalName', 'fullName', 'city', 'mobile', 'email', 'district'].map(field => ({ [field]: rx }));
  }
  return filter;
}

// The export uses the directory's filters and permissions, across all pages.
router.get('/customers-list/export', async (req, res) => {
  try {
    const coll = (await getDb()).collection(COL.customers);
    const rows = await coll.find(customerDirectoryFilter(req.query)).sort({ createdAt: -1, _id: -1 }).limit(10001).toArray();
    if (rows.length > 10000) return res.status(400).json({ ok: false, error: 'Select a city, status or search term to export up to 10,000 customers at a time.' });
    res.json({ ok: true, rows: rows.map(shapeCustomer) });
  } catch {
    res.status(500).json({ ok: false, error: 'Could not export customers. Please try again.' });
  }
});

router.get('/customers-list', async (req, res) => {
  try {
    const db = await getDb();
    const coll = db.collection(COL.customers);

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const filter = customerDirectoryFilter(req.query);

    const [rows, total, cities] = await Promise.all([
      coll.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
      coll.countDocuments(filter),
      coll.distinct('city', { city: { $nin: [null, ''] } }),
    ]);

    const active = await coll.countDocuments({ ...filter, status: 'active' });

    res.json({
      ok: true,
      rows: rows.map(shapeCustomer),
      total,
      page,
      pages: Math.ceil(total / limit),
      cities: cities.filter(Boolean).sort(),
      stats: { total, active, inactive: total - active },
    });
  } catch (err) {
    console.error('[erp customers-list] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load customers' });
  }
});

router.get('/customers/:id/history', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid customer id' });
  try {
    const db = await getDb();
    const oid = new ObjectId(id);
    const customer = await db.collection(COL.customers).findOne({ _id: oid });
    if (!customer) return res.status(404).json({ ok: false, error: 'Customer not found' });

    const custName = String(customer.name || customer.hospitalName || customer.fullName || '').trim();
    const custMobile = String(customer.mobile || customer.phone || '').replace(/\D/g, '');
    const esc = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const nameRx = custName ? { $regex: `^${esc(custName)}$`, $options: 'i' } : null;

    const matchBy = (nameFields = [], phoneFields = []) => {
      const or = [{ customerId: oid }, { customerId: id }, { 'customer.customerId': oid }, { 'customer.customerId': id }];
      if (nameRx) for (const f of nameFields) or.push({ [f]: nameRx });
      if (custMobile.length >= 7) {
        const tail = custMobile.slice(-10);
        const pRx = { $regex: `${esc(tail)}$` };
        for (const f of phoneFields) or.push({ [f]: pRx });
      }
      return { $or: or };
    };

    const queryCol = async (colName, filter, sort = { createdAt: -1 }, limit = 200) => {
      if (!(await collectionExists(db, colName))) return [];
      return db.collection(colName).find(filter).sort(sort).limit(limit).toArray();
    };

    const [ordersRaw, billingsRaw, quotationsRaw, visitsRaw, followUpsRaw, equipmentRaw, callsRaw] = await Promise.all([
      queryCol(COL.salesOrders, matchBy(['customerName', 'customer.name', 'shippingAddress.name'], ['shippingAddress.phone', 'customer.phone']), { orderDate: -1, createdAt: -1 }),
      queryCol(COL.billings, matchBy(['customerName', 'hospitalName', 'customer.name'], ['phone', 'mobile']), { billDate: -1, createdAt: -1 }),
      queryCol(COL.quotations, matchBy(['customer.name', 'customerName', 'hospitalName'], ['customer.phone', 'customer.mobile']), { quotationDate: -1, createdAt: -1 }),
      queryCol(COL.visits, matchBy(['customerName', 'hospitalName'], ['contactNumber', 'phone']), { date: -1, createdAt: -1 }),
      queryCol(COL.followUps, matchBy(['companyName', 'customerName', 'hospitalName'], ['contactNumber', 'phone']), { date: -1, createdAt: -1 }),
      queryCol('customerequipments', matchBy(['hospitalName', 'customerName'], ['phone', 'mobile']), { endDate: -1, createdAt: -1 }),
      queryCol(COL.serviceCalls || 'servicecalls', matchBy(['customerName', 'hospitalName'], ['phone']), { createdAt: -1 }),
    ]);

    const orders = ordersRaw
      .filter((o) => !['cancelled', 'rejected'].includes(String(o.status || '').toLowerCase()) && o.approval?.status !== 'rejected')
      .map((o) => ({
        _id: String(o._id),
        orderNo: o.orderNo || o.salesOrderNo || o.requestId || String(o._id).slice(-6).toUpperCase(),
        date: o.orderDate || o.createdAt || null,
        amount: Number(o.totalPrice ?? o.grandTotal ?? o.subtotal ?? 0) || 0,
        status: o.status || o.workflowStage || 'Pending',
        salesPerson: o.salesPersonName || o.createdByName || '',
        items: Array.isArray(o.items) ? o.items : (Array.isArray(o.products) ? o.products : []),
      }));

    const billings = billingsRaw.map((b) => {
      const total = Number(b.totalAmount ?? b.grandTotal ?? b.amount ?? 0) || 0;
      const paid = Number(b.paidAmount ?? 0) || 0;
      return {
        _id: String(b._id),
        billNo: b.billNo || b.invoiceNo || b.billingNo || String(b._id).slice(-6).toUpperCase(),
        date: b.billDate || b.invoiceDate || b.createdAt || null,
        totalAmount: total,
        paidAmount: paid,
        pendingAmount: Math.max(0, total - paid),
        status: b.paymentStatus || b.status || (paid >= total && total > 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Pending'),
        items: Array.isArray(b.items) ? b.items : (Array.isArray(b.products) ? b.products : []),
      };
    });

    const quotations = quotationsRaw.map((q) => ({
      _id: String(q._id),
      quotationNo: q.quotationNo || String(q._id).slice(-6).toUpperCase(),
      date: q.quotationDate || q.createdAt || null,
      grandTotal: Number(q.taxSummary?.grandTotal ?? q.grandTotal ?? 0) || 0,
      status: q.status || 'QUOTATION',
      salesPerson: q.salesPerson || q.createdBy?.name || '',
      itemsCount: Array.isArray(q.products) ? q.products.length : 0,
      products: (q.products || []).map((p) => p.productName).filter(Boolean),
    }));

    const visits = [
      ...visitsRaw.map((v) => ({
        _id: `v-${v._id}`,
        source: 'Visit',
        date: v.date || v.departDateTime || v.createdAt || null,
        salesPerson: v.salesPersonName || v.employeeName || '',
        personMet: v.personName || v.doctorName || '',
        phone: v.contactNumber || '',
        purpose: v.purpose || '',
        interested: v.interested || '',
        discussionPoint: v.discussionPoint || v.remark || '',
        nextMeetingDate: v.nextMeetingDate || '',
        status: v.outDateTime || v.checkoutDateTime || String(v.status || '').toLowerCase() === 'completed' ? 'Completed' : (v.status || 'In Progress'),
      })),
      ...followUpsRaw.map((f) => ({
        _id: `f-${f._id}`,
        source: 'Plan',
        date: f.date || f.createdAt || null,
        salesPerson: f.salesPersonName || f.employeeName || '',
        personMet: f.personName || f.doctorName || '',
        phone: f.contactNumber || '',
        purpose: f.purpose || f.visitType || 'Follow-up Plan',
        interested: f.interested || '',
        discussionPoint: f.discussionPoint || f.remark || f.notes || '',
        nextMeetingDate: f.nextMeetingDate || '',
        status: ['completed', 'done'].includes(String(f.status || '').toLowerCase()) || f.isCompleted ? 'Completed' : (f.status || 'Planned'),
      })),
    ].sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());

    const equipment = equipmentRaw.map((e) => ({
      _id: String(e._id),
      equipmentName: e.equipment || e.equipmentName || 'Equipment',
      brand: e.make || e.brand || '',
      serialNumber: e.serialNumber || '',
      contractType: e.contractType || '',
      startDate: e.startDate || null,
      endDate: e.endDate || null,
    }));

    const calls = callsRaw.map((c) => ({
      _id: String(c._id),
      requestId: c.requestId || '',
      equipmentName: c.equipmentName || '',
      serialNumber: c.serialNumber || '',
      assignedTo: c.assignedTo || '',
      status: c.status || 'Open',
      priority: c.priority || 'Normal',
      date: c.scheduledDate || c.createdAt || null,
      description: c.description || '',
    }));

    // Aggregate purchased products from orders (and billings if orders empty)
    const prodMap = new Map();
    const collectItems = (rows, refKey, dateKey, amountKey) => {
      for (const r of rows) {
        for (const it of r.items || []) {
          const pName = String(it.productName || it.name || it.description || '').trim();
          if (!pName) continue;
          const qty = Number(it.quantity ?? it.qty ?? 1) || 1;
          const lineAmt = Number(it.total ?? it.totalPrice ?? it.amount ?? (qty * (Number(it.unitPrice ?? it.price ?? 0) || 0))) || 0;
          const cur = prodMap.get(pName) || { productName: pName, qty: 0, revenue: 0, orderCount: 0, lastBoughtAt: r[dateKey] };
          cur.qty += qty;
          cur.revenue += lineAmt;
          cur.orderCount += 1;
          if (r[dateKey] && (!cur.lastBoughtAt || new Date(r[dateKey]) > new Date(cur.lastBoughtAt))) {
            cur.lastBoughtAt = r[dateKey];
          }
          prodMap.set(pName, cur);
        }
      }
    };
    if (orders.length) collectItems(orders, 'orderNo', 'date', 'amount');
    else collectItems(billings, 'billNo', 'date', 'totalAmount');

    const productsPurchased = [...prodMap.values()].sort((a, b) => b.revenue - a.revenue || b.qty - a.qty);
    const totalRevenue = orders.reduce((s, o) => s + o.amount, 0);
    const totalBilled = billings.reduce((s, b) => s + b.totalAmount, 0);
    const totalPaid = billings.reduce((s, b) => s + b.paidAmount, 0);
    const totalPending = billings.reduce((s, b) => s + b.pendingAmount, 0);
    const totalProductsQty = productsPurchased.reduce((s, p) => s + p.qty, 0);
    const completedVisits = visits.filter((v) => v.status === 'Completed').length;

    res.json({
      ok: true,
      customer: clean(customer),
      summary: {
        totalRevenue: +totalRevenue.toFixed(2),
        totalBilled: +totalBilled.toFixed(2),
        totalPaid: +totalPaid.toFixed(2),
        totalPending: +totalPending.toFixed(2),
        totalOrders: orders.length,
        totalBills: billings.length,
        totalProductsQty,
        uniqueProductsCount: productsPurchased.length,
        totalQuotations: quotations.length,
        totalVisits: visits.length,
        completedVisits,
        totalEquipment: equipment.length,
        totalServiceCalls: calls.length,
      },
      productsPurchased,
      orders,
      billings,
      quotations,
      visits,
      equipment,
      calls,
    });
  } catch (err) {
    console.error('[erp customer history] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load customer history' });
  }
});

router.patch('/customers/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid customer id' });

  const b = req.body || {};
  const $set = { updatedAt: new Date() };
  // The directory shows one name; both legacy fields are kept in step.
  if (typeof b.name === 'string' && b.name.trim()) {
    $set.hospitalName = b.name.trim();
    $set.fullName = b.name.trim();
  }
  for (const k of CUSTOMER_FIELDS) if (b[k] != null) $set[k] = String(b[k]).trim();
  if (typeof b.status === 'string') $set.status = b.status.trim();

  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const r = await db.collection(COL.customers).updateOne({ _id }, { $set });
    if (!r.matchedCount) return res.status(404).json({ ok: false, error: 'Customer not found' });
    res.json({ ok: true, row: shapeCustomer(await db.collection(COL.customers).findOne({ _id })) });
  } catch (err) {
    console.error('[erp patch customer] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to update customer' });
  }
});

// Quotations and invoices reference customers by id, so a delete that would
// orphan them is refused unless the caller explicitly confirms with ?force=true.
router.delete('/customers/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid customer id' });

  const force = String(req.query.force || '') === 'true';

  try {
    const db = await getDb();
    const _id = new ObjectId(id);

    const existing = await db.collection(COL.customers).findOne({ _id });
    if (!existing) return res.status(404).json({ ok: false, error: 'Customer not found' });

    const countLinked = async (name, field) =>
      (await collectionExists(db, name))
        ? db.collection(name).countDocuments({ $or: [{ [field]: _id }, { [field]: id }] })
        : 0;

    const [quotations, billings] = await Promise.all([
      countLinked(COL.quotations, 'customer.customerId'),
      countLinked(COL.billings, 'buyer.customerId'),
    ]);
    const linked = { quotations, billings };
    const totalLinked = quotations + billings;

    if (totalLinked > 0 && !force) {
      return res.status(409).json({
        ok: false,
        error: 'Customer has linked records',
        linked,
        totalLinked,
        hint: 'Retry with ?force=true to delete anyway, or set the customer to inactive instead.',
      });
    }

    await db.collection(COL.customers).deleteOne({ _id });
    res.json({ ok: true, deleted: 1, linked, totalLinked });
  } catch (err) {
    console.error('[erp delete customer] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to delete customer' });
  }
});

// Employee directory — full read-only list for the Employee page.
router.get('/team', async (_req, res) => {
  try {
    const db = await getDb();
    if (!(await collectionExists(db, COL.employees))) return res.json({ ok: true, rows: [] });
    const rows = await db.collection(COL.employees)
      .find({}, { projection: { username: 1, empCode: 1, email: 1, phone: 1, status: 1, locationName: 1, permissions: 1, profilePicture: 1, designation: 1, department: 1, shiftStart: 1, shiftEnd: 1, weekOff: 1, salary: 1, createdAt: 1 } })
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

// Remove an employee. Attendance, leaves and field visits all reference the
// employee by id, so a delete that would orphan them is refused unless the
// caller explicitly confirms with ?force=true.
router.delete('/team/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid employee id' });

  const force = String(req.query.force || '') === 'true';

  try {
    const db = await getDb();
    const _id = new ObjectId(id);

    const employee = await db.collection(COL.employees).findOne({ _id });
    if (!employee) return res.status(404).json({ ok: false, error: 'Employee not found' });

    const countLinked = async (name, field) =>
      (await collectionExists(db, name))
        ? db.collection(name).countDocuments({ $or: [{ [field]: _id }, { [field]: id }] })
        : 0;

    const [attendance, leaves, visits, followUps, quotations] = await Promise.all([
      countLinked(COL.attendances, 'employeeId'),
      countLinked(COL.leaves, 'employeeId'),
      countLinked(COL.salesVisits, 'employeeId'),
      countLinked(COL.followUps, 'employeeId'),
      countLinked(COL.quotations, 'employeeId'),
    ]);
    const linked = { attendance, leaves, visits, followUps, quotations };
    const totalLinked = Object.values(linked).reduce((s, n) => s + n, 0);

    if (totalLinked > 0 && !force) {
      return res.status(409).json({
        ok: false,
        error: 'Employee has linked records',
        linked,
        totalLinked,
        hint: 'Retry with ?force=true to delete anyway, or set the employee to inactive instead.',
      });
    }

    await db.collection(COL.employees).deleteOne({ _id });
    res.json({ ok: true, deleted: 1, linked, totalLinked });
  } catch (err) {
    console.error('[erp delete team] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to delete employee' });
  }
});

// ───────────────────────── Attendance (new `attendancelogs` collection) ─────────────────────────
// Location-based attendance log — separate from the live `attendances` collection.
// Fields: { employeeId, salesPersonName, inDateTime(Date), outDateTime(Date|null),
//           latitude, longitude, mapLink, address, date(midnight), totalHours, createdAt, updatedAt }
// ───────────────────────── Attendance System (`attendances` collection) ─────────────────────────
// Real-time attendance logging, manual admin entry, bulk marking, and self check-in/out.

const dayStart = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const mapLinkOf = (lat, lon) => (lat !== '' && lon !== '' && lat != null && lon != null ? `https://www.google.com/maps?q=${lat},${lon}` : '');
const numOr = (v) => { const n = Number(v); return v !== '' && v != null && isFinite(n) ? n : ''; };

// Mark attendance: check in or check out with GPS location
// Attendance dates use India time; punch timestamps always come from the server.
const attendanceDay = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
router.get('/attendance/today', pushSession, async (req, res) => {
  try {
    const db = await getDb();
    const date = attendanceDay();
    const row = await db.collection(COL.attendanceLogs).findOne({
      employeeId: new ObjectId(req.pushUserId), date,
    });
    res.json({ ok: true, row: row ? clean(row) : null });
  } catch (err) {
    console.error('[attendance today] error:', err);
    res.status(500).json({ ok: false, error: 'Could not load today\'s attendance' });
  }
});

router.post('/attendance/mark', pushSession, async (req, res) => {
  try {
    const db = await getDb();
    const { type, latitude, longitude, address, accuracy } = req.body;
    if (!['checkin', 'checkout'].includes(type)) return res.status(400).json({ ok: false, error: 'Invalid type' });
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return res.status(400).json({ ok: false, error: 'Invalid GPS coordinates' });
    if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100) return res.status(400).json({ ok: false, error: 'Precise GPS location required (within 100 metres). Enable precise location and try again.' });

    const now = new Date();
    const dateStr = attendanceDay(now);
    const existing = await db.collection(COL.attendanceLogs).findOne({ employeeId: new ObjectId(req.pushUserId), date: dateStr });

    if (type === 'checkin') {
      if (existing?.inDateTime) return res.status(400).json({ ok: false, error: 'Already checked in today' });
      const doc = existing || {
        employeeId: new ObjectId(req.pushUserId),
        date: dateStr,
        createdAt: now,
      };
      doc.inDateTime = now;
      doc.inLatitude = latitude;
      doc.inAccuracy = accuracy;
      doc.inLongitude = longitude;
      doc.inAddress = address || null;
      await db.collection(COL.attendanceLogs).updateOne(
        { employeeId: new ObjectId(req.pushUserId), date: dateStr },
        { $set: doc },
        { upsert: true }
      );
      const emp = await db.collection(COL.employees).findOne({ _id: new ObjectId(req.pushUserId) }, { projection: { username: 1, empCode: 1 } });
      const who = emp?.username || emp?.empCode || 'Employee';
      await emitNotification(db, { category: 'attendance', title: `${who} checked in`, body: `${now.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })}${address ? ' · ' + address : ''}`, actorName: who, actorRole: 'employee', entity: 'attendance' });
      res.json({ ok: true, type: 'checkin', time: now });
    } else {
      if (!existing?.inDateTime) return res.status(400).json({ ok: false, error: 'Check in first' });
      if (existing?.outDateTime) return res.status(400).json({ ok: false, error: 'Already checked out today' });
      await db.collection(COL.attendanceLogs).updateOne(
        { employeeId: new ObjectId(req.pushUserId), date: dateStr },
        {
          $set: {
            outDateTime: now,
            outLatitude: latitude,
            outAccuracy: accuracy,
            outLongitude: longitude,
            outAddress: address || null,
          },
        }
      );
      const emp = await db.collection(COL.employees).findOne({ _id: new ObjectId(req.pushUserId) }, { projection: { username: 1, empCode: 1 } });
      const who = emp?.username || emp?.empCode || 'Employee';
      await emitNotification(db, { category: 'attendance', title: `${who} checked out`, body: `${now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}${address ? ' · ' + address : ''}`, actorName: who, actorRole: 'employee', entity: 'attendance' });
      res.json({ ok: true, type: 'checkout', time: now });
    }
  } catch (err) {
    console.error('[attendance mark] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to mark attendance' });
  }
});

// List attendance logs for a date/range (admin: all; employee: own via employeeId).
router.get('/attendance', async (req, res) => {
  try {
    const db = await getDb();
    const match = {};
    const dateStr = req.query.date ? String(req.query.date).slice(0, 10) : new Date().toISOString().slice(0, 10);

    if (req.query.month && req.query.year) {
      const m = Number(req.query.month);
      const y = Number(req.query.year);
      const d1 = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0, 0));
      const d2 = new Date(Date.UTC(y, m, 1, 0, 0, 0, 0));
      match.$or = [
        { date: { $gte: d1, $lt: d2 } },
        { date: { $gte: d1.toISOString().slice(0, 10), $lt: d2.toISOString().slice(0, 10) } },
      ];
    } else if (req.query.from && req.query.to) {
      const p1 = String(req.query.from).slice(0, 10).split('-');
      const p2 = String(req.query.to).slice(0, 10).split('-');
      const d1 = new Date(Number(p1[0]), Number(p1[1]) - 1, Number(p1[2]), 0, 0, 0, 0);
      const d2 = new Date(Number(p2[0]), Number(p2[1]) - 1, Number(p2[2]) + 1, 0, 0, 0, 0);
      match.$or = [
        { date: { $gte: d1, $lt: d2 } },
        { date: { $gte: String(req.query.from).slice(0, 10), $lte: String(req.query.to).slice(0, 10) } },
      ];
    } else if (req.query.all === 'true') {
      // No date filter - return all
    } else {
      const parts = dateStr.split('-');
      const localStart = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 0, 0, 0, 0);
      const utcStart = new Date(`${dateStr}T00:00:00.000Z`);
      const minDate = new Date(Math.min(localStart.getTime(), utcStart.getTime()) - 1000);
      const maxDate = new Date(Math.max(localStart.getTime(), utcStart.getTime()) + 86400000 + 1000);
      match.$or = [
        { date: { $gte: minDate, $lt: maxDate } },
        { date: utcStart },
        { date: localStart },
        { date: dateStr },
      ];
    }
    const employeeId = ['user', 'employee', 'sales'].includes(req.accountRole)
      ? req.accountUserId : req.query.employeeId;
    if (employeeId && ObjectId.isValid(String(employeeId))) {
      match.employeeId = { $in: [new ObjectId(String(employeeId)), String(employeeId)] };
    }

    const lookupStage = {
      $lookup: { from: COL.employees, localField: 'employeeId', foreignField: '_id', as: '_e' }
    };
    const addFieldsStage = {
      $addFields: {
        employeeName: { $ifNull: [{ $arrayElemAt: ['$_e.username', 0] }, '$salesPersonName'] },
        empCode: { $ifNull: [{ $arrayElemAt: ['$_e.empCode', 0] }, ''] },
        department: { $ifNull: [{ $arrayElemAt: ['$_e.department', 0] }, ''] },
        designation: { $ifNull: [{ $arrayElemAt: ['$_e.designation', 0] }, ''] },
        profilePicture: { $ifNull: [{ $arrayElemAt: ['$_e.profilePicture', 0] }, ''] },
        inDateTime: { $ifNull: ['$loginDateTime', '$inDateTime'] },
        outDateTime: { $ifNull: ['$logoutDateTime', '$outDateTime'] },
      }
    };

    let rows = [];
    if (await collectionExists(db, COL.attendanceLogs)) {
      rows = await db.collection(COL.attendanceLogs).aggregate([
        { $match: match },
        lookupStage,
        addFieldsStage,
        { $project: { _e: 0, __v: 0 } },
        { $sort: { createdAt: -1 } },
      ]).toArray();
    }

    const cleanRows = rows.map((r) => {
      // GPS punches store IN/OUT coordinates; expose the same map fields as manual records.
      const latitude = r.inLatitude ?? r.latitude ?? r.outLatitude;
      const longitude = r.inLongitude ?? r.longitude ?? r.outLongitude;
      if (latitude !== '' && longitude !== '' && latitude != null && longitude != null &&
          Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude))) {
        r.latitude = Number(latitude);
        r.longitude = Number(longitude);
        r.mapLink = mapLinkOf(r.latitude, r.longitude);
      }
      r.address = r.inAddress || r.address || r.outAddress || '';
      if (!r.status) {
        if (r.outDateTime) r.status = 'completed';
        else if (r.inDateTime) r.status = 'present';
        else r.status = 'absent';
      }
      return clean(r);
    });

    res.json({ ok: true, date: dateStr, rows: cleanRows });
  } catch (err) {
    console.error('[erp attendance] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load attendance' });
  }
});

// Mark or update attendance for an employee on a given date (Manual / Admin entry -> attendancelogs)
router.post('/attendance/manual-mark', async (req, res) => {
  const b = req.body || {};
  const id = String(b.employeeId || '');
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid employee id' });
  const dateStr = b.date ? String(b.date).slice(0, 10) : new Date().toISOString().slice(0, 10);
  const status = String(b.status || 'present').trim().toLowerCase();

  try {
    const db = await getDb();
    const employeeId = new ObjectId(id);
    const emp = await db.collection(COL.employees).findOne({ _id: employeeId });
    if (!emp) return res.status(404).json({ ok: false, error: 'Employee not found' });

    const parts = dateStr.split('-');
    const utcDate = new Date(`${dateStr}T00:00:00.000Z`);
    const now = new Date();
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = days[utcDate.getDay()];

    let inDT = null;
    let outDT = null;
    let totalHours = '';

    if (status !== 'absent') {
      if (b.inTime && typeof b.inTime === 'string') {
        const [h, m] = b.inTime.split(':').map(Number);
        const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), h || 0, m || 0, 0, 0);
        inDT = dt.toISOString();
      } else if (b.inDateTime) {
        inDT = new Date(b.inDateTime).toISOString();
      } else {
        const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 9, 30, 0, 0);
        inDT = dt.toISOString();
      }

      if (b.outTime && typeof b.outTime === 'string') {
        const [h, m] = b.outTime.split(':').map(Number);
        const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), h || 0, m || 0, 0, 0);
        outDT = dt.toISOString();
      } else if (b.outDateTime) {
        outDT = new Date(b.outDateTime).toISOString();
      }

      if (inDT && outDT) {
        const diffMs = Math.max(0, new Date(outDT) - new Date(inDT));
        const totalMins = Math.round(diffMs / 60000);
        totalHours = `${Math.floor(totalMins / 60)}h ${totalMins % 60}m`;
      } else if (b.totalHours) {
        totalHours = String(b.totalHours);
      }
    } else {
      totalHours = '0:00';
    }

    const minDate = new Date(utcDate.getTime() - 43200000);
    const maxDate = new Date(utcDate.getTime() + 86400000 + 1000);
    const existing = await db.collection(COL.attendanceLogs).findOne({
      employeeId,
      $or: [
        { date: utcDate },
        { date: { $gte: minDate, $lt: maxDate } },
        { date: dateStr },
      ],
    });

    const doc = {
      employeeId,
      salesPersonName: emp.username || emp.fullName || '',
      loginDateTime: inDT,
      logoutDateTime: outDT,
      inDateTime: inDT ? new Date(inDT) : null,
      outDateTime: outDT ? new Date(outDT) : null,
      status,
      date: utcDate,
      day: dayName,
      totalHours: totalHours || '',
      address: String(b.address || 'Office').trim(),
      remarks: String(b.remarks || '').trim(),
      updatedAt: now,
    };

    let resultId;
    if (existing) {
      await db.collection(COL.attendanceLogs).updateOne({ _id: existing._id }, { $set: doc });
      resultId = existing._id;
    } else {
      doc.createdAt = now;
      const resIns = await db.collection(COL.attendanceLogs).insertOne(doc);
      resultId = resIns.insertedId;
    }

    const row = await db.collection(COL.attendanceLogs).findOne({ _id: resultId });
    res.json({ ok: true, row: { ...clean(row), employeeName: emp.username, empCode: emp.empCode || '' } });
  } catch (err) {
    console.error('[erp attendance mark] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to mark attendance' });
  }
});

// Bulk mark attendance -> attendancelogs
router.post('/attendance/bulk', async (req, res) => {
  const b = req.body || {};
  const dateStr = b.date ? String(b.date).slice(0, 10) : new Date().toISOString().slice(0, 10);
  const employeeIds = Array.isArray(b.employeeIds) ? b.employeeIds.filter((id) => ObjectId.isValid(String(id))) : [];
  const status = String(b.status || 'present').trim().toLowerCase();

  if (employeeIds.length === 0) {
    return res.status(400).json({ ok: false, error: 'Select at least one employee' });
  }

  try {
    const db = await getDb();
    const parts = dateStr.split('-');
    const utcDate = new Date(`${dateStr}T00:00:00.000Z`);
    const now = new Date();
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = days[utcDate.getDay()];

    const inTimeStr = b.inTime || '09:30';
    const outTimeStr = b.outTime || '18:30';
    const [inh, inm] = inTimeStr.split(':').map(Number);
    const [outh, outm] = outTimeStr.split(':').map(Number);
    const inDT = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), inh || 9, inm || 30, 0, 0).toISOString();
    const outDT = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), outh || 18, outm || 30, 0, 0).toISOString();
    const diffMs = Math.max(0, new Date(outDT) - new Date(inDT));
    const totalHours = `${Math.floor(diffMs / 3600000)}h ${Math.round((diffMs % 3600000) / 60000)}m`;

    const emps = await db.collection(COL.employees).find({ _id: { $in: employeeIds.map((id) => new ObjectId(id)) } }).toArray();
    const empMap = new Map(emps.map((e) => [String(e._id), e]));

    let count = 0;
    for (const idStr of employeeIds) {
      const employeeId = new ObjectId(idStr);
      const emp = empMap.get(idStr);
      const minDate = new Date(utcDate.getTime() - 43200000);
      const maxDate = new Date(utcDate.getTime() + 86400000 + 1000);

      const existing = await db.collection(COL.attendanceLogs).findOne({
        employeeId,
        $or: [
          { date: utcDate },
          { date: { $gte: minDate, $lt: maxDate } },
          { date: dateStr },
        ],
      });

      const doc = {
        employeeId,
        salesPersonName: emp ? (emp.username || emp.fullName || '') : '',
        loginDateTime: status === 'absent' ? null : inDT,
        logoutDateTime: status === 'absent' ? null : outDT,
        inDateTime: status === 'absent' ? null : new Date(inDT),
        outDateTime: status === 'absent' ? null : new Date(outDT),
        status,
        date: utcDate,
        day: dayName,
        totalHours: status === 'absent' ? '0:00' : totalHours,
        address: 'Office',
        updatedAt: now,
      };

      if (existing) {
        await db.collection(COL.attendanceLogs).updateOne({ _id: existing._id }, { $set: doc });
      } else {
        doc.createdAt = now;
        await db.collection(COL.attendanceLogs).insertOne(doc);
      }
      count++;
    }

    res.json({ ok: true, count });
  } catch (err) {
    console.error('[erp attendance bulk] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to bulk mark attendance' });
  }
});

// Delete an attendance entry from attendancelogs
router.delete('/attendance/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid attendance id' });
  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const r = await db.collection(COL.attendanceLogs).deleteOne({ _id });
    res.json({ ok: true, deleted: r.deletedCount });
  } catch (err) {
    console.error('[erp delete attendance] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to delete attendance' });
  }
});

// Check in -> attendancelogs
router.post('/attendance/checkin', async (req, res) => {
  const b = req.body || {};
  const id = String(b.employeeId || '');
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid employee id' });
  try {
    const db = await getDb();
    const employeeId = new ObjectId(id);
    const start = dayStart();
    const end = new Date(start.getTime() + 86400000);
    const utcDate = new Date(`${start.toISOString().slice(0, 10)}T00:00:00.000Z`);
    const existing = await db.collection(COL.attendanceLogs).findOne({ employeeId, date: { $gte: start, $lt: end } });
    if (existing && existing.loginDateTime) return res.status(409).json({ ok: false, error: 'Already checked in today' });
    const emp = await db.collection(COL.employees).findOne({ _id: employeeId });
    const now = new Date();
    const lat = numOr(b.latitude), lon = numOr(b.longitude);
    const doc = {
      employeeId,
      salesPersonName: emp?.username || String(b.salesPersonName || ''),
      loginDateTime: now.toISOString(),
      logoutDateTime: null,
      inDateTime: now,
      outDateTime: null,
      latitude: lat,
      longitude: lon,
      mapLink: mapLinkOf(lat, lon),
      address: String(b.address || '').trim(),
      status: 'present',
      date: utcDate,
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

// Check out -> attendancelogs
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
    if (doc.logoutDateTime || doc.outDateTime) return res.status(409).json({ ok: false, error: 'Already checked out today' });
    const now = new Date();
    const inTime = doc.loginDateTime || doc.inDateTime;
    const mins = Math.max(0, Math.round((now - new Date(inTime)) / 60000));
    const totalHours = `${Math.floor(mins / 60)}h ${mins % 60}m`;
    await db.collection(COL.attendanceLogs).updateOne({ _id: doc._id }, {
      $set: {
        logoutDateTime: now.toISOString(),
        outDateTime: now,
        status: 'completed',
        totalHours,
        updatedAt: now,
      }
    });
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
    const match = { deletedAt: { $exists: false } };
    if (isEmployee(req.accountRole)) match.employeeId = { $in: [new ObjectId(req.accountUserId), req.accountUserId] };
    if (!isEmployee(req.accountRole) && req.query.employeeId && ObjectId.isValid(String(req.query.employeeId))) {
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
  const id = String(isEmployee(req.accountRole) ? req.accountUserId : b.employeeId || '');
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid employee id' });
  const halfDay = b.halfDay === true || b.halfDay === 'true';
  const fromDate = b.fromDate ? new Date(b.fromDate) : null;
  // A half-day leave is always a single day.
  const toDate = halfDay ? fromDate : (b.toDate ? new Date(b.toDate) : null);
  if (!fromDate || isNaN(fromDate) || !toDate || isNaN(toDate)) return res.status(400).json({ ok: false, error: 'Valid from/to dates are required' });
  const session = halfDay ? (String(b.session || '').trim() === 'Second Half' ? 'Second Half' : 'First Half') : '';
  try {
    const db = await getDb();
    const now = new Date();
    const doc = {
      employeeId: new ObjectId(id),
      fromDate, toDate,
      type: String(b.type || 'Casual').trim(),
      halfDay,
      session,
      reason: String(b.reason || '').trim(),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    const r = await db.collection(COL.leaves).insertOne({ ...doc, pushPending: true });
    try {
      const employee = await db.collection(COL.employees).findOne({ _id: doc.employeeId }, { projection: { username: 1, name: 1, fullName: 1 } });
      if (await notifyEnabled(db, 'leave')) await sendLeavePush({ ...doc, _id: r.insertedId, employeeName: employee?.username || employee?.fullName || employee?.name });
      await db.collection(COL.leaves).updateOne({ _id: r.insertedId }, { $unset: { pushPending: '' } });
    } catch { console.error('[push] Could not queue leave notification:', String(r.insertedId)); }
    res.status(201).json({ ok: true, row: { _id: r.insertedId, ...doc } });
  } catch (err) {
    console.error('[erp create leave] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to apply leave' });
  }
});

async function leaveAdmin(req, res, next) {
  try {
    const db = await getDb();
    const _id = new ObjectId(req.pushUserId);
    const admin = await db.collection(process.env.MONGODB_ADMINS_COLLECTION || 'admins').findOne({ _id });
    const account = admin || await db.collection(process.env.MONGODB_USERS_COLLECTION || 'users').findOne({ _id });
    if (!admin && !['admin', 'hr', 'superadmin'].includes(String(account?.role || '').toLowerCase())) return res.status(403).json({ ok: false, error: 'Admin access required' });
    next();
  } catch { res.status(500).json({ ok: false, error: 'Could not verify admin access' }); }
}

router.post('/leaves/:id/change-request', async (req, res) => {
  if (!isEmployee(req.accountRole)) return res.status(403).json({ ok: false, error: 'Employee access required' });
  if (!ObjectId.isValid(req.params.id) || !['edit', 'delete'].includes(req.body?.action)) return res.status(400).json({ ok: false, error: 'Invalid request' });
  try {
    const db = await getDb();
    const leaves = db.collection(COL.leaves);
    const leave = await leaves.findOne({ _id: new ObjectId(req.params.id), employeeId: { $in: [new ObjectId(req.accountUserId), req.accountUserId] }, deletedAt: { $exists: false } });
    if (!leave) return res.status(404).json({ ok: false, error: 'Leave not found' });
    const changes = req.body.action === 'edit' ? leaveChanges(req.body.details || {}) : null;
    const id = new ObjectId();
    const changeRequest = { id, action: req.body.action, changes, status: 'pending', requestedAt: new Date(), requestedBy: req.accountUserId, baseUpdatedAt: leave.updatedAt };
    const result = await leaves.updateOne({ _id: leave._id, updatedAt: leave.updatedAt, 'changeRequest.status': { $ne: 'pending' } }, { $set: { changeRequest } });
    if (!result.matchedCount) return res.status(409).json({ ok: false, error: 'A request is already pending or this leave changed. Refresh and try again.' });
    const employee = await db.collection(COL.employees).findOne({ _id: new ObjectId(req.accountUserId) });
    const name = employee?.username || employee?.name || 'Employee';
    const summary = (value) => `${value.type} | ${new Date(value.fromDate).toISOString().slice(0, 10)} to ${new Date(value.toDate).toISOString().slice(0, 10)}${value.halfDay ? ' | Half day ' + value.session : ''} | ${value.reason || 'No reason'}`;
    const notice = { category: req.body.action === 'edit' ? 'editApproval' : 'deleteApproval', title: `${name}: leave ${req.body.action} request`, body: `Current: ${summary(leave)}${changes ? '\nRequested: ' + summary(changes) : '\nRequest to delete this leave.'}`, actorName: name, actorRole: req.accountRole, entity: 'leave', leaveId: leave._id, requestId: id, requiresApproval: true, status: 'pending', createdAt: new Date() };
    try { await db.collection(COL.notifications).insertOne({ _id: id, ...notice }); }
    catch (error) { await leaves.updateOne({ _id: leave._id, 'changeRequest.id': id }, { $unset: { changeRequest: '' } }); throw error; }
    await queuePushEvent('leave-change-' + id, { admins: true }, { title: notice.title, body: 'Review the request in Notifications.', tag: 'leave-change-' + id, page: 'notices' }).catch(() => {});
    res.status(201).json({ ok: true });
  } catch (error) { res.status(400).json({ ok: false, error: error.message || 'Could not submit request' }); }
});

router.patch('/leaves/:id/details', pushSession, leaveAdmin, async (req, res) => {
  const { id } = req.params;
  const b = req.body || {};
  if (!ObjectId.isValid(id) || !ObjectId.isValid(String(b.employeeId || ''))) return res.status(400).json({ ok: false, error: 'Invalid leave or employee id' });
  const halfDay = b.halfDay === true;
  const validDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(new Date(value).getTime()) && new Date(value).toISOString().slice(0, 10) === value;
  if (!validDate(b.fromDate) || (!halfDay && !validDate(b.toDate))) return res.status(400).json({ ok: false, error: 'Valid dates are required' });
  const fromDate = new Date(b.fromDate), toDate = halfDay ? fromDate : new Date(b.toDate);
  if (toDate < fromDate || !['Casual', 'Sick', 'Earned', 'Unpaid', 'Other'].includes(b.type) || (halfDay && !['First Half', 'Second Half'].includes(b.session))) return res.status(400).json({ ok: false, error: 'Invalid leave details' });
  try {
    const db = await getDb();
    const employeeId = new ObjectId(b.employeeId);
    if (!await db.collection(COL.employees).findOne({ _id: employeeId })) return res.status(400).json({ ok: false, error: 'Employee not found' });
    const result = await db.collection(COL.leaves).updateOne({ _id: new ObjectId(id) }, { $set: { employeeId, fromDate, toDate, type: b.type, halfDay, session: halfDay ? b.session : '', reason: String(b.reason || '').trim(), updatedAt: new Date() } });
    if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Leave not found' });
    res.json({ ok: true });
  } catch { res.status(500).json({ ok: false, error: 'Could not update leave' }); }
});

router.delete('/leaves/:id', pushSession, leaveAdmin, async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid leave id' });
  try {
    const db = await getDb();
    const result = await db.collection(COL.leaves).deleteOne({ _id: new ObjectId(req.params.id) });
    if (!result.deletedCount) return res.status(404).json({ ok: false, error: 'Leave not found' });
    res.json({ ok: true });
  } catch { res.status(500).json({ ok: false, error: 'Could not delete leave' }); }
});

router.patch('/leaves/:id', pushSession, leaveAdmin, async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid leave id' });
  const status = String(req.body?.status || '').trim().toLowerCase();
  if (!['pending', 'approved', 'rejected'].includes(status)) return res.status(400).json({ ok: false, error: 'Invalid status' });
  try {
    const db = await getDb();
    const leave = await applyLeaveStatus(db, COL.leaves, id, status);
    if (!leave) return res.status(404).json({ ok: false, error: 'Leave not found' });
    await recoverLeaveStatusPush(db, COL.leaves, leave, queuePushEvent).catch((err) => console.error('[push] Leave status alert will retry:', err.message));
    res.json({ ok: true, status });
  } catch (err) {
    console.error('[erp update leave] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to update leave' });
  }
});

// ───────────────────────── Sales field visits & follow-ups (new `salesvisits` collection) ─────────────────────────
// A sales person's customer follow-up visit, GPS-tracked: when they departed, when they
// arrived, and how long they stayed (morning / evening follow-up). Writes ONLY to the new
// `salesvisits` collection — no existing collection is ever written, indexed or altered.

const SHIFTS = ['morning', 'evening'];
const durationStr = (ms) => { const m = Math.max(0, Math.round(ms / 60000)); return `${Math.floor(m / 60)}h ${m % 60}m`; };

// List visits for a date/range (admin: all; employee: own via employeeId).
router.get('/sales-visits', async (req, res) => {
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
    if (!(await collectionExists(db, COL.salesVisits))) {
      return res.json({ ok: true, date: start.toISOString().slice(0, 10), rows: [] });
    }
    const rows = await db.collection(COL.salesVisits).aggregate([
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
    console.error('[erp sales-visits] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load sales visits' });
  }
});

// Start a visit — captures departure location + morning/evening shift + customer.
router.post('/sales-visits/start', async (req, res) => {
  const b = req.body || {};
  const id = String(b.employeeId || '');
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid employee id' });
  const shift = String(b.shift || '').trim().toLowerCase();
  if (!SHIFTS.includes(shift)) return res.status(400).json({ ok: false, error: 'Shift must be morning or evening' });
  const customerName = String(b.customerName || '').trim();
  if (!customerName) return res.status(400).json({ ok: false, error: 'Customer name is required' });
  try {
    const db = await getDb();
    const employeeId = new ObjectId(id);
    const emp = await db.collection(COL.employees).findOne({ _id: employeeId });
    const now = new Date();
    const lat = numOr(b.latitude), lon = numOr(b.longitude);
    const doc = {
      employeeId,
      salesPersonName: emp?.username || String(b.salesPersonName || ''),
      shift,
      customerName,
      city: String(b.city || '').trim(),
      purpose: String(b.purpose || '').trim(),
      departDateTime: now,
      departLatitude: lat, departLongitude: lon,
      departMapLink: mapLinkOf(lat, lon), departAddress: String(b.address || '').trim(),
      arriveDateTime: null, arriveLatitude: '', arriveLongitude: '', arriveMapLink: '', arriveAddress: '',
      outDateTime: null, outLatitude: '', outLongitude: '', outMapLink: '', outAddress: '',
      travelDuration: '', stayDuration: '',
      remark: '',
      status: 'started',
      date: dayStart(now),
      createdAt: now, updatedAt: now,
    };
    const r = await db.collection(COL.salesVisits).insertOne(doc);
    res.status(201).json({ ok: true, row: { _id: r.insertedId, ...doc } });
  } catch (err) {
    console.error('[erp sales-visit start] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to start visit' });
  }
});

// Create a morning / evening follow-up PLAN — one planned company visit per company.
// Inserts into the new `salesvisits` collection only (status 'planned', GPS captured later).
router.post('/sales-visits/plan', async (req, res) => {
  const b = req.body || {};
  const id = String(b.employeeId || '');
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid employee id' });
  const shift = String(b.shift || '').trim().toLowerCase();
  if (!SHIFTS.includes(shift)) return res.status(400).json({ ok: false, error: 'Shift must be morning or evening' });
  const companies = (Array.isArray(b.companies) ? b.companies : [])
    .map((c) => ({ name: String(c.name || '').trim(), city: String(c.city || '').trim(), purpose: String(c.purpose || '').trim() }))
    .filter((c) => c.name);
  if (companies.length === 0) return res.status(400).json({ ok: false, error: 'Add at least one company' });
  try {
    const db = await getDb();
    const employeeId = new ObjectId(id);
    const emp = await db.collection(COL.employees).findOne({ _id: employeeId });
    const now = new Date();
    const planDate = b.date ? dayStart(new Date(String(b.date))) : dayStart(now);
    const docs = companies.map((c) => ({
      employeeId,
      salesPersonName: emp?.username || String(b.salesPersonName || ''),
      shift,
      customerName: c.name,
      city: c.city,
      purpose: c.purpose,
      departDateTime: null, departLatitude: '', departLongitude: '', departMapLink: '', departAddress: '',
      arriveDateTime: null, arriveLatitude: '', arriveLongitude: '', arriveMapLink: '', arriveAddress: '',
      outDateTime: null, outLatitude: '', outLongitude: '', outMapLink: '', outAddress: '',
      travelDuration: '', stayDuration: '', remark: '',
      status: 'planned',
      date: planDate,
      createdAt: now, updatedAt: now,
    }));
    const r = await db.collection(COL.salesVisits).insertMany(docs);
    res.status(201).json({ ok: true, inserted: r.insertedCount });
  } catch (err) {
    console.error('[erp sales-visit plan] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to create plan' });
  }
});

// Depart — start travelling to a planned visit (captures departure GPS).
router.patch('/sales-visits/:id/depart', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid visit id' });
  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const visit = await db.collection(COL.salesVisits).findOne({ _id });
    if (!visit) return res.status(404).json({ ok: false, error: 'Visit not found' });
    if (visit.departDateTime) return res.status(409).json({ ok: false, error: 'Already departed' });
    const b = req.body || {};
    const now = new Date();
    const lat = numOr(b.latitude), lon = numOr(b.longitude);
    const set = {
      departDateTime: now, departLatitude: lat, departLongitude: lon,
      departMapLink: mapLinkOf(lat, lon), departAddress: String(b.address || '').trim(),
      status: 'started', updatedAt: now,
    };
    await db.collection(COL.salesVisits).updateOne({ _id }, { $set: set });
    res.json({ ok: true, ...set });
  } catch (err) {
    console.error('[erp sales-visit depart] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to mark departure' });
  }
});

// Mark arrival — captures arrival location + computes travel time (depart → arrive).
router.patch('/sales-visits/:id/arrive', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid visit id' });
  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const visit = await db.collection(COL.salesVisits).findOne({ _id });
    if (!visit) return res.status(404).json({ ok: false, error: 'Visit not found' });
    if (visit.arriveDateTime) return res.status(409).json({ ok: false, error: 'Arrival already marked' });
    const b = req.body || {};
    const now = new Date();
    const lat = numOr(b.latitude), lon = numOr(b.longitude);
    const set = {
      arriveDateTime: now, arriveLatitude: lat, arriveLongitude: lon,
      arriveMapLink: mapLinkOf(lat, lon), arriveAddress: String(b.address || '').trim(),
      travelDuration: visit.departDateTime ? durationStr(now - new Date(visit.departDateTime)) : '',
      status: 'arrived', updatedAt: now,
    };
    await db.collection(COL.salesVisits).updateOne({ _id }, { $set: set });
    res.json({ ok: true, ...set });
  } catch (err) {
    console.error('[erp sales-visit arrive] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to mark arrival' });
  }
});

// Finish visit — captures out location + optional remark + computes stay time (arrive → out).
router.patch('/sales-visits/:id/out', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid visit id' });
  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const visit = await db.collection(COL.salesVisits).findOne({ _id });
    if (!visit) return res.status(404).json({ ok: false, error: 'Visit not found' });
    if (visit.outDateTime) return res.status(409).json({ ok: false, error: 'Visit already completed' });
    const b = req.body || {};
    const now = new Date();
    const lat = numOr(b.latitude), lon = numOr(b.longitude);
    const since = visit.arriveDateTime ? new Date(visit.arriveDateTime) : new Date(visit.departDateTime);
    const set = {
      outDateTime: now, outLatitude: lat, outLongitude: lon,
      outMapLink: mapLinkOf(lat, lon), outAddress: String(b.address || '').trim(),
      stayDuration: durationStr(now - since),
      status: 'completed', updatedAt: now,
    };
    if (typeof b.remark === 'string') set.remark = b.remark.trim();
    await db.collection(COL.salesVisits).updateOne({ _id }, { $set: set });
    res.json({ ok: true, ...set });
  } catch (err) {
    console.error('[erp sales-visit out] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to complete visit' });
  }
});

// Append a live GPS ping to a visit's track (only the `salesvisits` collection).
// Builds the `track` array on first push — no other collection or field is altered.
router.post('/sales-visits/:id/track', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid visit id' });
  const lat = numOr(req.body?.latitude), lon = numOr(req.body?.longitude);
  if (lat === '' || lon === '') return res.status(400).json({ ok: false, error: 'Latitude/longitude required' });
  try {
    const db = await getDb();
    const now = new Date();
    const r = await db.collection(COL.salesVisits).updateOne(
      { _id: new ObjectId(id) },
      { $push: { track: { lat, lon, at: now } }, $set: { updatedAt: now } }
    );
    if (!r.matchedCount) return res.status(404).json({ ok: false, error: 'Visit not found' });
    res.json({ ok: true });
  } catch (err) {
    console.error('[erp sales-visit track] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to save location' });
  }
});

// ───────────────────────── Follow-up Plans (dedicated `followups` collection) ─────────────────────────
// Morning / evening follow-up plans entered by sales persons. Stored in the new `followups`
// collection — completely separate from GPS-tracked `salesvisits`. Writes ONLY to `followups`.

// Create a follow-up plan (one record per company).
router.post('/follow-ups/plan', async (req, res) => {
  const b = req.body || {};
  const id = String(b.employeeId || '');
  const employeeId = ObjectId.isValid(id) ? new ObjectId(id) : null;
  const shift = String(b.shift || '').trim().toLowerCase();
  if (!SHIFTS.includes(shift)) return res.status(400).json({ ok: false, error: 'Shift must be morning or evening' });
  const companies = (Array.isArray(b.companies) ? b.companies : [])
    .map((c) => ({
      name: String(c.name || '').trim(),
      address: String(c.address || c.city || '').trim(),
      purpose: String(c.purpose || '').trim(),
    }))
    .filter((c) => c.name);
  if (companies.length === 0) return res.status(400).json({ ok: false, error: 'Add at least one company' });
  try {
    const db = await getDb();
    let emp = null;
    if (employeeId) {
      emp = await db.collection(COL.employees).findOne({ _id: employeeId });
    }
    const now = new Date();
    let planDate = dayStart(now);
    if (b.date) {
      const parts = String(b.date).slice(0, 10).split('-');
      if (parts.length === 3) {
        planDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 0, 0, 0, 0);
      }
    }
    // Auto-resolve salesperson name from employee or payload or fallback
    const salesPersonName = emp?.username || String(b.salesPersonName || '').trim() || 'Admin';
    const statusVal = String(b.status || 'planned').trim().toLowerCase();
    const docs = companies.map((c) => ({
      employeeId: employeeId || new ObjectId(),
      salesPersonName,
      shift,
      customerName: c.name,
      address: c.address,
      city: c.address,
      purpose: c.purpose,
      status: statusVal,
      date: planDate,
      createdAt: now,
      updatedAt: now,
    }));
    const r = await db.collection(COL.followUps).insertMany(docs);
    res.status(201).json({ ok: true, inserted: r.insertedCount });
  } catch (err) {
    console.error('[erp follow-ups plan] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to create follow-up plan' });
  }
});

// List follow-up plans (admin: all; employee: own via employeeId).
router.get('/follow-ups', async (req, res) => {
  try {
    const db = await getDb();
    const match = {};
    let start = dayStart(new Date());
    if (req.query.from && req.query.to) {
      const p1 = String(req.query.from).slice(0, 10).split('-');
      const p2 = String(req.query.to).slice(0, 10).split('-');
      const d1 = p1.length === 3 ? new Date(Number(p1[0]), Number(p1[1]) - 1, Number(p1[2]), 0, 0, 0, 0) : dayStart(new Date(String(req.query.from)));
      const d2 = p2.length === 3 ? new Date(Number(p2[0]), Number(p2[1]) - 1, Number(p2[2]) + 1, 0, 0, 0, 0) : new Date(dayStart(new Date(String(req.query.to))).getTime() + 86400000);
      match.date = { $gte: d1, $lt: d2 };
    } else {
      if (req.query.date) {
        const parts = String(req.query.date).slice(0, 10).split('-');
        if (parts.length === 3) {
          start = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 0, 0, 0, 0);
        } else {
          start = dayStart(new Date(String(req.query.date)));
        }
      }
      const end = new Date(start.getTime() + 86400000);
      match.$or = [
        { date: { $gte: start, $lt: end } },
        { date: String(req.query.date || start.toISOString().slice(0, 10)).slice(0, 10) },
      ];
    }
    if (req.query.employeeId && ObjectId.isValid(String(req.query.employeeId))) {
      match.employeeId = new ObjectId(String(req.query.employeeId));
    }
    if (!(await collectionExists(db, COL.followUps))) {
      return res.json({ ok: true, date: start.toISOString().slice(0, 10), rows: [] });
    }
    const rows = await db.collection(COL.followUps).aggregate([
      { $match: match },
      { $lookup: { from: COL.employees, localField: 'employeeId', foreignField: '_id', as: '_e' } },
      { $addFields: {
        employeeName: { $ifNull: [{ $arrayElemAt: ['$_e.username', 0] }, '$salesPersonName'] },
        empCode: { $ifNull: [{ $arrayElemAt: ['$_e.empCode', 0] }, ''] },
        city: { $ifNull: ['$city', '$address'] },
        address: { $ifNull: ['$address', '$city'] },
      } },
      { $project: { _e: 0, __v: 0 } },
      { $sort: { createdAt: -1 } },
    ]).toArray();
    res.json({ ok: true, date: start.toISOString().slice(0, 10), rows });
  } catch (err) {
    console.error('[erp follow-ups] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load follow-up plans' });
  }
});

// Update follow-up plan status (mark as completed, planned, etc.)
router.patch('/follow-ups/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid follow-up id' });

  const status = String(req.body?.status || '').trim().toLowerCase();
  if (!status) return res.status(400).json({ ok: false, error: 'Status is required' });
  if (!['planned', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ ok: false, error: 'Invalid status' });
  }

  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const result = await db.collection(COL.followUps).updateOne({ _id }, { $set: { status, updatedAt: new Date() } });
    if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Follow-up not found' });
    const row = await db.collection(COL.followUps).findOne({ _id });
    res.json({ ok: true, row: clean(row) });
  } catch (err) {
    console.error('[erp follow-ups patch] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to update follow-up' });
  }
});

// Depart from follow-up visit (check in)
router.patch('/follow-ups/:id/depart', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid follow-up id' });

  const lat = toNum(req.body?.latitude);
  const lon = toNum(req.body?.longitude);
  if (lat === '' || lon === '' || lat === null || lon === null || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon)) || (Number(lat) === 0 && Number(lon) === 0)) {
    return res.status(400).json({ ok: false, error: 'GPS location is required to Check In. Please enable location and try again.' });
  }

  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const now = new Date();
    const result = await db.collection(COL.followUps).updateOne({ _id }, {
      $set: {
        status: 'started',
        departDateTime: now,
        departLatitude: lat,
        departLongitude: lon,
        departAddress: String(req.body?.address || '').trim(),
        updatedAt: now
      }
    });
    if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Visit not found' });
    const row = await db.collection(COL.followUps).findOne({ _id });
    res.json({ ok: true, row: clean(row) });
  } catch (err) {
    console.error('[erp follow-ups depart] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to mark departure' });
  }
});

// Arrive at follow-up visit
router.patch('/follow-ups/:id/arrive', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid follow-up id' });

  const lat = toNum(req.body?.latitude);
  const lon = toNum(req.body?.longitude);
  if (lat === '' || lon === '' || lat === null || lon === null || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon)) || (Number(lat) === 0 && Number(lon) === 0)) {
    return res.status(400).json({ ok: false, error: 'GPS location is required to Check In. Please enable location and try again.' });
  }

  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const now = new Date();
    const result = await db.collection(COL.followUps).updateOne({ _id }, {
      $set: {
        status: 'arrived',
        arriveDateTime: now,
        arriveLatitude: lat,
        arriveLongitude: lon,
        arriveAddress: String(req.body?.address || '').trim(),
        updatedAt: now
      }
    });
    if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Visit not found' });
    const row = await db.collection(COL.followUps).findOne({ _id });
    res.json({ ok: true, row: clean(row) });
  } catch (err) {
    console.error('[erp follow-ups arrive] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to mark arrival' });
  }
});

// Search existing names without creating customer or doctor records while typing.
router.get('/visits/suggestions', async (req, res) => {
  const kind = req.query.kind === 'doctor' ? 'doctor' : 'company';
  const q = String(req.query.q || '').trim().slice(0, 200);
  const company = String(req.query.company || '').trim().slice(0, 200);
  if (!q) return res.json({ ok: true, rows: [] });
  const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rx = { $regex: escape(q), $options: 'i' };
  const own = isEmployee(req.accountRole);
  const ids = own ? [new ObjectId(req.accountUserId), String(req.accountUserId)] : [];
  const companyMatch = company ? { $regex: '^' + escape(company) + '$', $options: 'i' } : null;
  try {
    const db = await getDb();
    const [customers, visits, tasks] = await Promise.all([
      kind === 'company' ? db.collection(COL.customers).find({ $or: [{ hospitalName: rx }, { name: rx }, { fullName: rx }] }, { projection: { hospitalName: 1, name: 1, fullName: 1, address: 1, city: 1, doctorName: 1 } }).limit(12).toArray() : [],
      db.collection(COL.visits).find({ ...(own ? { employeeId: { $in: ids } } : {}), [kind === 'doctor' ? 'doctorName' : 'customerName']: rx, ...(kind === 'doctor' && companyMatch ? { customerName: companyMatch } : {}) }, { projection: { customerName: 1, doctorName: 1, address: 1, city: 1 } }).sort({ createdAt: -1 }).limit(20).toArray(),
      db.collection(COL.tasks).find({ ...(own ? { assignedToId: { $in: ids } } : {}), [kind === 'doctor' ? 'doctorName' : 'hospital']: rx, ...(kind === 'doctor' && companyMatch ? { hospital: companyMatch } : {}) }, { projection: { hospital: 1, doctorName: 1, city: 1 } }).sort({ createdAt: -1 }).limit(20).toArray(),
    ]);
    const seen = new Set();
    const rows = [...customers.map(c => ({ name: String(c.hospitalName || c.name || c.fullName || ''), doctorName: String(c.doctorName || ''), address: String(c.address || c.city || '') })), ...visits.map(v => ({ name: String(v.customerName || ''), doctorName: String(v.doctorName || ''), address: String(v.address || v.city || '') })), ...tasks.map(t => ({ name: String(t.hospital || ''), doctorName: String(t.doctorName || ''), address: String(t.city || '') }))].filter(row => {
      const label = kind === 'doctor' ? row.doctorName : row.name;
      const key = label.trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key); return true;
    }).slice(0, 12);
    res.json({ ok: true, rows });
  } catch { res.status(500).json({ ok: false, error: 'Could not load suggestions. You can still enter a new name.' }); }
});

// Create visit plan in visits collection
router.post('/visits/plan', async (req, res) => {
  const b = req.body || {};
  const id = String(b.employeeId || '');
  const employeeId = ObjectId.isValid(id) ? new ObjectId(id) : null;
  const shift = String(b.shift || '').trim().toLowerCase();
  if (!SHIFTS.includes(shift)) return res.status(400).json({ ok: false, error: 'Shift must be morning or evening' });
  const companies = (Array.isArray(b.companies) ? b.companies : [])
    .map((c) => ({
      name: String(c.name || '').trim(),
      doctorName: String(c.doctorName || '').trim().slice(0, 200),
      address: String(c.address || c.city || '').trim(),
    }))
    .filter((c) => c.name);
  if (companies.length === 0) return res.status(400).json({ ok: false, error: 'Add at least one company' });
  try {
    const db = await getDb();
    let emp = null;
    if (employeeId) {
      emp = await db.collection(COL.employees).findOne({ _id: employeeId });
    }
    const now = new Date();
    let planDate = dayStart(now);
    if (b.date) {
      const parts = String(b.date).slice(0, 10).split('-');
      if (parts.length === 3) {
        planDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 0, 0, 0, 0);
      }
    }
    const salesPersonName = emp?.username || String(b.salesPersonName || '').trim() || 'Admin';
    const docs = companies.map((c) => ({
      employeeId: employeeId || new ObjectId(),
      salesPersonName,
      shift,
      customerName: c.name,
      doctorName: c.doctorName,
      address: c.address,
      city: c.address,
      status: 'planned',
      date: planDate,
      createdAt: now,
      updatedAt: now,
    }));
    const r = await db.collection(COL.visits).insertMany(docs.map((doc, index) => index === 0 ? { ...doc, pushPending: true, pushCount: companies.length } : doc));
    try {
      if (await notifyEnabled(db, 'visit')) await sendVisitPush(employeeId?.toString(), companies.length, String(r.insertedIds[0]));
      await db.collection(COL.visits).updateOne({ _id: r.insertedIds[0] }, { $unset: { pushPending: '', pushCount: '' } });
    }
    catch { console.error('[push] Could not queue visit notification.'); }
    res.status(201).json({ ok: true, inserted: r.insertedCount });
  } catch (err) {
    console.error('[erp visits plan] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to create visit plan' });
  }
});

// Depart from visit plan
router.patch('/visits/:id/depart', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid visit id' });

  const lat = toNum(req.body?.latitude);
  const lon = toNum(req.body?.longitude);
  if (lat === '' || lon === '' || lat === null || lon === null || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon)) || (Number(lat) === 0 && Number(lon) === 0)) {
    return res.status(400).json({ ok: false, error: 'GPS location is required to Check In. Please enable location and try again.' });
  }

  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const now = new Date();
    const result = await db.collection(COL.visits).updateOne({ _id, status: 'planned' }, {
      $set: {
        status: 'arrived',
        arriveDateTime: now,
        arriveLatitude: lat,
        arriveLongitude: lon,
        arriveAddress: String(req.body?.address || '').trim(),
        arriveMapLink: mapLinkOf(lat, lon),
        departMapLink: mapLinkOf(lat, lon),
        departDateTime: now,
        departLatitude: lat,
        departLongitude: lon,
        departAddress: String(req.body?.address || '').trim(),
        updatedAt: now
      }
    });
    if (!result.matchedCount) return res.status(409).json({ ok: false, error: 'Visit is no longer planned. Refresh to see its current status.' });
    const row = await db.collection(COL.visits).findOne({ _id });
    res.json({ ok: true, row: clean(row) });
  } catch (err) {
    console.error('[erp visits depart] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to mark departure' });
  }
});

// Arrive at visit
router.patch('/visits/:id/arrive', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid visit id' });

  const lat = toNum(req.body?.latitude);
  const lon = toNum(req.body?.longitude);
  if (lat === '' || lon === '' || lat === null || lon === null || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon)) || (Number(lat) === 0 && Number(lon) === 0)) {
    return res.status(400).json({ ok: false, error: 'GPS location is required to Check In. Please enable location and try again.' });
  }

  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const now = new Date();
    const result = await db.collection(COL.visits).updateOne({ _id }, {
      $set: {
        status: 'arrived',
        arriveDateTime: now,
        arriveLatitude: lat,
        arriveLongitude: lon,
        arriveAddress: String(req.body?.address || '').trim(),
        updatedAt: now
      }
    });
    if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Visit not found' });
    const row = await db.collection(COL.visits).findOne({ _id });
    res.json({ ok: true, row: clean(row) });
  } catch (err) {
    console.error('[erp visits arrive] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to mark arrival' });
  }
});

// Get visit records
router.get('/visits', async (req, res) => {
  try {
    const db = await getDb();
    if (!(await collectionExists(db, COL.visits))) {
      return res.json({ ok: true, rows: [] });
    }
    // ?date=YYYY-MM-DD → only that day's plans (same local-midnight rule used when the plan is saved).
    // Older checkout docs (no `date`, linked by `visitId`) are kept so their details still show.
    const legacyCheckout = { visitId: { $exists: true }, date: { $exists: false } };
    const plan = {};
    const ymd = (s) => { const p = String(s).slice(0, 10).split('-'); return p.length === 3 ? new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 0, 0, 0, 0) : null; };
    if (req.query.from && req.query.to) {
      // ?from=YYYY-MM-DD&to=YYYY-MM-DD → plans dated within the range (inclusive)
      const a = ymd(req.query.from), b = ymd(req.query.to);
      if (a && b) plan.date = { $gte: a, $lt: new Date(b.getTime() + 86400000) };
    } else if (req.query.date) {
      const p = String(req.query.date).slice(0, 10).split('-');
      if (p.length === 3) {
        const start = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 0, 0, 0, 0);
        plan.date = { $gte: start, $lt: new Date(start.getTime() + 86400000) };
      }
    }
    if (req.query.employeeId && ObjectId.isValid(String(req.query.employeeId))) {
      plan.employeeId = new ObjectId(String(req.query.employeeId));
    }
    const filter = Object.keys(plan).length ? { $or: [plan, legacyCheckout] } : {};
    const max = req.query.from && req.query.to ? 5000 : 500;
    const rows = await db.collection(COL.visits).find(filter).sort({ createdAt: -1 }).limit(max).toArray();
    res.json({ ok: true, rows: rows.map(clean) });
  } catch (err) {
    console.error('[erp visits] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load visits' });
  }
});

// Interested leads and lost leads. A lead is a checked-out visit the sales person marked "interested".
router.get('/visits/leads', async (req, res) => {
  try {
    const db = await getDb();
    if (!(await collectionExists(db, COL.visits))) return res.json({ ok: true, rows: [] });
    const type = req.query.type === 'lost' ? 'lost' : 'interested';
    const employeeId = String(isEmployee(req.accountRole) ? req.accountUserId : req.query.employeeId || '');
    if (employeeId && !ObjectId.isValid(employeeId)) return res.status(400).json({ ok: false, error: 'Invalid salesperson' });
    const scope = employeeId ? { employeeId: { $in: [new ObjectId(employeeId), employeeId] } } : {};
    const base = { customerName: { $exists: true, $nin: ['', null] }, ...scope };
    const filter = type === 'lost'
      ? { ...base, leadStatus: 'lost' }
      : { ...base, interested: 'yes', leadStatus: { $nin: ['lost', 'won'] } };
    const sort = type === 'lost' ? { lostAt: -1, updatedAt: -1 } : { nextMeetingDate: 1, updatedAt: -1 };
    const rows = await db.collection(COL.visits).find(filter).sort(sort).limit(500).toArray();
    res.json({ ok: true, rows: rows.map(clean) });
  } catch (err) {
    console.error('[erp visits leads] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load leads' });
  }
});

// Move a lead to Lost (with a reason) or reopen it back to the interested pipeline.
router.patch('/visits/:id/lead', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid visit id' });
  const action = String(req.body?.action || '').trim();
  if (!['lost', 'reopen'].includes(action)) return res.status(400).json({ ok: false, error: 'Invalid lead action' });
  const reason = String(req.body?.reason || '').trim().slice(0, 1000);
  if (action === 'lost' && !reason) return res.status(400).json({ ok: false, error: 'A reason is required to mark the lead lost.' });
  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const now = new Date();
    const scope = isEmployee(req.accountRole) ? { employeeId: { $in: [new ObjectId(req.accountUserId), String(req.accountUserId)] } } : {};
    const set = action === 'lost'
      ? { leadStatus: 'lost', lostReason: reason, lostAt: now, updatedAt: now }
      : { leadStatus: 'open', lostReason: '', lostAt: null, updatedAt: now };
    const result = await db.collection(COL.visits).updateOne({ _id, ...scope }, { $set: set });
    if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Lead not found' });
    const row = await db.collection(COL.visits).findOne({ _id });
    res.json({ ok: true, row: clean(row) });
  } catch (err) {
    console.error('[erp visits lead] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to update lead' });
  }
});

// Mark visit as completed
router.patch('/visits/:id/complete', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid visit id' });

  const latitude = toNum(req.body?.latitude);
  const longitude = toNum(req.body?.longitude);
  if (latitude === '' || longitude === '' || latitude === null || longitude === null || !Number.isFinite(Number(latitude)) || !Number.isFinite(Number(longitude)) || (Number(latitude) === 0 && Number(longitude) === 0)) {
    return res.status(400).json({ ok: false, error: 'GPS location is required to Check Out. Please enable location and try again.' });
  }

  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const now = new Date();
    const result = await db.collection(COL.visits).updateOne({ _id }, {
      $set: {
        status: 'completed',
        checkoutDateTime: now,
        outDateTime: now,
        outLatitude: latitude,
        outLongitude: longitude,
        outAddress: String(req.body?.address || '').trim(),
        outMapLink: mapLinkOf(latitude, longitude),
        updatedAt: now
      }
    });
    if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Visit not found' });
    const row = await db.collection(COL.visits).findOne({ _id });
    res.json({ ok: true, row: clean(row) });
  } catch (err) {
    console.error('[erp visits complete] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to complete visit' });
  }
});

// Checkout — saves the meeting details + checkout GPS onto the SAME visit document and
// computes travel (check in → reached) and stay (reached → checkout) durations.
router.post('/visits/checkout', async (req, res) => {
  const b = req.body || {};
  const visitId = String(b.visitId || '').trim();
  if (!ObjectId.isValid(visitId)) return res.status(400).json({ ok: false, error: 'Invalid visit id' });
  const personName = String(b.personName || '').trim();
  const contactNumber = String(b.contactNumber || '').trim();
  const purpose = String(b.purpose || '').trim();
  const discussionPoint = String(b.discussionPoint || '').trim();
  const interested = ['yes', 'no', ''].includes(String(b.interested || '').trim().toLowerCase()) ? String(b.interested || '').trim().toLowerCase() : '';
  let nextDate;
  try { nextDate = meetingDate(b.nextMeetingDate); }
  catch (error) { return res.status(400).json({ ok: false, error: error.message }); }
  const latitude = toNum(b.latitude);
  const longitude = toNum(b.longitude);
  const address = String(b.address || '').trim();
  if (latitude === '' || longitude === '' || latitude === null || longitude === null || !Number.isFinite(Number(latitude)) || !Number.isFinite(Number(longitude)) || (Number(latitude) === 0 && Number(longitude) === 0)) {
    return res.status(400).json({ ok: false, error: 'GPS location is required to Check Out. Please enable location and try again.' });
  }

  if (!personName || !contactNumber || !purpose) {
    return res.status(400).json({ ok: false, error: 'Person name, contact number, and purpose are required' });
  }

  try {
    const db = await getDb();
    const _id = new ObjectId(visitId);
    const visit = await db.collection(COL.visits).findOne({ _id, ...(isEmployee(req.accountRole) ? { employeeId: { $in: [new ObjectId(req.accountUserId), String(req.accountUserId)] } } : {}) });
    if (!visit) return res.status(404).json({ ok: false, error: 'Visit not found' });
    if (nextDate && !String(visit.customerName || '').trim()) return res.status(400).json({ ok: false, error: 'A client name is required to schedule the next meeting.' });
    if (visit.nextMeetingDate && visit.nextMeetingDate !== (b.nextMeetingDate || '')) return res.status(409).json({ ok: false, error: 'A next meeting is already scheduled for this visit.' });
    const now = new Date();
    const set = {
      personName,
      contactNumber,
      purpose,
      discussionPoint,
      interested,
      ...(nextDate ? { nextMeetingDate: b.nextMeetingDate } : {}),
      outDateTime: now,
      outLatitude: latitude,
      outLongitude: longitude,
      outAddress: address,
      outMapLink: mapLinkOf(latitude, longitude),
      checkoutDateTime: now,
      status: 'completed',
      updatedAt: now,
    };
    if (visit.departDateTime && visit.arriveDateTime) {
      set.travelDuration = durationStr(new Date(visit.arriveDateTime) - new Date(visit.departDateTime));
    }
    const stayFrom = visit.arriveDateTime || visit.departDateTime;
    if (stayFrom) set.stayDuration = durationStr(now - new Date(stayFrom));
    const saved = await db.collection(COL.visits).updateOne({ _id, ...(nextDate ? { $or: [{ nextMeetingDate: { $exists: false } }, { nextMeetingDate: null }, { nextMeetingDate: b.nextMeetingDate }] } : {}) }, { $set: set });
    if (!saved.matchedCount) return res.status(409).json({ ok: false, error: 'A different next meeting date has already been saved. Please refresh.' });
    if (nextDate) {
      const plan = nextMeetingPlan(visit, nextDate, personName, contactNumber, now);
      await db.collection(COL.visits).updateOne({ _id: plan._id }, { $setOnInsert: plan }, { upsert: true });
      await db.collection(COL.visits).updateOne({ _id }, { $set: { nextMeetingVisitId: String(plan._id) } });
    }
    const row = await db.collection(COL.visits).findOne({ _id });
    res.json({ ok: true, row: clean(row) });
  } catch (err) {
    console.error('[erp visits checkout] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to save visit record' });
  }
});

// ───────────────────────── Real-time GPS logs & Excel upload (new `gpslogs` collection) ─────────────────────────
// Records { mobileNumber, name, latitude, longitude, mapLink, address, dateTime, source }.
// Writes ONLY to the new `gpslogs` collection — no existing collection is touched.

const toNum = (v) => { const n = Number(v); return v !== '' && v != null && isFinite(n) ? n : null; };

router.get('/gps-logs', async (req, res) => {
  try {
    const db = await getDb();
    if (!(await collectionExists(db, COL.gpsLogs))) return res.json({ ok: true, rows: [], mobiles: [], total: 0 });
    const coll = db.collection(COL.gpsLogs);
    const filter = {};
    const mobile = String(req.query.mobile || '').trim();
    if (mobile && mobile !== 'all') filter.mobileNumber = mobile;
    const q = String(req.query.q || '').trim();
    if (q) filter.$or = [
      { mobileNumber: { $regex: q, $options: 'i' } },
      { name: { $regex: q, $options: 'i' } },
      { address: { $regex: q, $options: 'i' } },
    ];
    if (req.query.from || req.query.to) {
      filter.dateTime = {};
      if (req.query.from) filter.dateTime.$gte = dayStart(new Date(String(req.query.from)));
      if (req.query.to) filter.dateTime.$lt = new Date(dayStart(new Date(String(req.query.to))).getTime() + 86400000);
    }
    const [rows, mobiles, total] = await Promise.all([
      coll.find(filter).sort({ dateTime: -1 }).limit(2000).toArray(),
      coll.distinct('mobileNumber'),
      coll.countDocuments(filter),
    ]);
    res.json({ ok: true, rows: rows.map(clean), mobiles: mobiles.filter(Boolean).sort(), total });
  } catch (err) {
    console.error('[erp gps-logs] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load GPS logs' });
  }
});

// Bulk import rows from an uploaded Excel/CSV (parsed on the client into JSON).
router.post('/gps-logs/bulk', async (req, res) => {
  const list = Array.isArray(req.body?.rows) ? req.body.rows : [];
  const source = String(req.body?.source || 'excel');
  const now = new Date();
  const docs = list.map((r) => {
    const lat = toNum(r.latitude ?? r.lat ?? r.Latitude ?? r.LAT);
    const lon = toNum(r.longitude ?? r.lon ?? r.lng ?? r.Longitude ?? r.LONG);
    if (lat == null || lon == null) return null;
    const dtRaw = r.dateTime ?? r.datetime ?? r.date ?? r.timestamp ?? r.Time ?? r.DateTime;
    const d = dtRaw ? new Date(dtRaw) : now;
    return {
      mobileNumber: String(r.mobileNumber ?? r.mobile ?? r.Mobile ?? r.phone ?? r.Phone ?? '').trim(),
      name: String(r.name ?? r.Name ?? r.salesPerson ?? r.SalesPerson ?? '').trim(),
      latitude: lat, longitude: lon, mapLink: mapLinkOf(lat, lon),
      address: String(r.address ?? r.Address ?? '').trim(),
      dateTime: isNaN(d.getTime()) ? now : d,
      source, createdAt: now,
    };
  }).filter(Boolean);
  if (docs.length === 0) return res.status(400).json({ ok: false, error: 'No valid rows with latitude/longitude found' });
  try {
    const db = await getDb();
    const r = await db.collection(COL.gpsLogs).insertMany(docs);
    res.status(201).json({ ok: true, inserted: r.insertedCount });
  } catch (err) {
    console.error('[erp gps bulk] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to import rows' });
  }
});

// Capture a single live GPS ping.
router.post('/gps-logs/ping', async (req, res) => {
  const lat = toNum(req.body?.latitude), lon = toNum(req.body?.longitude);
  if (lat == null || lon == null) return res.status(400).json({ ok: false, error: 'Latitude/longitude required' });
  const now = new Date();
  const doc = {
    mobileNumber: String(req.body?.mobileNumber || '').trim(),
    name: String(req.body?.name || '').trim(),
    latitude: lat, longitude: lon, mapLink: mapLinkOf(lat, lon),
    address: String(req.body?.address || '').trim(),
    dateTime: now, source: 'live', createdAt: now,
  };
  try {
    const db = await getDb();
    const r = await db.collection(COL.gpsLogs).insertOne(doc);
    res.status(201).json({ ok: true, row: { _id: r.insertedId, ...doc } });
  } catch (err) {
    console.error('[erp gps ping] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to save ping' });
  }
});

// Clear GPS logs (optionally only one source, e.g. ?source=excel). Deletes from the
// `gpslogs` collection only.
router.delete('/gps-logs', async (req, res) => {
  try {
    const db = await getDb();
    const source = String(req.query.source || '').trim();
    const r = await db.collection(COL.gpsLogs).deleteMany(source ? { source } : {});
    res.json({ ok: true, deleted: r.deletedCount });
  } catch (err) {
    console.error('[erp gps clear] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to clear GPS logs' });
  }
});

// List employees (sales persons) for the quotation form.
router.get('/employees', async (_req, res) => {
  try {
    const db = await getDb();
    if (!(await collectionExists(db, COL.employees))) return res.json({ ok: true, rows: [] });
    const rows = await db.collection(COL.employees).find({}).limit(100).toArray();
    res.json({ ok: true, rows: rows.map((e) => ({
      _id: e._id, name: e.username || e.name || e.fullName || e.empCode || 'Employee', empCode: e.empCode || '', email: e.email || '',
      weekOff: e.weekOff || '', shiftStart: e.shiftStart || '', shiftEnd: e.shiftEnd || '',
      signatureUrl: e.signatureUrl || '',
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
    if (req.query.source === 'quotation') {
      const rows = await findQuotationProducts(db, [COL.catalogProducts, COL.products], req.query.q, req.query.limit, { masterCollection: MASTER_COLLECTION });
      return res.json({ ok: true, rows });
    }
    const q = String(req.query.q || '').trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const filter = q
      ? { $or: [
          { productName: { $regex: q, $options: 'i' } },
          { productCode: { $regex: q, $options: 'i' } },
          { hsnCode: { $regex: q, $options: 'i' } },
        ] }
      : {};
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const rows = await db.collection(req.query.source === 'catalog' ? COL.catalogProducts : COL.products).find(filter).sort({ productName: 1 }).limit(limit).toArray();
    res.json({ ok: true, rows: rows.map((p) => ({
      _id: p._id, productCode: p.productCode || '', productName: p.productName || '', hsnCode: p.hsnCode || '',
      unitPrice: Number(p.unitPrice) || 0, gstRate: Number(p.gstRate) || 0,
    })) });
  } catch (err) {
    console.error('[erp products-list] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load products' });
  }
});

const asObjectId = (v) => (typeof v === 'string' && ObjectId.isValid(v) ? new ObjectId(v) : undefined);

// Include the Indian calendar year and retain the running sequence from legacy quotations.
async function nextQuotationNo(coll) {
  const year = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date());
  const docs = await coll.find({ quotationNo: /^CCME-(?:QUOTE-\d+|QTN-\d{4}-\d+)$/ }, { projection: { quotationNo: 1 } }).toArray();
  let max = 0;
  for (const d of docs) {
    const match = /^(?:CCME-QUOTE-|CCME-QTN-\d{4}-)(\d+)$/.exec(d.quotationNo || '');
    if (match) max = Math.max(max, Number(match[1]));
  }
  let n = max + 1;
  const number = () => 'CCME-QTN-' + year + '-' + String(n).padStart(3, '0');
  while (await coll.findOne({ quotationNo: number() })) n += 1;
  return number();
}

// Create a new quotation. ONLY inserts into the quotations collection, matching the
// existing document shape exactly — no existing data or fields are changed.
router.post('/quotations', async (req, res) => {
  const b = req.body || {};
  let signatureInput;
  try { signatureInput = validateQuotationSignature(b.signature); }
  catch (err) { return res.status(400).json({ ok: false, error: err.message }); }
  const customerName = String(b.customer?.customerName || '').trim();
  const items = Array.isArray(b.products) ? b.products : [];

  if (!customerName) return res.status(400).json({ ok: false, error: 'Customer name is required' });
  const cleanItems = items
    .map((p) => ({
      productName: String(p.productName || '').trim(),
      hsnCode: String(p.hsnCode || '').trim(),
      quantity: Number(p.quantity) || 0,
      price: p.price == null || p.price === '' ? 0 : Number(p.price),
      productId: asObjectId(p.productId),
      productSource: p.productSource === 'master' ? 'master' : undefined,
      priceProvided: p.price != null && p.price !== '',
      gstRate: p.gstRate,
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
    employeeId: asObjectId(b.employeeId || (isEmployee(req.accountRole) ? req.accountUserId : undefined)),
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
    const masterResult = await quotationMasterSnapshots(db, cleanItems, products, gstPercentage);
    doc.products = masterResult.products;
    doc.taxSummary = { gstPercentage: masterResult.gstPercentage, subTotal: masterResult.subTotal, taxAmount: masterResult.taxAmount, otherChargeTotal, grandTotal: +(masterResult.subTotal + masterResult.taxAmount + otherChargeTotal).toFixed(2), ...(masterResult.mixedGstRates ? { mixedGstRates: true, gstRates: masterResult.gstRates } : {}) };
    const actor = await resolveOrderActor(db, req);
    doc.createdBy = actor;
    if (signatureInput) {
      const salesperson = await resolveQuotationSalesperson(db, COL.employees, doc.employeeId, actor, req.accountRole);
      doc.signature = await quotationSignatureSnapshot(signatureInput, salesperson, now, actor);
    } else {
      const targetEmpId = doc.employeeId || actor?.id;
      if (targetEmpId && ObjectId.isValid(String(targetEmpId))) {
        const empDoc = await db.collection(COL.employees).findOne(
          { _id: new ObjectId(String(targetEmpId)) },
          { projection: { username: 1, name: 1, fullName: 1, signatureUrl: 1 } }
        );
        if (empDoc?.signatureUrl) {
          const signerName = String(empDoc.username || empDoc.name || empDoc.fullName || doc.salesPerson || actor?.name || 'Salesperson');
          doc.signature = {
            imageUrl: empDoc.signatureUrl,
            method: 'saved',
            signedById: String(empDoc._id),
            signedBy: signerName,
            signedAt: now,
            recordedById: String(actor?.id || empDoc._id),
            recordedBy: String(actor?.name || signerName),
          };
        }
      }
    }
    doc.quotationNo = await nextQuotationNo(coll);
    const result = await coll.insertOne(doc);
    const row = clean(await coll.findOne({ _id: result.insertedId }));
    res.status(201).json({ ok: true, row });
  } catch (err) {
    console.error('[erp create quotation] error:', err);
    res.status(err.status || 500).json({ ok: false, error: err.status ? err.message : 'Failed to create quotation' });
  }
});

// An admin may add a signature on behalf of the assigned salesperson.
// The signature is an immutable image snapshot until explicitly replaced/removed.
router.patch('/quotations/:id/signature', async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid quotation id' });
  if (!Object.hasOwn(req.body || {}, 'signature')) return res.status(400).json({ ok: false, error: 'A signature or an explicit removal is required.' });
  let input;
  try { input = validateQuotationSignature(req.body?.signature); }
  catch (err) { return res.status(400).json({ ok: false, error: err.message }); }
  try {
    const db = await getDb();
    const coll = db.collection(COL.quotations);
    const _id = new ObjectId(req.params.id);
    const row = await coll.findOne({ _id });
    if (!row) return res.status(404).json({ ok: false, error: 'Quotation not found' });
    if (!canSignQuotation(row, req.accountRole, req.accountUserId)) {
      return res.status(403).json({ ok: false, error: 'You can only sign your own quotations.' });
    }
    const actor = await resolveOrderActor(db, req);
    const salesperson = input ? await resolveQuotationSalesperson(db, COL.employees, row.employeeId || req.body.employeeId, actor, req.accountRole) : null;
    const signature = await quotationSignatureSnapshot(input, salesperson, new Date(), actor);
    // Invalidate the old uploaded PDF so it cannot retain an outdated signature.
    const update = { $set: { updatedAt: new Date() }, $unset: { quotationPdf: '' } };
    if (signature) {
      update.$set.signature = signature;
      if (!row.employeeId) update.$set.employeeId = new ObjectId(salesperson.id);
    }
    else update.$unset.signature = '';
    await coll.updateOne({ _id }, update);
    res.json({ ok: true, signature, ...(salesperson ? { employeeId: salesperson.id, salesPerson: salesperson.name } : {}) });
  } catch (err) {
    console.error('[erp quotation signature] error:', err);
    res.status(err.status || 500).json({ ok: false, error: err.status ? err.message : 'Could not save the quotation signature' });
  }
});

// Save the generated PDF URL on a quotation. ONLY $sets quotationPdf (+ updatedAt) —
// no existing field is removed or changed.
router.patch('/quotations/:id/pdf', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid quotation id' });
  const url = String(req.body?.quotationPdf || req.body?.url || '').trim();
  if (!isCloudinaryAssetUrl(url, 'raw') || !new URL(url).pathname.toLowerCase().endsWith('.pdf')) {
    return res.status(400).json({ ok: false, error: 'A Cloudinary PDF URL is required' });
  }
  try {
    const db = await getDb();
    const quotations = db.collection(COL.quotations);
    const row = await quotations.findOne({ _id: new ObjectId(id) }, { projection: { employeeId: 1, createdBy: 1 } });
    if (!row) return res.status(404).json({ ok: false, error: 'Quotation not found' });
    if (!canSignQuotation(row, req.accountRole, req.accountUserId)) {
      return res.status(403).json({ ok: false, error: 'You can only upload PDFs for your own quotations.' });
    }
    const r = await quotations.updateOne(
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

function withWorkflowStage(row) {
  if (!row || typeof row !== 'object') return row;
  const computed = computeOrderWorkflow(row);
  return { ...row, workflowStage: computed.workflowStage };
}

async function resolveOrderActor(db, req) {
  let actor = null;
  if (ObjectId.isValid(req.accountUserId)) {
    const id = new ObjectId(req.accountUserId);
    for (const collection of [
      COL.employees,
      process.env.MONGODB_ADMINS_COLLECTION || 'admins',
      process.env.MONGODB_USERS_COLLECTION || 'users',
    ]) {
      // eslint-disable-next-line no-await-in-loop
      actor = await db.collection(collection).findOne({ _id: id }, { projection: { username: 1, name: 1, fullName: 1 } });
      if (actor) break;
    }
  }
  return {
    id: String(req.accountUserId || ''),
    name: actor?.username || actor?.name || actor?.fullName || (isEmployee(req.accountRole) ? 'Employee' : 'Admin'),
  };
}

function canManageOrderFlow(req, existing) {
  return workflowAccess(req.accountRole, req.accountUserId, existing, 'delivery');
}

listRoute('/purchase-orders', COL.purchaseOrders);
router.get('/sales-orders', async (req, res) => {
  try {
    const db = await getDb();
    if (isEmployee(req.accountRole)) {
      const rows = await db.collection(COL.salesOrders).find({ salesPersonId: { $in: [req.accountUserId, new ObjectId(req.accountUserId)] } }).sort({ orderDate: -1 }).limit(MAX).toArray();
      return res.json({ ok: true, exists: true, count: rows.length, rows: rows.map((r) => withWorkflowStage(clean(r))) });
    }
    const { exists, rows } = await listCollection(db, COL.salesOrders, { sort: { orderDate: -1 } });
    res.json({ ok: true, exists, count: rows.length, rows: rows.map(withWorkflowStage) });
  } catch { res.status(500).json({ ok: false, error: 'Could not load sales orders' }); }
});
router.post('/sales-orders', async (req, res) => {
  if (!isEmployee(req.accountRole) && !['admin', 'superadmin'].includes(req.accountRole)) return res.status(403).json({ ok: false, error: 'Your account cannot create sales orders.' });
  try {
    const db = await getDb();
    let employee = await db.collection(COL.employees).findOne({ _id: new ObjectId(req.accountUserId) }, { projection: { username: 1, name: 1 } });
    if (!employee && ['admin', 'superadmin'].includes(req.accountRole)) {
      for (const collection of [process.env.MONGODB_ADMINS_COLLECTION || 'admins', process.env.MONGODB_USERS_COLLECTION || 'users']) {
        employee = await db.collection(collection).findOne({ _id: new ObjectId(req.accountUserId) }, { projection: { username: 1, name: 1 } });
        if (employee) break;
      }
    }
    const body = req.body || {};
    let items = body.items;
    if (Array.isArray(items) && items.some((item) => item?.productId)) {
      if (items.length > 100 || items.some((item) => item?.productId && !ObjectId.isValid(String(item.productId)))) return res.status(400).json({ ok: false, error: 'Select valid catalog products.' });
      const ids = items.filter((item) => item?.productId).map((item) => new ObjectId(String(item.productId)));
      const products = await db.collection(COL.catalogProducts).find({ _id: { $in: ids } }, { projection: { productName: 1 } }).toArray();
      const byId = new Map(products.map((product) => [String(product._id), product]));
      if (items.some((item) => item?.productId && !byId.has(String(item.productId)))) return res.status(400).json({ ok: false, error: 'A selected product is no longer available. Please select it again.' });
      items = items.map((item) => item.productId ? { ...item, productName: byId.get(String(item.productId)).productName } : item);
    }
    const doc = buildEmployeeOrder({ ...body, items }, { id: req.accountUserId, name: employee?.username || employee?.name || (isEmployee(req.accountRole) ? 'Employee' : 'Admin') });
    if (!isEmployee(req.accountRole)) {
      doc.source = 'admin';
      const employeeId = String(body.employeeId || '').trim();
      let assignee;
      if (employeeId) {
        if (!ObjectId.isValid(employeeId)) throw new Error('Select a valid salesperson.');
        assignee = await db.collection(COL.employees).findOne({ _id: new ObjectId(employeeId) }, { projection: { username: 1, name: 1, fullName: 1 } });
        if (!assignee) throw new Error('Salesperson not found.');
      }
      doc.salesPersonId = assignee ? String(assignee._id) : '';
      doc.salesPersonName = assignee?.username || assignee?.fullName || assignee?.name || '';
    }
    const coll = db.collection(COL.salesOrders);
    await coll.updateOne({ _id: doc._id }, { $setOnInsert: doc }, { upsert: true });
    res.status(201).json({ ok: true, row: clean(await coll.findOne({ _id: doc._id })) });
  } catch (error) { res.status(400).json({ ok: false, error: error.message || 'Could not create sales order' }); }
});
listRoute('/products', COL.catalogProducts, { sort: { updatedAt: -1 } });

// Tag a sales order with the responsible salesperson (employee). This is what lets
// per-employee targets measure their own order amount / new clients. Pass an empty
// employeeId to clear the assignment. Writes ONLY the salesPerson* fields.
router.patch('/sales-orders/:id/salesperson', async (req, res) => {
  if (isEmployee(req.accountRole)) return res.status(403).json({ ok: false, error: 'Only an administrator can reassign orders.' });
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid id' });
  const b = req.body || {};
  const employeeId = b.employeeId ? String(b.employeeId).trim() : '';
  try {
    const db = await getDb();
    const coll = db.collection(COL.salesOrders);
    const existing = await coll.findOne({ _id: new ObjectId(id) });
    if (!existing) return res.status(404).json({ ok: false, error: 'Order not found' });

    let salesPersonName = String(b.employeeName || '').trim();
    if (employeeId && !salesPersonName && (await collectionExists(db, COL.employees))) {
      const emp = await db.collection(COL.employees).findOne({ _id: new ObjectId(employeeId) });
      salesPersonName = emp?.username || emp?.empCode || '';
    }

    await coll.updateOne(
      { _id: new ObjectId(id) },
      { $set: { salesPersonId: employeeId || null, salesPersonName: employeeId ? salesPersonName : '', updatedAt: new Date() } },
    );
    res.json({ ok: true, row: withWorkflowStage(clean(await coll.findOne({ _id: new ObjectId(id) }))) });
  } catch (err) {
    console.error('[erp assign salesperson] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to assign salesperson' });
  }
});

// Stage 2: Admin approves or rejects a sales order before delivery.
router.patch('/sales-orders/:id/approve', async (req, res) => {
  if (!['admin', 'superadmin'].includes(req.accountRole)) {
    return res.status(403).json({ ok: false, error: 'Only an administrator can approve or reject sales orders.' });
  }
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid order id' });
  try {
    const db = await getDb();
    const coll = db.collection(COL.salesOrders);
    const existing = await coll.findOne({ _id: new ObjectId(id) });
    if (!existing) return res.status(404).json({ ok: false, error: 'Sales order not found.' });
    if (req.body?.expectedRevision != null && req.body.expectedRevision !== (existing.workflowRevision || 0)) return res.status(409).json({ok:false,error:'Order changed. Reload before saving.'});
    const actor = await resolveOrderActor(db, req);
    const patch = applyApproval(existing, req.body || {}, actor);
    await saveWorkflowChange(coll, existing, patch, 'approval', actor);
    res.json({ ok: true, row: withWorkflowStage(clean(await coll.findOne({ _id: new ObjectId(id) }))) });
  } catch (err) {
    res.status(err.status || 400).json({ ok: false, error: err.message || 'Could not update approval status.' });
  }
});

// Stage 3: Record product-wise delivery with POD attachment & installation requirement toggle.
router.patch('/sales-orders/:id/deliver', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid order id' });
  try {
    const db = await getDb();
    const coll = db.collection(COL.salesOrders);
    const existing = await coll.findOne({ _id: new ObjectId(id) });
    if (!existing) return res.status(404).json({ ok: false, error: 'Sales order not found.' });
    if (!canManageOrderFlow(req, existing)) {
      return res.status(403).json({ ok: false, error: 'You do not have permission to record delivery for this order.' });
    }
    if (req.body?.expectedRevision != null && req.body.expectedRevision !== (existing.workflowRevision || 0)) return res.status(409).json({ok:false,error:'Order changed. Reload before saving.'});
    const actor = await resolveOrderActor(db, req);
    const patch = applyDelivery(existing, req.body || {}, actor);
    await saveWorkflowChange(coll, existing, patch, 'delivery', actor);
    res.json({ ok: true, row: withWorkflowStage(clean(await coll.findOne({ _id: new ObjectId(id) }))) });
  } catch (err) {
    res.status(err.status || 400).json({ ok: false, error: err.message || 'Could not record delivery.' });
  }
});

// Stage 4a: Save installation details (Serial No, Installation Date, AMC 1-5yr auto-calculation) & generate report number.
router.patch('/sales-orders/:id/installation', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid order id' });
  try {
    const db = await getDb();
    const coll = db.collection(COL.salesOrders);
    const existing = await coll.findOne({ _id: new ObjectId(id) });
    if (!existing) return res.status(404).json({ ok: false, error: 'Sales order not found.' });
    if (!canManageOrderFlow(req, existing)) {
      return res.status(403).json({ ok: false, error: 'You do not have permission to update installation for this order.' });
    }
    if (req.body?.expectedRevision != null && req.body.expectedRevision !== (existing.workflowRevision || 0)) return res.status(409).json({ok:false,error:'Order changed. Reload before saving.'});
    const actor = await resolveOrderActor(db, req);
    const patch = applyInstallationDetails(existing, req.body || {}, actor);
    await saveWorkflowChange(coll, existing, patch, 'installation', actor);
    res.json({ ok: true, row: withWorkflowStage(clean(await coll.findOne({ _id: new ObjectId(id) }))) });
  } catch (err) {
    res.status(err.status || 400).json({ ok: false, error: err.message || 'Could not save installation details.' });
  }
});

// Stage 4b (Final): Attach signed installation report, finalize installation, and optionally sync to Customer Equipment register.
router.patch('/sales-orders/:id/installation/finalize', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid order id' });
  try {
    const db = await getDb();
    const coll = db.collection(COL.salesOrders);
    const existing = await coll.findOne({ _id: new ObjectId(id) });
    if (!existing) return res.status(404).json({ ok: false, error: 'Sales order not found.' });
    if (!canManageOrderFlow(req, existing)) {
      return res.status(403).json({ ok: false, error: 'You do not have permission to finalize installation for this order.' });
    }
    if (req.body?.expectedRevision != null && req.body.expectedRevision !== (existing.workflowRevision || 0)) return res.status(409).json({ok:false,error:'Order changed. Reload before saving.'});
    const actor = await resolveOrderActor(db, req);
    const { finalizedItems, ...patch } = applyInstallationFinalize(existing, req.body || {}, actor);
    await saveWorkflowChange(coll, existing, patch, 'finalize', actor);

    // Optionally auto-register installed equipment in Customer Equipment / AMC register
    if (req.body?.syncToEquipment !== false && finalizedItems.length) {
      const eqColl = db.collection('customerequipments');
      const now = new Date();
      for (const item of finalizedItems) {
        if (!item.serialNumber) continue;
        const startStr = item.amcEnabled ? item.amcStartDate : item.installationDate;
        const endStr = item.amcEnabled
          ? item.amcEndDate
          : (() => {
              const d = new Date(`${item.installationDate}T00:00:00.000Z`);
              d.setUTCFullYear(d.getUTCFullYear() + 1);
              d.setUTCDate(d.getUTCDate() - 1);
              return d.toISOString().slice(0, 10);
            })();
        // eslint-disable-next-line no-await-in-loop
        await eqColl.updateOne(
          { salesOrderId: existing._id, serialNumber: item.serialNumber },
          {
            $setOnInsert: {
              salesOrderId: existing._id,
              orderNumber: existing.orderNumber || '',
              hospitalName: existing.shippingAddress?.name || 'Customer',
              contactPerson: item.customerSignatory || existing.shippingAddress?.phone || '',
              equipment: item.productName,
              make: '',
              serialNumber: item.serialNumber,
              contractType: item.amcEnabled ? 'AMC' : 'Warranty',
              startDate: startStr ? new Date(startStr) : now,
              endDate: endStr ? new Date(endStr) : now,
              createdAt: now,
              updatedAt: now,
            },
          },
          { upsert: true },
        );
      }
    }

    res.json({ ok: true, row: withWorkflowStage(clean(await coll.findOne({ _id: new ObjectId(id) }))) });
  } catch (err) {
    res.status(err.status || 400).json({ ok: false, error: err.message || 'Could not finalize installation.' });
  }
});

// Create a new product with auto-generated product code
async function nextProductCode(coll) {
  let code;
  // eslint-disable-next-line no-await-in-loop
  do { code = 'PRD' + Math.floor(1000 + Math.random() * 9000); } while (await coll.findOne({ productCode: code }));
  return code;
}

// Create a catalog product
router.post('/products', async (req, res) => {
  const b = req.body || {};
  const productName = String(b.productName || '').trim();
  if (!productName) return res.status(400).json({ ok: false, error: 'Product name is required' });

  try {
    const db = await getDb();
    const coll = db.collection(COL.catalogProducts);
    const productCode = String(b.productCode || '').trim() || await nextProductCode(coll);
    const now = new Date();
    const doc = {
      productCode,
      productName,
      companyName: String(b.companyName || '').trim(),
      category: String(b.category || '').trim(),
      description: String(b.description || '').trim(),
      imageUrl: String(b.imageUrl || '').trim(),
      hsnCode: String(b.hsnCode || '').trim(),
      unitPrice: b.unitPrice != null && String(b.unitPrice).trim() !== '' ? Number(b.unitPrice) : null,
      gstRate: b.gstRate != null && String(b.gstRate).trim() !== '' ? Number(b.gstRate) : null,
      stock: b.stock != null && String(b.stock).trim() !== '' ? Number(b.stock) : null,
      status: String(b.status || 'active').trim().toLowerCase(),
      isActive: (String(b.status || 'active').trim().toLowerCase()) === 'active',
      createdAt: now,
      updatedAt: now,
    };
    const r = await coll.insertOne(doc);
    res.status(201).json({ ok: true, row: clean({ _id: r.insertedId, ...doc }) });
  } catch (err) {
    console.error('[erp create product] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to create product' });
  }
});

// Update a catalog product
router.patch('/products/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid product id' });

  const b = req.body || {};
  const set = {};
  if (typeof b.productName === 'string') set.productName = b.productName.trim();
  if (typeof b.productCode === 'string') set.productCode = b.productCode.trim();
  if (typeof b.companyName === 'string') set.companyName = b.companyName.trim();
  if (typeof b.category === 'string') set.category = b.category.trim();
  if (typeof b.description === 'string') set.description = b.description.trim();
  if (typeof b.imageUrl === 'string') set.imageUrl = b.imageUrl.trim();
  if (typeof b.hsnCode === 'string') set.hsnCode = b.hsnCode.trim();
  if (b.unitPrice !== undefined) set.unitPrice = String(b.unitPrice).trim() === '' ? null : Number(b.unitPrice);
  if (b.gstRate !== undefined) set.gstRate = String(b.gstRate).trim() === '' ? null : Number(b.gstRate);
  if (b.stock !== undefined) set.stock = String(b.stock).trim() === '' ? null : Number(b.stock);
  if (typeof b.status === 'string') {
    const status = b.status.trim().toLowerCase();
    set.status = status;
    set.isActive = status === 'active';
  }
  if (Object.keys(set).length === 0) return res.status(400).json({ ok: false, error: 'Nothing to update' });
  set.updatedAt = new Date();

  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const r = await db.collection(COL.catalogProducts).updateOne({ _id }, { $set: set });
    if (!r.matchedCount) return res.status(404).json({ ok: false, error: 'Product not found' });
    const doc = await db.collection(COL.catalogProducts).findOne({ _id });
    res.json({ ok: true, row: clean(doc) });
  } catch (err) {
    console.error('[erp patch product] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to update product' });
  }
});

// Delete a catalog product
router.delete('/products/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid product id' });

  try {
    const db = await getDb();
    const r = await db.collection(COL.catalogProducts).deleteOne({ _id: new ObjectId(id) });
    if (!r.deletedCount) return res.status(404).json({ ok: false, error: 'Product not found' });
    res.json({ ok: true, deleted: r.deletedCount });
  } catch (err) {
    console.error('[erp delete product] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to delete product' });
  }
});

// ───────────────────────── PRODUCT PARTS ─────────────────────────

// List product parts
listRoute('/parts', COL.productParts, { sort: { createdAt: -1 } });

// Create a new product part
router.post('/parts', async (req, res) => {
  const b = req.body || {};
  const partName = String(b.partName || '').trim();
  if (!partName) return res.status(400).json({ ok: false, error: 'Part name is required' });

  try {
    const db = await getDb();
    const now = new Date();
    const doc = {
      partName,
      productId: b.productId ? new ObjectId(b.productId) : null,
      companyId: b.companyId ? new ObjectId(b.companyId) : null,
      price: b.price != null && String(b.price).trim() !== '' ? Number(b.price) : null,
      gst: b.gst != null && String(b.gst).trim() !== '' ? Number(b.gst) : null,
      totalPrice: b.totalPrice != null && String(b.totalPrice).trim() !== '' ? Number(b.totalPrice) : null,
      description: String(b.description || '').trim(),
      imageUrl: String(b.imageUrl || '').trim(),
      status: String(b.status || 'active').trim().toLowerCase(),
      isActive: (String(b.status || 'active').trim().toLowerCase()) === 'active',
      createdAt: now,
      updatedAt: now,
    };
    const r = await db.collection(COL.productParts).insertOne(doc);
    res.status(201).json({ ok: true, row: clean({ _id: r.insertedId, ...doc }) });
  } catch (err) {
    console.error('[erp create part] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to create part' });
  }
});

// Update a product part
router.patch('/parts/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid part id' });

  const b = req.body || {};
  const set = {};
  if (typeof b.partName === 'string') set.partName = b.partName.trim();
  if (b.productId !== undefined) set.productId = b.productId ? new ObjectId(b.productId) : null;
  if (b.companyId !== undefined) set.companyId = b.companyId ? new ObjectId(b.companyId) : null;
  if (b.price !== undefined) set.price = String(b.price).trim() === '' ? null : Number(b.price);
  if (b.gst !== undefined) set.gst = String(b.gst).trim() === '' ? null : Number(b.gst);
  if (b.totalPrice !== undefined) set.totalPrice = String(b.totalPrice).trim() === '' ? null : Number(b.totalPrice);
  if (typeof b.description === 'string') set.description = b.description.trim();
  if (typeof b.imageUrl === 'string') set.imageUrl = b.imageUrl.trim();
  if (typeof b.status === 'string') {
    const status = b.status.trim().toLowerCase();
    set.status = status;
    set.isActive = status === 'active';
  }
  if (Object.keys(set).length === 0) return res.status(400).json({ ok: false, error: 'Nothing to update' });
  set.updatedAt = new Date();

  try {
    const db = await getDb();
    const _id = new ObjectId(id);
    const r = await db.collection(COL.productParts).updateOne({ _id }, { $set: set });
    if (!r.matchedCount) return res.status(404).json({ ok: false, error: 'Part not found' });
    const doc = await db.collection(COL.productParts).findOne({ _id });
    res.json({ ok: true, row: clean(doc) });
  } catch (err) {
    console.error('[erp patch part] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to update part' });
  }
});

// Delete a product part
router.delete('/parts/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid part id' });

  try {
    const db = await getDb();
    const r = await db.collection(COL.productParts).deleteOne({ _id: new ObjectId(id) });
    if (!r.deletedCount) return res.status(404).json({ ok: false, error: 'Part not found' });
    res.json({ ok: true, deleted: r.deletedCount });
  } catch (err) {
    console.error('[erp delete part] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to delete part' });
  }
});

// ───────────────────────── COMPANY SETTINGS (invoice letterhead) ─────────────────────────
// Single document holding the seller details printed on every tax invoice.

const COMPANY_DEFAULTS = {
  companyName: 'CRITI CARE MEDICAL EQUIPMENTS',
  financialYear: '26-27',
  companyAddress: '05, SALASAR COMMERCIAL COMPLEX, SARONA, RAIPUR',
  form20B: '',
  form21B: '',
  gstNumber: '',
  stateName: 'Chhattisgarh',
  stateCode: '22',
  companyPhone: '',
  companyEmail: '',
  website: '',
  bankAccountName: '',
  bankName: '',
  accountNumber: '',
  branchName: '',
  ifscCode: '',
  swiftCode: '',
  jurisdiction: 'RAIPUR',
  declarations: [
    'Invoice Shown is the actual price of the goods .',
    'Goods once sold will not be taken back or altered .',
    'Intrest @ 18% will be charged if the payment is not maid with in the stipulated time.',
  ],
};

const COMPANY_FIELDS = Object.keys(COMPANY_DEFAULTS);

router.get('/company-settings', async (_req, res) => {
  try {
    const db = await getDb();
    const doc = (await db.collection(COL.companySettings).findOne({})) || {};
    const out = {};
    for (const k of COMPANY_FIELDS) out[k] = doc[k] != null && doc[k] !== '' ? doc[k] : COMPANY_DEFAULTS[k];
    out._id = doc._id ? String(doc._id) : null;
    res.json({ ok: true, settings: out });
  } catch (err) {
    console.error('[erp company-settings] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load company settings' });
  }
});

router.patch('/company-settings', async (req, res) => {
  const b = req.body || {};
  const $set = { updatedAt: new Date() };
  for (const k of COMPANY_FIELDS) {
    if (b[k] == null) continue;
    $set[k] = k === 'declarations'
      ? (Array.isArray(b[k]) ? b[k].map((t) => String(t).trim()).filter(Boolean) : [])
      : String(b[k]).trim();
  }
  try {
    const db = await getDb();
    const coll = db.collection(COL.companySettings);
    const existing = await coll.findOne({});
    if (existing) await coll.updateOne({ _id: existing._id }, { $set });
    else await coll.insertOne({ ...COMPANY_DEFAULTS, ...$set, createdAt: new Date() });

    const doc = (await coll.findOne({})) || {};
    const out = {};
    for (const k of COMPANY_FIELDS) out[k] = doc[k] != null && doc[k] !== '' ? doc[k] : COMPANY_DEFAULTS[k];
    out._id = doc._id ? String(doc._id) : null;
    res.json({ ok: true, settings: out });
  } catch (err) {
    console.error('[erp update company-settings] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to save company settings' });
  }
});

// ───────────────────────── BILLING / TAX INVOICES ─────────────────────────
// Stored in their own `billings` collection, shaped to match the printed
// GST tax invoice (Tally layout) field-for-field.

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitWords(n) {
  if (n < 20) return ONES[n];
  const t = TENS[Math.floor(n / 10)];
  const o = ONES[n % 10];
  return o ? `${t} ${o}` : t;
}

// Indian numbering: crore / lakh / thousand / hundred.
function numberToWords(num) {
  const n = Math.floor(Math.abs(Number(num) || 0));
  if (n === 0) return 'Zero';
  const parts = [];
  const push = (value, label) => { if (value) parts.push(`${twoDigitWords(value)} ${label}`.trim()); };
  push(Math.floor(n / 10000000), 'Crore');
  push(Math.floor((n % 10000000) / 100000), 'Lakh');
  push(Math.floor((n % 100000) / 1000), 'Thousand');
  push(Math.floor((n % 1000) / 100), 'Hundred');
  const rest = n % 100;
  if (rest) parts.push(twoDigitWords(rest));
  return parts.join(' ');
}

// "INR Two Thousand Nine Hundred Fifty Only" / with paise when present.
function amountToWords(amount) {
  const value = Math.round((Number(amount) || 0) * 100) / 100;
  const rupees = Math.floor(value);
  const paise = Math.round((value - rupees) * 100);
  const head = `INR ${numberToWords(rupees)}`;
  return paise > 0 ? `${head} and ${numberToWords(paise)} Paise Only` : `${head} Only`;
}

// Plain sequential invoice numbers (1, 2, 3 ...), independent of the legacy Tally series.
async function nextInvoiceNo(coll) {
  const top = await coll.find({}, { projection: { invoiceNo: 1 } }).sort({ invoiceNo: -1 }).limit(1).toArray();
  const max = Number(top[0]?.invoiceNo) || 0;
  return max + 1;
}

// Recompute every derived figure from raw input so a stored invoice is always
// internally consistent. GST splits into CGST+SGST within the seller's state and
// becomes IGST across state lines.
function buildInvoice(body, company, existing = {}) {
  const items = (Array.isArray(body.items) ? body.items : [])
    .map((it, i) => {
      const quantity = Number(it.quantity) || 0;
      const rate = Number(it.rate) || 0;
      return {
        _id: asObjectId(it._id) || new ObjectId(),
        slNo: i + 1,
        productId: asObjectId(it.productId),
        description: String(it.description || '').trim(),
        subDescription: String(it.subDescription || '').trim(),
        hsnSac: String(it.hsnSac || '').trim(),
        batch: String(it.batch || '').trim(),
        exp: String(it.exp || '').trim(),
        quantity,
        unit: String(it.unit || 'PCS').trim() || 'PCS',
        rate,
        ratePer: String(it.ratePer || it.unit || 'PCS').trim() || 'PCS',
        amount: +(quantity * rate).toFixed(2),
      };
    })
    .filter((it) => it.description && it.quantity > 0);

  for (const it of items) if (!it.productId) delete it.productId;

  const prev = existing.tax || {};
  const gstRate = body.gstRate != null ? Number(body.gstRate) || 0 : Number(prev.gstRate) || 0;
  const discount = body.discount != null ? Number(body.discount) || 0 : Number(prev.discount) || 0;

  const buyerStateCode = String(body.buyer?.stateCode ?? existing.buyer?.stateCode ?? '').trim();
  const sellerStateCode = String(company.stateCode || '').trim();
  const interState = !!buyerStateCode && !!sellerStateCode && buyerStateCode !== sellerStateCode;

  const taxableValue = +Math.max(0, items.reduce((s, it) => s + it.amount, 0) - discount).toFixed(2);

  let cgstRate = 0, sgstRate = 0, igstRate = 0;
  if (interState) igstRate = gstRate;
  else { cgstRate = gstRate / 2; sgstRate = gstRate / 2; }

  const cgstAmount = +((taxableValue * cgstRate) / 100).toFixed(2);
  const sgstAmount = +((taxableValue * sgstRate) / 100).toFixed(2);
  const igstAmount = +((taxableValue * igstRate) / 100).toFixed(2);
  const totalTax = +(cgstAmount + sgstAmount + igstAmount).toFixed(2);

  const beforeRound = +(taxableValue + totalTax).toFixed(2);
  const grandTotal = Math.round(beforeRound);
  const roundOff = +(grandTotal - beforeRound).toFixed(2);

  const prevPay = existing.payment || {};
  const paidAmount = body.paidAmount != null ? Math.max(0, Number(body.paidAmount) || 0) : Number(prevPay.paidAmount) || 0;
  const balance = +Math.max(0, grandTotal - paidAmount).toFixed(2);
  const status = paidAmount <= 0 ? 'unpaid' : balance <= 0 ? 'paid' : 'partial';

  return {
    items,
    totalQuantity: +items.reduce((s, it) => s + it.quantity, 0).toFixed(2),
    tax: {
      gstRate, discount, taxableValue, interState,
      cgstRate, cgstAmount, sgstRate, sgstAmount, igstRate, igstAmount,
      totalTax, roundOff, grandTotal,
    },
    amountInWords: amountToWords(grandTotal),
    taxAmountInWords: amountToWords(totalTax),
    payment: {
      status,
      paidAmount: +paidAmount.toFixed(2),
      balance,
      mode: body.paymentMode != null ? String(body.paymentMode).trim() : String(prevPay.mode || ''),
      paidAt: status === 'paid' ? new Date() : prevPay.paidAt || null,
    },
  };
}

const BUYER_FIELDS = ['name', 'address', 'city', 'stateName', 'stateCode', 'gstin', 'mobile', 'email'];
const META_FIELDS = [
  'deliveryNote', 'modeTermsOfPayment', 'referenceNoAndDate', 'otherReferences',
  'buyersOrderNo', 'dispatchDocNo', 'deliveryNoteDate', 'dispatchedThrough',
  'destination', 'termsOfDelivery',
];

async function loadCompany(db) {
  const doc = (await db.collection(COL.companySettings).findOne({})) || {};
  const out = {};
  for (const k of COMPANY_FIELDS) out[k] = doc[k] != null && doc[k] !== '' ? doc[k] : COMPANY_DEFAULTS[k];
  return out;
}

router.get('/billings', async (req, res) => {
  try {
    const db = await getDb();
    if (!(await collectionExists(db, COL.billings))) {
      return res.json({ ok: true, rows: [], total: 0, page: 1, pages: 0, stats: { total: 0, totalValue: 0, paidValue: 0, dueValue: 0 } });
    }
    const coll = db.collection(COL.billings);

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const q = String(req.query.q || '').trim();
    const status = String(req.query.status || '').trim();

    const filter = {};
    if (status && status !== 'all') filter['payment.status'] = status;
    if (q) {
      const rx = { $regex: q, $options: 'i' };
      filter.$or = [
        { 'buyer.name': rx },
        { 'buyer.city': rx },
        { 'buyer.gstin': rx },
        { 'items.description': rx },
      ];
      const asNum = Number(q);
      if (!Number.isNaN(asNum)) filter.$or.push({ invoiceNo: asNum });
    }

    const [rows, agg] = await Promise.all([
      coll.find(filter).sort({ invoiceNo: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
      coll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            totalValue: { $sum: { $ifNull: ['$tax.grandTotal', 0] } },
            paidValue: { $sum: { $ifNull: ['$payment.paidAmount', 0] } },
            dueValue: { $sum: { $ifNull: ['$payment.balance', 0] } },
          },
        },
      ]).toArray(),
    ]);

    const s = agg[0] || {};
    const total = s.total || 0;
    res.json({
      ok: true,
      rows: rows.map(clean),
      total,
      page,
      pages: Math.ceil(total / limit),
      stats: {
        total,
        totalValue: +(s.totalValue || 0).toFixed(2),
        paidValue: +(s.paidValue || 0).toFixed(2),
        dueValue: +(s.dueValue || 0).toFixed(2),
      },
    });
  } catch (err) {
    console.error('[erp billings] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load bills' });
  }
});

router.get('/billings/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid id' });
  try {
    const db = await getDb();
    const row = await db.collection(COL.billings).findOne({ _id: new ObjectId(id) });
    if (!row) return res.status(404).json({ ok: false, error: 'Bill not found' });
    res.json({ ok: true, row: clean(row), company: await loadCompany(db) });
  } catch (err) {
    console.error('[erp billing detail] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load bill' });
  }
});

router.post('/billings', async (req, res) => {
  const b = req.body || {};
  const buyerName = String(b.buyer?.name || '').trim();
  if (!buyerName) return res.status(400).json({ ok: false, error: 'Buyer name is required' });

  try {
    const db = await getDb();
    const company = await loadCompany(db);
    const { items, totalQuantity, tax, amountInWords, taxAmountInWords, payment } = buildInvoice(b, company);
    if (items.length === 0) return res.status(400).json({ ok: false, error: 'Add at least one line item' });

    const now = new Date();
    const buyer = { customerId: asObjectId(b.buyer?.customerId) };
    for (const k of BUYER_FIELDS) buyer[k] = String(b.buyer?.[k] || '').trim();
    buyer.name = buyerName;
    if (!buyer.customerId) delete buyer.customerId;

    const doc = {
      invoiceDate: b.invoiceDate ? new Date(b.invoiceDate) : now,
      buyersOrderDate: b.buyersOrderDate ? new Date(b.buyersOrderDate) : null,
      financialYear: String(b.financialYear || company.financialYear || '').trim(),
      buyer,
      items,
      totalQuantity,
      tax,
      amountInWords,
      taxAmountInWords,
      payment,
      notes: String(b.notes || '').trim(),
      // Snapshot of the letterhead as it was when the invoice was raised, so a
      // later settings change never rewrites history on an issued invoice.
      sellerSnapshot: company,
      createdAt: now,
      updatedAt: now,
    };
    for (const k of META_FIELDS) doc[k] = String(b[k] || '').trim();

    const coll = db.collection(COL.billings);
    doc.invoiceNo = await nextInvoiceNo(coll);
    const result = await coll.insertOne(doc);
    res.status(201).json({ ok: true, row: clean(await coll.findOne({ _id: result.insertedId })) });
  } catch (err) {
    console.error('[erp create billing] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to create bill' });
  }
});

router.patch('/billings/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid id' });
  const b = req.body || {};

  try {
    const db = await getDb();
    const coll = db.collection(COL.billings);
    const existing = await coll.findOne({ _id: new ObjectId(id) });
    if (!existing) return res.status(404).json({ ok: false, error: 'Bill not found' });

    const company = existing.sellerSnapshot || (await loadCompany(db));
    const $set = { updatedAt: new Date() };

    // Line items are only recomputed when the client actually sends them, so a
    // payment-only PATCH never rewrites the invoice.
    const touchesTotals = b.items != null || b.gstRate != null || b.discount != null
      || b.paidAmount != null || b.paymentMode != null || b.buyer?.stateCode != null;

    if (touchesTotals) {
      const source = { ...b, items: b.items != null ? b.items : existing.items };
      const built = buildInvoice(source, company, existing);
      if (b.items != null) {
        if (built.items.length === 0) return res.status(400).json({ ok: false, error: 'Add at least one line item' });
        $set.items = built.items;
        $set.totalQuantity = built.totalQuantity;
      }
      $set.tax = built.tax;
      $set.amountInWords = built.amountInWords;
      $set.taxAmountInWords = built.taxAmountInWords;
      $set.payment = built.payment;
    }

    if (b.buyer) {
      const buyer = { ...existing.buyer };
      for (const k of BUYER_FIELDS) if (b.buyer[k] != null) buyer[k] = String(b.buyer[k]).trim();
      $set.buyer = buyer;
    }
    for (const k of META_FIELDS) if (b[k] != null) $set[k] = String(b[k]).trim();
    if (b.notes != null) $set.notes = String(b.notes).trim();
    if (b.invoiceDate) $set.invoiceDate = new Date(b.invoiceDate);
    if (b.buyersOrderDate) $set.buyersOrderDate = new Date(b.buyersOrderDate);

    await coll.updateOne({ _id: new ObjectId(id) }, { $set });
    res.json({ ok: true, row: clean(await coll.findOne({ _id: new ObjectId(id) })) });
  } catch (err) {
    console.error('[erp update billing] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to update bill' });
  }
});

router.delete('/billings/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid id' });
  try {
    const db = await getDb();
    const r = await db.collection(COL.billings).deleteOne({ _id: new ObjectId(id) });
    if (!r.deletedCount) return res.status(404).json({ ok: false, error: 'Bill not found' });
    res.json({ ok: true, deleted: r.deletedCount });
  } catch (err) {
    console.error('[erp delete billing] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to delete bill' });
  }
});

// ───────────────────────── PAYMENT FOLLOW-UP ─────────────────────────
// `payment.paidAmount` stays the authoritative total so invoices raised before
// this module keep working untouched; `payments[]` is the itemised log layered
// on top. Anything paid before the log existed shows up as an opening balance.

function paymentStateFor(grandTotal, paidAmount) {
  const paid = +Math.max(0, Number(paidAmount) || 0).toFixed(2);
  const balance = +Math.max(0, (Number(grandTotal) || 0) - paid).toFixed(2);
  return {
    paidAmount: paid,
    balance,
    status: paid <= 0 ? 'unpaid' : balance <= 0 ? 'paid' : 'partial',
  };
}

router.get('/payment-followups', async (req, res) => {
  try {
    const db = await getDb();
    if (!(await collectionExists(db, COL.billings))) {
      return res.json({ ok: true, rows: [], stats: { outstanding: 0, overdue: 0, dueToday: 0, billsPending: 0, collected: 0 } });
    }

    const q = String(req.query.q || '').trim();
    const scope = String(req.query.scope || 'pending').trim();

    const filter = {};
    if (scope === 'pending') filter['payment.balance'] = { $gt: 0 };
    else if (scope === 'overdue') filter['payment.balance'] = { $gt: 0 };
    if (q) {
      const rx = { $regex: q, $options: 'i' };
      filter.$or = [{ 'buyer.name': rx }, { 'buyer.city': rx }, { 'buyer.mobile': rx }];
      const asNum = Number(q);
      if (!Number.isNaN(asNum)) filter.$or.push({ invoiceNo: asNum });
    }

    const docs = await db.collection(COL.billings).find(filter).sort({ invoiceDate: 1 }).limit(500).toArray();

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    let outstanding = 0, overdue = 0, dueToday = 0, collected = 0;

    const rows = docs.map((d) => {
      const grandTotal = d.tax?.grandTotal ?? 0;
      const paidAmount = d.payment?.paidAmount ?? 0;
      const balance = d.payment?.balance ?? Math.max(0, grandTotal - paidAmount);
      const logged = (d.payments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0);

      const invoiceDate = d.invoiceDate ? new Date(d.invoiceDate) : null;
      const ageDays = invoiceDate ? Math.max(0, Math.floor((startOfToday - invoiceDate) / 86400000)) : 0;

      const nextDate = d.followUp?.nextDate ? new Date(d.followUp.nextDate) : null;
      const followUpState = !nextDate ? 'none'
        : nextDate < startOfToday ? 'overdue'
          : nextDate.getTime() === startOfToday.getTime() ? 'today' : 'upcoming';

      if (balance > 0) {
        outstanding += balance;
        if (followUpState === 'overdue') overdue += 1;
        if (followUpState === 'today') dueToday += 1;
      }
      for (const p of d.payments || []) {
        if (p.date && new Date(p.date) >= startOfMonth) collected += Number(p.amount) || 0;
      }

      return {
        _id: String(d._id),
        invoiceNo: d.invoiceNo,
        invoiceDate: d.invoiceDate,
        buyer: d.buyer,
        grandTotal,
        paidAmount,
        balance,
        status: d.payment?.status || 'unpaid',
        ageDays,
        // Money received before the itemised log existed.
        openingPaid: +Math.max(0, paidAmount - logged).toFixed(2),
        payments: (d.payments || []).map((p) => ({ ...p, _id: String(p._id) })),
        followUp: d.followUp || null,
        followUpState,
      };
    });

    const filtered = scope === 'overdue' ? rows.filter((r) => r.followUpState === 'overdue') : rows;

    // Chase the most urgent first: overdue follow-ups, then today, then by age.
    const rank = { overdue: 0, today: 1, upcoming: 2, none: 3 };
    filtered.sort((a, b) => (rank[a.followUpState] - rank[b.followUpState]) || (b.ageDays - a.ageDays));

    res.json({
      ok: true,
      rows: filtered,
      stats: {
        outstanding: +outstanding.toFixed(2),
        overdue,
        dueToday,
        billsPending: rows.filter((r) => r.balance > 0).length,
        collected: +collected.toFixed(2),
      },
    });
  } catch (err) {
    console.error('[erp payment-followups] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load payment follow-ups' });
  }
});

router.post('/billings/:id/payments', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid id' });

  const amount = Number(req.body?.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ ok: false, error: 'Enter a payment amount greater than zero' });
  }

  try {
    const db = await getDb();
    const coll = db.collection(COL.billings);
    const bill = await coll.findOne({ _id: new ObjectId(id) });
    if (!bill) return res.status(404).json({ ok: false, error: 'Bill not found' });

    const grandTotal = bill.tax?.grandTotal ?? 0;
    const alreadyPaid = bill.payment?.paidAmount ?? 0;
    if (amount > +(grandTotal - alreadyPaid).toFixed(2)) {
      return res.status(400).json({ ok: false, error: 'Payment exceeds the outstanding balance' });
    }

    const entry = {
      _id: new ObjectId(),
      amount: +amount.toFixed(2),
      date: req.body?.date ? new Date(req.body.date) : new Date(),
      mode: String(req.body?.mode || '').trim(),
      reference: String(req.body?.reference || '').trim(),
      note: String(req.body?.note || '').trim(),
      createdAt: new Date(),
    };

    const next = paymentStateFor(grandTotal, alreadyPaid + amount);
    await coll.updateOne({ _id: new ObjectId(id) }, {
      $push: { payments: entry },
      $set: {
        'payment.paidAmount': next.paidAmount,
        'payment.balance': next.balance,
        'payment.status': next.status,
        'payment.mode': entry.mode || bill.payment?.mode || '',
        'payment.paidAt': next.status === 'paid' ? entry.date : bill.payment?.paidAt || null,
        updatedAt: new Date(),
      },
    });

    res.status(201).json({ ok: true, row: clean(await coll.findOne({ _id: new ObjectId(id) })) });
  } catch (err) {
    console.error('[erp add payment] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to record payment' });
  }
});

router.delete('/billings/:id/payments/:paymentId', async (req, res) => {
  const { id, paymentId } = req.params;
  if (!ObjectId.isValid(id) || !ObjectId.isValid(paymentId)) {
    return res.status(400).json({ ok: false, error: 'Invalid id' });
  }

  try {
    const db = await getDb();
    const coll = db.collection(COL.billings);
    const bill = await coll.findOne({ _id: new ObjectId(id) });
    if (!bill) return res.status(404).json({ ok: false, error: 'Bill not found' });

    const entry = (bill.payments || []).find((p) => String(p._id) === paymentId);
    if (!entry) return res.status(404).json({ ok: false, error: 'Payment entry not found' });

    const next = paymentStateFor(bill.tax?.grandTotal ?? 0, (bill.payment?.paidAmount ?? 0) - (Number(entry.amount) || 0));
    await coll.updateOne({ _id: new ObjectId(id) }, {
      $pull: { payments: { _id: new ObjectId(paymentId) } },
      $set: {
        'payment.paidAmount': next.paidAmount,
        'payment.balance': next.balance,
        'payment.status': next.status,
        updatedAt: new Date(),
      },
    });

    res.json({ ok: true, row: clean(await coll.findOne({ _id: new ObjectId(id) })) });
  } catch (err) {
    console.error('[erp delete payment] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to remove payment' });
  }
});

router.patch('/billings/:id/followup', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid id' });

  try {
    const db = await getDb();
    const coll = db.collection(COL.billings);
    const followUp = {
      nextDate: req.body?.nextDate ? new Date(req.body.nextDate) : null,
      remark: String(req.body?.remark || '').trim(),
      updatedAt: new Date(),
    };
    const r = await coll.updateOne({ _id: new ObjectId(id) }, { $set: { followUp, updatedAt: new Date() } });
    if (!r.matchedCount) return res.status(404).json({ ok: false, error: 'Bill not found' });
    res.json({ ok: true, row: clean(await coll.findOne({ _id: new ObjectId(id) })) });
  } catch (err) {
    console.error('[erp set followup] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to save follow-up' });
  }
});

// Dashboard — counts and a few recent enquiries.
router.get('/dashboard', async (req, res) => {
  try {
    const db = await getDb();
    if (['employee', 'user', 'sales'].includes(req.accountRole)) {
      const ids = [new ObjectId(req.accountUserId), String(req.accountUserId)];
      const own = (field) => ({ [field]: { $in: ids } });
      const count = async (name, filter) => (await collectionExists(db, name)) ? db.collection(name).countDocuments(filter) : 0;
      // A service call counts as "mine" once it is assigned to me, or while it is waiting
      // for me to accept it — the same scope the service calls page itself uses.
      const serviceCallsCol = process.env.MONGODB_SERVICE_CALLS_COLLECTION || 'servicecalls';
      const workshopCallsCol = process.env.MONGODB_WORKSHOP_CALLS_COLLECTION || 'workshopcalls';
      const myOpenCalls = { $or: [own('assignedToId'), own('pendingAssigneeId')], status: { $ne: 'Resolved' } };
      const today = new Date().toISOString().slice(0, 10);
      const [attendance, leaves, visits, visitPlans, quotations, salesOrders, pendingTasks, completedTasks,
        serviceCalls, workshopCalls, deliveries, storeItems, amcDue, paymentFollowUps, deptSettingsDoc] = await Promise.all([
        count(COL.attendanceLogs, own('employeeId')),
        count(COL.leaves, { ...own('employeeId'), deletedAt: { $exists: false } }),
        count(COL.visits, own('employeeId')),
        count(COL.followUps, own('employeeId')),
        count(COL.quotations, own('employeeId')),
        count(COL.salesOrders, own('salesPersonId')),
        count(COL.tasks, { ...own('assignedToId'), status: 'pending' }),
        count(COL.tasks, { ...own('assignedToId'), status: 'completed' }),
        count(serviceCallsCol, myOpenCalls),
        count(workshopCallsCol, myOpenCalls),
        count(COL.deliveries, own('employeeId')),
        count('storeitems', {}),
        count('customerequipments', { amcFollowUpOn: { $nin: ['', null], $lte: today } }),
        count(COL.billings, { 'followUp.nextDate': { $ne: null, $exists: true } }),
        db.collection(COL.appSettings).findOne({ key: 'departmentDashboards' }),
      ]);
      const recentTasks = (await collectionExists(db, COL.tasks))
        ? (await db.collection(COL.tasks).find(own('assignedToId')).sort({ createdAt: -1 }).limit(5).toArray()).map(clean) : [];
      // The home page splits a service call in two: before the engineer accepts it the call
      // is an inbox item needing a decision, and once accepted it becomes work in progress
      // that belongs with the rest of the engineer's tasks.
      const callFields = { customerName: 1, equipmentName: 1, serialNumber: 1, status: 1, priority: 1,
        scheduledDate: 1, taskTime: 1, workflowStage: 1, assignmentStatus: 1, pendingAssigneeId: 1,
        createdAt: 1, updatedAt: 1 };
      const hasCalls = await collectionExists(db, serviceCallsCol);
      const findCalls = async (filter, sort) => hasCalls
        ? (await db.collection(serviceCallsCol).find(filter).project(callFields).sort(sort).limit(5).toArray()).map(clean)
        : [];
      const [inboxCalls, myOngoingCalls] = await Promise.all([
        findCalls({ ...myOpenCalls, 'workflow.accepted': { $exists: false } }, { createdAt: -1, _id: -1 }),
        findCalls({ ...own('assignedToId'), status: { $ne: 'Resolved' }, 'workflow.accepted': { $exists: true } },
          { updatedAt: -1, createdAt: -1, _id: -1 }),
      ]);
      const myServiceCalls = inboxCalls.map((row) => ({
        ...row,
        needsAcceptance: row.assignmentStatus === 'pending_acceptance'
          && String(row.pendingAssigneeId || '') === String(req.accountUserId),
      }));
      const dashboardConfig = resolveDepartmentConfig(deptSettingsDoc?.configs, req.accountDepartment);
      return res.json({
        ok: true, personal: true,
        department: req.accountDepartment || '',
        dashboardConfig,
        counts: { attendance, leaves, visits, visitPlans, quotations, salesOrders, pendingTasks, completedTasks, serviceCalls, workshopCalls, deliveries, storeItems, amcDue, paymentFollowUps },
        recentTasks, myServiceCalls, myOngoingCalls,
      });
    }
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

    const hasQuotations = await collectionExists(db, COL.quotations);
    // Quotations store the date as `quotationDate`, but older rows only have `createdAt`.
    const dateField = { $ifNull: ['$quotationDate', '$createdAt'] };

    let topProducts = [];
    if (hasQuotations) {
      topProducts = await db.collection(COL.quotations).aggregate([
        { $unwind: '$products' },
        {
          $group: {
            _id: '$products.productName',
            qty: { $sum: '$products.quantity' },
            revenue: { $sum: '$products.total' },
            deals: { $sum: 1 },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 6 },
        { $project: { _id: 0, name: '$_id', qty: 1, revenue: 1, deals: 1 } },
      ]).toArray();
    }

    // Share of quotation value per product: the five biggest, everything else bucketed.
    // (Deliberately not grouped by catalog `category` — no product row carries one.)
    let productMix = [];
    if (hasQuotations) {
      const byProduct = await db.collection(COL.quotations).aggregate([
        { $unwind: '$products' },
        { $group: { _id: '$products.productName', value: { $sum: '$products.total' } } },
        { $match: { value: { $gt: 0 } } },
        { $sort: { value: -1 } },
      ]).toArray();

      productMix = byProduct.slice(0, 5).map((r) => ({ name: r._id, value: +r.value.toFixed(2) }));
      const rest = byProduct.slice(5).reduce((s, r) => s + r.value, 0);
      if (rest > 0) productMix.push({ name: 'Others', value: +rest.toFixed(2) });
    }

    // Daily quotation value. Prefer the trailing week; if nothing was quoted then,
    // fall back to the last seven days that actually have quotations so the card isn't flat.
    const dayKey = (d) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - 6);

    let revenueWeek = [];
    let revenueWindow = 'last7';

    if (hasQuotations) {
      const groupByDay = [
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: dateField } },
            revenue: { $sum: { $ifNull: ['$taxSummary.grandTotal', 0] } },
            count: { $sum: 1 },
          },
        },
      ];

      const inWindow = await db.collection(COL.quotations).aggregate([
        { $match: { $expr: { $gte: [dateField, since] } } },
        ...groupByDay,
      ]).toArray();

      if (inWindow.length > 0) {
        const byDay = new Map(inWindow.map((r) => [r._id, r]));
        revenueWeek = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(since);
          d.setDate(since.getDate() + i);
          const hit = byDay.get(dayKey(d));
          return { date: dayKey(d), revenue: hit ? +hit.revenue.toFixed(2) : 0, count: hit ? hit.count : 0 };
        });
      } else {
        const recentDays = await db.collection(COL.quotations).aggregate([
          ...groupByDay,
          { $sort: { _id: -1 } },
          { $limit: 7 },
        ]).toArray();

        revenueWindow = 'recent';
        revenueWeek = recentDays
          .reverse()
          .map((r) => ({ date: r._id, revenue: +r.revenue.toFixed(2), count: r.count }));
      }
    }

    const build7DaySeries = async (colName, dateExpr, valueExpr) => {
      if (!(await collectionExists(db, colName))) return { rows: [], window: 'last7', total: 0, totalValue: 0 };
      const groupStage = {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: dateExpr } },
          count: { $sum: 1 },
          value: valueExpr ? { $sum: valueExpr } : { $sum: 0 },
        },
      };
      const [inWindow, totalStats] = await Promise.all([
        db.collection(colName).aggregate([{ $match: { $expr: { $gte: [dateExpr, since] } } }, groupStage]).toArray(),
        db.collection(colName).aggregate([{ $group: { _id: null, total: { $sum: 1 }, totalValue: valueExpr ? { $sum: valueExpr } : { $sum: 0 } } }]).toArray(),
      ]);
      const total = totalStats[0]?.total || 0;
      const totalValue = +(totalStats[0]?.totalValue || 0).toFixed(2);
      if (inWindow.length > 0) {
        const byDay = new Map(inWindow.map((r) => [r._id, r]));
        return {
          window: 'last7',
          total,
          totalValue,
          rows: Array.from({ length: 7 }, (_, i) => {
            const d = new Date(since);
            d.setDate(since.getDate() + i);
            const hit = byDay.get(dayKey(d));
            return { date: dayKey(d), count: hit ? hit.count : 0, value: hit ? +hit.value.toFixed(2) : 0 };
          }),
        };
      }
      const recent = await db.collection(colName).aggregate([
        { $match: { $expr: { $ne: [dateExpr, null] } } },
        groupStage,
        { $sort: { _id: -1 } },
        { $limit: 7 },
      ]).toArray();
      return {
        window: 'recent',
        total,
        totalValue,
        rows: recent.reverse().map((r) => ({ date: r._id, count: r.count, value: +r.value.toFixed(2) })),
      };
    };

    const [implantTrend, serviceCallTrend] = await Promise.all([
      build7DaySeries('ortho_implant_cases', { $ifNull: ['$createdAt', new Date()] }, { $ifNull: ['$billing.totalAmount', 0] }),
      build7DaySeries(COL.serviceCalls || 'servicecalls', { $ifNull: ['$createdAt', new Date()] }, null),
    ]);

    res.json({
      ok: true,
      counts: { enquiries, quotations, purchaseOrders, salesOrders, products, customers },
      recentEnquiries,
      topProducts,
      productMix,
      revenueWeek,
      revenueWindow,
      implantWeek: implantTrend.rows,
      implantWindow: implantTrend.window,
      implantTotal: implantTrend.total,
      implantValue: implantTrend.totalValue,
      serviceCallWeek: serviceCallTrend.rows,
      serviceCallWindow: serviceCallTrend.window,
      serviceCallTotal: serviceCallTrend.total,
    });
  } catch (err) {
    console.error('[erp dashboard] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load dashboard' });
  }
});

// Real segment breakdowns for the dashboard KPI pie tiles. Only the tiles that have
// genuine data are returned (sales funnel, sale-order status, billing payment status,
// today's attendance); unsupported tiles show an unavailable state.
router.get('/kpi-breakdowns', async (_req, res) => {
  try {
    const db = await getDb();
    const out = {};

    // ── Sales funnel distribution (real counts) ──
    const countSafe = async (name) => (await collectionExists(db, name)) ? db.collection(name).countDocuments({}) : 0;
    const [enq, quo, so, po] = await Promise.all([
      countSafe(COL.enquiries), countSafe(COL.quotations), countSafe(COL.salesOrders), countSafe(COL.purchaseOrders),
    ]);
    out.sales = { parts: ['Orders', 'Quotations', 'Enquiries', 'Purchase'], segments: [so, quo, enq, po] };

    // ── Sale orders by status ──
    if (await collectionExists(db, COL.salesOrders)) {
      const rows = await db.collection(COL.salesOrders).aggregate([
        { $group: { _id: { $toLower: { $ifNull: ['$status', 'pending'] } }, n: { $sum: 1 } } },
      ]).toArray();
      const by = Object.fromEntries(rows.map((r) => [r._id, r.n]));
      const seg = [
        (by.delivered || 0) + (by.completed || 0),
        (by.processing || 0) + (by.shipped || 0) + (by.dispatched || 0),
        (by.pending || 0) + (by.confirmed || 0) + (by.new || 0),
        (by.cancelled || 0) + (by.returned || 0),
      ];
      out.salesOrders = { parts: ['Delivered', 'Processing', 'Pending', 'Cancelled'], segments: seg };
    }

    // ── Billing by payment status ──
    if (await collectionExists(db, COL.billings)) {
      const rows = await db.collection(COL.billings).aggregate([
        { $group: { _id: { $toLower: { $ifNull: ['$payment.status', 'unpaid'] } }, n: { $sum: 1 } } },
      ]).toArray();
      const by = Object.fromEntries(rows.map((r) => [r._id, r.n]));
      const seg = [by.paid || 0, by.partial || 0, by.unpaid || 0];
      out.billing = { parts: ['Paid', 'Partial', 'Unpaid'], segments: seg };
    }

    // ── Today's attendance (present / half / punch-miss / absent) ──
    if (await collectionExists(db, COL.attendanceLogs)) {
      const empCount = (await collectionExists(db, COL.employees)) ? await db.collection(COL.employees).countDocuments({}) : 0;
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
      const ds = today.toISOString().slice(0, 10);
      const logs = await db.collection(COL.attendanceLogs).find({
        $or: [{ date: { $gte: today, $lt: tomorrow } }, { date: ds }],
      }).toArray();
      let present = 0, half = 0, miss = 0;
      const seen = new Set();
      for (const r of logs) {
        const emp = String(r.employeeId || r._id);
        if (seen.has(emp)) continue;
        seen.add(emp);
        const st = String(r.status || '').toLowerCase();
        if (st === 'half_day' || st.includes('half')) half++;
        else if (st === 'punch_miss' || (r.inDateTime && !r.outDateTime) || (r.loginDateTime && !r.logoutDateTime)) miss++;
        else if (st === 'present' || st === 'completed' || r.loginDateTime || r.inDateTime) present++;
      }
      const absent = Math.max(0, empCount - (present + half + miss));
      const seg = [present, half, miss, absent];
      out.attendance = { parts: ['Present', 'Half-day', 'Punch-miss', 'Absent'], segments: seg };
    }

    [out.serviceCalls, out.workshopCalls] = await Promise.all([callBreakdown(db, 'service'), callBreakdown(db, 'workshop')]);

    // ── Delivery (Orthopaedic Implant cases) ──
    if (await collectionExists(db, 'ortho_implant_cases')) {
      const [row] = await db.collection('ortho_implant_cases').aggregate([
        {
          $group: {
            _id: null,
            completed: { $sum: { $cond: [{ $in: ['$stage', ['closed', 'billed']] }, 1, 0] } },
            dispatched: { $sum: { $cond: [{ $in: ['$stage', ['dispatched', 'handover_confirmed']] }, 1, 0] } },
            requested: { $sum: { $cond: [{ $in: ['$stage', ['requested', 'ready']] }, 1, 0] } },
            inProgress: { $sum: { $cond: [{ $in: ['$stage', ['consumed', 'reconciled']] }, 1, 0] } },
          },
        },
      ]).toArray();
      out.delivery = {
        parts: ['Completed', 'Dispatched', 'Requested', 'In Progress'],
        segments: [row?.completed || 0, row?.dispatched || 0, row?.requested || 0, row?.inProgress || 0],
      };
    }

    // ── AMC Status (AMC Management / customerequipments) ──
    if (await collectionExists(db, 'customerequipments')) {
      const start = new Date(); start.setHours(0, 0, 0, 0);
      const todayIso = start.toISOString().slice(0, 10);
      const [row] = await db.collection('customerequipments').aggregate([
        {
          $group: {
            _id: null,
            all: { $sum: 1 },
            expired: { $sum: { $cond: [{ $and: [{ $ne: ['$endDate', null] }, { $lt: ['$endDate', start] }] }, 1, 0] } },
            due: { $sum: { $cond: [{ $and: [{ $ne: ['$amcFollowUpOn', ''] }, { $ne: ['$amcFollowUpOn', null] }, { $lte: ['$amcFollowUpOn', todayIso] }] }, 1, 0] } },
          },
        },
      ]).toArray();
      const expired = row?.expired || 0;
      const due = row?.due || 0;
      const active = Math.max(0, (row?.all || 0) - expired);
      out.amcStatus = { parts: ['Active', 'Due', 'Expired'], segments: [active, due, expired] };
    }

    // ── Bill to Made (Workshop billing queue) ──
    const wsCol = process.env.MONGODB_WORKSHOP_CALLS_COLLECTION || 'workshopcalls';
    if (await collectionExists(db, wsCol)) {
      const [row] = await db.collection(wsCol).aggregate([
        {
          $group: {
            _id: null,
            pendingBill: { $sum: { $cond: [{ $eq: ['$workshopStage', 'billing'] }, 1, 0] } },
            billMade: { $sum: { $cond: [{ $eq: ['$workshopStage', 'invoiced'] }, 1, 0] } },
            completed: { $sum: { $cond: [{ $or: [{ $eq: ['$workshopStage', 'completed'] }, { $eq: ['$status', 'Completed'] }] }, 1, 0] } },
          },
        },
      ]).toArray();
      out.billToMade = {
        parts: ['Pending Bill', 'Bill Made', 'Completed'],
        segments: [row?.pendingBill || 0, row?.billMade || 0, row?.completed || 0],
      };
    }

    res.json({ ok: true, breakdowns: out });
  } catch (err) {
    console.error('[erp kpi-breakdowns] error:', err);
    res.status(500).json({ ok: false, breakdowns: {} });
  }
});

// ───────────────────────── SALES TARGETS ─────────────────────────
// Admin sets a target (new clients or order amount) for a daily / weekly / monthly
// / yearly window. The "actual" is always computed live from the orders collection
// for the CURRENT window, so progress reflects real orders without any extra write.
const TARGET_PERIODS = ['daily', 'weekly', 'monthly', 'yearly'];
const TARGET_METRICS = ['amount', 'clients'];

// [start, end) range for the current window of a given period (local server time).
function periodRange(period, ref = new Date()) {
  const start = new Date(ref);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  switch (period) {
    case 'weekly': {
      // Week starts Monday.
      const dow = (start.getDay() + 6) % 7;
      start.setDate(start.getDate() - dow);
      end.setTime(start.getTime());
      end.setDate(start.getDate() + 7);
      break;
    }
    case 'monthly':
      start.setDate(1);
      end.setTime(start.getTime());
      end.setMonth(start.getMonth() + 1);
      break;
    case 'yearly':
      start.setMonth(0, 1);
      end.setTime(start.getTime());
      end.setFullYear(start.getFullYear() + 1);
      break;
    case 'daily':
    default:
      end.setDate(start.getDate() + 1);
      break;
  }
  return { start, end };
}

// Compute the actual value for a metric from real orders within [start, end).
// When `employeeId` is given (an employee-assigned target), only orders tagged to
// that salesperson count; otherwise every order in the window counts (company-wide).
async function computeTargetActual(db, metric, start, end, employeeId = null) {
  if (!(await collectionExists(db, COL.salesOrders))) return 0;
  const rows = await db.collection(COL.salesOrders).aggregate(targetActualPipeline(metric, start, end, employeeId)).toArray();
  return metric === 'clients' ? rows[0]?.n || 0 : +(rows[0]?.total || 0).toFixed(2);
}

// Enrich a stored target document with its live actual + percentage for this window.
async function enrichTarget(db, doc, viewerEmployeeId = null) {
  const { start, end } = periodRange(doc.period);
  const actual = await computeTargetActual(db, doc.metric, start, end, viewerEmployeeId || doc.employeeId || null);
  const target = Number(doc.target) || 0;
  const pct = target > 0 ? Math.round((actual / target) * 100) : 0;
  return {
    _id: doc._id,
    period: doc.period,
    metric: doc.metric,
    target,
    note: doc.note || '',
    // null/empty employeeId = company-wide target (visible to everyone).
    employeeId: doc.employeeId ? String(doc.employeeId) : null,
    employeeName: doc.employeeName || '',
    actual,
    pct,
    periodStart: start,
    periodEnd: end,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

// List targets, each with live actual vs target for the current window.
// ?employeeId=<id> → that employee's own targets + company-wide ones (for the
// employee's own view). No filter → every target (admin view).
router.get('/targets', async (req, res) => {
  try {
    const db = await getDb();
    if (!(await collectionExists(db, COL.targets))) return res.json({ ok: true, rows: [] });
    const employeeId = String(isEmployee(req.accountRole) ? req.accountUserId : req.query.employeeId || '').trim();
    const filter = employeeId ? { $or: [{ employeeId }, { employeeId: null }, { employeeId: { $exists: false } }] } : {};
    const docs = await db.collection(COL.targets).find(filter).sort({ metric: 1, createdAt: 1 }).toArray();
    const rows = await Promise.all(docs.map((d) => enrichTarget(db, d, isEmployee(req.accountRole) ? req.accountUserId : null)));
    res.json({ ok: true, rows });
  } catch (err) {
    console.error('[erp targets list] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load targets' });
  }
});

// Create or update a target. One target per (period, metric, employee) — setting
// the same combination again replaces it. employeeId omitted = company-wide.
router.post('/targets', async (req, res) => {
  const b = req.body || {};
  const period = String(b.period || '').toLowerCase();
  const metric = String(b.metric || '').toLowerCase();
  const target = Number(b.target);
  const employeeId = b.employeeId ? String(b.employeeId).trim() : null;
  const employeeName = String(b.employeeName || '').trim();
  if (!TARGET_PERIODS.includes(period)) return res.status(400).json({ ok: false, error: 'Invalid period' });
  if (!TARGET_METRICS.includes(metric)) return res.status(400).json({ ok: false, error: 'Invalid metric' });
  if (!isFinite(target) || target <= 0) return res.status(400).json({ ok: false, error: 'Target must be a positive number' });
  try {
    const db = await getDb();
    const now = new Date();
    const coll = db.collection(COL.targets);
    await coll.updateOne(
      { period, metric, employeeId },
      {
        $set: { period, metric, target, note: String(b.note || '').trim(), employeeId, employeeName, updatedAt: now },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true },
    );
    const doc = await coll.findOne({ period, metric, employeeId });
    res.status(201).json({ ok: true, row: await enrichTarget(db, doc) });
  } catch (err) {
    console.error('[erp targets create] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to save target' });
  }
});

// Update an existing target's value or note.
router.patch('/targets/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid id' });
  const b = req.body || {};
  const $set = { updatedAt: new Date() };
  if (b.target != null) {
    const target = Number(b.target);
    if (!isFinite(target) || target <= 0) return res.status(400).json({ ok: false, error: 'Target must be a positive number' });
    $set.target = target;
  }
  if (b.note != null) $set.note = String(b.note).trim();
  try {
    const db = await getDb();
    const coll = db.collection(COL.targets);
    const existing = await coll.findOne({ _id: new ObjectId(id) });
    if (!existing) return res.status(404).json({ ok: false, error: 'Target not found' });
    await coll.updateOne({ _id: new ObjectId(id) }, { $set });
    res.json({ ok: true, row: await enrichTarget(db, await coll.findOne({ _id: new ObjectId(id) })) });
  } catch (err) {
    console.error('[erp targets update] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to update target' });
  }
});

// Delete a target.
router.delete('/targets/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid id' });
  try {
    const db = await getDb();
    const r = await db.collection(COL.targets).deleteOne({ _id: new ObjectId(id) });
    res.json({ ok: true, deleted: r.deletedCount });
  } catch (err) {
    console.error('[erp targets delete] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to delete target' });
  }
});

// ───────────────────────── PAYROLL / SALARY SLIPS ─────────────────────────
// Prefill a salary slip: employee details + salary + attendance summary for a month.
router.get('/payroll/prefill', async (req, res) => {
  const employeeId = String(req.query.employeeId || '');
  const m = Number(req.query.month);
  const y = Number(req.query.year);
  if (!ObjectId.isValid(employeeId)) return res.status(400).json({ ok: false, error: 'Invalid employee' });
  if (!m || m < 1 || m > 12 || !y) return res.status(400).json({ ok: false, error: 'month (1-12) and year required' });
  try {
    const db = await getDb();
    const emp = await db.collection(COL.employees).findOne({ _id: new ObjectId(employeeId) });
    if (!emp) return res.status(404).json({ ok: false, error: 'Employee not found' });

    const daysInMonth = new Date(y, m, 0).getDate();

    // Count present days from attendance logs (half-days count as 0.5).
    let presentDays = 0;
    if (await collectionExists(db, COL.attendanceLogs)) {
      const d1 = new Date(Date.UTC(y, m - 1, 1));
      const d2 = new Date(Date.UTC(y, m, 1));
      const rows = await db.collection(COL.attendanceLogs).find({
        employeeId: new ObjectId(employeeId),
        $or: [
          { date: { $gte: d1, $lt: d2 } },
          { date: { $gte: d1.toISOString().slice(0, 10), $lt: d2.toISOString().slice(0, 10) } },
        ],
      }).toArray();
      const dayWeight = new Map();
      for (const r of rows) {
        const dd = (r.date instanceof Date) ? r.date.toISOString().slice(0, 10) : String(r.date).slice(0, 10);
        const status = String(r.status || '').toLowerCase();
        const isPresent = status === 'present' || status === 'completed' || r.loginDateTime || r.inDateTime;
        if (!isPresent) continue;
        const weight = status.includes('half') ? 0.5 : 1;
        dayWeight.set(dd, Math.max(dayWeight.get(dd) || 0, weight));
      }
      presentDays = Array.from(dayWeight.values()).reduce((s, v) => s + v, 0);
    }

    // Approved leave days overlapping the month.
    let leaveDays = 0;
    if (await collectionExists(db, COL.leaves)) {
      const leaves = await db.collection(COL.leaves).find({
        deletedAt: { $exists: false },
        employeeId: new ObjectId(employeeId),
        status: { $in: ['approved', 'Approved', 'APPROVED'] },
      }).toArray();
      const mStart = new Date(y, m - 1, 1), mEnd = new Date(y, m, 0, 23, 59, 59);
      for (const lv of leaves) {
        const from = new Date(lv.fromDate || lv.from || lv.startDate);
        const to = new Date(lv.toDate || lv.to || lv.endDate || from);
        if (isNaN(from) || isNaN(to)) continue;
        const s = from < mStart ? mStart : from;
        const e = to > mEnd ? mEnd : to;
        if (e < s) continue;
        const days = Math.floor((e - s) / 86400000) + 1;
        leaveDays += lv.halfDay ? 0.5 : days;
      }
    }

    res.json({
      ok: true,
      employee: {
        _id: emp._id,
        name: emp.username || emp.empCode || 'Employee',
        empCode: emp.empCode || '',
        designation: emp.designation || '',
        department: emp.department || '',
        email: emp.email || '',
        phone: emp.phone != null ? String(emp.phone) : '',
        salary: Number(emp.salary) || 0,
        joiningDate: emp.createdAt || null,
        bankName: emp.bankName || '',
        accountNumber: emp.accountNumber != null ? String(emp.accountNumber) : '',
        ifsc: emp.ifsc || emp.ifscCode || '',
        pan: emp.pan || '',
        uan: emp.uan || '',
      },
      daysInMonth,
      presentDays,
      leaveDays,
    });
  } catch (err) {
    console.error('[erp payroll prefill] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load payroll data' });
  }
});

// Save a generated salary slip (snapshot). Returns the stored record with a slip number.
router.post('/payslips', async (req, res) => {
  const b = req.body || {};
  const employeeId = String(b.employeeId || '');
  const month = Number(b.month);
  const year = Number(b.year);
  if (!ObjectId.isValid(employeeId)) return res.status(400).json({ ok: false, error: 'Invalid employee' });
  if (!month || !year) return res.status(400).json({ ok: false, error: 'month and year required' });
  try {
    const db = await getDb();
    const now = new Date();
    const coll = db.collection(COL.payslips);
    const num = `PS-${year}${String(month).padStart(2, '0')}-${String(Date.now()).slice(-5)}`;
    const toRows = (arr) => (Array.isArray(arr) ? arr : [])
      .map((x) => ({ label: String(x.label || '').trim(), amount: Number(x.amount) || 0 }))
      .filter((x) => x.label);
    const earnings = toRows(b.earnings);
    const deductions = toRows(b.deductions);
    const grossEarnings = earnings.reduce((s, x) => s + x.amount, 0);
    const totalDeductions = deductions.reduce((s, x) => s + x.amount, 0);
    const doc = {
      slipNo: num,
      employeeId: new ObjectId(employeeId),
      employeeName: String(b.employeeName || '').trim(),
      empCode: String(b.empCode || '').trim(),
      designation: String(b.designation || '').trim(),
      department: String(b.department || '').trim(),
      month, year,
      workingDays: Number(b.workingDays) || 0,
      paidDays: Number(b.paidDays) || 0,
      lopDays: Number(b.lopDays) || 0,
      earnings, deductions,
      grossEarnings: +grossEarnings.toFixed(2),
      totalDeductions: +totalDeductions.toFixed(2),
      netPay: +(grossEarnings - totalDeductions).toFixed(2),
      bank: { name: String(b.bankName || ''), account: String(b.accountNumber || ''), ifsc: String(b.ifsc || ''), pan: String(b.pan || ''), uan: String(b.uan || '') },
      note: String(b.note || '').trim(),
      createdAt: now,
    };
    const r = await coll.insertOne(doc);
    res.status(201).json({ ok: true, row: clean({ _id: r.insertedId, ...doc }) });
  } catch (err) {
    console.error('[erp payslip save] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to save salary slip' });
  }
});

// List saved salary slips (newest first). Optional ?employeeId=&month=&year= filters.
router.get('/payslips', async (req, res) => {
  try {
    const db = await getDb();
    if (!(await collectionExists(db, COL.payslips))) return res.json({ ok: true, rows: [] });
    const q = {};
    if (req.query.employeeId && ObjectId.isValid(String(req.query.employeeId))) q.employeeId = new ObjectId(String(req.query.employeeId));
    if (req.query.month) q.month = Number(req.query.month);
    if (req.query.year) q.year = Number(req.query.year);
    const rows = await db.collection(COL.payslips).find(q).sort({ createdAt: -1 }).limit(200).toArray();
    res.json({ ok: true, rows: rows.map(clean) });
  } catch (err) {
    console.error('[erp payslips list] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load salary slips' });
  }
});

// Delete a saved salary slip.
router.delete('/payslips/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid id' });
  try {
    const db = await getDb();
    const r = await db.collection(COL.payslips).deleteOne({ _id: new ObjectId(id) });
    res.json({ ok: true, deleted: r.deletedCount });
  } catch (err) {
    console.error('[erp payslip delete] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to delete salary slip' });
  }
});

// ───────────────────────── UI SETTINGS (global appearance) ─────────────────────────
// Dashboard chart style, system theme and font — stored globally so every device
// and login shows the same configured look.
const UI_VALID = {
  chartStyle: ['pie3d', 'donut', 'pie'],
  theme: ['brand', 'teal', 'amber', 'ocean', 'berry'],
  font: ['default', 'rounded', 'serif', 'mono'],
};
const DEFAULT_UI = { chartStyle: 'pie3d', theme: 'brand', font: 'default' };

router.get('/settings/ui', async (_req, res) => {
  try {
    const db = await getDb();
    const doc = await db.collection(COL.appSettings).findOne({ key: 'ui' });
    const ui = { ...DEFAULT_UI, ...(doc?.ui || {}) };
    res.json({ ok: true, ui });
  } catch (err) {
    console.error('[erp ui settings] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load settings' });
  }
});

router.patch('/settings/ui', async (req, res) => {
  const b = req.body?.ui || {};
  const ui = { ...DEFAULT_UI };
  for (const k of Object.keys(UI_VALID)) {
    if (b[k] != null && UI_VALID[k].includes(String(b[k]))) ui[k] = String(b[k]);
  }
  try {
    const db = await getDb();
    await db.collection(COL.appSettings).updateOne(
      { key: 'ui' },
      { $set: { key: 'ui', ui, updatedAt: new Date() } },
      { upsert: true },
    );
    res.json({ ok: true, ui });
  } catch (err) {
    console.error('[erp ui settings save] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to save settings' });
  }
});

// ───────────────────────── DEPARTMENT DASHBOARD CUSTOMIZATION ─────────────────────────
router.get('/settings/department-dashboards', async (_req, res) => {
  try {
    const db = await getDb();
    const doc = await db.collection(COL.appSettings).findOne({ key: 'departmentDashboards' });
    const rawConfigs = doc?.configs && typeof doc.configs === 'object' ? doc.configs : {};
    const configs = Object.fromEntries(
      Object.entries(rawConfigs).map(([dept, cfg]) => [dept, normalizeDepartmentDashboard(cfg, dept)]),
    );
    res.json({ ok: true, configs });
  } catch (err) {
    console.error('[erp department dashboards] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load department dashboard settings' });
  }
});

router.patch('/settings/department-dashboards', async (req, res) => {
  if (!['admin', 'superadmin'].includes(req.accountRole)) {
    return res.status(403).json({ ok: false, error: 'Only administrators can customise department dashboards.' });
  }
  const incoming = req.body?.configs;
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    return res.status(400).json({ ok: false, error: 'Invalid department dashboard configuration.' });
  }
  const configs = {};
  for (const [rawDept, cfg] of Object.entries(incoming)) {
    const dept = String(rawDept || '').trim().slice(0, 150);
    if (!dept) continue;
    configs[dept] = normalizeDepartmentDashboard(cfg, dept);
  }
  try {
    const db = await getDb();
    await db.collection(COL.appSettings).updateOne(
      { key: 'departmentDashboards' },
      { $set: { key: 'departmentDashboards', configs, updatedAt: new Date() } },
      { upsert: true },
    );
    res.json({ ok: true, configs });
  } catch (err) {
    console.error('[erp department dashboards save] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to save department dashboard settings' });
  }
});

// ───────────────────────── ATTENDANCE SETTINGS (auto out-punch) ─────────────────────────
const DEFAULT_ATTENDANCE_SETTINGS = { autoOutPunch: { enabled: false, time: '20:00' } };

router.get('/settings/attendance', async (_req, res) => {
  try {
    const db = await getDb();
    const doc = await db.collection(COL.appSettings).findOne({ key: 'attendance' });
    const autoOutPunch = { ...DEFAULT_ATTENDANCE_SETTINGS.autoOutPunch, ...(doc?.autoOutPunch || {}) };
    res.json({ ok: true, autoOutPunch });
  } catch (err) {
    console.error('[erp attendance settings] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load settings' });
  }
});

router.patch('/settings/attendance', async (req, res) => {
  const b = req.body?.autoOutPunch || {};
  const enabled = !!b.enabled;
  // Validate HH:MM; fall back to 20:00.
  const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(b.time || '')) ? String(b.time) : '20:00';
  try {
    const db = await getDb();
    await db.collection(COL.appSettings).updateOne(
      { key: 'attendance' },
      { $set: { key: 'attendance', autoOutPunch: { enabled, time }, updatedAt: new Date() } },
      { upsert: true },
    );
    res.json({ ok: true, autoOutPunch: { enabled, time } });
  } catch (err) {
    console.error('[erp attendance settings save] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to save settings' });
  }
});

// ───────────────────────── NOTIFICATION SETTINGS ─────────────────────────
// Admin controls which categories of notifications are sent. All default ON.
const NOTIFY_KEYS = ['attendance', 'oneTimeTask', 'leave', 'visit', 'enquiry', 'editApproval', 'deleteApproval'];
const DEFAULT_NOTIFY = Object.fromEntries(NOTIFY_KEYS.map((k) => [k, true]));

// Returns true unless the admin has explicitly turned a category off.
async function notifyEnabled(db, key) {
  try {
    const doc = await db.collection(COL.appSettings).findOne({ key: 'notifications' });
    return (doc?.notifications || {})[key] !== false;
  } catch { return true; }
}

router.get('/settings/notifications', async (_req, res) => {
  try {
    const db = await getDb();
    const doc = await db.collection(COL.appSettings).findOne({ key: 'notifications' });
    const notifications = { ...DEFAULT_NOTIFY, ...(doc?.notifications || {}) };
    res.json({ ok: true, notifications });
  } catch (err) {
    console.error('[erp notification settings] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load settings' });
  }
});

router.patch('/settings/notifications', async (req, res) => {
  const b = req.body?.notifications || {};
  const notifications = { ...DEFAULT_NOTIFY };
  for (const k of NOTIFY_KEYS) if (typeof b[k] === 'boolean') notifications[k] = b[k];
  try {
    const db = await getDb();
    await db.collection(COL.appSettings).updateOne(
      { key: 'notifications' },
      { $set: { key: 'notifications', notifications, updatedAt: new Date() } },
      { upsert: true },
    );
    res.json({ ok: true, notifications });
  } catch (err) {
    console.error('[erp notification settings save] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to save settings' });
  }
});

// ───────────────────────── NOTIFICATION FEED ─────────────────────────
// Writes a notice to the in-app feed, but only if that category is enabled.
// `requiresApproval` notices start as 'pending' (admin must act); others 'unread'.
async function emitNotification(db, n) {
  try {
    if (!NOTIFY_KEYS.includes(n.category)) return null;
    if (!(await notifyEnabled(db, n.category))) return null;
    const doc = {
      category: n.category,
      title: String(n.title || '').slice(0, 160),
      body: String(n.body || '').slice(0, 400),
      actorName: String(n.actorName || '').slice(0, 120),
      actorRole: String(n.actorRole || '').slice(0, 40),
      entity: String(n.entity || '').slice(0, 120),
      requiresApproval: !!n.requiresApproval,
      status: n.requiresApproval ? 'pending' : 'unread',
      createdAt: new Date(),
    };
    const saved = await db.collection(COL.notifications).insertOne(doc);
    // Feed entries also produce background device alerts.
    await queuePushEvent('notice-' + saved.insertedId, { admins: true }, { title: doc.title, body: doc.body, tag: 'notice-' + saved.insertedId, page: 'notices' }).catch((err) => console.error('[push] Could not queue feed alert:', err.message));
    return doc;
  } catch (err) {
    console.error('[notify] emit error:', err);
    return null;
  }
}

// List recent notices (admin feed). ?status=pending|unread|read filters.
router.get('/notices', async (req, res) => {
  try {
    const db = await getDb();
    if (!(await collectionExists(db, COL.notifications))) return res.json({ ok: true, rows: [], counts: { pending: 0, unread: 0 } });
    const q = { recipientId: { $exists: false } };
    if (req.query.status) q.status = String(req.query.status);
    const coll = db.collection(COL.notifications);
    const [rows, pending, unread] = await Promise.all([
      coll.find(q).sort({ createdAt: -1 }).limit(60).toArray(),
      coll.countDocuments({ recipientId: { $exists: false }, status: 'pending' }),
      coll.countDocuments({ recipientId: { $exists: false }, status: { $in: ['pending', 'unread'] } }),
    ]);
    res.json({ ok: true, rows: rows.map(clean), counts: { pending, unread } });
  } catch (err) {
    console.error('[erp notices] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load notifications' });
  }
});

// Create a notice from the client (edit/delete approvals, one-time tasks).
const NOTICE_STATUSES = ['pending', 'unread', 'read', 'approved', 'rejected', 'dismissed'];
router.post('/notices', async (req, res) => {
  const b = req.body || {};
  if (!NOTIFY_KEYS.includes(b.category)) return res.status(400).json({ ok: false, error: 'Invalid category' });
  try {
    const db = await getDb();
    const requiresApproval = b.requiresApproval ?? (b.category === 'editApproval' || b.category === 'deleteApproval');
    const doc = await emitNotification(db, { ...b, requiresApproval });
    res.status(201).json({ ok: true, row: doc, skipped: !doc });
  } catch (err) {
    console.error('[erp notice create] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to create notification' });
  }
});

// Update a notice's status (approve / reject / read / dismiss).
router.patch('/notices/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid id' });
  const status = String(req.body?.status || '');
  if (!NOTICE_STATUSES.includes(status)) return res.status(400).json({ ok: false, error: 'Invalid status' });
  try {
    const db = await getDb();
    const notice = await db.collection(COL.notifications).findOne({ _id: new ObjectId(id) });
    if (notice?.entity === 'leave' && notice.requestId) {
      if (!['admin', 'superadmin', 'hr'].includes(req.accountRole)) return res.status(403).json({ ok: false, error: 'Admin access required' });
      const leave = await resolveLeaveChange(db, COL.leaves, notice, status, req.accountUserId);
      const resultNotice = leaveDecisionNotice(leave, notice, status);
      await db.collection(COL.notifications).updateOne({ _id: resultNotice._id }, { $setOnInsert: resultNotice }, { upsert: true });
      await queuePushEvent(resultNotice._id, { userIds: [resultNotice.recipientId] }, { title: resultNotice.title, body: resultNotice.body, tag: resultNotice._id, page: 'leaves' });
    }
    await db.collection(COL.notifications).updateOne({ _id: new ObjectId(id) }, { $set: { status, updatedAt: new Date() } });
    res.json({ ok: true });
  } catch (err) {
    console.error('[erp notice update] error:', err);
    res.status(500).json({ ok: false, error: err.message || 'Failed to update notification' });
  }
});

// Mark all unread notices as read (leaves pending-approval ones untouched).
router.post('/notices/read-all', async (_req, res) => {
  try {
    const db = await getDb();
    const r = await db.collection(COL.notifications).updateMany({ status: 'unread' }, { $set: { status: 'read', updatedAt: new Date() } });
    res.json({ ok: true, updated: r.modifiedCount });
  } catch (err) {
    console.error('[erp notices read-all] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to update notifications' });
  }
});

// ───────────────────────── ONE-TIME TASKS ─────────────────────────
// Admin assigns a task (who to meet) to an employee; the employee completes it
// with a remark and any remaining requirement.

// List tasks. ?employeeId= → that employee's tasks (their own view); none → all.
router.get('/tasks', async (req, res) => {
  try {
    const db = await getDb();
    const empFilter = req.query.employeeId && ObjectId.isValid(String(req.query.employeeId)) ? new ObjectId(String(req.query.employeeId)) : null;
    const statusFilter = req.query.status ? String(req.query.status) : '';

    const q = {};
    if (empFilter) q.assignedToId = empFilter;
    if (statusFilter) q.status = statusFilter;

    const oneTimeRows = (await collectionExists(db, COL.tasks))
      ? (await db.collection(COL.tasks).find(q).sort({ createdAt: -1 }).toArray()).map(clean)
      : [];

    let legacyRows = [];
    if (await collectionExists(db, 'salestasks')) {
      const legacyQuery = {};
      if (empFilter) legacyQuery.employeeId = empFilter;
      const [docs, emps, cats] = await Promise.all([
        db.collection('salestasks').find(legacyQuery, { projection: { products: 0, location: 0, taskStartEndTimerDetails: 0 } }).sort({ dueDate: -1, _id: -1 }).toArray(),
        db.collection(COL.employees).find({}, { projection: { username: 1, name: 1, fullName: 1, empCode: 1 } }).toArray(),
        (await collectionExists(db, 'categories'))
          ? db.collection('categories').find({}, { projection: { name: 1, categoryName: 1, title: 1 } }).toArray()
          : [],
      ]);
      const empMap = new Map(emps.map(e => [String(e._id), String(e.username || e.fullName || e.name || e.empCode || '').trim()]));
      const catMap = new Map(cats.map(c => [String(c._id), String(c.categoryName || c.name || c.title || '').trim()]));
      legacyRows = docs
        .map(d => {
          const done = Boolean(d.isTaskCompleted) || String(d.status || '').toLowerCase().includes('completed');
          return {
            _id: String(d._id),
            assignedToId: d.employeeId ? String(d.employeeId) : '',
            assignedToName: d.employeeId ? (empMap.get(String(d.employeeId)) || 'Employee') : '',
            doctorName: String(d.customerName || 'Customer').trim(),
            hospital: String(d.title || '').trim(),
            city: String(d.customerAddress || '').replace(/\s+/g, ' ').trim().slice(0, 90),
            purpose: [catMap.get(String(d.category)), d.status, d.taskTime].filter(Boolean).join(' · ') || 'Sales Task',
            dueDate: d.dueDate || d.createdAt || null,
            status: done ? 'completed' : 'pending',
            remark: String(d.remark || '').trim(),
            requirement: String(d.customerPhone || '').trim(),
            createdAt: d.createdAt || d.dueDate || null,
            source: 'salestasks',
          };
        })
        .filter(r => !statusFilter || r.status === statusFilter);
    }

    const combined = [...oneTimeRows, ...legacyRows].sort(
      (a, b) => new Date(b.createdAt || b.dueDate || 0).getTime() - new Date(a.createdAt || a.dueDate || 0).getTime(),
    );
    res.json({ ok: true, rows: combined });
  } catch (err) {
    console.error('[erp tasks] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load tasks' });
  }
});

// Assign a task to an employee.
router.post('/tasks', async (req, res) => {
  const b = req.body || {};
  const doctorName = String(b.doctorName || '').trim();
  const assignedToId = String(b.assignedToId || '');
  if (!doctorName) return res.status(400).json({ ok: false, error: 'Doctor / person to meet is required' });
  if (!ObjectId.isValid(assignedToId)) return res.status(400).json({ ok: false, error: 'Select an employee to assign' });
  try {
    const db = await getDb();
    const now = new Date();
    const doc = {
      doctorName,
      hospital: String(b.hospital || '').trim(),
      city: String(b.city || '').trim(),
      purpose: String(b.purpose || '').trim(),
      dueDate: b.dueDate ? new Date(b.dueDate) : null,
      assignedToId: new ObjectId(assignedToId),
      assignedToName: String(b.assignedToName || '').trim(),
      assignedByName: String(b.assignedByName || 'Admin').trim(),
      pushPending: await notifyEnabled(db, 'oneTimeTask'),
      status: 'pending',
      remark: '',
      requirement: '',
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    const r = await db.collection(COL.tasks).insertOne(doc);
    if (doc.pushPending) {
      try {
        await sendTaskPush({ ...doc, _id: r.insertedId });
        await db.collection(COL.tasks).updateOne({ _id: r.insertedId }, { $unset: { pushPending: '' } });
      } catch (err) { console.error('[push] Task notification saved for retry:', err.message); }
    }
    await emitNotification(db, { category: 'oneTimeTask', title: `New task: meet ${doctorName}`, body: `Assigned to ${doc.assignedToName || 'employee'}${doc.hospital ? ' · ' + doc.hospital : ''}`, actorName: doc.assignedByName, actorRole: 'admin', entity: 'task' });
    res.status(201).json({ ok: true, row: clean({ _id: r.insertedId, ...doc }) });
  } catch (err) {
    console.error('[erp task create] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to assign task' });
  }
});

// Update a task — complete it (remark + requirement) or edit its details.
router.patch('/tasks/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid id' });
  const b = req.body || {};
  try {
    const db = await getDb();
    const coll = db.collection(COL.tasks);
    const existing = await coll.findOne({ _id: new ObjectId(id) });
    if (!existing) return res.status(404).json({ ok: false, error: 'Task not found' });

    const $set = { updatedAt: new Date() };
    if (b.remark != null) $set.remark = String(b.remark).trim();
    if (b.requirement != null) $set.requirement = String(b.requirement).trim();
    for (const k of ['doctorName', 'hospital', 'city', 'purpose', 'assignedToName']) if (b[k] != null) $set[k] = String(b[k]).trim();
    if (b.dueDate !== undefined) $set.dueDate = b.dueDate ? new Date(b.dueDate) : null;
    if (b.assignedToId && ObjectId.isValid(String(b.assignedToId))) $set.assignedToId = new ObjectId(String(b.assignedToId));
    let completedNow = false;
    if (b.status === 'completed' && existing.status !== 'completed') { $set.status = 'completed'; $set.completedAt = new Date(); completedNow = true; }
    else if (b.status === 'pending') { $set.status = 'pending'; $set.completedAt = null; }

    await coll.updateOne({ _id: new ObjectId(id) }, { $set });
    if (completedNow) {
      await emitNotification(db, { category: 'oneTimeTask', title: `${existing.assignedToName || 'Employee'} completed a task`, body: `Met ${existing.doctorName}${$set.requirement ? ' · needs: ' + $set.requirement : ''}`, actorName: existing.assignedToName, actorRole: 'employee', entity: 'task' });
    }
    res.json({ ok: true, row: clean(await coll.findOne({ _id: new ObjectId(id) })) });
  } catch (err) {
    console.error('[erp task update] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to update task' });
  }
});

// Delete a task.
router.delete('/tasks/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid id' });
  try {
    const db = await getDb();
    const r = await db.collection(COL.tasks).deleteOne({ _id: new ObjectId(id) });
    res.json({ ok: true, deleted: r.deletedCount });
  } catch (err) {
    console.error('[erp task delete] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to delete task' });
  }
});

// ───────────────────────── BROADCAST NOTICES ─────────────────────────
// Send real-time notifications to all sales reps (shows in notification bell & news bar)
router.post('/broadcasts', async (req, res) => {
  try {
    if (!req.user?.role || req.user.role !== 'admin') {
      return res.status(403).json({ ok: false, error: 'Only admins can send broadcast notices' });
    }

    const db = await getDb();
    const { title, message, type } = req.body;

    if (!title || !message || !['urgent', 'important', 'info'].includes(type)) {
      return res.status(400).json({ ok: false, error: 'Title, message, and type (urgent/important/info) are required' });
    }

    const broadcast = {
      title: String(title).trim(),
      message: String(message).trim(),
      type,
      createdAt: new Date(),
      createdBy: req.user.id,
      isActive: true,
    };

    const result = await db.collection(COL.broadcasts).insertOne(broadcast);
    res.status(201).json({ ok: true, _id: result.insertedId, broadcast });
  } catch (err) {
    console.error('[broadcast create] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to send broadcast' });
  }
});

// Get active broadcasts (for news bar ticker & notifications)
router.get('/broadcasts', async (_req, res) => {
  try {
    const db = await getDb();
    if (!(await collectionExists(db, COL.broadcasts))) {
      return res.json({ ok: true, rows: [] });
    }

    const rows = await db.collection(COL.broadcasts)
      .find({ isActive: true })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    res.json({ ok: true, rows: rows.map(clean) });
  } catch (err) {
    console.error('[broadcast list] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load broadcasts' });
  }
});

// Dismiss a broadcast (admin only)
router.patch('/broadcasts/:id', async (req, res) => {
  try {
    if (!req.user?.role || req.user.role !== 'admin') {
      return res.status(403).json({ ok: false, error: 'Only admins can manage broadcasts' });
    }

    const db = await getDb();
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid broadcast ID' });
    }

    const result = await db.collection(COL.broadcasts).updateOne(
      { _id: new ObjectId(id) },
      { $set: { isActive: false, dismissedAt: new Date() } }
    );

    if (!result.matchedCount) {
      return res.status(404).json({ ok: false, error: 'Broadcast not found' });
    }

    res.json({ ok: true, message: 'Broadcast dismissed' });
  } catch (err) {
    console.error('[broadcast dismiss] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to dismiss broadcast' });
  }
});

// Cloudinary uploads and legacy file listing.
router.post('/upload', rawUploadParser, createUploadHandler({ defaultFolder: 'general' }));

router.get('/uploads/folders', (_req, res) => {
  res.json({ ok: true, folders: KNOWN_UPLOAD_FOLDERS });
});

router.get('/uploads/list', async (req, res) => {
  try {
    const folder = String(req.query.folder || 'billImage');
    const [cloudFiles, legacyFiles] = await Promise.all([listCloudinaryFiles(folder), listFolderFiles(folder)]);
    const base = publicBaseUrl(req);
    const files = [...cloudFiles, ...legacyFiles.map(file => ({ ...file, url: base + file.relativePath }))]
      .sort((a, b) => new Date(b.modifiedAt) - new Date(a.modifiedAt)).slice(0, 200);
    res.json({
      ok: true,
      folder,
      files,
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message || 'Could not list files.' });
  }
});

// ───────────────────────── TERMS & CONDITIONS (SETTINGS) ─────────────────────────
router.get('/terms', async (_req, res) => {
  try {
    const db = await getDb();
    if (!(await collectionExists(db, COL.terms))) return res.json({ ok: true, rows: [] });
    const rows = await db.collection(COL.terms).find({}).sort({ createdAt: 1, _id: 1 }).toArray();
    res.json({ ok: true, rows: rows.map(clean) });
  } catch (err) {
    console.error('[erp terms] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load terms.' });
  }
});

router.post('/terms', async (req, res) => {
  if (!['admin', 'superadmin'].includes(req.accountRole)) {
    return res.status(403).json({ ok: false, error: 'Only administrators can manage terms.' });
  }
  const b = req.body || {};
  const title = String(b.title || '').trim();
  const description = String(b.description || '').trim();
  if (!title || !description) return res.status(400).json({ ok: false, error: 'Title and description are required.' });
  try {
    const db = await getDb();
    const now = new Date();
    const doc = {
      title: title.slice(0, 180),
      description: description.slice(0, 5000),
      isActive: b.isActive !== false,
      createdAt: now,
      updatedAt: now,
    };
    const r = await db.collection(COL.terms).insertOne(doc);
    res.status(201).json({ ok: true, row: clean({ ...doc, _id: r.insertedId }) });
  } catch (err) {
    console.error('[erp create term] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to create term.' });
  }
});

router.patch('/terms/:id', async (req, res) => {
  if (!['admin', 'superadmin'].includes(req.accountRole)) {
    return res.status(403).json({ ok: false, error: 'Only administrators can manage terms.' });
  }
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid term id.' });
  const b = req.body || {};
  const $set = { updatedAt: new Date() };
  if (b.title != null) {
    const title = String(b.title).trim();
    if (!title) return res.status(400).json({ ok: false, error: 'Title cannot be empty.' });
    $set.title = title.slice(0, 180);
  }
  if (b.description != null) {
    const description = String(b.description).trim();
    if (!description) return res.status(400).json({ ok: false, error: 'Description cannot be empty.' });
    $set.description = description.slice(0, 5000);
  }
  if (typeof b.isActive === 'boolean') $set.isActive = b.isActive;
  try {
    const db = await getDb();
    const coll = db.collection(COL.terms);
    const r = await coll.updateOne({ _id: new ObjectId(id) }, { $set });
    if (!r.matchedCount) return res.status(404).json({ ok: false, error: 'Term not found.' });
    res.json({ ok: true, row: clean(await coll.findOne({ _id: new ObjectId(id) })) });
  } catch (err) {
    console.error('[erp update term] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to update term.' });
  }
});

router.delete('/terms/:id', async (req, res) => {
  if (!['admin', 'superadmin'].includes(req.accountRole)) {
    return res.status(403).json({ ok: false, error: 'Only administrators can manage terms.' });
  }
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid term id.' });
  try {
    const db = await getDb();
    const r = await db.collection(COL.terms).deleteOne({ _id: new ObjectId(id) });
    if (!r.deletedCount) return res.status(404).json({ ok: false, error: 'Term not found.' });
    res.json({ ok: true });
  } catch (err) {
    console.error('[erp delete term] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to delete term.' });
  }
});

// ───────────────────────── DELIVERY TASKS (LEGACY + FIELD DELIVERIES) ─────────────────────────
router.get('/deliveries', async (req, res) => {
  try {
    const db = await getDb();
    if (!(await collectionExists(db, COL.deliveries))) return res.json({ ok: true, rows: [] });
    const scope = isEmployee(req.accountRole) && ObjectId.isValid(req.accountUserId)
      ? { employeeId: { $in: [req.accountUserId, new ObjectId(req.accountUserId)] } }
      : {};
    const [docs, emps, prods] = await Promise.all([
      db.collection(COL.deliveries).find(scope).sort({ dueDate: -1, _id: -1 }).limit(1000).toArray(),
      db.collection(COL.employees).find({}, { projection: { username: 1, fullName: 1, name: 1, empCode: 1 } }).toArray(),
      (await collectionExists(db, COL.products))
        ? db.collection(COL.products).find({}, { projection: { productName: 1 } }).toArray()
        : [],
    ]);
    const empMap = new Map(emps.map((e) => [String(e._id), String(e.username || e.fullName || e.name || e.empCode || '').trim()]));
    const prodMap = new Map(prods.map((p) => [String(p._id), String(p.productName || '').trim()]));

    const rows = docs.map((d) => {
      const items = Array.isArray(d.items)
        ? d.items.map((it) => ({
            productName: it.productName || prodMap.get(String(it.productId)) || 'Equipment',
            quantity: Number(it.quantity || 1),
          }))
        : [];
      return {
        _id: String(d._id),
        employeeId: d.employeeId ? String(d.employeeId) : '',
        employeeName: d.employeeId ? (empMap.get(String(d.employeeId)) || 'Employee') : '',
        title: String(d.title || 'Delivery').trim(),
        hospitalName: String(d.hospitalName || d.customerName || 'Customer').trim(),
        customerName: String(d.customerName || '').trim(),
        customerPhone: String(d.customerPhone || '').trim(),
        customerAddress: String(d.locationName || d.customerAddress || '').replace(/\s+/g, ' ').trim(),
        items,
        dueDate: d.dueDate || d.createdAt || null,
        deliveryTime: String(d.deliveryTime || ''),
        isDeliveryStarted: Boolean(d.isDeliveryStarted),
        isDeliveryCompleted: Boolean(d.isDeliveryCompleted),
        status: String(d.status || (d.isDeliveryCompleted ? 'Completed' : d.isDeliveryStarted ? 'In Transit' : 'Upcoming Delivery')),
        billStatus: String(d.billStatus || ''),
        receiverName: String(d.receiverName || ''),
        receiverPhone: String(d.receiverPhone || ''),
        chalan: String(d.chalan || ''),
        customerSignature: String(d.customerSignature || ''),
        deliveryTaskPdf: String(d.deliveryTaskPdf || ''),
        createdAt: d.createdAt || d.dueDate || null,
      };
    });
    res.json({ ok: true, rows });
  } catch (err) {
    console.error('[erp deliveries] error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load deliveries.' });
  }
});

// ── Per-user saved signature (self-service for every employee & admin) ──
router.get('/profile/signature', async (req, res) => {
  try {
    const db = await getDb();
    const uid = String(req.accountUserId || '');
    if (!ObjectId.isValid(uid)) return res.json({ ok: true, signatureUrl: '' });
    const emp = await db.collection(COL.employees).findOne({ _id: new ObjectId(uid) }, { projection: { signatureUrl: 1 } });
    if (emp?.signatureUrl) return res.json({ ok: true, signatureUrl: emp.signatureUrl });
    const adm = await db.collection(process.env.MONGODB_ADMINS_COLLECTION || 'admins').findOne({ _id: new ObjectId(uid) }, { projection: { signatureUrl: 1 } });
    res.json({ ok: true, signatureUrl: adm?.signatureUrl || '' });
  } catch {
    res.status(500).json({ ok: false, error: 'Could not load signature.' });
  }
});

router.patch('/profile/signature', async (req, res) => {
  try {
    const uid = String(req.accountUserId || '');
    if (!ObjectId.isValid(uid)) return res.status(400).json({ ok: false, error: 'Invalid user account.' });
    const db = await getDb();
    const id = new ObjectId(uid);
    const empCol = db.collection(COL.employees);
    const admCol = db.collection(process.env.MONGODB_ADMINS_COLLECTION || 'admins');
    const targetCol = (await empCol.findOne({ _id: id }, { projection: { _id: 1 } })) ? empCol : admCol;

    if (req.body?.signature === null) {
      await targetCol.updateOne({ _id: id }, { $unset: { signatureUrl: '' }, $set: { updatedAt: new Date() } });
      return res.json({ ok: true, signatureUrl: '' });
    }
    const validated = validateQuotationSignature(req.body?.signature);
    if (!validated) return res.status(400).json({ ok: false, error: 'Signature image is required.' });
    const { url } = await saveUploadedBuffer({
      buffer: Buffer.from(validated.imageData.split(',')[1], 'base64'),
      folder: 'user-signatures',
      originalName: 'signature.png',
      contentType: 'image/png',
    });
    await targetCol.updateOne({ _id: id }, { $set: { signatureUrl: url, updatedAt: new Date() } });
    res.json({ ok: true, signatureUrl: url });
  } catch (err) {
    res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Could not save signature.' });
  }
});

export default router;
