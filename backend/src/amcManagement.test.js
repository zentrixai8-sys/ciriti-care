import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ObjectId } from 'mongodb';
import { canAccess } from './access.js';
import { amcDay, amcStatus, amcToday, saveAmcAction, validateAmcAction } from './amcManagement.js';
import { amcListPipeline } from './routes/amcManagement.js';

const now = new Date('2026-11-18T10:00:00Z');
const actor = { id: new ObjectId().toString(), name: 'Sales user' };
const activity = { requestId: 'test-request-00001', revision: 0, outcome: 'callback', notes: 'Client requested a call in two days.', followUpOn: '2026-11-20', contactNumber: '+91 99999 00000' };
const renewal = { requestId: 'test-renewal-00001', revision: 0, startDate: '2026-11-18', years: 2, notes: 'Renewal confirmed.' };
const source = () => ({ _id: new ObjectId(), contractType: 'AMC', startDate: new Date('2025-01-01'), endDate: new Date('2025-12-31'), updatedAt: new Date('2025-01-01') });

test('AMC expiry boundaries include the last day and use India calendar dates', () => {
  assert.equal(amcToday(new Date('2026-11-17T20:00:00Z')), '2026-11-18');
  assert.equal(amcStatus('2026-11-17', '2026-11-18'), 'expired');
  assert.equal(amcStatus('2026-11-18', '2026-11-18'), 'near_expiry');
  assert.equal(amcStatus('2026-12-18', '2026-11-18'), 'near_expiry');
  assert.equal(amcStatus('2026-12-19', '2026-11-18'), 'active');
  assert.equal(amcStatus(null), 'missing_dates');
  assert.equal(amcDay('not-a-date'), '');
});

test('call follow-ups require valid results, discussion notes and a non-past callback date', () => {
  assert.equal(validateAmcAction(activity, 'activity', now).followUpOn, '2026-11-20');
  for (const input of [
    { ...activity, notes: '  ' }, { ...activity, followUpOn: '' },
    { ...activity, followUpOn: '2026-11-17' }, { ...activity, followUpOn: '2026-02-30' },
    { ...activity, outcome: 'invented' }, { ...activity, contactNumber: 'not a phone' },
    { ...activity, outcome: 'not_interested' }, { ...activity, revision: -1 },
    { ...activity, requestId: '' }, { ...activity, notes: 'x'.repeat(4001) },
  ]) assert.throws(() => validateAmcAction(input, 'activity', now));
  assert.equal(validateAmcAction({ ...activity, followUpOn: '2026-11-18' }, 'activity', now).followUpOn, '2026-11-18');
});

test('renewal validates duration, leap days and supported dates', () => {
  assert.equal(validateAmcAction(renewal, 'renew', now).endDate, '2028-11-17');
  assert.equal(validateAmcAction({ ...renewal, startDate: '2028-02-29', years: 1 }, 'renew', now).endDate, '2029-02-27');
  for (const body of [{ ...renewal, years: 0 }, { ...renewal, years: 6 }, { ...renewal, years: 1.5 }, { ...renewal, startDate: '2026-02-30' }, { ...renewal, startDate: '0090-01-01' }, { ...renewal, startDate: '9999-01-01' }]) assert.throws(() => validateAmcAction(body, 'renew', now));
});

test('call result, callback date and audit log are written atomically to the equipment record', async () => {
  const record = source(); let written;
  const collection = { async updateOne(filter, update) { written = { filter, update }; return { matchedCount: 1 }; } };
  await saveAmcAction(collection, record, activity, 'activity', actor, now);
  assert.equal(written.filter._id, record._id);
  assert.equal(written.filter.updatedAt, record.updatedAt);
  assert.equal(written.filter.endDate, record.endDate);
  assert.deepEqual(written.filter.amcRevision, { $exists: false });
  assert.equal(written.update.$set.amcFollowUpOn, '2026-11-20');
  assert.equal(written.update.$set.amcStage, 'callback');
  assert.equal(written.update.$push.amcEvents.actorId, actor.id);
  assert.equal(written.update.$push.amcEvents.notes, activity.notes);
  assert.equal(written.update.$set.amcRevision, 1);
  assert.equal(written.update.$set.startDate, undefined);
});

test('renewal updates canonical dates, preserves old dates in history and closes the callback', async () => {
  let update;
  await saveAmcAction({ async updateOne(_filter, changes) { update = changes; return { matchedCount: 1 }; } }, source(), renewal, 'renew', actor, now);
  assert.equal(amcDay(update.$set.startDate), '2026-11-18');
  assert.equal(amcDay(update.$set.endDate), '2028-11-17');
  assert.equal(update.$set.amcFollowUpOn, '');
  assert.equal(update.$set.amcStage, 'renewed');
  assert.equal(update.$push.amcEvents.previousEndDate, '2025-12-31');
  assert.equal(update.$set.amcInitialContract.endDate, '2025-12-31');
  assert.equal(update.$set.contractType, undefined);
  await assert.rejects(saveAmcAction({}, source(), { ...renewal, startDate: '2025-12-31' }, 'renew', actor, now), /after the current contract/);
});

test('stale saves and concurrent equipment edits cannot silently overwrite a renewal', async () => {
  await assert.rejects(saveAmcAction({}, { ...source(), amcRevision: 2 }, renewal, 'renew', actor, now), { status: 409 });
  const collection = { async updateOne() { return { matchedCount: 0 }; }, async findOne() { return null; } };
  await assert.rejects(saveAmcAction(collection, source(), renewal, 'renew', actor, now), { status: 409 });
});

