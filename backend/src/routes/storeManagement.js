import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { createHash, randomUUID } from 'node:crypto';
import { getDb } from '../db.js';
import { computeOrderWorkflow } from '../salesOrders.js';
import { recordStockMovement, summarizeStoreItem, validateStockMovement, validateStoreItem } from '../storeInventory.js';
import { EMPTY_STORE_FLOW, EMPTY_STORE_STATS, literalStoreSearch, stockSummaryStages, storeItemsPipeline, storeMatch, storeMovementsPipeline, storePage, storePeriod } from '../storeQueries.js';
export { recordStockMovement, validateStockMovement, validateStoreItem } from '../storeInventory.js';

const router = Router(), collection = 'storeitems';
const employees = process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees';
const orders = process.env.MONGODB_SO_COLLECTION || 'orders';
const catalog = process.env.MONGODB_CATALOG_COLLECTION || 'catalog_products';
let skuIndex;
const admin = role => ['admin', 'superadmin'].includes(role);
const validId = id => typeof id === 'string' && /^[a-f\d]{24}$/i.test(id);
const bad = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
const errorResponse = (res, error) => { const status = error.code === 11000 ? 409 : [400, 403, 404, 409].includes(error.status) ? error.status : 500; res.status(status).json({ ok: false, error: error.code === 11000 ? 'This SKU already exists.' : status === 500 ? 'Could not complete the store request. Please try again.' : error.message }); };
async function actorName(db, id) {
  for (const name of [employees, process.env.MONGODB_USERS_COLLECTION || 'users', process.env.MONGODB_ADMINS_COLLECTION || 'admins']) {
    const actor = await db.collection(name).findOne({ _id: new ObjectId(id) }, { projection: { name: 1, fullName: 1, username: 1 } });
    if (actor) return actor.fullName || actor.name || actor.username || 'Staff';
  }
  return 'Staff';
}
router.use((req, res, next) => ['admin', 'superadmin', 'inventory', 'employee', 'user', 'sales'].includes(req.accountRole) ? next() : res.status(403).json({ ok: false, error: 'Your account does not have store access.' }));

