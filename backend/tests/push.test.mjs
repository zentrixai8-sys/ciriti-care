import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

// Execute the production dispatcher with an isolated database and push provider.
// No live database, credentials, subscriptions, or external delivery are used.
function fixture() {
  const data = new Map();
  const rows = (name) => { if (!data.has(name)) data.set(name, []); return data.get(name); };
  const matches = (row, query) => Object.entries(query).every(([key, value]) => {
    if (key === '$or') return value.some((branch) => matches(row, branch));
    if (value && typeof value === 'object' && !(value instanceof Date)) return Object.entries(value).every(([operator, operand]) => operator === '$exists' ? (row[key] !== undefined) === operand : operator === '$in' ? operand.includes(row[key]) : operator === '$gt' ? row[key] > operand : operator === '$lte' ? row[key] <= operand : false);
    return row[key] === value;
  });
  const update = (row, change) => {
    Object.assign(row, change.$set);
    for (const key of Object.keys(change.$unset || {})) delete row[key];
    for (const [key, count] of Object.entries(change.$inc || {})) row[key] = (row[key] || 0) + count;
    return row;
  };
  const collection = (name) => ({
    find(query) { let found = rows(name).filter((row) => matches(row, query)); return { limit(count) { found = found.slice(0, count); return this; }, async toArray() { return found.map((row) => ({ ...row })); } }; },
    async findOne(query) { return rows(name).find((row) => matches(row, query)); },
    async updateOne(query, change, options) {
      let row = rows(name).find((row) => matches(row, query));
      if (!row && options?.upsert) { row = { ...query, ...change.$setOnInsert }; rows(name).push(row); }
      if (row) update(row, change);
    },
    async findOneAndUpdate(query, change) { const row = rows(name).find((row) => matches(row, query)); return row ? { ...update(row, change) } : null; },
    async bulkWrite(writes) { for (const { updateOne: item } of writes) await collection(name).updateOne(item.filter, item.update, { upsert: item.upsert }); },
    async deleteOne(query) { const index = rows(name).findIndex((row) => matches(row, query)); if (index >= 0) rows(name).splice(index, 1); },
  });
  const env = {};
  const calls = [];
  const failures = new Map();
  const code = readFileSync(new URL('../src/pushQueue.js', import.meta.url), 'utf8').replace(/^import .*;\r?$/gm, '').replace(/^export /gm, '');
  const context = vm.createContext({ createHash, Date, process: { env }, console: { error() {} }, getDb: async () => ({ collection }), webpush: {
    setVapidDetails() {}, async sendNotification(subscription, payload, options) {
      calls.push({ endpoint: subscription.endpoint, payload: JSON.parse(payload), options });
      const error = failures.get(subscription.endpoint); if (error) throw error;
    },
  } });
  vm.runInContext(`${code}\nthis.api = { sendLeavePush, sendVisitPush, queuePushEvent, drainPushQueue, recordPushReceipt };`, context);
  const configure = () => Object.assign(env, { VAPID_PUBLIC_KEY: 'test', VAPID_PRIVATE_KEY: 'test', VAPID_SUBJECT: 'https://example.test' });
  return { rows, env, calls, failures, configure, ...context.api };
}

test('leave alerts reach every admin device, not employee devices; each leave is deduplicated', async () => {
  const f = fixture();
  f.rows('admins').push({ _id: 'admin' });
  f.rows('pushsubscriptions').push({ _id: 'a', userId: 'admin', subscription: { endpoint: 'admin-phone' } }, { _id: 'b', userId: 'admin', subscription: { endpoint: 'admin-tablet' } }, { _id: 'c', userId: 'employee', subscription: { endpoint: 'employee-phone' } });
  const leave = { _id: 'leave-1', employeeName: 'Test employee', type: 'Casual', fromDate: new Date() };
  await f.sendLeavePush(leave); await f.sendLeavePush(leave);
  f.configure(); await f.drainPushQueue();
  assert.deepEqual(f.calls.map((item) => item.endpoint).sort(), ['admin-phone', 'admin-tablet']);
  assert.equal(f.calls[0].payload.tab, 'leaves');
  assert.equal(f.calls[0].options.urgency, 'high');
  await f.drainPushQueue(); assert.equal(f.calls.length, 2);
});

test('temporary failures retry only the failed device and keep the original notification tag', async () => {
  const f = fixture();
  f.rows('pushsubscriptions').push({ _id: 'a', userId: 'employee', subscription: { endpoint: 'phone' } });
  await f.sendVisitPush('employee', 2, 'plan-1');
  f.failures.set('phone', { statusCode: 503 }); f.configure(); await f.drainPushQueue();
  const job = f.rows('pushjobs')[0];
  assert.equal(job.status, 'pending'); assert.equal(job.attempts, 1);
  assert.ok(job.nextAttemptAt > new Date());
  f.failures.clear(); job.nextAttemptAt = new Date(0); await f.drainPushQueue();
  assert.equal(job.status, 'sent'); assert.equal(f.calls.length, 2);
  assert.equal(f.calls[0].payload.tag, f.calls[1].payload.tag);
});

