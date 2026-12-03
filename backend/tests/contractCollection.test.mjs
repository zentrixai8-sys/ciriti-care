import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ObjectId } from 'mongodb';

/* ── Load the contract-collection router into a vm with a fake Mongo store ── */
function loadRoutes() {
  const source = readFileSync(new URL('../src/routes/contractCollection.js', import.meta.url), 'utf8');
  const code = source
    .slice(source.indexOf('const router = Router();'))
    .replace(/^export default router;$/m, '');

  const routes = {};
  const store = new Map();
  const router = Object.fromEntries(
    ['get', 'post', 'patch', 'delete'].map((method) => [
      method, (path, handler) => { routes[`${method}:${path}`] = handler; },
    ]),
  );

  const applyUpdate = (doc, update) => {
    const next = { ...doc, ...(update.$set || {}) };
    for (const [key, value] of Object.entries(update.$push || {})) {
      next[key] = [...(Array.isArray(doc[key]) ? doc[key] : []), value];
    }
    return next;
  };

  const collection = {
    async countDocuments() { return store.size; },
    async insertOne(doc) { const _id = new ObjectId(); store.set(String(_id), { ...doc, _id }); return { insertedId: _id }; },
    async findOne(query) { return store.get(String(query._id)) || null; },
    async findOneAndUpdate(query, update) {
      const current = store.get(String(query._id));
      if (!current) return null;
      if (query.stage !== undefined && current.stage !== query.stage) return null;
      const next = applyUpdate(current, update);
      store.set(String(query._id), next);
      return next;
    },
    async deleteOne(query) { return { deletedCount: store.delete(String(query._id)) ? 1 : 0 }; },
    find() { return { sort() { return this; }, skip() { return this; }, limit() { return this; }, async toArray() { return [...store.values()]; } }; },
    aggregate() { return { async toArray() { return []; } }; },
  };

  vm.runInNewContext(code, {
    Router: () => router,
    ObjectId,
    getDb: async () => ({ collection: () => collection }),
    console,
    Date,
    Number,
    Math,
    String,
    Array,
    Boolean,
    Object,
    URLSearchParams,
    process,
  });

  const call = async (route, { body = {}, params = {}, query = {} } = {}) => {
    const res = { code: 200, status(code) { this.code = code; return this; }, json(payload) { this.body = payload; return this; } };
    await routes[route]({ accountName: 'Collection Exec', body, params, query }, res);
    return res;
  };

  return { call, store };
}

const planBody = () => ({
  customerName: 'City Hospital',
  contactPerson: 'Accounts Head',
  outstandingAmount: 50000,
  plannedVisitDate: '2026-12-10',
  plannedVisitTime: '11:00',
});

const visitBody = (over = {}) => ({
  stage: 'visited',
  visitDate: '2026-12-10',
  metPerson: 'Mr. Rao',
  amountCollected: 20000,
  paymentMode: 'Cheque',
  paymentRef: 'CHQ-112233',
  ...over,
});

test('planning a visit requires a customer and a planned date', async () => {
  const { call } = loadRoutes();
  assert.equal((await call('post:/calls', { body: { ...planBody(), customerName: '' } })).code, 400);
  assert.equal((await call('post:/calls', { body: { ...planBody(), plannedVisitDate: 'soon' } })).code, 400);

  const created = await call('post:/calls', { body: planBody() });
  assert.equal(created.code, 201);
  assert.equal(created.body.row.stage, 'planned');
  assert.equal(created.body.row.cycle, 1);
  assert.equal(created.body.row.totalCollected, 0);
  assert.match(created.body.row.callNo, /^CC-\d{4}-0001$/);
});

test('a visit records who was met and accumulates the amount collected', async () => {
  const { call } = loadRoutes();
  const id = (await call('post:/calls', { body: planBody() })).body.row._id;
  const params = { id: String(id) };

  assert.equal((await call('patch:/calls/:id/stage', { params, body: visitBody({ metPerson: '' }) })).code, 400);
  assert.equal((await call('patch:/calls/:id/stage', { params, body: visitBody({ paymentMode: 'None' }) })).code, 400);

  const visited = await call('patch:/calls/:id/stage', { params, body: visitBody() });
  assert.equal(visited.code, 200);
  assert.equal(visited.body.row.stage, 'visited');
  assert.equal(visited.body.row.totalCollected, 20000);
  assert.equal(visited.body.row.visit.metPerson, 'Mr. Rao');
  assert.equal(visited.body.row.visit.paymentRef, 'CHQ-112233');
});

