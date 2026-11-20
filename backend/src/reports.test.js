import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { getDb, getClient } from './db.js';
import { canAccess } from './access.js';
import { buildReport, reportOptions, targetWindow } from './reports.js';

const A = new ObjectId(), B = new ObjectId(), C = new ObjectId(), now = new Date('2026-11-20T12:00:00Z');
const options = (kind, query = {}, role = 'admin', user = A) => reportOptions(kind, { month: '2026-11', ...query }, role, String(user), now);
test('report authorization always scopes employee and user reports to the authenticated identity', () => {
  for (const role of ['employee', 'sales', 'user']) {
    assert.equal(options('expenses', { employeeId: String(B), export: 'true' }, role).employeeId, String(A));
    assert.throws(() => options('performance', {}, role), error => error.status === 403);
    assert.equal(canAccess(role, '/reports/expenses', 'GET', []), true);
    assert.equal(canAccess(role, '/reports/expenses', 'POST', []), false);
  }
  for (const role of ['client', 'hr', 'inventory', 'accounts', '']) assert.throws(() => options('travel', {}, role), error => error.status === 403);
  assert.throws(() => options('unknown'), error => error.status === 404);
  for (const month of ['2026-13', '2026-1', '2026-11-01', '0090-01']) assert.throws(() => options('travel', { month }), error => error.status === 400);
  assert.throws(() => options('travel', { employeeId: 'invalid' }));
  assert.equal(options('travel').start.toISOString(), '2026-10-31T18:30:00.000Z');
  assert.equal(options('travel').end.toISOString(), '2026-11-30T18:30:00.000Z');
});
test('daily, Monday-weekly, monthly and yearly targets use India calendar boundaries', () => {
  assert.equal(targetWindow('daily', '2026-11-01T00:00:00+05:30').start.toISOString(), '2026-10-31T18:30:00.000Z');
  assert.equal(targetWindow('weekly', '2026-11-01T00:00:00+05:30').start.toISOString(), '2026-10-25T18:30:00.000Z');
  assert.equal(targetWindow('monthly', '2028-02-15T00:00:00+05:30').end.toISOString(), '2028-02-29T18:30:00.000Z');
  assert.equal(targetWindow('yearly', '2026-11-01T00:00:00+05:30').end.toISOString(), '2026-12-31T18:30:00.000Z');
});