router.get('/', async (req, res) => {
  try {
    storePeriod(req.query.month);
    if (req.query.level && !['all', 'low', 'out', 'medium', 'high', 'reorder'].includes(req.query.level)) bad('Select a valid stock level.');
    const col = (await getDb()).collection(collection);
    const [[result], flow] = await Promise.all([col.aggregate(storeItemsPipeline(req.query)).toArray(), col.aggregate(storeMovementsPipeline(req.query, true)).toArray()]);
    res.json({ ok: true, rows: result?.rows || [], total: result?.total?.[0]?.n || 0, page: storePage(req.query.page), limit: 25, stats: { ...EMPTY_STORE_STATS, ...result?.stats?.[0], _id: undefined }, flow: { ...EMPTY_STORE_FLOW, ...flow?.[0], _id: undefined } });
  } catch (error) { errorResponse(res, error); }
});
router.get('/lookups', async (_req, res) => {
  try {
    const db = await getDb();
    const [staff, products, categories, locations, suppliers] = await Promise.all([
      db.collection(employees).find({ status: { $nin: ['inactive', 'disabled'] } }, { projection: { username: 1, name: 1, empCode: 1 } }).sort({ username: 1, _id: 1 }).limit(5000).toArray(),
      db.collection(catalog).find({}, { projection: { productName: 1, productCode: 1 } }).sort({ productName: 1 }).limit(5000).toArray(),
      db.collection(collection).distinct('category'), db.collection(collection).distinct('location'), db.collection(collection).distinct('supplierName'),
    ]);
    res.json({ ok: true, employees: staff.map(row => ({ _id: String(row._id), name: row.username || row.name || 'Employee', empCode: row.empCode || '' })), products, categories: categories.filter(Boolean).sort(), locations: [...new Set(['Main Store', ...locations.filter(Boolean)])].sort(), suppliers: suppliers.filter(value => typeof value === 'string' && value.trim()).sort() });
  } catch (error) { errorResponse(res, error); }
});
router.get('/references', async (req, res) => {
  try {
    const kind = String(req.query.kind || 'order'); if (!['order', 'service', 'workshop'].includes(kind)) bad('Select a valid reference type.');
    const db = await getDb(), q = literalStoreSearch(req.query.q);
    const fields = kind === 'order' ? ['orderNumber', 'shippingAddress.name'] : ['customerName', 'equipmentName', 'serialNumber', 'assignedTo'];
    const match = q ? { $or: fields.map(field => ({ [field]: { $regex: q, $options: 'i' } })) } : {};
    const name = kind === 'order' ? orders : kind === 'service' ? process.env.MONGODB_SERVICE_CALLS_COLLECTION || 'servicecalls' : process.env.MONGODB_WORKSHOP_CALLS_COLLECTION || 'workshopcalls';
    const rows = await db.collection(name).find(match, { projection: kind === 'order' ? { orderNumber: 1, 'shippingAddress.name': 1, workflowStage: 1, approval: 1, status: 1, orderItems: 1 } : { customerName: 1, equipmentName: 1, serialNumber: 1, status: 1 } }).sort({ createdAt: -1, _id: -1 }).limit(50).toArray();
    res.json({ ok: true, rows: rows.map(row => ({ _id: String(row._id), label: kind === 'order' ? `${row.orderNumber || String(row._id).slice(-6)} · ${row.shippingAddress?.name || 'Customer'}` : `${row.customerName} · ${row.equipmentName}${row.serialNumber ? ' · ' + row.serialNumber : ''}`, status: kind === 'order' ? computeOrderWorkflow(row).workflowStage : row.status })) });
  } catch (error) { errorResponse(res, error); }
});
router.get('/movements', async (req, res) => {
  try {
    const [result] = await (await getDb()).collection(collection).aggregate(storeMovementsPipeline(req.query)).toArray();
    res.json({ ok: true, rows: result?.rows || [], total: result?.total?.[0]?.n || 0, page: storePage(req.query.page), limit: 25 });
  } catch (error) { errorResponse(res, error); }
});
router.get('/purchases', async (req, res) => {
  try {
    const status = req.query.status === 'all' ? {} : { 'purchaseOrders.status': { $in: ['ordered', 'part_received'] } };
    const [result] = await (await getDb()).collection(collection).aggregate([
      { $match: storeMatch(req.query) }, { $project: { name: 1, sku: 1, unit: 1, purchaseOrders: 1 } }, { $unwind: '$purchaseOrders' }, { $match: status },
      { $facet: { total: [{ $count: 'n' }], rows: [{ $sort: { 'purchaseOrders.createdAt': -1, _id: 1 } }, { $skip: (storePage(req.query.page) - 1) * 25 }, { $limit: 25 }, { $replaceWith: { $mergeObjects: ['$purchaseOrders', { itemId: { $toString: '$_id' }, itemName: '$name', sku: '$sku', unit: '$unit' }] } }] } },
    ]).toArray();
    res.json({ ok: true, rows: result?.rows || [], total: result?.total?.[0]?.n || 0, page: storePage(req.query.page), limit: 25 });
  } catch (error) { errorResponse(res, error); }
});
router.get('/holders', async (req, res) => {
  try {
    const [result] = await (await getDb()).collection(collection).aggregate([
      { $match: storeMatch(req.query) }, { $project: { name: 1, sku: 1, unit: 1, holders: { $objectToArray: { $ifNull: ['$holders', {}] } } } }, { $unwind: '$holders' },
      { $set: { heldQuantity: { $sum: { $map: { input: { $objectToArray: '$holders.v.buckets' }, as: 'b', in: '$$b.v.quantity' } } } } }, { $match: { heldQuantity: { $gt: 0 } } },
      { $facet: { total: [{ $count: 'n' }], rows: [{ $sort: { 'holders.v.name': 1, name: 1, _id: 1 } }, { $skip: (storePage(req.query.page) - 1) * 25 }, { $limit: 25 }, { $project: { _id: { $concat: [{ $toString: '$_id' }, '-', '$holders.k'] }, itemId: { $toString: '$_id' }, itemName: '$name', sku: 1, unit: 1, heldQuantity: 1, engineerId: '$holders.v.engineerId', engineerName: '$holders.v.name' } }] } },
    ]).toArray();
    res.json({ ok: true, rows: result?.rows || [], total: result?.total?.[0]?.n || 0, page: storePage(req.query.page), limit: 25 });
  } catch (error) { errorResponse(res, error); }
});
router.get('/export', async (req, res) => {
  try {
    const rows = await (await getDb()).collection(collection).aggregate([{ $match: storeMatch(req.query) }, { $project: { movements: 0, serialRegistry: 0 } }, ...stockSummaryStages(), { $sort: { name: 1, _id: 1 } }, { $limit: 10001 }, { $project: { buckets: 0, holders: 0, damaged: 0, reservations: 0, purchaseOrders: 0 } }]).toArray();
    if (rows.length > 10000) bad('Export is limited to 10,000 items. Narrow the category or search.');
    const level = req.query.level;
    const filtered = rows.filter(row => !level || level === 'all' || (level === 'low' ? ['low', 'out'].includes(row.stockStatus) : level === 'reorder' ? ['low', 'out'].includes(row.stockStatus) && row.reorderQuantity > 0 : row.stockStatus === level));
    res.json({ ok: true, rows: filtered });
  } catch (error) { errorResponse(res, error); }
});
router.get('/service-material-requests', async (_req, res) => {
  try {
    const db = await getDb();
    const rows = await db.collection('service_material_requests').find({ status: { $in: ['Pending', 'Requested', 'Issued'] }, challanRecordedAt: { $exists: false } }).sort({ updatedAt: -1, createdAt: -1 }).toArray();
    res.json({ ok: true, rows });
  } catch (error) { errorResponse(res, error); }
});

