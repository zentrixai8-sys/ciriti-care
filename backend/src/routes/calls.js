import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { createHash } from 'node:crypto';
import { getDb } from '../db.js';
import { findCallCustomers, findCallEquipment, resolveCallEquipment } from '../callEquipment.js';
import { callAdmin, callAccount, callAssignees, serviceCallScope, serviceCallView, serviceAssignment } from '../serviceCallWorkflow.js';
export const CALL_CONFIG = {
  service: { collection: process.env.MONGODB_SERVICE_CALLS_COLLECTION || 'servicecalls', statuses: ['Open', 'Pending', 'Escalated', 'Resolved'] },
  workshop: { collection: process.env.MONGODB_WORKSHOP_CALLS_COLLECTION || 'workshopcalls', statuses: ['Waiting', 'Active', 'Hold', 'Completed'] },
};
export function validateCall(body, kind) {
  const config = CALL_CONFIG[kind];
  if (!config) throw new Error('Invalid call type.');
  const fields = { customerName: 250, contactPerson: 160, phone: 30, equipmentName: 250, serialNumber: 160, assignedTo: 160, scheduledDate: 10, description: 5000, notes: 5000, status: 30, priority: 20, category: 60 };
  const data = Object.fromEntries(Object.entries(fields).map(([key, max]) => { const value = String(body[key] || '').trim(); if (value.length > max) throw new Error(key + ' is too long.'); return [key, value]; }));
  data.status ||= config.statuses[0]; data.priority ||= 'Normal';
  if (!data.customerName || !data.equipmentName || !data.description) throw new Error('Customer, equipment and issue description are required.');
  if (!config.statuses.includes(data.status) || !['Low', 'Normal', 'High', 'Urgent'].includes(data.priority)) throw new Error('Invalid status or priority.');
  if (data.phone && !/^\+?[\d\s()-]{7,30}$/.test(data.phone)) throw new Error('Enter a valid phone number.');
  if (data.scheduledDate && (!/^\d{4}-\d{2}-\d{2}$/.test(data.scheduledDate) || isNaN(new Date(data.scheduledDate).getTime()) || new Date(data.scheduledDate).toISOString().slice(0, 10) !== data.scheduledDate)) throw new Error('Enter a valid scheduled date.');
  return data;
}
function mapLegacyServiceStatus(doc) {
  if (doc.isTaskCompleted || doc.status === 'Completed Task') return 'Resolved';
  if (doc.status === 'Hold') return 'Escalated';
  if (doc.isTaskStarted) return 'Pending';
  return 'Open';
}

function reverseLegacyServiceStatus(status) {
  if (status === 'Resolved') return { status: 'Completed Task', isTaskCompleted: true, isTaskStarted: true };
  if (status === 'Escalated') return { status: 'Hold', isTaskCompleted: false };
  if (status === 'Pending') return { status: 'Current Task', isTaskCompleted: false, isTaskStarted: true };
  return { status: 'Current Task', isTaskCompleted: false, isTaskStarted: false };
}

async function hasCollection(db, name) {
  const cols = await db.listCollections({ name }).toArray();
  return cols.length > 0;
}

