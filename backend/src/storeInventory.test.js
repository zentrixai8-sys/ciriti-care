import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ObjectId } from 'mongodb';
import { getClient, getDb } from './db.js';
import { applyStockMovement, recordStockMovement, summarizeStoreItem, validateStockMovement, validateStoreItem } from './storeInventory.js';
import { stockSummaryStages, storeItemsPipeline, storeMatch, storeMovementsPipeline, storePeriod } from './storeQueries.js';

const now = new Date('2026-11-19T06:00:00Z');
let sequence = 0;
const move = (type, quantity, extra = {}) => validateStockMovement({ requestId: `stock-test-entry-${++sequence}`, type, quantity, reference: 'Test reference', recipient: '', notes: '', location: 'Main Store', ...extra });
const item = (extra = {}) => ({ _id: new ObjectId(), ...validateStoreItem({ name: 'Sensor', sku: 'SENSOR-1', minStock: 2, targetStock: 10, ...extra }), quantity: 0, stockRevision: 0 });
function apply(record, movement) { const result = applyStockMovement(record, movement, 'staff-id', 'Store Admin', now); Object.assign(record, result.state); (record.movements ||= []).push(result.event); return result; }
const actual = (record, date = '2026-11-19') => summarizeStoreItem(record, date);

test('stock colors use available stock, with red low/out, amber medium and green at target', () => {
  const r = item();
  assert.equal(actual(r).stockStatus, 'out');
  apply(r, move('inward', 2)); assert.equal(actual(r).stockStatus, 'low');
  apply(r, move('inward', 3)); assert.equal(actual(r).stockStatus, 'medium');
  apply(r, move('inward', 5)); assert.equal(actual(r).stockStatus, 'high');
  assert.throws(() => validateStoreItem({ name: 'A', sku: 'A', minStock: 5, targetStock: 5 }));
  assert.throws(() => validateStoreItem({ name: 'A', sku: 'A', purchasePrice: -1 }));
});

test('inward, issue, use, unused return and dispatch preserve exact engineer/store balances', () => {
  const r = item();
  apply(r, move('inward', 10)); apply(r, move('issue', 4, { recipient: 'Bapu' }));
  apply(r, move('consume', 1, { recipient: 'Bapu', reference: 'Service call completed' }));
  apply(r, move('return', 2, { recipient: 'Bapu' })); apply(r, move('outward', 3));
  assert.equal(actual(r).quantity, 5); assert.equal(actual(r).engineerQuantity, 1);
  assert.equal(r.movements.find(event => event.type === 'consume').delta, 0);
  assert.throws(() => apply(r, move('return', 2, { recipient: 'Bapu' })), /Insufficient/);
  assert.throws(() => apply(r, move('outward', 6)), /Insufficient/);
  assert.equal(actual(r).quantity, 5);
});

test('damage and supplier returns never add damaged units back to available stock', () => {
  const r = item(); apply(r, move('inward', 10));
  apply(r, move('damage', 2)); assert.equal(actual(r).availableQuantity, 8); assert.equal(actual(r).damagedQuantity, 2);
  apply(r, move('supplier_return', 1, { source: 'damaged' })); assert.equal(actual(r).quantity, 8); assert.equal(actual(r).damagedQuantity, 1);
  apply(r, move('issue', 3, { recipient: 'Engineer' })); apply(r, move('damage', 1, { source: 'engineer', recipient: 'Engineer' }));
  assert.equal(actual(r).quantity, 5); assert.equal(actual(r).engineerQuantity, 2); assert.equal(actual(r).damagedQuantity, 2);
});

test('location transfers conserve total stock and cannot overdraw a source rack', () => {
  const r = item(); apply(r, move('inward', 5)); apply(r, move('transfer', 3, { toLocation: 'Branch B' }));
  assert.equal(actual(r).quantity, 5);
  assert.throws(() => apply(r, move('outward', 3)), /Insufficient/);
  apply(r, move('outward', 2, { location: 'Branch B' })); assert.equal(actual(r).quantity, 3);
  assert.throws(() => apply(r, move('transfer', 1, { location: '', toLocation: 'Main Store' })), /must differ/);
});

