import { recoverLeaveStatusPush } from './leaveStatusPush.js';
import webpush from 'web-push';
import { createHash } from 'node:crypto';
import { getDb } from './db.js';

const configured = () => process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT;
const digest = (value) => createHash('sha256').update(value).digest('hex');
export async function recordPushReceipt(req, res) {
  const { id, token, stage } = req.body || {};
  if (!process.env.VAPID_PRIVATE_KEY || typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id) || typeof token !== 'string' || token !== digest(id + ':' + process.env.VAPID_PRIVATE_KEY) || !['received', 'shown', 'failed'].includes(stage)) return res.status(400).json({ ok: false });
  try { const db = await getDb(); const field = stage === 'shown' ? 'shownAt' : stage === 'received' ? 'receivedAt' : 'displayFailedAt'; await db.collection('pushjobs').updateOne({ _id: id }, { $set: { [field]: new Date() } }); res.json({ ok: true }); }
  catch { res.status(503).json({ ok: false }); }
}
const PUSH_HOSTS = ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com', 'notify.windows.com'];
function validSubscription(subscription) {
  let endpoint;
  try { endpoint = new URL(subscription?.endpoint); } catch { return null; }
  if (endpoint.protocol !== 'https:' || endpoint.port || endpoint.username || endpoint.password || !PUSH_HOSTS.some((host) => endpoint.hostname === host || endpoint.hostname.endsWith(`.${host}`)) || !/^[A-Za-z0-9_-]{80,100}$/.test(subscription?.keys?.p256dh || '') || !/^[A-Za-z0-9_-]{20,30}$/.test(subscription?.keys?.auth || '')) return null;
  return endpoint;
}

// Called by push-sw.js (pushsubscriptionchange) while the app is closed. The old endpoint
// is an unguessable capability URL already bound to a user, so it authorises the swap.
export async function resubscribePush(req, res) {
  const { oldEndpoint, subscription } = req.body || {};
  const endpoint = validSubscription(subscription);
  if (typeof oldEndpoint !== 'string' || !endpoint) return res.status(400).json({ ok: false });
  try {
    const db = await getDb();
    const existing = await db.collection('pushsubscriptions').findOne({ 'subscription.endpoint': oldEndpoint });
    if (!existing) return res.status(404).json({ ok: false });
    await db.collection('pushsubscriptions').deleteMany({ 'subscription.endpoint': endpoint.href, _id: { $ne: existing._id } });
    await db.collection('pushsubscriptions').updateOne({ _id: existing._id }, { $set: { subscription: { endpoint: endpoint.href, keys: subscription.keys }, updatedAt: new Date() } });
    res.json({ ok: true });
  } catch { res.status(503).json({ ok: false }); }
}
let running = false;
let rerun = false;
let runningSince = 0;
let worker;

export async function queuePushEvent(eventId, target, payload, delayMs = 0) {
  const db = await getDb();
  await db.collection('pushevents').updateOne({ _id: eventId }, { $setOnInsert: { target, payload, status: 'pending', nextAttemptAt: new Date(Date.now() + delayMs), scheduled: delayMs > 0, expiresAt: new Date(Date.now() + 3 * 86400000) } }, { upsert: true });
  void drainPushQueue().catch(() => console.error('[push] Saved notification will retry.'));
}

export function sendVisitPush(userId, count, eventId) {
  if (!userId) return Promise.resolve();
  return queuePushEvent(`visit-${eventId}`, { userIds: [String(userId)] }, { title: 'New Visit Plan assigned', body: `${count} company visit${count === 1 ? '' : 's'} added to your plan.`, tag: `visit-${eventId}`, page: 'followup' });
}

export function sendEnquiryPush(enquiry) {
  const id = 'enquiry-' + String(enquiry._id);
  return queuePushEvent(id, { admins: true, enquiryOnly: true }, {
    title: 'New website enquiry',
    body: [enquiry.name || 'Website visitor', enquiry.product || enquiry.organization].filter(Boolean).join(' - ').slice(0, 400),
    tag: id, page: 'enquiry',
  });
}

// Clear the source flag only after its durable queue event exists (or alerts are disabled).
export async function recoverEnquiryPush(db, record, enqueue = sendEnquiryPush, now = new Date()) {
  const settings = await db.collection(process.env.MONGODB_APP_SETTINGS_COLLECTION || 'appsettings').findOne({ key: 'notifications' }, { projection: { notifications: 1 } });
  if (settings?.notifications?.enquiry !== false && new Date(record.createdAt).getTime() + 3 * 86400000 > now.getTime()) await enqueue(record);
  await db.collection(process.env.MONGODB_ENQUIRY_COLLECTION || 'WebEnquiry').updateOne({ _id: record._id }, { $unset: { pushPending: '' } });
}

