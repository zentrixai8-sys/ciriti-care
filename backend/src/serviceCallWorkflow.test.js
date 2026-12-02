import test from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { callRouter } from './routes/calls.js';
import { canAccess } from './access.js';

const admin = new ObjectId(), requester = new ObjectId(), sales = new ObjectId(), other = new ObjectId(), inactive = new ObjectId();
const accounts = [{ _id: admin, username: 'Admin', role: 'admin' }, { _id: requester, username: 'Requester', role: 'user' }, { _id: sales, username: 'Assigned Sales', role: 'employee', department: 'Sales' }, { _id: other, username: 'Other Sales', role: 'sales' }, { _id: inactive, username: 'Inactive Sales', role: 'user', status: 'inactive' }];
const payload = { requestId: 'service-request-00001', customerName: 'Sample Hospital', equipmentName: 'Pump', description: 'Not starting', priority: 'Normal', status: 'Open', notes: '', assignedTo: '', serialNumber: '', scheduledDate: '' };
const eq = (a, b) => a == null && b == null || String(a) === String(b);
function matches(row, query = {}) {
  return Object.entries(query).every(([key, value]) => {
    if (key === '$and') return value.every(filter => matches(row, filter));
    if (key === '$or') return value.some(filter => matches(row, filter));
    const actual = key.split('.').reduce((value, part) => value?.[part], row);
    if (value && typeof value === 'object' && !(value instanceof ObjectId)) return Object.entries(value).every(([op, expected]) => {
      if (op === '$in') return expected.some(v => eq(actual, v));
      if (op === '$nin') return !expected.some(v => eq(actual, v));
      if (op === '$ne') return !eq(actual, expected);
      if (op === '$exists') return (actual !== undefined) === expected;
      if (op === '$regex') return new RegExp(expected, value.$options || '').test(String(actual || ''));
      return op === '$options';
    });
    return eq(actual, value);
  });
}
function fixture(legacyTasks = [], kind = 'service', invoices = []) {
  const calls = [], writes = [];
  const cursor = rows => { let offset = 0, limit = Infinity; return { sort() { return this; }, skip(n) { offset = n; return this; }, limit(n) { limit = n; return this; }, async toArray() { return rows.slice(offset, offset + limit); } }; };
  const callCollection = {
    find(query) { return cursor(calls.filter(row => matches(row, query))); },
    async countDocuments(query) { return calls.filter(row => matches(row, query)).length; },
    async findOne(query) { return calls.find(row => matches(row, query)) || null; },
    aggregate(pipeline) { const rows = calls.filter(row => matches(row, pipeline.find(stage => stage.$match)?.$match)); const groups = new Map(); for (const row of rows) groups.set(row.status, (groups.get(row.status) || 0) + 1); return cursor([...groups].map(([_id, n]) => ({ _id, n }))); },
    async updateOne(query, update, options = {}) {
      let row = calls.find(row => matches(row, query));
      if (!row && options.upsert) { row = { ...query, ...update.$setOnInsert }; calls.push(row); writes.push(update); return { matchedCount: 0, upsertedCount: 1 }; }
      if (!row) return { matchedCount: 0 };
      for (const [key, value] of Object.entries(update.$set || {})) {
        const parts = key.split('.');
        const field = parts.pop();
        const parent = parts.reduce((target, part) => (target[part] ??= {}), row);
        parent[field] = value;
      }
      for (const [key, value] of Object.entries(update.$inc || {})) row[key] = (row[key] || 0) + value;
      if (update.$push?.assignmentHistory) row.assignmentHistory = [...(row.assignmentHistory || []), ...update.$push.assignmentHistory.$each].slice(-100);
      if (update.$push?.workshopHistory) row.workshopHistory = [...(row.workshopHistory || []), update.$push.workshopHistory];
      writes.push(update); return { matchedCount: 1 };
    },
  };
  const db = { listCollections({ name }) { return cursor(name === 'servicetasks' && legacyTasks.length ? [{ name }] : []); }, collection(name) {
    if (name === 'servicecalls' || name === 'workshopcalls') return callCollection;
    if (name === 'service_material_requests') return { async updateOne() { return { matchedCount: 1 }; } };
    const rows = name === 'employees' ? accounts : name === 'servicetasks' ? legacyTasks : name === 'billings' ? invoices : [];
    return { find(query) { return cursor(rows.filter(row => matches(row, query))); }, async findOne(query) { return rows.find(row => matches(row, query)) || null; } };
  } };
  const router = callRouter(kind, { database: async () => db });
  async function request(method, path, role, userId, body = {}, query = {}) {
    const layer = router.stack.find(layer => layer.route?.path === path && layer.route.methods[method]);
    const req = { body, query, params: { id: body._id || String(calls[0]?._id || new ObjectId()) }, accountRole: role, accountUserId: String(userId) };
    const res = { code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
    let allowed = false; router.stack[0].handle(req, res, () => { allowed = true; });
    if (allowed) await layer.route.stack[0].handle(req, res);
    return res;
  }
  return { calls, writes, request, db };
}

test('employee raises once under their identity; admin sees it and other users cannot see rows or totals', async () => {
  const f = fixture();
  assert.equal((await f.request('post', '/', 'user', requester, { ...payload, createdBy: String(other), createdByName: 'Forged', assignmentHistory: ['Forged'] })).code, 200);
  assert.equal(f.calls[0].createdBy, String(requester)); assert.equal(f.calls[0].createdByName, 'Requester'); assert.equal(f.calls[0].assignedToId, null); assert.deepEqual(f.calls[0].assignmentHistory, []);
  await f.request('post', '/', 'user', requester, payload); assert.equal(f.calls.length, 1);
  const own = await f.request('get', '/', 'user', requester); assert.equal(own.body.total, 1); assert.equal(own.body.unassigned, 1); assert.equal(own.body.rows[0].canUpdate, false);
  const foreign = await f.request('get', '/', 'employee', other, {}, { q: 'Sample', employeeId: String(requester) }); assert.equal(foreign.body.total, 0); assert.deepEqual(foreign.body.breakdown.segments, [0, 0, 0, 0]); assert.equal(foreign.body.unassigned, 0);
  assert.equal((await f.request('get', '/', 'admin', admin)).body.total, 1);
});
test('only admin assigns a real active account; assignee and requester see it and reassigning revokes access', async () => {
  const f = fixture(); await f.request('post', '/', 'user', requester, payload);
  const assign = { ...f.calls[0], assignedToId: String(sales), assignedTo: 'Forged name', createdBy: String(admin), createdByName: 'Forged' };
  assert.equal((await f.request('patch', '/:id', 'user', requester, assign)).code, 403);
  assert.equal((await f.request('patch', '/:id', 'admin', admin, assign)).code, 200);
  assert.equal(f.calls[0].pendingAssigneeName, 'Assigned Sales');
  assert.equal(f.calls[0].createdBy, String(requester));
  assert.equal(f.calls[0].assignmentHistory[0].assignedBy, String(admin));
  const pending = await f.request('get', '/', 'employee', sales, {}, { view: 'assigned' });
  assert.equal(pending.body.rows[0].canUpdate, false);
  assert.equal((await f.request('patch', '/:id/stage', 'employee', sales, { stage: 'closed_remote' })).code, 404);
  assert.equal((await f.request('patch', '/:id/accept-assignment', 'admin', admin, { decision: 'accepted' })).code, 403);
  const accepted = await f.request('patch', '/:id/accept-assignment', 'employee', sales, { decision: 'accepted' });
  assert.equal(accepted.body.row.assignmentStatus, 'accepted');
  assert.equal(accepted.body.row.canUpdate, true);
  const assigned = await f.request('get', '/', 'employee', sales, {}, { view: 'assigned' }); assert.equal(assigned.body.total, 1); assert.equal(assigned.body.rows[0].canUpdate, true); assert.equal(assigned.body.unassigned, 0);
  assert.equal((await f.request('get', '/', 'user', requester, {}, { view: 'raised' })).body.total, 1);
  assert.equal((await f.request('get', '/', 'employee', sales, {}, { view: 'raised' })).body.total, 0);
  assert.equal((await f.request('patch', '/:id/progress', 'employee', other, { status: 'Resolved', notes: 'Unauthorized' })).code, 404);
  assert.equal((await f.request('patch', '/:id/progress', 'employee', sales, { status: 'Pending', notes: 'Spare needed' })).code, 200);
  assert.equal((await f.request('patch', '/:id', 'admin', admin, { ...f.calls[0], assignedToId: String(other) })).code, 200);
  assert.equal(f.calls[0].assignmentHistory.length, 3);
  assert.equal((await f.request('get', '/', 'employee', sales)).body.total, 0);
  assert.equal((await f.request('patch', '/:id/progress', 'employee', sales, { status: 'Resolved' })).code, 404);
  assert.equal((await f.request('patch', '/:id/progress', 'sales', other, { status: 'Resolved', notes: 'Repaired' })).code, 404);
  assert.equal((await f.request('patch', '/:id/accept-assignment', 'sales', other, { decision: 'accepted' })).code, 200);
  assert.equal((await f.request('patch', '/:id/progress', 'sales', other, { status: 'Resolved', notes: 'Repaired' })).code, 200);
  assert.equal((await f.request('get', '/', 'user', requester)).body.rows[0].notes, 'Repaired');
  for (const id of ['invalid', String(new ObjectId()), String(inactive), String(admin)]) assert.equal((await f.request('patch', '/:id', 'admin', admin, { ...f.calls[0], assignedToId: id })).code, 400);
});
test('admin assignment of a legacy call starts acceptance and hides the original assignment', async () => {
  const id = new ObjectId();
  const f = fixture([{ _id: id, title: 'Legacy call', employeeId: other, customerName: 'Sample Hospital' }]);
  const reassigned = await f.request('patch', '/:id', 'admin', admin, { ...payload, _id: String(id), assignedToId: String(sales) });
  assert.equal(reassigned.code, 200);
  assert.equal((await f.request('get', '/', 'sales', other)).body.total, 0);
  assert.equal((await f.request('get', '/', 'admin', admin)).body.total, 1);
  const pending = await f.request('get', '/', 'employee', sales, {}, { view: 'assigned' });
  assert.equal(pending.body.rows[0].assignmentStatus, 'pending_acceptance');
  assert.equal(pending.body.rows[0].canUpdate, false);
  assert.equal((await f.request('patch', '/:id/accept-assignment', 'employee', sales, { decision: 'accepted' })).body.row.canUpdate, true);
  assert.equal((await f.request('patch', '/:id/stage', 'employee', sales, { stage: 'closed_remote' })).body.row.status, 'Resolved');
});

test('onsite scheduling saves the visit and keeps it when the engineer adds an estimate', async () => {
  const f = fixture();
  f.calls.push({ ...payload, _id: new ObjectId(), assignedToId: String(sales) });
  const visit = { stage: 'onsite_planned', visitDate: '2026-12-09', visitTime: '14:30' };

  assert.equal((await f.request('patch', '/:id/stage', 'employee', other, visit)).code, 404);
  assert.equal((await f.request('patch', '/:id/stage', 'employee', sales, { ...visit, visitDate: '2026-02-30' })).code, 400);
  assert.equal((await f.request('patch', '/:id/stage', 'employee', sales, { ...visit, visitTime: '' })).code, 400);
  const scheduled = await f.request('patch', '/:id/stage', 'employee', sales, visit);
  assert.equal(scheduled.code, 200);
  assert.equal(scheduled.body.row.workflowStage, 'onsite_planned');
  assert.equal(scheduled.body.row.scheduledDate, visit.visitDate);
  assert.equal(scheduled.body.row.taskTime, visit.visitTime);

  const estimated = await f.request('patch', '/:id/stage', 'employee', sales, {
    stage: 'estimate',
    problemObserved: 'Pump seal is leaking',
    estimateItems: [{ name: 'Pump seal', qty: 2, rate: 100, gstPercent: 18 }],
  });
  assert.equal(estimated.code, 200);
  assert.equal(estimated.body.row.workflow.onsite.visitDate, visit.visitDate);
  assert.equal(estimated.body.row.workflow.onsite.visitTime, visit.visitTime);
  assert.equal(estimated.body.row.workflow.observation.problemObserved, 'Pump seal is leaking');
  assert.equal(estimated.body.row.workflow.estimate.amount, 236);
});

test('service closure stores report details and preserves the original ticket timestamp', async () => {
  const f = fixture();
  const createdAt = new Date('2026-12-01T14:02:00.000Z');
  f.calls.push({ ...payload, _id: new ObjectId(), createdAt, assignedToId: String(sales) });
  const closure = {
    stage: 'closed',
    photoProofUrl: 'https://res.cloudinary.com/sample/image/upload/photo.jpg',
    signatureUrl: 'https://res.cloudinary.com/sample/image/upload/signature.png',
    signedByName: 'Sample Customer',
    closureNote: 'Replaced the pump seal.',
    defectiveComponents: 'Old seal',
    replacedComponents: 'New seal',
    engineerRemarks: 'Leak test passed.',
    charges: 100,
    labourCharges: 250.126,
    otherCharges: 0,
  };

  const invalid = await f.request('patch', '/:id/stage', 'employee', sales, { ...closure, charges: -1 });
  assert.equal(invalid.code, 400);
  assert.equal(f.calls[0].status, 'Open');
  assert.equal((await f.request('patch', '/:id/stage', 'employee', sales, { ...closure, signatureUrl: '' })).code, 400);

  const closed = await f.request('patch', '/:id/stage', 'employee', sales, closure);
  assert.equal(closed.code, 200);
  assert.equal(closed.body.row.createdAt, createdAt);
  assert.equal(closed.body.row.workflow.report.defectiveComponents, 'Old seal');
  assert.equal(closed.body.row.workflow.report.replacedComponents, 'New seal');
  assert.equal(closed.body.row.workflow.report.engineerRemarks, 'Leak test passed.');
  assert.equal(closed.body.row.workflow.report.labourCharges, 250.13);
  assert.equal(closed.body.row.workflow.report.otherCharges, 0);
  assert.equal(closed.body.row.workflow.proof.photoUrl, closure.photoProofUrl);
  assert.equal(closed.body.row.workflow.signature.signatureUrl, closure.signatureUrl);

  const report = closed.body.row.workflow.report;
  const photoProofUrl = 'https://res.cloudinary.com/sample/image/upload/replacement.webp';
  assert.equal((await f.request('patch', '/:id/report-media', 'employee', other, { photoProofUrl })).code, 404);
  const repaired = await f.request('patch', '/:id/report-media', 'employee', sales, { photoProofUrl });
  assert.equal(repaired.code, 200);
  assert.equal(repaired.body.row.workflow.proof.photoUrl, photoProofUrl);
  assert.equal(repaired.body.row.workflow.signature.signatureUrl, closure.signatureUrl);
  assert.deepEqual(repaired.body.row.workflow.report, report);
});

test('forged assignment and progress fields cannot bypass the request workflow', async () => {
  const f = fixture();
  for (const fields of [{ assignedToId: String(sales) }, { assignedTo: 'Sales' }, { status: 'Resolved' }, { notes: 'Completed' }]) assert.equal((await f.request('post', '/', 'employee', requester, { ...payload, ...fields })).code, 403);
  await f.request('post', '/', 'user', requester, payload);
  for (const fields of [{ assignedToId: String(sales) }, { createdBy: String(other) }, { equipmentName: 'Changed' }]) assert.equal((await f.request('patch', '/:id/progress', 'user', requester, { status: 'Open', ...fields })).code, 403);
  assert.equal((await f.request('patch', '/:id/progress', 'employee', requester, { status: 'Invalid' })).code, 400);
  assert.equal((await f.request('get', '/assignees', 'user', requester)).code, 403);
  const people = await f.request('get', '/assignees', 'admin', admin); assert.equal(people.body.rows.length, 3); assert.ok(people.body.rows.every(row => !('email' in row) && !('password' in row)));
  assert.equal((await f.request('get', '/', 'accounts', requester)).code, 403);
  for (const role of ['user', 'employee', 'sales']) for (const method of ['GET', 'POST', 'PATCH']) assert.equal(canAccess(role, '/service-calls', method, []), true);
  assert.equal(canAccess('user', '/workshop-calls', 'GET', []), true);
  assert.equal(canAccess('user', '/workshop-calls', 'POST', []), true);
});

test('onsite closure waits for the assigned engineer to confirm issued materials', async () => {
  const f = fixture();
  await f.request('post', '/', 'admin', admin, { ...payload, assignedToId: String(sales) });
  await f.request('patch', '/:id/accept-assignment', 'employee', sales, { decision: 'accepted' });
  const update = (stage, fields = {}) => f.request('patch', '/:id/stage', 'employee', sales, { stage, ...fields });
  const estimate = await update('estimate', { problemObserved: 'Replace seal', materialRequired: true });
  assert.equal(estimate.body.row.workflow.estimate.materialRequired, true);
  assert.equal((await update('closed')).code, 409);
  const requested = await update('pending', { pendingReason: 'Material Required', materialItems: [{ name: 'Seal', qty: 1 }] });
  assert.equal(requested.body.row.workflow.materialRequest.status, 'Pending');
  assert.equal((await update('material_received')).code, 409);
  assert.equal((await update('closed_remote')).code, 409);
  assert.equal((await f.request('patch', '/:id/progress', 'employee', sales, { status: 'Resolved' })).code, 409);
  f.calls[0].workflow.materialRequest.status = 'Issued';
  assert.equal((await update('closed')).code, 409);
  assert.equal((await f.request('patch', '/:id/stage', 'admin', admin, { stage: 'material_received' })).code, 403);
  const received = await update('material_received');
  assert.equal(received.body.row.workflow.materialRequest.status, 'Received');
  assert.equal(received.body.row.status, 'Open');
  assert.equal((await update('material_received')).code, 200);
  const closed = await update('closed', {
    photoProofUrl: 'https://res.cloudinary.com/demo/image/upload/photo.jpg',
    signatureUrl: 'https://res.cloudinary.com/demo/image/upload/signature.png',
  });
  assert.equal(closed.body.row.status, 'Resolved');
});

test('workshop registration and assignment persist and the Store sees only outstanding indents', async () => {
  const f = fixture([], 'workshop');
  const item = { ...payload, status: 'Waiting', receiptReference: 'IN-101', receivedCondition: 'Pump and power cable' };
  assert.equal((await f.request('post', '/', 'inventory', other, item)).code, 403);
  assert.equal((await f.request('post', '/', 'employee', requester, item)).code, 200);
  assert.equal(f.calls[0].workshopStage, 'received');
  assert.equal(f.calls[0].workshop.receiptReference, 'IN-101');
  assert.equal((await f.request('get', '/', 'employee', sales)).body.total, 0);
  assert.equal((await f.request('get', '/', 'employee', requester)).body.total, 1);
  assert.equal((await f.request('patch', '/:id/workflow', 'employee', requester, { action: 'assign', engineerId: String(sales) })).code, 403);
  const assigned = await f.request('patch', '/:id/workflow', 'admin', admin, { action: 'assign', engineerId: String(sales) });
  assert.equal(assigned.body.row.workshopStage, 'awaiting_acceptance');
  assert.equal(assigned.body.row.assignedToId, null);
  assert.equal(assigned.body.row.workshopVersion, 1);
  assert.equal((await f.request('get', '/', 'employee', sales)).body.total, 1);
  assert.equal((await f.request('get', '/', 'inventory', other)).body.total, 0);
  assert.equal((await f.request('patch', '/:id/workflow', 'employee', requester, { action: 'accept_assignment' })).code, 403);
  assert.equal((await f.request('patch', '/:id/workflow', 'employee', sales, { action: 'request_parts', notes: 'Seal x 1' })).code, 403);
  const declined = await f.request('patch', '/:id/workflow', 'employee', sales, { action: 'decline_assignment' });
  assert.equal(declined.body.row.workshopStage, 'received');
  assert.equal((await f.request('get', '/', 'employee', sales)).body.total, 0);
  await f.request('patch', '/:id/workflow', 'admin', admin, { action: 'assign', engineerId: String(sales) });
  const accepted = await f.request('patch', '/:id/workflow', 'employee', sales, { action: 'accept_assignment' });
  assert.equal(accepted.body.row.workshopStage, 'assigned');
  assert.equal(accepted.body.row.assignedToId, String(sales));
  assert.equal((await f.request('patch', '/:id/workflow', 'employee', sales, { action: 'request_parts', notes: 'Seal x 1' })).code, 200);
  assert.equal((await f.request('get', '/', 'inventory', other)).body.total, 1);
  const workshopIndentAt = f.calls[0].workshop.partsIndent.requestedAt.toISOString();
  const release = { action: 'receive_parts', notes: 'Issue slip 32', workshopIndentAt };
  assert.equal((await f.request('patch', '/:id/workflow', 'inventory', other, release)).code, 409);
  const getCollection = f.db.collection.bind(f.db);
  f.db.collection = name => name === 'storeitems' ? {
    async findOne(query) {
      assert.deepEqual(query.movements.$elemMatch, {
        type: 'outward', referenceKind: 'workshop', referenceId: String(f.calls[0]._id), workshopIndentAt,
      });
      return { _id: new ObjectId() };
    },
  } : getCollection(name);
  const received = await f.request('patch', '/:id/workflow', 'inventory', other, release);
  assert.equal(received.body.row.workshop.partsIndent.receiptReference, 'Issue slip 32');
  assert.equal((await f.request('get', '/', 'inventory', other)).body.total, 0);
});

test('workshop repair approval and spare release lead to billing, courier or installation closure', async () => {
  const invoice = { _id: new ObjectId(), invoiceNo: 42, buyer: { name: payload.customerName } };
  for (const dispatch of ['courier', 'installation']) {
    const f = fixture([], 'workshop', [invoice]);
    const action = async (role, user, action, fields = {}) => {
      const result = await f.request('patch', '/:id/workflow', role, user, { action, ...fields });
      assert.equal(result.code, 200, result.body?.error);
      return result.body.row;
    };
    await f.request('post', '/', 'user', requester, { ...payload, status: 'Waiting' });
    await action('admin', admin, 'assign', { engineerId: String(sales) });
    await action('employee', sales, 'accept_assignment');
    await action('employee', sales, 'request_approval', { notes: 'Replace seal' });
    await action('admin', admin, 'approve');
    await action('employee', sales, 'request_parts', { notes: 'Seal x 1' });
    await action('inventory', other, 'receive_parts', { notes: 'Issue slip 32' });
    const submitted = await action('employee', sales, 'submit_report', { notes: 'Seal replaced and pump tested' });
    assert.equal(submitted.workshopStage, 'billing');
    const billed = await action('admin', admin, 'link_invoice', { invoiceNo: '42' });
    assert.equal(billed.workshop.invoice.number, 42);

    if (dispatch === 'courier') {
      await action('admin', admin, 'plan_courier');
      const closed = await action('admin', admin, 'confirm_courier', { courier: 'Courier', trackingNumber: 'TRACK-42' });
      assert.equal(closed.status, 'Completed');
      assert.equal(closed.workshop.trackingNumber, 'TRACK-42');
    } else {
      await action('admin', admin, 'assign_installation', { engineerId: String(other), visitDate: '2026-12-03' });
      const noDeposit = await f.request('patch', '/:id/workflow', 'sales', other, { action: 'close_installation', notes: 'Installed' });
      assert.equal(noDeposit.code, 400);
      const closed = await action('sales', other, 'close_installation', { notes: 'Installed', invoiceDeposit: 'Acknowledged INV-42' });
      assert.equal(closed.status, 'Completed');
      assert.equal(closed.workshop.invoiceDeposit, 'Acknowledged INV-42');
    }
  }
});
