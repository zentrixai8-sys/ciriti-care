import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ObjectId } from 'mongodb';

function fixture() {
  const routes = {}, writes = [];
  let query, limit, offset;
  const rows = [{ _id: new ObjectId(), hospitalName: 'Hospital' }];
  const coll = {
    aggregate(pipeline) { query = pipeline.find((stage) => stage.$match).$match; const facet = pipeline.find((stage) => stage.$facet).$facet; offset = facet.rows.find((stage) => stage.$skip !== undefined).$skip; limit = facet.rows.find((stage) => stage.$limit).$limit; return { async toArray() { return [{ rows, total: [{ count: 60 }] }]; } }; },
    async countDocuments() { return 60; },
    async insertOne(record) { writes.push(record); return { insertedId: new ObjectId() }; },
    async updateOne(filter, update) { writes.push(update); return { matchedCount: 1 }; },
    async deleteOne() { return { deletedCount: 0 }; },
  };
  const router = Object.fromEntries(['get', 'post', 'patch', 'delete'].map((method) => [method, (path, handler) => { routes[method + path] = handler; }]));
  const code = readFileSync(new URL('../src/routes/customerEquipment.js', import.meta.url), 'utf8').replace(/^import .*;\r?$/gm, '').replace('export default router;', '').replaceAll('export function', 'function');
  vm.runInNewContext(code, { Router: () => router, ObjectId, process: { env: {} }, getDb: async () => ({ collection(name) { assert.equal(name, 'customerequipments'); return coll; } }) });
  return { writes, get query() { return query; }, get limit() { return limit; }, get offset() { return offset; }, async call(route, body = {}, query = {}, id = new ObjectId().toString()) {
    const response = { code: 200, status(code) { this.code = code; return this; }, json(data) { this.body = data; return this; } };
    await routes[route]({ body, query, params: { id } }, response);
    return response;
  } };
}
const valid = { hospitalName: 'Test Hospital', equipmentName: 'Printer', serialNumber: '123', contractType: 'AMC', startDate: '2026-01-01', endDate: '2026-12-31' };
test('equipment list uses bounded server pagination and literal filter matching', async () => {
  const f = fixture(); const result = await f.call('get/', {}, { page: '2', hospitalName: 'A.*' });
  assert.equal(result.code, 200); assert.equal(f.limit, 25); assert.equal(f.offset, 25);
  assert.equal(f.query.hospitalName.$regex, 'A\\.\\*'); assert.equal(result.body.total, 60);
});
test('invalid equipment or reversed/invalid dates do not write', async () => {
  const f = fixture();
  for (const body of [{ ...valid, serialNumber: '' }, { ...valid, endDate: '2025-01-01' }, { ...valid, startDate: '2026-02-30' }, { ...valid, contractType: 'Other' }]) assert.equal((await f.call('post/', body)).code, 400);
  assert.equal(f.writes.length, 0);
});
test('equipment save trims fields, excludes injected fields, and missing deletes return 404', async () => {
  const f = fixture(); assert.equal((await f.call('post/', { ...valid, hospitalName: ' Test Hospital ', role: 'admin' })).code, 201);
  assert.equal(f.writes[0].hospitalName, 'Test Hospital'); assert.equal(f.writes[0].role, undefined);
  assert.equal((await f.call('delete/:id')).code, 404);
  assert.equal((await f.call('patch/:id', valid, {}, 'bad')).code, 400);
});
