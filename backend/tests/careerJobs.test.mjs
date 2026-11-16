import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ObjectId } from 'mongodb';
function fixture() {
  const routes = {}, writes = [], filters = [];
  const router = Object.fromEntries(['get', 'post', 'patch'].map((method) => [method, (path, handler) => { routes[method + path] = handler; }]));
  const coll = {
    find(filter) { filters.push(filter); return { sort() { return this; }, limit(n) { assert.equal(n, 100); return this; }, async toArray() { return []; } }; },
    async insertOne(row) { writes.push(row); },
    async updateOne(filter, update) { filters.push(filter); writes.push(update.$set); return { matchedCount: 1 }; },
  };
  const code = readFileSync(new URL('../src/routes/careerJobs.js', import.meta.url), 'utf8').replace(/^\uFEFF/, '').replace(/^import .*;\r?$/gm, '').replace('export async function', 'async function').replace('export default router;', '') + '\nglobalThis.publicJobs = publicCareerJobs;';
  const context = { Router: () => router, ObjectId, getDb: async () => ({ collection(name) { assert.equal(name, 'pushjobs'); return coll; } }) };
  vm.runInNewContext(code, context);
  return { writes, filters, async call(route, body = {}) { const res = { code: 200, status(n) { this.code = n; return this; }, json(data) { this.body = data; return this; } }; await (route === 'public' ? context.publicJobs : routes[route])({ body, params: { id: new ObjectId().toString() } }, res); return res; } };
}
const job = { title: 'Engineer', department: 'Technical', category: 'biomedical', location: 'Raipur', experience: '2 years', type: 'Full Time', description: 'Service equipment', status: 'published', responsibilities: ['Service'], qualifications: ['Diploma'] };
test('public careers only reads published career documents', async () => { const f = fixture(); await f.call('public'); assert.equal(f.filters[0].recordType, 'career'); assert.equal(f.filters[0].status, 'published'); });
test('career records cannot inherit notification expiry or retry fields', async () => { const f = fixture(); assert.equal((await f.call('post/', { ...job, expiresAt: new Date(), nextAttemptAt: new Date() })).code, 200); assert.equal(f.writes[0].expiresAt, undefined); assert.equal(f.writes[0].nextAttemptAt, undefined); assert.equal(f.writes[0].recordType, 'career'); });
test('career edits cannot change notification records and invalid jobs do not write', async () => { const f = fixture(); assert.equal((await f.call('patch/:id', job)).code, 200); assert.equal(f.filters[0].recordType, 'career'); assert.equal((await f.call('post/', { ...job, title: '' })).code, 400); assert.equal(f.writes.length, 1); });