test('reservations protect stock, release correctly and dispatch from the matching order', () => {
  const r = item(), order = new ObjectId().toString(); apply(r, move('inward', 10));
  apply(r, move('reserve', 4, { referenceKind: 'order', referenceId: order }));
  assert.equal(actual(r).availableQuantity, 6); assert.equal(actual(r).quantity, 10);
  assert.throws(() => apply(r, move('issue', 7, { recipient: 'Engineer' })), /Insufficient/);
  apply(r, move('release', 1, { referenceKind: 'order', referenceId: order }));
  apply(r, move('outward', 3, { referenceKind: 'order', referenceId: order }));
  assert.equal(actual(r).quantity, 7); assert.equal(actual(r).reservedQuantity, 0);
  assert.equal(actual(r).availableQuantity, 7);
});

test('serials are distinct and follow issue/return/use; duplicate inward does not duplicate equipment', () => {
  const r = item({ tracking: 'serial' });
  apply(r, move('inward', 2, { serialNumbers: ['SN-1', 'SN-2'] }));
  assert.throws(() => apply(r, move('inward', 1, { serialNumbers: ['sn-1'] })), /already/);
  assert.throws(() => apply(r, move('outward', 2, { serialNumbers: ['SN-1'] })), /one distinct/);
  apply(r, move('issue', 1, { serialNumbers: ['SN-1'], recipient: 'Engineer' }));
  assert.throws(() => apply(r, move('outward', 1, { serialNumbers: ['SN-1'] })), /Insufficient/);
  apply(r, move('return', 1, { serialNumbers: ['SN-1'], recipient: 'Engineer' }));
  apply(r, move('outward', 1, { serialNumbers: ['SN-1'] }));
  assert.equal(actual(r).quantity, 1);
  assert.throws(() => apply(r, move('inward', 1, { serialNumbers: ['SN-1'] })), /already/);
});

test('batch stock uses earliest valid expiry and excludes expired quantities from stock health', () => {
  const r = item({ tracking: 'batch' });
  apply(r, move('inward', 5, { batchNumber: 'LATE', expiryDate: '2027-12-31' }));
  apply(r, move('inward', 5, { batchNumber: 'EARLY', expiryDate: '2026-11-20' }));
  const result = apply(r, move('issue', 3, { recipient: 'Engineer' }));
  assert.equal(result.event.allocations[0].batchNumber, 'EARLY');
  assert.equal(actual(r, '2026-11-21').expiredQuantity, 2);
  assert.equal(actual(r, '2026-11-21').availableQuantity, 5);
  assert.throws(() => apply(r, move('inward', 1, { batchNumber: 'BAD', expiryDate: '2026-11-18' })), /already be expired/);
});

test('reorder suggestions subtract pending purchases, partial receipts and cancelled balances', () => {
  const r = item(); const purchase = move('purchase_order', 8, { recipient: 'Supplier A', expectedDate: '2026-11-25' });
  apply(r, purchase); assert.equal(actual(r).pendingQuantity, 8); assert.equal(actual(r).reorderQuantity, 2); assert.equal(actual(r).quantity, 0);
  apply(r, move('inward', 3, { purchaseOrderId: purchase.requestId }));
  assert.equal(actual(r).quantity, 3); assert.equal(actual(r).pendingQuantity, 5); assert.equal(actual(r).reorderQuantity, 2);
  assert.throws(() => apply(r, move('inward', 6, { purchaseOrderId: purchase.requestId })), /exceeds/);
  apply(r, move('purchase_cancel', 0, { purchaseOrderId: purchase.requestId }));
  assert.equal(actual(r).pendingQuantity, 0); assert.equal(actual(r).reorderQuantity, 7); assert.equal(actual(r).quantity, 3);
});