test('expired endpoints are removed; logging out or switching accounts cancels queued delivery', async () => {
  const f = fixture();
  f.rows('pushsubscriptions').push({ _id: 'a', userId: 'employee', subscription: { endpoint: 'expired-phone' } });
  await f.sendVisitPush('employee', 1, 'plan-2'); f.failures.set('expired-phone', { statusCode: 410 }); f.configure();
  await f.drainPushQueue(); assert.equal(f.rows('pushsubscriptions').length, 0);
  assert.equal(f.rows('pushjobs')[0].status, 'expired');
  f.rows('pushjobs').push({ _id: 'cancelled', userId: 'old-user', subscriptionId: 'new-device', status: 'pending', nextAttemptAt: new Date(0), expiresAt: new Date(Date.now() + 86400000) });
  f.rows('pushsubscriptions').push({ _id: 'new-device', userId: 'new-user', subscription: { endpoint: 'new-user-phone' } });
  await f.drainPushQueue(); assert.equal(f.rows('pushjobs').find((row) => row._id === 'cancelled').status, 'cancelled');
  assert.equal(f.calls.length, 1);
});

test('saved leave flags recover after restart and missing subscriptions remain pending', async () => {
  const f = fixture(); f.configure();
  f.rows('leaves').push({ _id: 'recovered', employeeId: 'employee', type: 'Sick', fromDate: new Date(), createdAt: new Date(), pushPending: true });
  f.rows('employees').push({ _id: 'employee', username: 'Employee' });
  await f.drainPushQueue();
  assert.equal(f.rows('leaves')[0].pushPending, undefined);
  assert.equal(f.rows('pushevents')[0]._id, 'leave-recovered');
  assert.equal(f.rows('pushevents')[0].status, 'pending');
  assert.ok(f.rows('pushevents')[0].nextAttemptAt > new Date());
});

test('service worker shows notifications and opens the correct app page while the app is closed', async () => {
  const handlers = {}; let shown; let opened; let pending;
  const self = { location: { origin: 'https://example.test' }, addEventListener(name, handler) { handlers[name] = handler; }, registration: { async showNotification(title, options) { shown = { title, options }; } }, clients: { async matchAll() { return []; }, async openWindow(url) { opened = url; } } };
  vm.runInNewContext(readFileSync(new URL('../../public/push-sw.js', import.meta.url), 'utf8'), { self, URL });
  handlers.push({ data: { json: () => ({ title: 'New leave application', page: 'hr' }) }, waitUntil(value) { pending = value; } }); await pending;
  assert.equal(shown.title, 'New leave application');
  handlers.notificationclick({ notification: { data: shown.options.data, close() {} }, waitUntil(value) { pending = value; } }); await pending;
  assert.equal(opened, 'https://example.test/login?erpPage=hr&hrTab=leaves');
  handlers.notificationclick({ notification: { data: { url: 'https://unsafe.test/' }, close() {} }, waitUntil(value) { pending = value; } }); await pending;
  assert.equal(opened, 'https://example.test/login');
});

test('a persisted background test waits until due and dispatches without any open app client', async () => { const f = fixture(); f.rows('pushsubscriptions').push({ _id: 'closed-device', userId: 'employee', subscription: { endpoint: 'closed-app' } }); await f.queuePushEvent('background-test', { userIds: ['employee'] }, { title: 'Background test', tag: 'background-test' }, 30000); f.configure(); await f.drainPushQueue(); assert.equal(f.calls.length, 0); const event = f.rows('pushevents')[0]; assert.equal(event.scheduled, true); event.nextAttemptAt = new Date(0); await f.drainPushQueue(); assert.equal(f.calls.length, 1); assert.equal(f.calls[0].endpoint, 'closed-app'); });

test('device display receipts require a valid per-job token', async () => { const f=fixture();f.configure();const id='a'.repeat(64); f.rows('pushjobs').push({_id:id,status:'sent'}); const res={status(n){this.code=n;return this;},json(){}}; await f.recordPushReceipt({body:{id,token:'invalid',stage:'shown'}},res);assert.equal(res.code,400);assert.equal(f.rows('pushjobs')[0].shownAt,undefined);const token=createHash('sha256').update(id+':test').digest('hex');await f.recordPushReceipt({body:{id,token,stage:'shown'}},res);assert.ok(f.rows('pushjobs')[0].shownAt instanceof Date);});
