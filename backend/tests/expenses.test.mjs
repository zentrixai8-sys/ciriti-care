import test from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { validateExpense, expensePipeline } from '../src/routes/expenses.js';
import { canAccess } from '../src/access.js';

const employeeId = new ObjectId().toString();
const valid = () => ({ requestId: 'expense-request-1234', date: '2026-11-16', expenseType: 'logout', paymentMethod: 'Cash', locationName: 'Office', expenseList: [{ name: 'Travel', amount: 100.5 }, { name: 'Parking', amount: 20 }] });
const now = new Date('2026-11-16T12:00:00Z');
test('new expenses match the existing schema and ignore injected owner, total and approval', () => {
  const record = validateExpense({ ...valid(), employeeId: new ObjectId(), grandTotal: 1, status: 'Paid' }, employeeId, now);
  assert.equal(String(record.employeeId), employeeId); assert.equal(record.status, 'Pending'); assert.equal(record.grandTotal, 120.5);
  assert.equal(record.expenseList.length, 2); assert.ok(record.date instanceof Date);
  assert.equal(String(validateExpense(valid(), employeeId, now)._id), String(record._id));
});
test('invalid dates, future dates, empty items and invalid money are rejected', () => {
  for (const patch of [
    { date: '2026-02-30' }, { date: '2026-11-17' }, { expenseList: [] },
    { expenseList: [{ name: 'Travel', amount: -1 }] }, { expenseList: [{ name: '', amount: 10 }] },
    { expenseList: [{ name: 'Travel', amount: .001 }] }, { paymentMethod: 'invalid' }, { expenseType: 'invalid' },
  ]) assert.throws(() => validateExpense({ ...valid(), ...patch }, employeeId, now));
});
test('listing forces own employee scope, preserves empty entries, and bounds pagination', () => {
  const pipeline = expensePipeline({ accountRole: 'employee', accountUserId: employeeId, query: { employeeId: new ObjectId().toString(), page: '2' } });
  assert.equal(pipeline[0].$match.employeeId.$in[1], employeeId);
  assert.ok(pipeline[0].$match.$or);
  assert.equal(pipeline.at(-1).$facet.rows[1].$skip, 25); assert.equal(pipeline.at(-1).$facet.rows[2].$limit, 25);
  const all = expensePipeline({ accountRole: 'admin', query: { includeEmpty: 'true' } });
  assert.equal(all[0].$match.$or, undefined);
});
test('filters reject invalid date ranges and escape search expressions', () => {
  assert.throws(() => expensePipeline({ accountRole: 'admin', query: { from: '2026-02-30' } }));
  assert.throws(() => expensePipeline({ accountRole: 'admin', query: { from: '2026-11-18', to: '2026-11-16' } }));
  const pipeline = expensePipeline({ accountRole: 'admin', query: { q: 'a.*' } });
  const query = pipeline.find((stage) => stage.$match?.$or?.[0]?.employeeName).$match;
  assert.equal(query.$or[0].employeeName.$regex, 'a\\.\\*');
});

function fixture() {
  const routes = {}, documents = new Map(); let updates = 0;
  const coll = {
    async findOne(query) { return documents.get(String(query._id)); },
    async updateOne(query, update) {
      const key = String(query._id), record = documents.get(key);
      if (update.$setOnInsert) { if (!record) { documents.set(key, update.$setOnInsert); updates++; } return { matchedCount: 1 }; }
      if (!record) return { matchedCount: 0 };
      const expected = query.status;
      if (expected && typeof expected === 'object' ? record.status !== undefined : expected !== record.status) return { matchedCount: 0 };
      Object.assign(record, update.$set); updates++; return { matchedCount: 1 };
    },
  };
  const router = Object.fromEntries(['get', 'post', 'patch'].map((method) => [method, (path, handler) => { routes[`${method}:${path}`] = handler; }]));
  const code = readFileSync(new URL('../src/routes/expenses.js', import.meta.url), 'utf8').replace(/^import .*;\r?$/gm, '').replaceAll('export function', 'function').replaceAll('export const', 'const').replace('export default router;', '');
  vm.runInNewContext(code, { Router: () => router, ObjectId, createHash, process: { env: {} }, getDb: async () => ({ collection: () => coll }) });
  return { documents, updates: () => updates, async call(route, role, body, id) {
    const response = { code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
    await routes[route]({ accountRole: role, accountUserId: employeeId, body, params: { id }, query: {} }, response);
    return response;
  } };
}
test('employees cannot approve/pay; admin decisions require approval before payment', async () => {
  const f = fixture(), record = validateExpense(valid(), employeeId, now); f.documents.set(String(record._id), record);
  const id = String(record._id);
  assert.equal((await f.call('patch:/:id/status', 'employee', { status: 'Paid' }, id)).code, 403);
  assert.equal((await f.call('patch:/:id/status', 'admin', { status: 'Paid' }, id)).code, 409);
  assert.equal((await f.call('patch:/:id/status', 'admin', { status: 'Approved' }, id)).code, 200);
  assert.equal((await f.call('patch:/:id/status', 'accounts', { status: 'Paid' }, id)).code, 200);
  assert.equal((await f.call('patch:/:id/status', 'admin', { status: 'Rejected' }, id)).code, 409);
  assert.equal(record.status, 'Paid'); assert.equal(f.updates(), 2);
});
test('unreviewed legacy entries can be reviewed without overwriting their expense details', async () => {
  const f = fixture(), record = validateExpense(valid(), employeeId, now); delete record.status;
  f.documents.set(String(record._id), record);
  const result = await f.call('patch:/:id/status', 'hr', { status: 'Rejected', note: 'Missing receipt' }, String(record._id));
  assert.equal(result.code, 200); assert.equal(record.status, 'Rejected'); assert.equal(record.grandTotal, 120.5); assert.equal(record.expenseList.length, 2);
});
test('personal expenses and reviewer access are available with correct role boundaries', () => {
  assert.equal(canAccess('employee', '/expenses', 'GET', []), true);
  assert.equal(canAccess('employee', '/expenses', 'POST', []), true);
  assert.equal(canAccess('hr', '/expenses', 'GET'), true);
  assert.equal(canAccess('accounts', '/expenses/123/status', 'PATCH'), true);
  assert.equal(canAccess('inventory', '/expenses', 'GET'), false);
});