const integration = !!process.env.MONGODB_URI;
after(async () => { if (integration) await (await getClient()).close(); });
const collections = Object.fromEntries(['employees', 'visits', 'expenses', 'orders', 'targets', 'attendance', 'tasks', 'quotations'].map(name => [name, name]));
const order = (employee, amount, status, day, extra = {}) => ({ _id: new ObjectId(), ...(employee ? { salesPersonId: employee, salesPersonName: String(employee) === String(A) ? 'Employee A' : 'Employee B' } : {}), totalPrice: amount, status, orderDate: new Date(day), shippingAddress: { phone: '9000000001' }, ...extra });
const visit = (employee, date, lon, extra = {}) => ({ _id: new ObjectId(), employeeId: employee, salesPersonName: String(employee) === String(A) ? 'Employee A' : 'Employee B', customerName: 'Hospital', departDateTime: new Date(date + 'T09:00:00+05:30'), outDateTime: new Date(date + 'T10:00:00+05:30'), departLatitude: 0, departLongitude: lon, outLatitude: 0, outLongitude: lon + 1, ...extra });
function fixtures() { return {
  employees: [{ _id: A, username: 'Employee A', empCode: 'E001' }, { _id: B, username: 'Employee B', empCode: 'E002' }, { _id: C, username: 'No activity', empCode: 'E003' }],
  orders: [order(String(A), '100', 'pending', '2026-11-01'), order(A, 200, 'delivered', '2026-11-02'), order(A, 999, 'cancelled', '2026-11-02'), order(A, 999, 'pending', '2026-11-02', { approval: { status: 'rejected' } }), order(B, 400, 'delivered', '2026-11-03'), order(A, 900, 'delivered', '2026-10-31T18:29:59Z'), order(A, 500, 'delivered', '2026-11-30T18:30:00Z'), order(null, 50, 'processing', '2026-11-05')],
  visits: [visit(A, '2026-11-01', 0), visit(String(A), '2026-11-01', 2, { departDateTime: new Date('2026-11-01T12:00:00+05:30'), outDateTime: new Date('2026-11-01T13:00:00+05:30') }), visit(A, '2026-11-02', 10), visit(B, '2026-11-01', 20)],
  expenses: [{ _id: new ObjectId(), employeeId: A, date: '2026-11-01', grandTotal: 100, status: 'paid', expenseList: [{ name: 'Fuel', amount: 100 }] }, { _id: new ObjectId(), employeeId: String(A), date: new Date('2026-11-02'), expenseList: [{ name: 'Tea', amount: '25' }] }, { _id: new ObjectId(), employeeId: A, date: new Date('2026-11-03'), grandTotal: 50, status: 'Rejected' }, { _id: new ObjectId(), employeeId: B, date: '2026-11-01', grandTotal: 200, status: 'Approved' }],
  targets: [{ _id: new ObjectId(), employeeId: String(A), metric: 'amount', period: 'monthly', target: 200, createdAt: new Date('2026-11-01') }, { _id: new ObjectId(), employeeId: String(B), metric: 'clients', period: 'daily', target: 1, createdAt: new Date('2026-11-03') }, { _id: new ObjectId(), employeeId: null, metric: 'amount', period: 'monthly', target: 1000 }],
  attendance: [{ employeeId: A, date: '2026-11-01', status: 'present' }, { employeeId: String(A), date: new Date('2026-11-01'), status: 'present' }, { employeeId: A, date: '2026-11-02', status: 'absent' }],
  tasks: [{ assignedToId: A, createdAt: new Date('2026-11-01'), status: 'completed', completedAt: new Date('2026-11-02') }, { assignedToId: String(A), createdAt: new Date('2026-10-01'), status: 'completed', completedAt: new Date('2026-11-03') }, { assignedToId: A, createdAt: new Date('2026-11-04'), status: 'pending' }],
  quotations: [{ employeeId: A, quotationDate: new Date('2026-11-01') }],
}; }
// Real MongoDB executes the production aggregations against virtual documents only.
// Lookups are replaced by correlated $documents lookups; no collections are written.
async function virtualDb(data) {
  const real = await getDb();
  const same = (a, b) => String(a) === String(b);
  const matches = (row, match) => Object.entries(match).every(([field, condition]) => condition?.$in ? condition.$in.some(value => same(row[field], value)) : same(row[field], condition));
  const lookups = pipeline => pipeline.map(stage => {
    if (!stage.$lookup) return stage;
    const lookup = stage.$lookup;
    return { $lookup: { let: { local: '$' + lookup.localField }, pipeline: [{ $documents: data[lookup.from] || [] }, { $match: { $expr: { $cond: [{ $isArray: '$$local' }, { $in: ['$' + lookup.foreignField, '$$local'] }, { $eq: ['$' + lookup.foreignField, '$$local'] }] } } }, ...lookups(lookup.pipeline || [])], as: lookup.as } };
  });
  return { collection(name) { return {
    find(match = {}) { let result = (data[name] || []).filter(row => matches(row, match)); return { limit(limit) { result = result.slice(0, limit); return this; }, async toArray() { return result; } }; },
    aggregate(pipeline) { return { async toArray() { return (await real.command({ aggregate: 1, pipeline: [{ $documents: data[name] || [] }, ...lookups(pipeline)], cursor: { batchSize: 10000 }, maxTimeMS: 20000 })).cursor.firstBatch; } }; },
  }; } };
}
test('travel report totals complete daily routes and never connects employees or different days', { skip: !integration }, async () => {
  const db = await virtualDb(fixtures()), result = await buildReport(db, 'travel', options('travel', { employeeId: String(B), export: 'true' }, 'employee'), collections);
  assert.equal(result.rows.length, 2); assert.ok(result.rows.every(row => row.employee === 'Employee A'));
  assert.ok(Math.abs(result.rows.find(row => row.date === '2026-11-01').distanceKm - 333.585) < .002);
  assert.ok(Math.abs(result.summary[0].value - 444.78) < .003); assert.equal(result.summary[1].value, 3);
});
test('expense report includes legacy item totals and separates paid, pending and rejected claims', { skip: !integration }, async () => {
  const db = await virtualDb(fixtures()), result = await buildReport(db, 'expenses', options('expenses', { employeeId: String(B), export: 'true' }, 'user'), collections);
  assert.equal(result.total, 3); assert.deepEqual(result.summary.map(s => s.value), [175, 100, 25, 50]);
  assert.ok(result.rows.some(r => r.items.includes('Tea') && r.amount === 25)); assert.ok(result.rows.every(r => r.employeeId === String(A)));
});
test('monthly sales scopes assigned salesperson, excludes cancelled/rejected and handles month boundaries and numeric legacy amounts', { skip: !integration }, async () => {
  const db = await virtualDb(fixtures());
  const own = await buildReport(db, 'sales', options('sales', {}, 'sales'), collections);
  assert.equal(own.total, 1); assert.equal(own.rows[0].orders, 2); assert.equal(own.rows[0].sales, 300); assert.equal(own.rows[0].pending, 1);
  const all = await buildReport(db, 'sales', options('sales'), collections); assert.equal(all.total, 3); assert.equal(all.summary[0].value, 750); assert.ok(all.rows.some(r => r.employee === 'Unassigned'));
});
test('performance report keeps inactive-month employees and uses distinct attendance days and completion month', { skip: !integration }, async () => {
  const db = await virtualDb(fixtures()), result = await buildReport(db, 'performance', options('performance'), collections);
  const a = result.rows.find(r => r.employeeId === String(A)); assert.equal(a.attendance, 1); assert.equal(a.visits, 3); assert.equal(a.tasksAssigned, 2); assert.equal(a.tasksCompleted, 2); assert.equal(a.quotations, 1); assert.equal(a.sales, 300); assert.equal(a.expenses, 175);
  assert.equal(result.rows.find(r => r.employeeId === String(C)).orders, 0);
});
test('target reports keep scopes, frequencies and clients distinct and export every matching period', { skip: !integration }, async () => {
  const db = await virtualDb(fixtures());
  const own = await buildReport(db, 'targets', options('targets', { employeeId: String(B), export: 'true' }, 'employee'), collections);
  assert.equal(own.total, 1); assert.equal(own.rows[0].actual, 300); assert.equal(own.rows[0].progress, 150); assert.equal(own.rows[0].employee, 'Employee A');
  const all = await buildReport(db, 'targets', options('targets', { export: 'true' }), collections);
  assert.equal(all.rows.find(r => r.employee === 'Company-wide').actual, 750);
  const b = all.rows.filter(r => r.employeeId === String(B)); assert.ok(b.length > 1); assert.equal(b.find(r => r.from === '2026-11-03').actual, 1); assert.ok(b.every(r => r.from >= '2026-11-03' && r.from <= '2026-11-20'));
});
test('pagination preserves global totals and exports contain all matching rows without silently truncating', { skip: !integration }, async () => {
  const data = fixtures();data.expenses = Array.from({ length: 31 }, (_, i) => ({ _id: new ObjectId(), employeeId: A, date: '2026-11-01', grandTotal: i + 1 }));
  const db = await virtualDb(data), page = await buildReport(db, 'expenses', options('expenses', { page: '2' }), collections), exported = await buildReport(db, 'expenses', options('expenses', { export: 'true' }), collections);
  assert.equal(page.rows.length, 6); assert.equal(page.total, 31); assert.equal(page.summary[0].value, 496); assert.equal(exported.rows.length, 31); assert.equal(exported.summary[0].value, 496);
});