test('stages cannot be skipped or repeated out of order', async () => {
  const { call } = loadRoutes();
  const id = (await call('post:/calls', { body: planBody() })).body.row._id;
  const params = { id: String(id) };

  // Jumping straight from planned to closed is refused.
  assert.equal((await call('patch:/calls/:id/stage', { params, body: { stage: 'closed', outcome: 'Close' } })).code, 409);
  await call('patch:/calls/:id/stage', { params, body: visitBody() });
  // Logging the visit twice is refused.
  assert.equal((await call('patch:/calls/:id/stage', { params, body: visitBody() })).code, 409);
});

test('reschedule loops back to stage 1 as a new cycle and keeps the visit history', async () => {
  const { call } = loadRoutes();
  const id = (await call('post:/calls', { body: planBody() })).body.row._id;
  const params = { id: String(id) };
  await call('patch:/calls/:id/stage', { params, body: visitBody() });

  // A reschedule without a new date or a reason is refused.
  assert.equal((await call('patch:/calls/:id/stage', { params, body: { stage: 'closed', outcome: 'Reschedule', rescheduleReason: 'Busy' } })).code, 400);
  assert.equal((await call('patch:/calls/:id/stage', { params, body: { stage: 'closed', outcome: 'Reschedule', newVisitDate: '2026-12-20' } })).code, 400);

  const res = await call('patch:/calls/:id/stage', {
    params,
    body: {
      stage: 'closed', outcome: 'Reschedule',
      newVisitDate: '2026-12-20', newVisitTime: '15:30',
      rescheduleReason: 'Accounts head unavailable',
      commitmentDate: '2026-12-22',
    },
  });

  assert.equal(res.code, 200);
  const row = res.body.row;
  assert.equal(row.stage, 'planned', 'goes back to stage 1');
  assert.equal(row.cycle, 2);
  assert.equal(row.plannedVisitDate, '2026-12-20');
  assert.equal(row.plannedVisitTime, '15:30');
  assert.equal(Object.keys(row.visit).length, 0, 'the new cycle starts with an empty visit');
  assert.equal(row.totalCollected, 20000, 'money already collected carries across cycles');
  assert.equal(row.cycles.length, 1);
  assert.equal(row.cycles[0].cycle, 1);
  assert.equal(row.cycles[0].outcome, 'Reschedule');
  assert.equal(row.cycles[0].visit.amountCollected, 20000);
  assert.equal(row.cycles[0].commitmentDate, '2026-12-22');
  assert.equal(row.closedAt, undefined, 'a rescheduled call is not closed');
});

test('closing records the collected total, the balance left and the final cycle', async () => {
  const { call } = loadRoutes();
  const id = (await call('post:/calls', { body: planBody() })).body.row._id;
  const params = { id: String(id) };
  await call('patch:/calls/:id/stage', { params, body: visitBody() });

  assert.equal((await call('patch:/calls/:id/stage', { params, body: { stage: 'closed' } })).code, 400, 'an outcome is required');

  const res = await call('patch:/calls/:id/stage', {
    params,
    body: { stage: 'closed', outcome: 'Close', finalCollected: 50000, closureDate: '2026-12-11', closingRemarks: 'Full payment received' },
  });

  assert.equal(res.code, 200);
  const row = res.body.row;
  assert.equal(row.stage, 'closed');
  assert.equal(row.totalCollected, 50000);
  assert.equal(row.outcome.outcome, 'Close');
  assert.equal(row.outcome.balanceRemaining, 0);
  assert.equal(row.outcome.closureDate, '2026-12-11');
  assert.ok(row.closedAt, 'a closed call records when it closed');
  assert.equal(row.cycles.at(-1).outcome, 'Close');
});

test('a partial close leaves the unrecovered balance on the record', async () => {
  const { call } = loadRoutes();
  const id = (await call('post:/calls', { body: planBody() })).body.row._id;
  const params = { id: String(id) };
  await call('patch:/calls/:id/stage', { params, body: visitBody({ amountCollected: 0, paymentMode: 'None', paymentRef: '' }) });

  const res = await call('patch:/calls/:id/stage', {
    params, body: { stage: 'closed', outcome: 'Close', finalCollected: 30000 },
  });
  assert.equal(res.body.row.outcome.balanceRemaining, 20000);
});