test('legacy equipment with explicit null timestamps or revision can still be renewed safely', async () => {
  let filter, changes;
  await saveAmcAction({ async updateOne(f, update) { filter = f; changes = update; return { matchedCount: 1 }; } }, { ...source(), updatedAt: null, amcRevision: null }, renewal, 'renew', actor, now);
  assert.equal(filter.updatedAt, null);
  assert.equal(filter.amcRevision, null);
  assert.equal(changes.$set.amcRevision, 1);
});

test('retries do not duplicate audit events or renew the same contract twice', async () => {
  const result = await saveAmcAction({}, { ...source(), amcRevision: 1, amcEvents: [{ requestId: renewal.requestId }] }, renewal, 'renew', actor, now);
  assert.equal(result.duplicate, true);
  const concurrentRetry = await saveAmcAction({ async updateOne() { return { matchedCount: 0 }; }, async findOne() { return { _id: new ObjectId() }; } }, source(), renewal, 'renew', actor, now);
  assert.equal(concurrentRetry.duplicate, true);
});

test('AMC listings default to expired, escape searches and bound pagination without nested facets', () => {
  const pipeline = amcListPipeline({ q: 'A.*', page: '2' }, '2026-11-18');
  const facets = pipeline.at(-1).$facet;
  assert.equal(pipeline[0].$match.contractType.$regex, '^AMC$');
  assert.equal(pipeline.find(stage => stage.$match?.$or).$match.$or[0].hospitalName.$regex, 'A\\.\\*');
  assert.equal(facets.rows[0].$match.endDate.$lt.toISOString(), '2026-11-18T00:00:00.000Z');
  assert.equal(facets.rows.find(stage => '$skip' in stage).$skip, 25);
  assert.equal(facets.rows.find(stage => '$limit' in stage).$limit, 25);
  for (const stages of Object.values(facets)) assert.equal(stages.some(stage => stage.$facet), false);
  const near = amcListPipeline({ tab: 'near_expiry' }, '2026-11-18').at(-1).$facet.rows[0].$match.endDate;
  assert.equal(near.$lt.toISOString(), '2026-12-19T00:00:00.000Z');
  const due = amcListPipeline({ tab: 'all', due: 'true' }, '2026-11-18').at(-1).$facet.rows[0].$match;
  assert.deepEqual(due, { amcFollowUpOn: { $ne: '', $lte: '2026-11-18' } });
});

test('AMC management follows page permissions and is unavailable to clients or unrelated departments', () => {
  for (const role of ['admin', 'superadmin', 'employee', 'user', 'sales']) {
    for (const method of ['GET', 'PATCH']) assert.equal(canAccess(role, '/amc-management', method), true);
  }
  assert.equal(canAccess('employee', '/amc-management', 'PATCH', ['amc']), true);
  assert.equal(canAccess('employee', '/amc-management', 'PATCH', ['equipment']), false);
  for (const role of ['client', 'hr', 'inventory', 'accounts']) assert.equal(canAccess(role, '/amc-management', 'PATCH'), false);
});

test('AMC API returns dates and counts, rejects malformed writes and paginates history', async () => {
  const handlers = {};
  const router = Object.fromEntries(['get', 'post', 'patch'].map(method => [method, (path, handler) => { handlers[method + path] = handler; }]));
  let writes = 0; let lastPipeline;
  const coll = {
    aggregate(pipeline) { lastPipeline = pipeline; return { async toArray() {
      return pipeline.at(-1).$facet ? [{ rows: [{ ...source(), endDate: new Date('2020-01-01') }], total: [{ n: 1 }], summary: [{ all: 1, expired: 1, near_expiry: 0, due: 0 }] }] : [{ events: [], total: 0, initialContract: { startDate: new Date('2025-01-01'), endDate: new Date('2025-12-31') } }];
    } }; },
    async findOne() { return null; }, async updateOne() { writes++; return { matchedCount: 1 }; },
  };
  const code = readFileSync(new URL('./routes/amcManagement.js', import.meta.url), 'utf8').replace(/^import .*;\r?$/gm, '').replaceAll('export function', 'function').replace('export default router;', '');
  vm.runInNewContext(code, { Router: () => router, ObjectId, process: { env: {} }, Date, Number, String, Math, amcDay, amcStatus, amcToday, saveAmcAction, validateAmcAction, getDb: async () => ({ collection: () => coll }) });
  const call = async (route, body = {}, query = {}, id = new ObjectId().toString()) => {
    const res = { code: 200, status(value) { this.code = value; return this; }, json(value) { this.body = value; } };
    await handlers[route]({ params: { id }, body, query, accountUserId: actor.id, accountRole: 'admin' }, res); return res;
  };
  const list = await call('get/');
  assert.equal(list.body.rows[0].endDate, '2020-01-01'); assert.equal(list.body.rows[0].status, 'expired'); assert.equal(list.body.total, 1);
  const history = await call('get/:id/history', {}, { page: '2' });
  assert.equal(history.body.initialContract.startDate, '2025-01-01');
  assert.equal(lastPipeline.at(-1).$project.events.$slice[1], 20);
  assert.equal((await call('patch/:id/renew', renewal, {}, 'invalid')).code, 400);
  assert.equal((await call('patch/:id/renew', { ...renewal, years: 8 })).code, 400);
  assert.equal((await call('patch/:id/renew', renewal)).code, 404);
  assert.equal(writes, 0);
});
