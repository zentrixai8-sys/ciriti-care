import { Router } from 'express';
import { ObjectId } from 'mongodb';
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

listRoute('/quotations', COL.quotations);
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