export function sendLeavePush(leave) {
  return queuePushEvent(`leave-${leave._id}`, { admins: true }, { title: 'New leave application', body: `${leave.employeeName || 'An employee'} applied for ${leave.type || 'leave'} (${new Date(leave.fromDate).toLocaleDateString('en-IN')}${leave.halfDay ? ', half day' : ''}).`, tag: `leave-${leave._id}`, page: 'hr', tab: 'leaves' });
}

export function sendTaskPush(task) {
  return queuePushEvent(`task-${task._id}`, { userIds: [String(task.assignedToId)] }, {
    title: 'New One-Time Task assigned',
    body: `Meet ${task.doctorName}${task.hospital ? ' · ' + task.hospital : ''}${task.purpose ? ' · ' + task.purpose : ''}`.slice(0, 400),
    tag: `task-${task._id}`, page: 'tasks',
  });
}

async function adminIds(db, enquiryOnly = false) {
  const roles = { role: { $in: enquiryOnly ? ['admin', 'superadmin'] : ['admin', 'hr', 'superadmin'] } };
  const groups = await Promise.all([
    db.collection(process.env.MONGODB_ADMINS_COLLECTION || 'admins').find({ $or: [roles, { role: { $exists: false } }] }, { projection: { _id: 1 } }).toArray(),
    db.collection(process.env.MONGODB_USERS_COLLECTION || 'users').find(roles, { projection: { _id: 1 } }).toArray(),
    db.collection(process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees').find(roles, { projection: { _id: 1 } }).toArray(),
  ]);
  return [...new Set(groups.flat().map((row) => String(row._id)))];
}

export async function drainPushQueue() {
  if (!configured()) { console.error('[push] VAPID keys are missing on this server - no notifications can be sent.'); return; }
  // A hung DB call must never wedge the queue forever: release a stuck lock after 2 minutes.
  if (running && Date.now() - runningSince > 120000) running = false;
  // An alert queued while a run is in progress is picked up right after it, not a minute later.
  if (running) { rerun = true; return; }
  running = true; runningSince = Date.now();
  try {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
    const db = await getDb();
    // Source flags are inserted with the business record: a crash between saving
    // a leave/plan and queueing its alert is recovered after server restart.
    const leavesCollection = process.env.MONGODB_LEAVES_COLLECTION || 'leaves';
    const visitsCollection = process.env.MONGODB_VISITS_COLLECTION || 'visits';
    const tasksCollection = process.env.MONGODB_TASKS_COLLECTION || 'onetimetasks';
    const enquiriesCollection = process.env.MONGODB_ENQUIRY_COLLECTION || 'WebEnquiry';
    for (const collection of [leavesCollection, visitsCollection, tasksCollection, enquiriesCollection]) {
      const pending = await db.collection(collection).find({ pushPending: true }).limit(20).toArray();
      for (const record of pending) {
        if (collection === enquiriesCollection) { await recoverEnquiryPush(db, record); continue; }
        if (new Date(record.createdAt).getTime() + 3 * 86400000 > Date.now()) {
          if (collection === tasksCollection) {
            await sendTaskPush(record);
          } else if (collection === leavesCollection) {
            const employee = await db.collection(process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees').findOne({ _id: record.employeeId }, { projection: { username: 1, name: 1, fullName: 1 } });
            await sendLeavePush({ ...record, employeeName: employee?.username || employee?.fullName || employee?.name });
          } else { await sendVisitPush(String(record.employeeId), record.pushCount || 1, String(record._id)); }
        }
        await db.collection(collection).updateOne({ _id: record._id }, { $unset: { pushPending: '', pushCount: '' } });
      }
    }
    const decisions = await db.collection(leavesCollection).find({ 'statusPush.eventId': { $exists: true } }).limit(20).toArray();
    for (const leave of decisions) await recoverLeaveStatusPush(db, leavesCollection, leave, queuePushEvent);
    const events = await db.collection('pushevents').find({ status: 'pending', nextAttemptAt: { $lte: new Date() }, expiresAt: { $gt: new Date() } }).limit(20).toArray();
    for (const event of events) {
      const ids = event.target.admins ? await adminIds(db, event.target.enquiryOnly === true) : event.target.userIds;
      const subscriptions = await db.collection('pushsubscriptions').find({ userId: { $in: ids } }, { projection: { _id: 1, userId: 1 } }).toArray();
      if (!subscriptions.length) { await db.collection('pushevents').updateOne({ _id: event._id }, { $set: { nextAttemptAt: new Date(Date.now() + 300000) } }); continue; }
      await db.collection('pushjobs').bulkWrite(subscriptions.map((subscription) => ({ updateOne: { filter: { _id: digest(`${event._id}:${subscription._id}`) }, update: { $setOnInsert: { subscriptionId: subscription._id, userId: subscription.userId, payload: event.payload, status: 'pending', attempts: 0, nextAttemptAt: new Date(), expiresAt: event.expiresAt } }, upsert: true } })));
      await db.collection('pushevents').updateOne({ _id: event._id }, { $set: { status: 'queued' } });
    }
    // Claim a batch, then deliver it concurrently: one slow push endpoint must not delay the rest.
    for (let round = 0; round < 10; round++) {
      const jobs = [];
      for (let i = 0; i < 25; i++) {
        const now = new Date();
        const job = await db.collection('pushjobs').findOneAndUpdate({ expiresAt: { $gt: now }, $or: [{ status: 'pending', nextAttemptAt: { $lte: now } }, { status: 'sending', lockedUntil: { $lte: now } }] }, { $set: { status: 'sending', lockedUntil: new Date(Date.now() + 30000) }, $inc: { attempts: 1 } }, { returnDocument: 'after', includeResultMetadata: false });
        if (!job) break;
        jobs.push(job);
      }
      if (!jobs.length) break;
      await Promise.allSettled(jobs.map((job) => deliverJob(db, job)));
    }
  } finally { running = false; runningSince = 0; if (rerun) { rerun = false; void drainPushQueue().catch(() => {}); } }
}

async function deliverJob(db, job) {
      // Read the current binding, so logout or switching accounts cancels old jobs.
      const subscription = await db.collection('pushsubscriptions').findOne({ _id: job.subscriptionId, userId: job.userId });
      if (!subscription) { await db.collection('pushjobs').updateOne({ _id: job._id }, { $set: { status: 'cancelled' } }); return; }
      try {
        await webpush.sendNotification(subscription.subscription, JSON.stringify({ ...job.payload, ...(subscription.receiptUrl ? { receipt: { url: subscription.receiptUrl, id: job._id, token: digest(job._id + ':' + process.env.VAPID_PRIVATE_KEY) } } : {}) }), { TTL: Math.max(1, Math.floor((job.expiresAt.getTime() - Date.now()) / 1000)), urgency: 'high', timeout: 10000 });
        await db.collection('pushjobs').updateOne({ _id: job._id }, { $set: { status: 'sent', sentAt: new Date() } });
      } catch (error) {
        if (error.statusCode === 404 || error.statusCode === 410) {
          await db.collection('pushsubscriptions').deleteOne({ _id: subscription._id });
          await db.collection('pushjobs').updateOne({ _id: job._id }, { $set: { status: 'expired' } });
        } else {
          const retryable = !error.statusCode || error.statusCode === 429 || error.statusCode >= 500;
          const retryAfter = Number(error.headers?.['retry-after']);
          const delay = Math.max(Math.min(3600000, 60000 * 2 ** Math.min(job.attempts - 1, 6)), Number.isFinite(retryAfter) ? retryAfter * 1000 : 0);
          await db.collection('pushjobs').updateOne({ _id: job._id }, { $set: { status: retryable ? 'pending' : 'failed', lastStatus: error.statusCode || error.code || 'network', nextAttemptAt: new Date(Date.now() + delay) } });
          console.error('[push] Delivery failed:', error.statusCode || error.code || 'network');
        }
      }
}

export function startPushWorker() {
  if (worker) return;
  const run = () => { void drainPushQueue().catch((err) => console.error('[push] Queue unavailable; retrying shortly:', err.message)); };
  worker = setInterval(run, 20000); worker.unref(); run();
  void getDb().then(async (db) => {
    for (const name of ['pushevents', 'pushjobs']) {
      await db.collection(name).createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
      await db.collection(name).createIndex({ status: 1, nextAttemptAt: 1 });
    }
    await db.collection('pushsubscriptions').createIndex({ userId: 1 });
    await db.collection('pushsessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await db.collection(process.env.MONGODB_LEAVES_COLLECTION || 'leaves').createIndex({ pushPending: 1 }, { sparse: true });
    await db.collection(process.env.MONGODB_LEAVES_COLLECTION || 'leaves').createIndex({ 'statusPush.eventId': 1 }, { sparse: true });
    await db.collection(process.env.MONGODB_VISITS_COLLECTION || 'visits').createIndex({ pushPending: 1 }, { sparse: true });
    await db.collection(process.env.MONGODB_ENQUIRY_COLLECTION || 'WebEnquiry').createIndex({ pushPending: 1 }, { sparse: true });
    await db.collection(process.env.MONGODB_TASKS_COLLECTION || 'onetimetasks').createIndex({ pushPending: 1 }, { sparse: true });
  }).catch(() => console.error('[push] Could not prepare queue indexes.'));
}