router.get('/:id/history', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid item.' });
  try {
    const [result] = await (await getDb()).collection(collection).aggregate(storeMovementsPipeline({ ...req.query, itemId: req.params.id })).toArray();
    res.json({ ok: true, rows: result?.rows || [], total: result?.total?.[0]?.n || 0, page: storePage(req.query.page), limit: 25 });
  } catch (error) { errorResponse(res, error); }
});
router.get('/:id', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid item.' });
  try {
    const row = await (await getDb()).collection(collection).findOne({ _id: new ObjectId(req.params.id) }, { projection: { movements: 0, serialRegistry: 0 } });
    if (!row) bad('Item not found.', 404);
    res.json({ ok: true, row: { ...row, stockRevision: row.stockRevision || 0, ...summarizeStoreItem(row) } });
  } catch (error) { errorResponse(res, error); }
});

for (const method of ['post', 'patch']) router[method](method === 'post' ? '/' : '/:id', async (req, res) => {
  try {
    const data = validateStoreItem(req.body);
    if (method === 'patch' && !validId(req.params.id)) bad('Invalid item.');
    if (method === 'post' && !/^[a-zA-Z0-9-]{16,80}$/.test(req.body?.requestId || '')) bad('Reopen the item form and try again.');
    const db = await getDb(), col = db.collection(collection), now = new Date();
    if (!skuIndex) skuIndex = col.createIndex({ sku: 1 }, { unique: true }).catch(error => { skuIndex = undefined; throw error; });
    await skuIndex;
    if (data.productId && !(await db.collection(catalog).findOne({ _id: new ObjectId(data.productId) }, { projection: { _id: 1 } }))) bad('The linked catalog product no longer exists.');
    const name = await actorName(db, req.accountUserId);
    if (method === 'post') {
      const id = new ObjectId(createHash('sha256').update(req.accountUserId + ':' + req.body.requestId).digest('hex').slice(0, 24));
      const creationFingerprint = createHash('sha256').update(JSON.stringify(data)).digest('hex');
      const existing = await col.findOne({ _id: id }, { projection: { name: 1, sku: 1, creationFingerprint: 1 } });
      if (existing && (existing.creationFingerprint ? existing.creationFingerprint !== creationFingerprint : existing.sku !== data.sku || existing.name !== data.name)) bad('This request has already created an item. Reload before making another.', 409);
      await col.updateOne({ _id: id }, { $setOnInsert: { ...data, creationFingerprint, quantity: 0, hasStockActivity: false, stockRevision: 0, buckets: {}, holders: {}, damaged: {}, reservations: {}, serialRegistry: {}, purchaseOrders: [], createdAt: now, updatedAt: now, createdBy: req.accountUserId,
        movements: [{ requestId: req.body.requestId, type: 'item_created', quantity: 0, delta: 0, reference: 'Item created', notes: '', createdAt: now, createdBy: req.accountUserId, createdByName: name }],
      } }, { upsert: true });
    } else {
      const old = await col.findOne({ _id: new ObjectId(req.params.id) }, { projection: { tracking: 1, stockRevision: 1, quantity: 1, hasStockActivity: 1 } });
      if (!old) bad('Item not found.', 404);
      if (!Number.isSafeInteger(req.body.stockRevision) || req.body.stockRevision !== (old.stockRevision || 0)) bad('Item changed. Close the form and reload before editing.', 409);
      if (data.tracking !== (old.tracking || 'quantity') && (old.quantity > 0 || old.hasStockActivity)) bad('Tracking mode cannot change after stock activity. Create a separate item.');
      const result = await col.updateOne({ _id: old._id, stockRevision: Object.hasOwn(old, 'stockRevision') ? old.stockRevision : { $exists: false } }, { $set: { ...data, stockRevision: (old.stockRevision || 0) + 1, updatedAt: now }, $push: { movements: { requestId: `edit-${randomUUID()}`, type: 'item_updated', quantity: 0, delta: 0, reference: 'Item details / stock limits updated', notes: '', createdAt: now, createdBy: req.accountUserId, createdByName: name } } });
      if (!result.matchedCount) bad('Item changed while saving. Reload before editing.', 409);
    }
    res.json({ ok: true });
  } catch (error) { errorResponse(res, error); }
});
router.post('/:id/movements', async (req, res) => {
  try {
    if (!validId(req.params.id)) bad('Invalid item.');
    const movement = validateStockMovement(req.body);
    if (movement.type === 'adjust' && !admin(req.accountRole)) bad('Only an administrator can approve a physical stock adjustment.', 403);
    const db = await getDb();
    if (movement.serviceRequestKey) {
      const key = movement.serviceRequestKey;
      const identity = validId(key) ? { _id: new ObjectId(key), dispatchKey: { $exists: false } } : { dispatchKey: key };
      const request = await db.collection('service_material_requests').findOne({ ...identity, callId: movement.referenceId, status: { $in: ['Pending', 'Requested', 'Issued'] } });
      if (!request || request.challanRecordedAt) {
        const recorded = await db.collection(collection).findOne({ _id: new ObjectId(req.params.id), 'movements.requestId': movement.requestId }, { projection: { _id: 1 } });
        if (!recorded) bad('This service material request is no longer open for Stock OUT.', 409);
      }
    }
    if (movement.engineerId) {
      const engineer = await db.collection(employees).findOne({ _id: new ObjectId(movement.engineerId) }, { projection: { username: 1, name: 1 } });
      if (!engineer) bad('Selected engineer was not found.');
      movement.recipient = engineer.username || engineer.name || movement.recipient;
    }
    if (movement.referenceKind && movement.referenceKind !== 'manual') {
      const refCollection = movement.referenceKind === 'order' ? orders : movement.referenceKind === 'service' ? process.env.MONGODB_SERVICE_CALLS_COLLECTION || 'servicecalls' : process.env.MONGODB_WORKSHOP_CALLS_COLLECTION || 'workshopcalls';
      const reference = await db.collection(refCollection).findOne({ _id: new ObjectId(movement.referenceId) }, { projection: movement.referenceKind === 'order' ? { orderNumber: 1, shippingAddress: 1, orderItems: 1, status: 1, approval: 1 } : { customerName: 1, equipmentName: 1, workshopStage: 1, 'workshop.partsIndent.requestedAt': 1 } });
      if (!reference) bad('Linked order or service call no longer exists.');
      if (movement.workshopIndentAt) {
        const requestedAt = reference.workshop?.partsIndent?.requestedAt;
        const active = reference.workshopStage === 'parts_requested' && requestedAt && new Date(requestedAt).toISOString() === movement.workshopIndentAt;
        if (!active) {
          const recorded = await db.collection(collection).findOne({ _id: new ObjectId(req.params.id), 'movements.requestId': movement.requestId }, { projection: { _id: 1 } });
          if (!recorded) bad('This workshop indent is no longer open.', 409);
        }
      }
      if (movement.referenceKind === 'order') {
        movement.referenceLabel = `${reference.orderNumber || movement.referenceId} · ${reference.shippingAddress?.name || 'Customer'}`;
        if (['reserve', 'outward'].includes(movement.type) && ['pending_approval', 'rejected'].includes(computeOrderWorkflow(reference).workflowStage)) bad('Approve the Sales Order before reserving or dispatching its stock.');
        if (['reserve', 'outward'].includes(movement.type)) {
          const stock = await db.collection(collection).findOne({ _id: new ObjectId(req.params.id) }, { projection: { productId: 1 } });
          if (stock?.productId && !reference.orderItems?.some(item => String(item.productId) === String(stock.productId))) bad('This stock item is linked to a different catalog product than the selected Sales Order.');
        }
      } else movement.referenceLabel = `${reference.customerName} · ${reference.equipmentName}`;
    }
    const row = await recordStockMovement(db.collection(collection), new ObjectId(req.params.id), movement, req.accountUserId, await actorName(db, req.accountUserId));
    res.json({ ok: true, ...row });
  } catch (error) { errorResponse(res, error); }
});
router.patch('/service-material-requests/:id/issue', async (req, res) => {
  try {
    if (!validId(req.params.id)) bad('Invalid request id.');
    const db = await getDb();
    const now = new Date();
    const issuer = await actorName(db, req.accountUserId);
    const requests = db.collection('service_material_requests');
    const request = await requests.findOne({ _id: new ObjectId(req.params.id) });
    if (!request) bad('Material request not found.', 404);
    const dispatchKey = request.dispatchKey || String(request._id);
    if (req.body?.dispatchKey !== dispatchKey) bad('This material request changed. Reopen it and try again.', 409);
    if (request.challanRecordedAt) return res.json({ ok: true, row: request });
    const movement = await db.collection(collection).findOne({ movements: { $elemMatch: {
      type: 'outward', referenceKind: 'service', referenceId: request.callId, serviceRequestKey: dispatchKey,
    } } }, { projection: { _id: 1 } });
    if (!movement) bad('Record Stock OUT and generate a delivery challan before issuing the material.', 409);
    const match = { _id: request._id, dispatchKey: request.dispatchKey || { $exists: false } };
    const reqDoc = await requests.findOneAndUpdate(
      { ...match, status: { $in: ['Pending', 'Requested'] } },
      { $set: { status: 'Issued', issuedBy: issuer, issuedAt: now, updatedAt: now } },
      { returnDocument: 'after' }
    );
    const issued = reqDoc || await requests.findOne({ ...match, status: 'Issued' });
    if (!issued) bad('Material request not found.', 404);
    let transitioned = false;
    if (issued.callId && validId(issued.callId)) {
      const result = await db.collection(process.env.MONGODB_SERVICE_CALLS_COLLECTION || 'servicecalls').updateOne(
        {
          _id: new ObjectId(issued.callId),
          'workflow.materialRequest.status': { $in: ['Pending', 'Requested'] },
          ...(issued.dispatchKey && issued.requestedAt ? { 'workflow.materialRequest.requestedAt': new Date(issued.requestedAt).toISOString() } : {}),
        },
        {
          $set: {
            'workflow.materialRequest.status': 'Issued',
            'workflow.materialRequest.issuedBy': issued.issuedBy,
            'workflow.materialRequest.issuedAt': new Date(issued.issuedAt || now).toISOString(),
            updatedAt: now,
          },
          $push: {
            workflowTimeline: {
              stage: 'pending',
              action: `Material issued by Store (${issued.issuedBy})`,
              by: issued.issuedBy,
              at: now.toISOString(),
              note: 'Engineer must confirm receipt before closing the call',
            },
          },
        }
      );
      transitioned = result.modifiedCount > 0;
    }
    if ((transitioned || (reqDoc && !issued.callId)) && issued.requestedById) {
      try {
        const nid = new ObjectId();
        await db.collection(process.env.MONGODB_NOTIFICATIONS_COLLECTION || 'notifications').insertOne({
          _id: nid,
          recipientId: String(issued.requestedById),
          entity: 'service-result',
          title: 'Store issued requested material',
          body: `${issued.customerName || 'Service Call'} (${issued.equipmentName || 'Equipment'}) material is ready. Confirm receipt after handover.`,
          callId: String(issued.callId || ''),
          createdAt: now,
        });
        const { queuePushEvent } = await import('../pushQueue.js');
        await queuePushEvent('store-issue-' + nid.toString(), { userIds: [String(issued.requestedById)] }, {
          title: 'Store issued requested material',
          body: `${issued.customerName || 'Service Call'} material issued. Confirm receipt after handover.`,
          tag: 'store-issue-' + nid,
          page: 'service-calls',
        });
      } catch { /* best effort */ }
    }
    await requests.updateOne(match, { $set: { challanRecordedAt: now, updatedAt: now } });
    res.json({ ok: true, row: { ...issued, challanRecordedAt: now } });
  } catch (error) { errorResponse(res, error); }
});

export default router;