test('physical counts are revision protected and cannot remove reserved units', () => {
  const r = item(); apply(r, move('inward', 10));
  apply(r, move('adjust', 8, { expectedRevision: r.stockRevision, notes: 'Two items missing after count.' }));
  assert.equal(actual(r).quantity, 8);
  assert.throws(() => apply(r, move('adjust', 12, { expectedRevision: 0, notes: 'Stale count' })), /Stock changed/);
  apply(r, move('reserve', 5, { referenceKind: 'order', referenceId: new ObjectId().toString() }));
  assert.throws(() => apply(r, move('adjust', 4, { expectedRevision: r.stockRevision, notes: 'Count' })), /reserved/);
});

test('single-item stock writes are atomic, idempotent, and resolve concurrent issues without negatives', async () => {
  const row = item(); row.quantity = 5; row.movements = []; let writes = 0;
  const col = { async findOne(_filter, options) { return { ...structuredClone(row), movements: row.movements.filter(m => m.requestId === options.projection.movements.$elemMatch.requestId) }; }, async updateOne(filter, update) {
    if (row.stockRevision !== filter.stockRevision || row.quantity !== filter.quantity || row.movements.some(m => m.requestId === filter['movements.requestId'].$ne)) return { matchedCount: 0 };
    Object.assign(row, structuredClone(update.$set)); row.movements.push(structuredClone(update.$push.movements)); writes++; return { matchedCount: 1 };
  } };
  const requests = ['A', 'B'].map(recipient => move('issue', 4, { recipient, challan: { receiverName: recipient, unitPrice: 12.5 } }));
  const outcomes = await Promise.allSettled(requests.map(m => recordStockMovement(col, row._id, m, 'actor', 'Admin')));
  assert.equal(outcomes.filter(x => x.status === 'fulfilled').length, 1); assert.equal(row.quantity, 1); assert.equal(writes, 1);
  const success = requests[outcomes.findIndex(x => x.status === 'fulfilled')];
  const repeated = await recordStockMovement(col, row._id, success, 'actor');
  assert.equal(repeated.duplicate, true); assert.equal(writes, 1);
  assert.deepEqual(repeated.movement.challan, { customerName: '', address: '', customerPhone: '', receiverName: success.recipient, receiverPhone: '', unitPrice: 12.5, itemName: row.name, sku: row.sku, unit: row.unit });
  assert.equal(repeated.movement.quantity, 4);
  await assert.rejects(recordStockMovement(col, row._id, { ...success, quantity: 3 }, 'actor'), /different details/);
});

test('workshop Stock OUT preserves its indent and challan in the ledger', () => {
  const r = item();
  apply(r, move('inward', 5));
  const referenceId = new ObjectId().toString();
  const workshopIndentAt = now.toISOString();
  const { event } = apply(r, move('outward', 2, { recipient: 'Engineer', referenceKind: 'workshop', referenceId, workshopIndentAt }));
  assert.equal(event.workshopIndentAt, workshopIndentAt);
  assert.equal(event.challan.itemName, r.name);
  assert.equal(event.referenceId, referenceId);
  assert.equal(actual(r).quantity, 3);
  const pipeline = storeMovementsPipeline({ referenceId, workshopIndentAt });
  assert.equal(pipeline[0].$match.movements.$elemMatch.workshopIndentAt, workshopIndentAt);
  assert.equal(pipeline[3].$match['movements.referenceId'], referenceId);
  assert.throws(() => move('issue', 1, { recipient: 'Engineer', referenceKind: 'workshop', referenceId, workshopIndentAt }));
});

test('monthly reports use India calendar boundaries and literal SKU search', () => {
  assert.equal(storePeriod('2026-11').$gte.toISOString(), '2026-10-31T18:30:00.000Z');
  assert.equal(storePeriod('2026-11').$lt.toISOString(), '2026-11-30T18:30:00.000Z');
  assert.throws(() => storePeriod('2026-13'));
  const p = storeItemsPipeline({ q: 'A.*', page: '2', level: 'reorder' });
  assert.equal(p[0].$match.$or[0].name.$regex, 'A\\.\\*');
  assert.equal(p.at(-1).$facet.rows.find(s => '$skip' in s).$skip, 25);
});

