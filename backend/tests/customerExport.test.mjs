import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { canAccess } from '../src/access.js';

function fixture(count = 55) {
  const source = readFileSync(new URL('../src/routes/erp.js', import.meta.url), 'utf8');
  const start = source.indexOf('const shapeCustomer =');
  const end = source.indexOf("router.patch('/customers/:id'", start);
  const handlers = {}, reads = [];
  const rows = Array.from({ length: count }, (_, i) => ({ _id: String(i), hospitalName: `Hospital ${i}`, mobile: i ? 9876543210 : '0012345678', pincode: i ? 492001 : '001234', status: 'active', password: 'never export' }));
  const coll = {
    find(filter) { const read = { filter }; reads.push(read); return { sort() { return this; }, skip(value) { read.skip = value; return this; }, limit(value) { read.limit = value; return this; }, async toArray() { return rows.slice(read.skip || 0, (read.skip || 0) + read.limit); } }; },
    countDocuments: async () => count, distinct: async () => ['Raipur'],
  };
  vm.runInNewContext(source.slice(start,end), { router: { get: (path, handler) => { handlers[path] = handler; } }, getDb: async () => ({ collection: () => coll }), COL: { customers: 'customers' }, console });
  return { reads, async get(path, query = {}) { const res = { code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } }; await handlers[path]({ query },res); return res; } };
}

test('customer export includes all matching pages and retains text identifiers without private fields', async () => {
  const f = fixture();
  const list = await f.get('/customers-list', { page: '1', limit: '50' });
  assert.equal(list.body.rows.length,50);
  const exported = await f.get('/customers-list/export');
  assert.equal(exported.code,200); assert.equal(exported.body.rows.length,55);
  assert.equal(exported.body.rows[0].mobile,'0012345678'); assert.equal(exported.body.rows[0].pincode,'001234');
  assert.equal(exported.body.rows[1].mobile,'9876543210');
  assert.equal(exported.body.rows[0].password,undefined);
  assert.equal(f.reads[1].skip,undefined);
});

test('customer export and customer directory apply identical search, city and status filters', async () => {
  const f = fixture(); const query = { q: ' Hospital ', city: ' Raipur ', status: ' inactive ', page: '2' };
  await f.get('/customers-list', query); await f.get('/customers-list/export', query);
  assert.deepEqual(f.reads[0].filter,f.reads[1].filter);
  assert.equal(f.reads[1].filter.city,'Raipur'); assert.equal(f.reads[1].filter.status,'inactive');
  assert.equal(f.reads[1].filter.$or[0].hospitalName.$regex,'Hospital');
});

test('large exports fail explicitly rather than returning truncated data', async () => {
  const f = fixture(10001); const response = await f.get('/customers-list/export');
  assert.equal(response.code,400); assert.equal(response.body.rows,undefined);
  assert.match(response.body.error,/10,000/);
});

test('Excel export inherits the directory permission boundaries', () => {
  for (const role of ['admin','superadmin','employee','user','sales','hr','accounts','inventory']) {
    for (const pages of [[], ['customers'], ['quotation']]) assert.equal(canAccess(role,'/customers-list/export','GET',pages),canAccess(role,'/customers-list','GET',pages));
  }
});
