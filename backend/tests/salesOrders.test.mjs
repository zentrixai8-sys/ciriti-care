import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ObjectId } from 'mongodb';
import { buildEmployeeOrder, targetActualPipeline } from '../src/salesOrders.js';
import { isEmployee } from '../src/leaveChanges.js';

const employee = { id: new ObjectId().toString(), name: 'Test Employee' };
const valid = () => ({ requestId: 'test-request-123456', customer: { name: 'Hospital', phone: '+91 98765 43210', city: 'Raipur' }, items: [{ productName: 'Monitor', quantity: 2, unitPrice: 1000, gstRate: 18 }], paymentMethod: 'credit' });
test('server derives salesperson, totals and status instead of trusting client values', () => {
  const order = buildEmployeeOrder({ ...valid(), salesPersonId: 'another-employee', totalPrice: 1, status: 'completed' }, employee);
  assert.equal(order.salesPersonId, employee.id);
  assert.equal(order.subtotal, 2000); assert.equal(order.taxPrice, 360); assert.equal(order.totalPrice, 2360);
  assert.equal(order.status, 'pending'); assert.equal(order.shippingAddress.phone, '919876543210');
});
test('retries use one order id and different employees cannot collide', () => {
  const first = buildEmployeeOrder(valid(), employee);
  assert.equal(String(buildEmployeeOrder(valid(), employee)._id), String(first._id));
  assert.notEqual(String(buildEmployeeOrder(valid(), { ...employee, id: new ObjectId().toString() })._id), String(first._id));
});
test('invalid customers, negative prices, invalid tax and empty items are rejected', () => {
  for (const body of [
    { ...valid(), customer: { name: 'Hospital', phone: '12' } },
    { ...valid(), items: [] },
    { ...valid(), items: [{ productName: 'Monitor', quantity: -1, unitPrice: 10 }] },
    { ...valid(), items: [{ productName: 'Monitor', quantity: 1, unitPrice: -10 }] },
    { ...valid(), items: [{ productName: 'Monitor', quantity: 1, unitPrice: 10, gstRate: 101 }] },
  ]) assert.throws(() => buildEmployeeOrder(body, employee));
});
test('currency calculations round line prices and tax consistently', () => {
  const order = buildEmployeeOrder({ ...valid(), items: [{ productName: 'Item', quantity: 3, unitPrice: .335, gstRate: 18 }] }, employee);
  assert.equal(order.orderItems[0].unitPrice, .34); assert.equal(order.subtotal, 1.02);
  assert.equal(order.taxPrice, .18); assert.equal(order.totalPrice, 1.2);
});
test('employee routes isolate listing, create idempotently and block reassignment', async () => {
  const routes = {}, saved = new Map(); let filter;
  const productId = new ObjectId();
  const catalog = { find: () => ({ toArray: async () => [{ _id: productId, productName: 'Catalog Monitor' }] }) };
  const collection = {
    find(query) { filter = query; return { sort() { return this; }, limit() { return this; }, async toArray() { return [...saved.values()]; } }; },
    async findOne(query) { return saved.get(String(query._id)); },
    async updateOne(query, update) { if (!saved.has(String(query._id))) saved.set(String(query._id), update.$setOnInsert); },
  };
  const source = readFileSync(new URL('../src/routes/erp.js', import.meta.url), 'utf8');
  const code = source.slice(source.indexOf("router.get('/sales-orders'"), source.indexOf('// Create a new product with auto-generated product code'))
    .replace(/^listRoute\(.*;\r?$/gm, '');
  const router = Object.fromEntries(['get', 'post', 'patch'].map((method) => [method, (path, handler) => { routes[`${method}:${path}`] = handler; }]));
  vm.runInNewContext(code, { router, getDb: async () => ({ collection: (name) => name === 'catalog_products' ? catalog : collection }), COL: { salesOrders: 'orders', employees: 'employees', catalogProducts: 'catalog_products' }, MAX: 300, ObjectId, isEmployee, buildEmployeeOrder, clean: (row) => row });
  const call = async (route, body = {}) => {
    const res = { code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
    await routes[route]({ accountRole: 'employee', accountUserId: employee.id, body, query: { employeeId: new ObjectId().toString() }, params: { id: new ObjectId().toString() } }, res);
    return res;
  };
  assert.equal((await call('post:/sales-orders', valid())).code, 201);
  assert.equal((await call('post:/sales-orders', valid())).code, 201);
  assert.equal(saved.size, 1);
  await call('get:/sales-orders'); assert.equal(filter.salesPersonId.$in[0], employee.id);
  assert.equal((await call('patch:/sales-orders/:id/salesperson', { employeeId: 'another' })).code, 403);
  const selected = { ...valid(), requestId: 'selected-product-123456', items: [{ ...valid().items[0], productId: String(productId), productName: 'Injected name' }] };
  const result = await call('post:/sales-orders', selected);
  assert.equal(result.code, 201);
  assert.equal(result.body.row.orderItems[0].productName, 'Catalog Monitor');
  assert.equal(String(result.body.row.orderItems[0].productId), String(productId));
  assert.equal((await call('post:/sales-orders', { ...selected, items: [{ ...selected.items[0], productId: String(new ObjectId()) }] })).code, 400);
});

test('order picker searches the catalog collection and treats search text literally', async () => {
  let handler, collectionName, filter;
  const productId = new ObjectId();
  const source = readFileSync(new URL('../src/routes/erp.js', import.meta.url), 'utf8');
  const start = source.indexOf("router.get('/products-list'");
  const code = source.slice(start, source.indexOf('\n});', start) + 4);
  const coll = { find(query) { filter = query; return { sort() { return this; }, limit() { return this; }, async toArray() { return [{ _id: productId, productName: 'Monitor', unitPrice: 1000, gstRate: 18 }]; } }; } };
  vm.runInNewContext(code, { router: { get: (_path, fn) => { handler = fn; } }, getDb: async () => ({ collection: (name) => { collectionName = name; return coll; } }), COL: { products: 'products', catalogProducts: 'catalog_products' } });
  const res = { json(body) { this.body = body; }, status() { return this; } };
  await handler({ query: { source: 'catalog', q: 'a.*' } }, res);
  assert.equal(collectionName, 'catalog_products');
  assert.equal(filter.$or[0].productName.$regex, 'a\\.\\*');
  assert.equal(res.body.rows[0].unitPrice, 1000); assert.equal(res.body.rows[0].gstRate, 18);
});
test('target aggregation scopes employee, dates and cancellation; amount sums order totals', () => {
  const start = new Date('2026-11-16'), end = new Date('2026-11-17');
  const pipeline = targetActualPipeline('amount', start, end, employee.id);
  const conditions = pipeline[0].$match.$expr.$and;
  assert.equal(conditions[0].$gte[1], start); assert.equal(conditions[1].$lt[1], end);
  assert.deepEqual(conditions[2].$not[0].$in[1], ['cancelled', 'canceled']);
  assert.equal(conditions[3].$eq[1], employee.id);
  assert.deepEqual(pipeline[1].$group.total, { $sum: { $ifNull: ['$totalPrice', '$subtotal'] } });
  const clients = targetActualPipeline('clients', start, end, employee.id);
  assert.deepEqual(clients.at(-1), { $count: 'n' });
});