test('non-admin stock-count requests are rejected before accessing the database', async () => {
  const handlers = {}, middleware = [];
  const router = { use(handler) { middleware.push(handler); }, ...Object.fromEntries(['get', 'post', 'patch'].map(method => [method, (path, handler) => { handlers[method + path] = handler; }])) };
  const code = readFileSync(new URL('./routes/storeManagement.js', import.meta.url), 'utf8').replace(/^import .*;\r?$/gm, '').replace(/^export \{.*;\r?$/gm, '').replace('export default router;', '');
  vm.runInNewContext(code, { Router: () => router, ObjectId, process: { env: {} }, recordStockMovement, validateStockMovement, validateStoreItem, getDb: async () => { throw Error('DB must not be reached'); } });
  const result = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(data) { this.body = data; } };
  await handlers['post/:id/movements']({ params: { id: new ObjectId().toString() }, body: move('adjust', 0, { expectedRevision: 0, notes: 'Count' }), accountRole: 'inventory' }, result);
  assert.equal(result.statusCode, 403);
  middleware[0]({ accountRole: 'client' }, result, () => { throw Error('Client must be denied'); }); assert.equal(result.statusCode, 403);
});

const integration = !!process.env.MONGODB_URI;
test('service material issue requires a Stock OUT linked to the current request', async () => {
  const id = new ObjectId();
  const callId = String(new ObjectId());
  const dispatchKey = '157db284-a053-465d-89b8-dff4bbe562db';
  const request = { _id: id, callId, dispatchKey, status: 'Pending' };
  const handlers = {};
  const router = { use() {}, ...Object.fromEntries(['get', 'post', 'patch'].map(method => [method, (path, handler) => { handlers[method + path] = handler; }])) };
  let hasStockOut = false;
  const db = { collection(name) {
    if (name === 'employees') return { async findOne() { return { name: 'Store' }; } };
    if (name === 'storeitems') return { async findOne(query) {
      const link = query.movements.$elemMatch;
      assert.equal(link.serviceRequestKey, dispatchKey);
      assert.equal(link.referenceId, callId);
      return hasStockOut ? { _id: new ObjectId() } : null;
    } };
    if (name === 'service_material_requests') return {
      async findOne() { return request; },
      async findOneAndUpdate(_filter, update) { return Object.assign(request, update.$set); },
      async updateOne(_filter, update) { Object.assign(request, update.$set); },
    };
    return { async updateOne() { return { modifiedCount: 1 }; } };
  } };
  const code = readFileSync(new URL('./routes/storeManagement.js', import.meta.url), 'utf8').replace(/^import .*;\r?$/gm, '').replace(/^export \{.*;\r?$/gm, '').replace('export default router;', '');
  vm.runInNewContext(code, { Router: () => router, ObjectId, process: { env: {} }, getDb: async () => db });
  const issue = async key => {
    const res = { code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
    await handlers['patch/service-material-requests/:id/issue']({ params: { id: String(id) }, body: { dispatchKey: key }, accountUserId: String(new ObjectId()) }, res);
    return res;
  };
  assert.equal((await issue(dispatchKey)).code, 409);
  assert.equal(request.status, 'Pending');
  const r = item();
  apply(r, move('inward', 5));
  const { event } = apply(r, move('outward', 2, { recipient: 'Engineer', referenceKind: 'service', referenceId: callId, serviceRequestKey: dispatchKey }));
  assert.equal(event.serviceRequestKey, dispatchKey);
  assert.equal(event.challan.itemName, r.name);
  hasStockOut = true;
  assert.equal((await issue('stale')).code, 409);
  assert.equal((await issue(dispatchKey)).code, 200);
  assert.equal(request.status, 'Issued');
  assert.ok(request.challanRecordedAt);
});

after(async () => { if (integration) await (await getClient()).close(); });
test('supplier filtering uses complete exact names and scopes lists, totals, history and exports', { skip: !integration }, async () => {
  const supplier = 'A. [Medical]+', a = item({ supplierName: supplier, category: 'Devices' }), b = item({ supplierName: supplier + ' Branch', category: 'Devices' }), c = item({ supplierName: 'Other supplier', category: 'Devices' });
  apply(a, move('inward', 10)); apply(a, move('outward', 2)); apply(b, move('inward', 20)); apply(c, move('inward', 30));
  const db = await getDb(), docs = [a, b, c];
  const run = async pipeline => (await db.command({ aggregate: 1, pipeline: [{ $documents: docs }, ...pipeline], cursor: {} })).cursor.firstBatch;
  const query = { supplier, category: 'Devices', q: 'SENSOR' };
  const [listing] = await run(storeItemsPipeline(query));
  assert.equal(listing.total[0].n, 1); assert.equal(listing.rows[0].supplierName, supplier); assert.equal(listing.stats[0].units, 8);
  const [flow] = await run(storeMovementsPipeline(query, true)); assert.equal(flow.inward, 10); assert.equal(flow.outward, 2);
  const [history] = await run(storeMovementsPipeline(query)); assert.equal(history.total[0].n, 2);
  assert.equal((await run([{ $match: storeMatch(query) }])).length, 1);
  const [all] = await run(storeItemsPipeline({ supplier: '' })); assert.equal(all.total[0].n, 3);
  const [empty] = await run(storeItemsPipeline({ supplier: 'Unknown supplier' })); assert.equal(empty.rows.length, 0);
});
test('MongoDB inventory projection matches domain balances including engineers, expired and reserved stock', { skip: !integration }, async () => {
  const r = item({ tracking: 'batch', purchasePrice: 100 });
  apply(r, move('inward', 5, { batchNumber: 'A', expiryDate: '2026-11-20' })); apply(r, move('inward', 8, { batchNumber: 'B', expiryDate: '2027-01-01' }));
  apply(r, move('issue', 2, { recipient: 'Engineer' })); apply(r, move('reserve', 3, { referenceKind: 'order', referenceId: new ObjectId().toString() }));
  apply(r, move('purchase_order', 4, { recipient: 'Supplier' }));
  const db = await getDb(), expected = summarizeStoreItem(r, '2026-11-21');
  const result = await db.command({ aggregate: 1, pipeline: [{ $documents: [r] }, ...stockSummaryStages('2026-11-21')], cursor: {} });
  const actual = result.cursor.firstBatch[0];
  for (const field of ['quantity', 'reservedQuantity', 'availableQuantity', 'engineerQuantity', 'expiredQuantity', 'damagedQuantity', 'pendingQuantity', 'reorderQuantity', 'stockStatus', 'stockValue']) assert.equal(actual[field], expected[field], field);
});
test('MongoDB history and month totals count real stock IN/OUT, not reservations or engineer consumption', { skip: !integration }, async () => {
  const r = item(); apply(r, move('inward', 10)); apply(r, move('issue', 4, { recipient: 'A' })); apply(r, move('consume', 1, { recipient: 'A' })); apply(r, move('return', 2, { recipient: 'A' }));
  const db = await getDb();
  const result = await db.command({ aggregate: 1, pipeline: [{ $documents: [r] }, ...storeMovementsPipeline({ month: '2026-11' })], cursor: {} });
  const data = result.cursor.firstBatch[0]; assert.equal(data.stats[0].inward, 12); assert.equal(data.stats[0].outward, 4); assert.equal(data.stats[0].consumed, 1); assert.equal(data.rows.length, 4);
  assert.equal(data.rows[0].createdByName, 'Store Admin'); assert.equal(data.rows[0].itemName, 'Sensor');
});