async function loadLegacyServiceTasks(db, req, scopeFilter = {}) {
  if (!(await hasCollection(db, 'servicetasks'))) return [];
  const [tasks, employees, products] = await Promise.all([
    db.collection('servicetasks').find({}).sort({ dueDate: -1, _id: -1 }).limit(1000).toArray(),
    db.collection(process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees').find({}, { projection: { username: 1, name: 1, fullName: 1, empCode: 1 } }).toArray(),
    db.collection(process.env.MONGODB_PRODUCTS_COLLECTION || 'products').find({}, { projection: { productName: 1 } }).toArray(),
  ]);
  const empMap = new Map(employees.map(e => [String(e._id), String(e.username || e.fullName || e.name || e.empCode || '').trim()]));
  const prodMap = new Map(products.map(p => [String(p._id), String(p.productName || '').trim()]));

  const uid = String(req?.accountUserId || '');
  const isAdmin = !req || callAdmin(req.accountRole);
  const view = req?.query?.view || '';

  return tasks
    .filter(doc => {
      if (isAdmin) return true;
      const empId = doc.employeeId ? String(doc.employeeId) : '';
      if (view === 'raised') return false;
      if (view === 'assigned') return empId === uid;
      return empId === uid;
    })
    .map(doc => {
      const empId = doc.employeeId ? String(doc.employeeId) : null;
      const prodNames = Array.isArray(doc.products)
        ? doc.products.map(pid => prodMap.get(String(pid))).filter(Boolean).join(', ')
        : '';
      const eqName = prodNames || doc.title || 'Service Task';
      const rawSite = String(doc.siteType || '').trim().toLowerCase();
      const siteType = rawSite === 'offsite' ? 'Offsite' : rawSite === 'onsite' ? 'Onsite' : '';
      const scheduledDate = doc.dueDate ? new Date(doc.dueDate).toISOString().slice(0, 10) : '';
      const createdAt = doc.createdAt || doc.dueDate || new Date();
      return {
        _id: String(doc._id),
        source: 'servicetasks',
        customerName: String(doc.customerName || 'Customer').trim(),
        contactPerson: String(doc.customerAddress || '').replace(/\s+/g, ' ').trim().slice(0, 100),
        phone: String(doc.customerPhone || '').trim(),
        equipmentName: eqName,
        serialNumber: Array.isArray(doc.serialNumbers) ? doc.serialNumbers.filter(Boolean).join(', ') : '',
        assignedToId: empId,
        assignedTo: empId ? (empMap.get(empId) || 'Employee') : '',
        assignedAt: doc.createdAt || null,
        scheduledDate,
        taskTime: String(doc.taskTime || ''),
        description: String(doc.adminProblem || doc.title || 'Service task').trim(),
        notes: String(doc.remark || '').trim(),
        status: mapLegacyServiceStatus(doc),
        legacyStatus: String(doc.status || ''),
        priority: 'Normal',
        siteType,
        charges: Number(doc.charges || 0),
        labourCharges: Number(doc.labourCharges || 0),
        otherCharges: Number(doc.otherCharges || 0),
        grandTotal: Number(doc.grandTotal || 0),
        servicePdf: String(doc.servicePdf || ''),
        createdByName: doc.title ? String(doc.title).trim() : 'Legacy Task',
        createdAt,
        updatedAt: doc.updatedAt || createdAt,
        canManage: isAdmin,
        canUpdate: isAdmin || (!!empId && empId === uid),
      };
    });
}

export async function callBreakdown(db, kind, match = {}) {
  const config = CALL_CONFIG[kind];
  const groups = await db.collection(config.collection).aggregate([{ $match: match }, { $group: { _id: '$status', n: { $sum: 1 } } }]).toArray();
  const counts = new Map(groups.map(row => [row._id, row.n]));
  if (kind === 'service' && (await hasCollection(db, 'servicetasks'))) {
    const legacyRows = await db.collection('servicetasks').find({}, { projection: { status: 1, isTaskCompleted: 1, isTaskStarted: 1 } }).toArray();
    for (const doc of legacyRows) {
      const s = mapLegacyServiceStatus(doc);
      counts.set(s, (counts.get(s) || 0) + 1);
    }
  }
  return { parts: config.statuses, segments: config.statuses.map(status => counts.get(status) || 0) };
}
// Best-effort in-app + push notification to one user. Never blocks the main request.
async function notifyServiceUser(db, recipientId, title, body, callId) {
  if (!recipientId) return;
  try {
    const _id = new ObjectId();
    await db.collection(process.env.MONGODB_NOTIFICATIONS_COLLECTION || 'notifications').insertOne({ _id, recipientId: String(recipientId), entity: 'service-result', title, body, callId: String(callId), createdAt: new Date() });
    const { queuePushEvent } = await import('../pushQueue.js');
    await queuePushEvent('service-' + _id.toString(), { userIds: [String(recipientId)] }, { title, body, tag: 'service-' + _id, page: 'service-calls' });
  } catch { /* notification is best-effort */ }
}

export function callRouter(kind, { database = getDb } = {}) {
  const router = Router(), config = CALL_CONFIG[kind];
  router.use((req, res, next) => (callAdmin(req.accountRole) || (kind === 'service' && ['employee', 'user', 'sales'].includes(req.accountRole))) ? next() : res.status(403).json({ ok: false, error: 'You do not have access to these calls.' }));
  if (kind === 'service') {
    router.get('/assignees', async (req, res) => {
      if (!callAdmin(req.accountRole)) return res.status(403).json({ ok: false, error: 'Only administrators can assign requests.' });
      try { res.json({ ok: true, rows: await callAssignees(await database(), req.query.q) }); }
      catch { res.status(500).json({ ok: false, error: 'Could not load sales people. Please try again.' }); }
    });
    // Admin approves or rejects a sales person's self-assignment request.
    router.patch('/:id/assign-decision', async (req, res) => {
      if (!callAdmin(req.accountRole)) return res.status(403).json({ ok: false, error: 'Only administrators can approve assignments.' });
      if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid call.' });
      const decision = String(req.body?.decision || '');
      if (!['approved', 'rejected'].includes(decision)) return res.status(400).json({ ok: false, error: 'Choose approve or reject.' });
      try {
        const db = await database(), collection = db.collection(config.collection), now = new Date();
        const _id = new ObjectId(req.params.id);
        const call = await collection.findOne({ _id });
        if (!call) return res.status(404).json({ ok: false, error: 'Request not found.' });
        if (call.assignmentStatus !== 'requested') return res.status(409).json({ ok: false, error: 'This request has no pending self-assignment.' });
        if (decision === 'approved') {
          const assignee = await callAccount(db, call.requestedAssigneeId);
          const assignedTo = call.requestedAssigneeName || assignee?.name || 'User';
          const history = { assignedToId: String(call.requestedAssigneeId), assignedTo, assignedBy: req.accountUserId, at: now, via: 'self-request-approved' };
          await collection.updateOne({ _id }, { $set: { assignedToId: String(call.requestedAssigneeId), assignedTo, assignedAt: now, assignedBy: req.accountUserId, assignmentStatus: 'approved', requestedAssigneeId: null, requestedAt: null, updatedAt: now }, $push: { assignmentHistory: { $each: [history], $slice: -100 } } });
          await notifyServiceUser(db, call.requestedAssigneeId, 'Service request approved', `${call.customerName || 'Customer'} is now assigned to you.`, _id);
        } else {
          await collection.updateOne({ _id }, { $set: { assignmentStatus: 'rejected', requestedAssigneeId: null, requestedAt: null, updatedAt: now } });
          await notifyServiceUser(db, call.requestedAssigneeId, 'Service request not approved', `Your self-assignment for ${call.customerName || 'a customer'} was not approved.`, _id);
        }
        res.json({ ok: true });
      } catch { res.status(500).json({ ok: false, error: 'Could not update the request. Please try again.' }); }
    });
    router.patch('/:id/progress', async (req, res) => {
      if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid call.' });
      if (Object.keys(req.body || {}).some(key => !['status', 'notes'].includes(key))) return res.status(403).json({ ok: false, error: 'Only status and completion notes can be updated here.' });
      const status = String(req.body?.status || ''), notes = String(req.body?.notes || '').trim();
      if (!config.statuses.includes(status) || notes.length > 5000) return res.status(400).json({ ok: false, error: 'Enter a valid status and notes (up to 5,000 characters).' });
      try {
        const db = await database();
        const scope = callAdmin(req.accountRole) ? {} : { assignedToId: { $in: [String(req.accountUserId), new ObjectId(String(req.accountUserId))] } };
        const result = await db.collection(config.collection).updateOne({ _id: new ObjectId(req.params.id), ...scope }, { $set: { status, notes, updatedAt: new Date(), updatedBy: req.accountUserId } });
        if (!result.matchedCount && (await hasCollection(db, 'servicetasks'))) {
          const legacyScope = callAdmin(req.accountRole) ? {} : { employeeId: { $in: [String(req.accountUserId), new ObjectId(String(req.accountUserId))] } };
          const legacyRes = await db.collection('servicetasks').updateOne(
            { _id: new ObjectId(req.params.id), ...legacyScope },
            { $set: { ...reverseLegacyServiceStatus(status), remark: notes, updatedAt: new Date() } },
          );
          if (legacyRes.matchedCount) return res.json({ ok: true });
        }
        if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Request not found or no longer assigned to you.' });
        res.json({ ok: true });
      } catch { res.status(500).json({ ok: false, error: 'Could not update request. Please try again.' }); }
    });
  }
  router.get('/customers', async (req, res) => {
    try { res.json({ ok: true, rows: await findCallCustomers(await database(), req.query.q) }); }
    catch { res.status(500).json({ ok: false, error: 'Could not load customers. Please try again.' }); }
  });
  router.get('/equipment', async (req, res) => {
    try { res.json({ ok: true, ...await findCallEquipment(await database(), req.query) }); }
    catch (error) { res.status(error.status || 500).json({ ok: false, error: error.status ? error.message : 'Could not load registered equipment. Please try again.' }); }
  });
  router.get('/', async (req, res) => {
    const scope = kind === 'service' ? serviceCallScope(req) : {}, match = {};
    const q = String(req.query.q || '').trim().slice(0, 100);
    if (q) { const literal = Array.from(q).map(c => '.^$*+?()[]{}|\\'.includes(c) ? '\\' + c : c).join(''); match.$or = ['customerName', 'equipmentName', 'serialNumber', 'assignedTo', 'contactPerson', 'description'].map(key => ({ [key]: { $regex: literal, $options: 'i' } })); }
    if (req.query.status) { if (!config.statuses.includes(String(req.query.status))) return res.status(400).json({ ok: false, error: 'Invalid status.' }); match.status = String(req.query.status); }
    const scheduledDate = String(req.query.scheduledDate || '').trim();
    if (scheduledDate) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate)) return res.status(400).json({ ok: false, error: 'Invalid scheduled date.' });
      match.scheduledDate = scheduledDate;
    }
    const page = Math.min(10000, Math.max(1, Math.floor(Number(req.query.page) || 1)));
    const filtered = { $and: [scope, match] };
    try {
      const db = await database(), collection = db.collection(config.collection);
      if (kind !== 'service') {
        const [rows, total, breakdown] = await Promise.all([
          collection.find(filtered).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 25).limit(25).toArray(),
          collection.countDocuments(filtered),
          callBreakdown(db, kind, scope),
        ]);
        return res.json({ ok: true, rows, total, page, limit: 25, breakdown, unassigned: 0 });
      }
      const [newRows, legacyRows] = await Promise.all([
        collection.find(scope).sort({ createdAt: -1, _id: -1 }).toArray(),
        loadLegacyServiceTasks(db, req, scope),
      ]);
      const combined = [...newRows.map(row => serviceCallView(row, req)), ...legacyRows];
      combined.sort((a, b) => new Date(b.createdAt || b.scheduledDate || 0).getTime() - new Date(a.createdAt || a.scheduledDate || 0).getTime());

      // Breakdown & unassigned across all scoped records
      const countMap = new Map(config.statuses.map(s => [s, 0]));
      let unassigned = 0;
      for (const r of combined) {
        countMap.set(r.status, (countMap.get(r.status) || 0) + 1);
        if (!r.assignedToId && r.status !== 'Resolved') unassigned += 1;
      }
      const breakdown = { parts: config.statuses, segments: config.statuses.map(s => countMap.get(s) || 0) };

      const qLower = q.toLowerCase();
      const statusFilter = req.query.status ? String(req.query.status) : '';
      const matched = combined.filter(r => {
        if (statusFilter && r.status !== statusFilter) return false;
        if (scheduledDate && r.scheduledDate !== scheduledDate) return false;
        if (!qLower) return true;
        return [r.customerName, r.equipmentName, r.serialNumber, r.assignedTo, r.contactPerson, r.description, r.phone, r.siteType, r.legacyStatus, r.category]
          .some(v => String(v || '').toLowerCase().includes(qLower));
      });
      const total = matched.length;
      const rows = matched.slice((page - 1) * 25, page * 25);
      res.json({ ok: true, rows, total, page, limit: 25, breakdown, unassigned });
    } catch { res.status(500).json({ ok: false, error: 'Could not load calls.' }); }
  });
  for (const method of ['post', 'patch']) router[method](method === 'post' ? '/' : '/:id', async (req, res) => {
    const manage = callAdmin(req.accountRole);
    if (kind === 'service' && !manage && (method === 'patch' || req.body?.assignedToId || req.body?.assignedTo || req.body?.notes || (req.body?.status && req.body.status !== 'Open'))) return res.status(403).json({ ok: false, error: 'Only administrators can assign or edit requests. Use progress updates for your assigned calls.' });
    let data;
    try { data = validateCall(req.body || {}, kind); } catch (error) { return res.status(400).json({ ok: false, error: error.message }); }
    if (method === 'post' && !/^[a-zA-Z0-9-]{16,80}$/.test(req.body.requestId || '')) return res.status(400).json({ ok: false, error: 'Reopen the call form and try again.' });
    if (method === 'patch' && !ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid call.' });
    try {
      const db = await database(), collection = db.collection(config.collection), now = new Date();
      const _id = method === 'post' ? new ObjectId(createHash('sha256').update(kind + ':' + req.accountUserId + ':' + req.body.requestId).digest('hex').slice(0, 24)) : new ObjectId(req.params.id);
      const existing = await collection.findOne({ _id });
      if (method === 'post' && existing) return res.json({ ok: true });
      let isLegacyTask = false;
      let legacyExisting = null;
      if (method === 'patch' && !existing) {
        if (kind === 'service' && (await hasCollection(db, 'servicetasks'))) {
          legacyExisting = await db.collection('servicetasks').findOne({ _id });
          isLegacyTask = Boolean(legacyExisting);
        }
        if (!isLegacyTask) return res.status(404).json({ ok: false, error: 'Call not found.' });
      }
      if (isLegacyTask) {
        const legacyPatch = {
          customerName: data.customerName,
          customerPhone: data.phone,
          adminProblem: data.description,
          remark: data.notes,
          dueDate: data.scheduledDate ? new Date(`${data.scheduledDate}T00:00:00.000Z`) : legacyExisting.dueDate,
          serialNumbers: data.serialNumber ? data.serialNumber.split(',').map(s => s.trim()).filter(Boolean) : [],
          ...reverseLegacyServiceStatus(data.status),
          updatedAt: now,
        };
        if (req.body?.assignedToId && ObjectId.isValid(String(req.body.assignedToId))) {
          legacyPatch.employeeId = new ObjectId(String(req.body.assignedToId));
        }
        await db.collection('servicetasks').updateOne({ _id }, { $set: legacyPatch });
        return res.json({ ok: true });
      }
      const assignment = kind === 'service'
        ? manage
          ? await serviceAssignment(db, req.body, existing, req.accountUserId, now)
          : (method === 'post' && req.body?.requestSelfAssign)
            ? { fields: { assignedToId: null, assignedTo: '', assignmentStatus: 'requested', requestedAssigneeId: String(req.accountUserId), requestedAt: now }, history: null, selfRequest: true }
            : { fields: { assignedToId: null, assignedTo: '' }, history: null }
        : null;
      data = await resolveCallEquipment(db, req.body, data, existing);
      try { data = { ...data, ...validateCall(data, kind) }; }
      catch (error) { error.status = 400; throw error; }
      if (assignment) data = { ...data, ...assignment.fields };
      if (method === 'post') {
        const creator = kind === 'service' ? await callAccount(db, req.accountUserId) : null;
        await collection.updateOne({ _id }, { $setOnInsert: { ...data, createdBy: req.accountUserId, ...(kind === 'service' ? { createdByName: creator?.name || 'User', ...(assignment?.selfRequest ? { requestedAssigneeName: creator?.name || 'User' } : {}), assignmentHistory: assignment.history ? [assignment.history] : [] } : {}), createdAt: now, updatedAt: now } }, { upsert: true });
      } else { const result = await collection.updateOne({ _id }, { $set: { ...data, updatedAt: now }, ...(assignment?.history ? { $push: { assignmentHistory: { $each: [assignment.history], $slice: -100 } } } : {}) }); if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Call not found.' }); }
      // Tell the assignee when an admin assigns them directly.
      if (kind === 'service' && assignment?.history && assignment.fields?.assignedToId) await notifyServiceUser(db, assignment.fields.assignedToId, 'New service request assigned', `${data.customerName || 'Customer'} · ${data.equipmentName || 'Equipment'}`, _id);
      res.json({ ok: true });
    } catch (error) { res.status(error.status || 500).json({ ok: false, error: error.status ? error.message : 'Could not save call.' }); }
  });
  return router;
}
