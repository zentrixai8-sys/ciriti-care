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
    const actual = row[key];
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
function fixture() {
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
      if (update.$set) Object.assign(row, update.$set);
      if (update.$push?.assignmentHistory) row.assignmentHistory = [...(row.assignmentHistory || []), ...update.$push.assignmentHistory.$each].slice(-100);
      writes.push(update); return { matchedCount: 1 };
    },
  };
  const db = { collection(name) {
    if (name === 'servicecalls' || name === 'workshopcalls') return callCollection;
    const rows = name === 'employees' ? accounts : [];
    return { find(query) { return cursor(rows.filter(row => matches(row, query))); }, async findOne(query) { return rows.find(row => matches(row, query)) || null; } };
  } };
  const router = callRouter('service', { database: async () => db });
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
  assert.equal(f.calls[0].assignedTo, 'Assigned Sales'); assert.equal(f.calls[0].createdBy, String(requester)); assert.equal(f.calls[0].assignmentHistory[0].assignedBy, String(admin));
  const assigned = await f.request('get', '/', 'employee', sales, {}, { view: 'assigned' }); assert.equal(assigned.body.total, 1); assert.equal(assigned.body.rows[0].canUpdate, true); assert.equal(assigned.body.unassigned, 0);
  assert.equal((await f.request('get', '/', 'user', requester, {}, { view: 'raised' })).body.total, 1);
  assert.equal((await f.request('get', '/', 'employee', sales, {}, { view: 'raised' })).body.total, 0);
  assert.equal((await f.request('patch', '/:id/progress', 'employee', other, { status: 'Resolved', notes: 'Unauthorized' })).code, 404);
  assert.equal((await f.request('patch', '/:id/progress', 'employee', sales, { status: 'Pending', notes: 'Spare needed' })).code, 200);
  assert.equal((await f.request('patch', '/:id', 'admin', admin, { ...f.calls[0], assignedToId: String(other) })).code, 200);
  assert.equal(f.calls[0].assignmentHistory.length, 2);
  assert.equal((await f.request('get', '/', 'employee', sales)).body.total, 0);
  assert.equal((await f.request('patch', '/:id/progress', 'employee', sales, { status: 'Resolved' })).code, 404);
  assert.equal((await f.request('patch', '/:id/progress', 'sales', other, { status: 'Resolved', notes: 'Repaired' })).code, 200);
  assert.equal((await f.request('get', '/', 'user', requester)).body.rows[0].notes, 'Repaired');
  for (const id of ['invalid', String(new ObjectId()), String(inactive), String(admin)]) assert.equal((await f.request('patch', '/:id', 'admin', admin, { ...f.calls[0], assignedToId: id })).code, 400);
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
  assert.equal(canAccess('user', '/workshop-calls', 'GET', []), false);
});
