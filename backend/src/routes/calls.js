import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { createHash, randomUUID } from 'node:crypto';
import { getDb } from '../db.js';
import { findCallCustomers, findCallEquipment, resolveCallEquipment } from '../callEquipment.js';
import { callAdmin, callAccount, callAssignees, serviceCallScope, serviceCallView, serviceAssignment } from '../serviceCallWorkflow.js';
import { registerWorkshopRoutes, workshopRoles, workshopScope } from '../workshopWorkflow.js';
import { literalStoreSearch } from '../storeQueries.js';
export const CALL_CONFIG = {
  service: { collection: process.env.MONGODB_SERVICE_CALLS_COLLECTION || 'servicecalls', statuses: ['Open', 'Pending', 'Escalated', 'Resolved'] },
  workshop: { collection: process.env.MONGODB_WORKSHOP_CALLS_COLLECTION || 'workshopcalls', statuses: ['Waiting', 'Active', 'Hold', 'Completed'] },
};
// End-to-end service call workflow stages (matches the 12-step process flow).
export const SERVICE_STAGES = [
  'registered', 'assigned', 'accepted', 'closed_remote', 'onsite_planned',
  'asset_confirmed', 'problem_observed', 'estimate', 'pending', 'material_received', 'photo_proof', 'signature', 'closed',
];
const awaitingMaterialReceipt = workflow => workflow?.materialRequest?.status
  ? workflow.materialRequest.status !== 'Received'
  : workflow?.estimate?.materialRequired === true;
const materialReceiptError = 'Confirm Material Received before completing this call.';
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
  const converted = tasks.length ? await db.collection(CALL_CONFIG.service.collection)
    .find({ _id: { $in: tasks.map(task => task._id) }, source: 'servicetasks' }, { projection: { _id: 1 } }).toArray() : [];
  const convertedIds = new Set(converted.map(row => String(row._id)));
  const empMap = new Map(employees.map(e => [String(e._id), String(e.username || e.fullName || e.name || e.empCode || '').trim()]));
  const prodMap = new Map(products.map(p => [String(p._id), String(p.productName || '').trim()]));

  const uid = String(req?.accountUserId || '');
  const isAdmin = !req || callAdmin(req.accountRole);
  const view = req?.query?.view || '';

  return tasks
    .filter(doc => {
      if (convertedIds.has(String(doc._id))) return false;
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
        customerAddress: String(doc.customerAddress || ''),
        customerEmail: String(doc.customerEmail || ''),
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
        ticketRaisedAt: doc.createdAt || null,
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
    const converted = await db.collection(config.collection).find({ source: 'servicetasks' }, { projection: { _id: 1 } }).toArray();
    const convertedIds = new Set(converted.map(row => String(row._id)));
    for (const doc of legacyRows) {
      if (convertedIds.has(String(doc._id))) continue;
      const s = mapLegacyServiceStatus(doc);
      counts.set(s, (counts.get(s) || 0) + 1);
    }
  }
  return { parts: config.statuses, segments: config.statuses.map(status => counts.get(status) || 0) };
}
// Best-effort in-app + push notification to one user. Never blocks the main request.
async function notifyServiceUser(db, recipientId, title, body, callId, page = 'service-calls') {
  if (!recipientId) return;
  try {
    const _id = new ObjectId();
    await db.collection(process.env.MONGODB_NOTIFICATIONS_COLLECTION || 'notifications').insertOne({ _id, recipientId: String(recipientId), entity: 'service-result', title, body, callId: String(callId), page, createdAt: new Date() });
    const { queuePushEvent } = await import('../pushQueue.js');
    await queuePushEvent('service-' + _id.toString(), { userIds: [String(recipientId)] }, { title, body, tag: 'service-' + _id, page });
  } catch { /* notification is best-effort */ }
}

export function callRouter(kind, { database = getDb } = {}) {
  const router = Router(), config = CALL_CONFIG[kind];
  router.use((req, res, next) => (callAdmin(req.accountRole) || workshopRoles.includes(req.accountRole) || (kind === 'workshop' && req.accountRole === 'inventory')) ? next() : res.status(403).json({ ok: false, error: 'You do not have access to these calls.' }));
  if (kind === 'workshop') registerWorkshopRoutes(router, database, config.collection, (db, recipientId, row, title) =>
    notifyServiceUser(db, recipientId, title || 'Workshop call assigned — Please accept', [row.customerName, row.equipmentName].filter(Boolean).join(' · '), row._id, 'workshop-calls'));
  if (kind === 'service') {
    router.get('/materials', async (req, res) => {
      const q = literalStoreSearch(req.query.q);
      const match = q ? { $or: ['name', 'sku'].map(field => ({ [field]: { $regex: q, $options: 'i' } })) } : {};
      try {
        const db = await database();
        const rows = await db.collection('storeitems')
          .find(match, { projection: { name: 1, sku: 1, unit: 1 } })
          .sort({ name: 1, _id: 1 }).limit(30).toArray();
        res.json({ ok: true, rows });
      } catch {
        res.status(500).json({ ok: false, error: 'Could not load Store materials. You can enter a name manually.' });
      }
    });
    router.delete('/:id', async (req, res) => {
      if (!callAdmin(req.accountRole)) return res.status(403).json({ ok: false, error: 'Only administrators can delete service calls.' });
      if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid call.' });
      try {
        const db = await database(), _id = new ObjectId(req.params.id);
        // Remove the legacy record first so it cannot reappear after its converted call is deleted.
        await db.collection('servicetasks').deleteOne({ _id });
        await db.collection(config.collection).deleteOne({ _id });
        res.json({ ok: true });
      } catch {
        res.status(500).json({ ok: false, error: 'Could not delete the service call. Please try again.' });
      }
    });
    const reportMediaUrl = value => {
      const url = String(value || '').trim();
      return url.length <= 2048 && /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/.+$/i.test(url) ? url : '';
    };
    // An engineer photographs the equipment from several angles, so the one required
    // proof shot is joined by a capped list of extras — capped so a report stays printable.
    const reportMediaUrls = (value, max = 8) => (Array.isArray(value) ? value : [])
      .map(reportMediaUrl).filter(Boolean).slice(0, max);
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
    // Assigned user accepts or declines an admin-assigned service call.
    router.patch('/:id/accept-assignment', async (req, res) => {
      if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid call.' });
      const decision = String(req.body?.decision || '');
      if (!['accepted', 'declined'].includes(decision)) return res.status(400).json({ ok: false, error: 'Choose accept or decline.' });
      try {
        const db = await database(), collection = db.collection(config.collection), now = new Date();
        const _id = new ObjectId(req.params.id);
        const call = await collection.findOne({ _id });
        if (!call) return res.status(404).json({ ok: false, error: 'Request not found.' });
        if (call.assignmentStatus !== 'pending_acceptance' || !call.pendingAssigneeId) {
          return res.status(409).json({ ok: false, error: 'This request has no pending assignment.' });
        }
        const isPendingUser = String(call.pendingAssigneeId) === String(req.accountUserId);
        if (!isPendingUser) {
          return res.status(403).json({ ok: false, error: 'Only the assigned user can accept or decline this call.' });
        }
        const assignee = await callAccount(db, call.pendingAssigneeId);
        const assigneeName = call.pendingAssigneeName || assignee?.name || req.accountName || 'User';
        const pending = { _id, assignmentStatus: 'pending_acceptance', pendingAssigneeId: call.pendingAssigneeId };
        if (decision === 'accepted') {
          const history = { assignedToId: String(call.pendingAssigneeId), assignedTo: assigneeName, assignedBy: call.pendingAssignedBy || call.createdBy, at: now, via: 'user-accepted' };
          const result = await collection.updateOne(
            pending,
            {
              $set: {
                assignedToId: String(call.pendingAssigneeId),
                assignedTo: assigneeName,
                assignedAt: now,
                assignedBy: call.pendingAssignedBy || call.createdBy,
                assignmentStatus: 'accepted',
                pendingAssigneeId: null,
                pendingAssigneeName: '',
                updatedAt: now,
              },
              $push: { assignmentHistory: { $each: [history], $slice: -100 } },
            }
          );
          if (!result.matchedCount) return res.status(409).json({ ok: false, error: 'This assignment has changed. Reload the call and try again.' });
          if (call.pendingAssignedBy) {
            await notifyServiceUser(db, call.pendingAssignedBy, 'Service call accepted', `${assigneeName} accepted ${call.customerName || 'service call'}.`, _id);
          }
        } else {
          const result = await collection.updateOne(
            pending,
            { $set: { assignmentStatus: 'declined', pendingAssigneeId: null, pendingAssigneeName: '', updatedAt: now } }
          );
          if (!result.matchedCount) return res.status(409).json({ ok: false, error: 'This assignment has changed. Reload the call and try again.' });
          if (call.pendingAssignedBy) {
            await notifyServiceUser(db, call.pendingAssignedBy, 'Service call declined', `${assigneeName} declined ${call.customerName || 'service call'}.`, _id);
          }
        }
        const row = await collection.findOne({ _id });
        res.json({ ok: true, row: serviceCallView(row, req) });
      } catch { res.status(500).json({ ok: false, error: 'Could not update assignment.' }); }
    });
    router.patch('/:id/progress', async (req, res) => {
      if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid call.' });
      if (Object.keys(req.body || {}).some(key => !['status', 'notes'].includes(key))) return res.status(403).json({ ok: false, error: 'Only status and completion notes can be updated here.' });
      const status = String(req.body?.status || ''), notes = String(req.body?.notes || '').trim();
      if (!config.statuses.includes(status) || notes.length > 5000) return res.status(400).json({ ok: false, error: 'Enter a valid status and notes (up to 5,000 characters).' });
      try {
        const db = await database();
        const scope = callAdmin(req.accountRole) ? {} : { assignedToId: { $in: [String(req.accountUserId), new ObjectId(String(req.accountUserId))] } };
        const collection = db.collection(config.collection), _id = new ObjectId(req.params.id);
        const match = { _id, ...scope, assignmentStatus: { $ne: 'pending_acceptance' } };
        if (status === 'Resolved') {
          const existing = await collection.findOne(match);
          if (existing && existing.status !== 'Resolved' && awaitingMaterialReceipt(existing.workflow)) return res.status(409).json({ ok: false, error: materialReceiptError });
          if (existing?.updatedAt) match.updatedAt = existing.updatedAt;
        }
        const result = await collection.updateOne(match, { $set: { status, notes, updatedAt: new Date(), updatedBy: req.accountUserId } });
        if (!result.matchedCount && !(await collection.findOne({ _id })) && (await hasCollection(db, 'servicetasks'))) {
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
    router.patch('/:id/report-media', async (req, res) => {
      if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid call.' });
      const { photoProofUrl, signatureUrl, signedByName, extraPhotoUrls } = req.body || {};
      const photo = reportMediaUrl(photoProofUrl), signature = reportMediaUrl(signatureUrl);
      const extras = reportMediaUrls(extraPhotoUrls);
      if ((!photo && !signature && !extras.length) || (photoProofUrl && !photo) || (signatureUrl && !signature)) {
        return res.status(400).json({ ok: false, error: 'Upload a valid machine photo or customer signature.' });
      }
      try {
        const db = await database(), collection = db.collection(config.collection);
        const _id = new ObjectId(req.params.id), now = new Date();
        const scope = callAdmin(req.accountRole) ? {} : { assignedToId: { $in: [String(req.accountUserId), new ObjectId(String(req.accountUserId))] } };
        const match = { _id, ...scope, status: 'Resolved', assignmentStatus: { $ne: 'pending_acceptance' }, 'workflow.phone.canClosePhone': { $ne: true } };
        const fields = { updatedAt: now, updatedBy: req.accountUserId };
        if (photo) fields['workflow.proof'] = { photoUrl: photo, extraPhotoUrls: extras, capturedAt: now.toISOString() };
        else if (Array.isArray(extraPhotoUrls)) fields['workflow.proof.extraPhotoUrls'] = extras;
        if (signature) fields['workflow.signature'] = {
          signatureUrl: signature, signedByName: String(signedByName || '').trim().slice(0, 120), signedAt: now.toISOString(),
        };
        const result = await collection.updateOne(match, { $set: fields });
        if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Resolved onsite call not found or no longer assigned to you.' });
        res.json({ ok: true, row: serviceCallView(await collection.findOne({ _id }), req) });
      } catch {
        res.status(500).json({ ok: false, error: 'Could not save report attachments.' });
      }
    });
    router.patch('/:id/transfer', async (req, res) => {
      if (!callAdmin(req.accountRole)) return res.status(403).json({ ok: false, error: 'Only administrators can transfer service calls.' });
      if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid call.' });
      const targetUserId = String(req.body?.targetUserId || '').trim();
      const note = String(req.body?.note || '').trim().slice(0, 300);
      if (!targetUserId || !ObjectId.isValid(targetUserId)) return res.status(400).json({ ok: false, error: 'Select a sales person to transfer this call to.' });
      try {
        const db = await database(), collection = db.collection(config.collection), now = new Date();
        const _id = new ObjectId(req.params.id);
        const existing = await collection.findOne({ _id });
        if (!existing) return res.status(404).json({ ok: false, error: 'Service call not found.' });
        if (existing.status === 'Resolved') return res.status(409).json({ ok: false, error: 'Resolved calls cannot be transferred.' });
        const target = await callAccount(db, targetUserId);
        if (!target || !['employee', 'user', 'sales'].includes(target.role) || ['inactive', 'disabled'].includes(target.status)) {
          return res.status(400).json({ ok: false, error: 'Choose an active sales person or employee.' });
        }
        const currentHolderId = String(existing.assignedToId || existing.pendingAssigneeId || '');
        if (currentHolderId && currentHolderId === String(target._id)) {
          return res.status(409).json({ ok: false, error: `${target.name} is already assigned to this call.` });
        }
        const prevName = existing.assignedTo || existing.pendingAssigneeName || 'Unassigned';
        const by = String(req.accountName || req.accountEmail || 'Admin').trim().slice(0, 120);
        const historyEntry = {
          pendingAssigneeId: String(target._id),
          pendingAssigneeName: target.name,
          transferredFromId: existing.assignedToId || existing.pendingAssigneeId || null,
          transferredFromName: prevName,
          assignedBy: req.accountUserId,
          at: now,
          via: 'admin-transfer',
          ...(note ? { note } : {}),
        };
        const timelineEntry = {
          stage: existing.workflowStage || 'assigned',
          action: `Transferred to ${target.name}${prevName !== 'Unassigned' ? ` (from ${prevName})` : ''}`,
          by,
          at: now.toISOString(),
          ...(note ? { note } : {}),
        };
        await collection.updateOne(
          { _id },
          {
            $set: {
              assignedToId: null,
              assignedTo: '',
              pendingAssigneeId: String(target._id),
              pendingAssigneeName: target.name,
              pendingAssignedAt: now,
              pendingAssignedBy: req.accountUserId,
              assignmentStatus: 'pending_acceptance',
              transferredFromId: existing.assignedToId || existing.pendingAssigneeId || null,
              transferredFromName: prevName,
              transferredAt: now,
              transferredBy: req.accountUserId,
              updatedAt: now,
              updatedBy: req.accountUserId,
            },
            $push: {
              assignmentHistory: { $each: [historyEntry], $slice: -100 },
              workflowTimeline: { $each: [timelineEntry], $slice: -200 },
            },
          }
        );
        await notifyServiceUser(
          db,
          String(target._id),
          'Service call transferred to you — Please accept',
          `${existing.customerName || 'Customer'} · ${existing.equipmentName || 'Equipment'}${note ? ` · ${note}` : ''}`,
          _id,
          'service-calls'
        );
        if (existing.assignedToId && String(existing.assignedToId) !== String(target._id)) {
          await notifyServiceUser(
            db,
            String(existing.assignedToId),
            'Service call transferred',
            `${existing.customerName || 'Customer'} · ${existing.equipmentName || 'Equipment'} transferred to ${target.name}`,
            _id,
            'service-calls'
          );
        }
        const updated = await collection.findOne({ _id });
        res.json({ ok: true, row: serviceCallView(updated, req) });
      } catch (err) {
        console.error('[service transfer]', err);
        res.status(500).json({ ok: false, error: 'Could not transfer service call.' });
      }
    });
    router.patch('/:id/serial-number', async (req, res) => {
      if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid call.' });
      const serialNumber = String(req.body?.serialNumber ?? '').trim().slice(0, 160);
      if (!serialNumber) return res.status(400).json({ ok: false, error: 'Serial number is required.' });
      try {
        const db = await database(), collection = db.collection(config.collection), now = new Date();
        const _id = new ObjectId(req.params.id);
        const scope = callAdmin(req.accountRole) ? {} : { assignedToId: { $in: [String(req.accountUserId), new ObjectId(String(req.accountUserId))] } };
        const existing = await collection.findOne({ _id, ...scope });
        if (!existing) return res.status(404).json({ ok: false, error: 'Call not found or not assigned to you.' });
        const by = String(req.accountName || req.accountEmail || 'Staff').trim().slice(0, 120);
        await collection.updateOne(
          { _id },
          {
            $set: { serialNumber, updatedAt: now, updatedBy: req.accountUserId },
            $push: { workflowTimeline: { $each: [{ stage: existing.workflowStage || 'accepted', action: `Serial number added: ${serialNumber}`, by, at: now.toISOString() }], $slice: -200 } },
          }
        );
        if (existing.equipmentId && ObjectId.isValid(String(existing.equipmentId))) {
          await db.collection('customerequipments').updateOne(
            { _id: new ObjectId(String(existing.equipmentId)), $or: [{ serialNumber: { $exists: false } }, { serialNumber: '' }, { serialNumber: null }] },
            { $set: { serialNumber, updatedAt: now } }
          ).catch(() => {});
        }
        const updated = await collection.findOne({ _id });
        res.json({ ok: true, row: serviceCallView(updated, req) });
      } catch {
        res.status(500).json({ ok: false, error: 'Could not update serial number.' });
      }
    });
    // 12-step end-to-end service workflow (admin or the assigned engineer).
    router.patch('/:id/stage', async (req, res) => {
      if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid call.' });
      const b = req.body || {};
      const s = (v, max = 300) => String(v ?? '').trim().slice(0, max);
      const n = (v) => { const x = Number(v); return Number.isFinite(x) && x >= 0 ? x : 0; };
      const stage = s(b.stage, 40);
      if (!SERVICE_STAGES.includes(stage)) return res.status(400).json({ ok: false, error: 'Invalid workflow stage.' });
      try {
        const db = await database(), collection = db.collection(config.collection), now = new Date();
        const _id = new ObjectId(req.params.id);
        const scope = callAdmin(req.accountRole) ? {} : { assignedToId: { $in: [String(req.accountUserId), new ObjectId(String(req.accountUserId))] } };
        const writableCall = { _id, ...scope, assignmentStatus: { $ne: 'pending_acceptance' } };
        const existing = await collection.findOne(writableCall);
        if (!existing) return res.status(404).json({ ok: false, error: 'Call not found or not assigned to you.' });
        const by = s(req.accountName || req.accountEmail || 'Staff', 120);
        const workflow = { ...(existing.workflow || {}) };
        const materialStatus = workflow.materialRequest?.status;
        if (['closed', 'closed_remote', 'photo_proof', 'signature'].includes(stage) && awaitingMaterialReceipt(workflow)) {
          return res.status(409).json({ ok: false, error: materialReceiptError });
        }
        if (stage === 'pending' && ['Pending', 'Requested', 'Issued'].includes(materialStatus)) {
          return res.status(409).json({ ok: false, error: 'A material request is already awaiting issue or receipt.' });
        }
        if (existing.updatedAt) writableCall.updatedAt = existing.updatedAt;
        let note = s(b.note, 300);
        const schedule = {};

        if (stage === 'accepted') {
          workflow.accepted = { acceptedBy: s(b.acceptedBy, 120) || by, acceptedAt: now.toISOString() };
          note = note || 'Engineer accepted the call';
        } else if (stage === 'closed_remote') {
          workflow.phone = { canClosePhone: true, resolutionNote: s(b.resolutionNote, 500), closedAt: now.toISOString(), closedBy: by };
          note = note || 'Closed remotely over phone';
        } else if (stage === 'onsite_planned') {
          const visitDate = s(b.visitDate, 20);
          const visitTime = s(b.visitTime, 20);
          const date = new Date(visitDate);
          if (!/^\d{4}-\d{2}-\d{2}$/.test(visitDate) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== visitDate || !/^([01]\d|2[0-3]):[0-5]\d$/.test(visitTime)) {
            return res.status(400).json({ ok: false, error: 'Enter a valid visit date and time.' });
          }
          schedule.scheduledDate = visitDate;
          schedule.taskTime = visitTime;
          workflow.phone = { ...(workflow.phone || {}), canClosePhone: false };
          workflow.onsite = { visitDate, visitTime, plannedBy: by, plannedAt: now.toISOString() };
          note = note || 'Onsite visit planned';
        } else if (stage === 'asset_confirmed') {
          workflow.asset = { assetSerialNo: s(b.assetSerialNo, 120), warrantyStatus: s(b.warrantyStatus, 60), contractStatus: s(b.contractStatus, 60), confirmedAt: now.toISOString() };
          note = note || 'Asset, warranty & contract confirmed';
        } else if (stage === 'problem_observed') {
          workflow.observation = { problemObserved: s(b.problemObserved, 1000), observedAt: now.toISOString() };
          note = note || 'Problem observed onsite';
        } else if (stage === 'estimate') {
          const items = Array.isArray(b.estimateItems)
            ? b.estimateItems.map((it) => ({
                name: s(it?.name, 200),
                qty: Math.max(1, n(it?.qty) || 1),
                rate: n(it?.rate),
                gstPercent: Math.min(28, n(it?.gstPercent)),
              })).filter((it) => it.name)
            : [];
          const chargeInput = b.estimateCharges;
          const chargeAmounts = [chargeInput?.labourCharges ?? 0, chargeInput?.otherCharges ?? 0].map(Number);
          if (chargeAmounts.some(amount => !Number.isFinite(amount) || amount < 0 || amount > 999999999)) {
            return res.status(400).json({ ok: false, error: 'Enter valid non-negative estimate charges.' });
          }
          const [labourCharges, otherCharges] = chargeAmounts.map(amount => Math.round(amount * 100) / 100);
          const spareCharges = Math.round(items.reduce((sum, it) => sum + it.qty * it.rate * (1 + it.gstPercent / 100), 0) * 100) / 100;
          const computedTotal = chargeInput ? spareCharges + labourCharges + otherCharges : items.length ? spareCharges : n(b.estimateAmount);
          if (b.visitDate) {
            workflow.onsite = { ...(workflow.onsite || {}), visitDate: s(b.visitDate, 20), visitTime: s(b.visitTime, 20), plannedBy: by, plannedAt: workflow.onsite?.plannedAt || now.toISOString() };
          }
          if (b.problemObserved) {
            workflow.observation = { problemObserved: s(b.problemObserved, 1000), observedAt: now.toISOString() };
          }
          workflow.estimate = {
            required: Boolean(b.estimateRequired ?? (items.length > 0 || computedTotal > 0)),
            estimateNo: workflow.estimate?.estimateNo || `EST-${new Date().getFullYear()}-${String(_id).slice(-4).toUpperCase()}`,
            amount: Math.round(computedTotal * 100) / 100,
            ...(chargeInput ? { spareCharges, labourCharges, otherCharges } : {}),
            materialRequired: typeof b.materialRequired === 'boolean' ? b.materialRequired : Boolean(workflow.estimate?.materialRequired),
            details: s(b.estimateDetails, 1000),
            items,
            preparedBy: by,
            preparedAt: now.toISOString(),
          };
          note = note || (workflow.estimate.required ? `Estimate prepared (₹${workflow.estimate.amount})` : 'Onsite visit & problem logged');
        } else if (stage === 'pending') {
          const reason = s(b.pendingReason, 60) || 'Material Required';
          if (!['Material Required', 'Part Order', 'Customer Approval', 'Taken to Workshop'].includes(reason)) return res.status(400).json({ ok: false, error: 'Choose a valid pending reason.' });
          const matItems = Array.isArray(b.materialItems)
            ? b.materialItems.map((it) => ({ name: s(it?.name, 200), qty: Math.max(1, n(it?.qty) || 1), note: s(it?.note, 200) })).filter((it) => it.name)
            : [];
          workflow.action = { jobDone: false, pendingReason: reason, pendingNote: s(b.pendingNote, 500), markedAt: now.toISOString() };
          if (matItems.length > 0 || reason === 'Material Required' || reason === 'Part Order') {
            workflow.materialRequest = {
              items: matItems,
              note: s(b.pendingNote, 500),
              status: 'Pending',
              requestedBy: by,
              requestedById: String(req.accountUserId),
              requestedAt: now.toISOString(),
            };
            await db.collection('service_material_requests').updateOne(
              { callId: String(_id) },
              {
                $set: {
                  callId: String(_id),
                  customerName: existing.customerName || '',
                  equipmentName: existing.equipmentName || '',
                  serialNumber: existing.serialNumber || '',
                  requestedBy: by,
                  requestedById: String(req.accountUserId),
                  items: matItems,
                  note: s(b.pendingNote, 500),
                  status: 'Pending',
                  dispatchKey: randomUUID(),
                  requestedAt: now,
                  updatedAt: now,
                },
                $unset: { issuedAt: '', issuedBy: '', challanRecordedAt: '' },
                $setOnInsert: { createdAt: now },
              },
              { upsert: true }
            );
          }
          note = note || `Marked pending: ${reason}`;
        } else if (stage === 'material_received') {
          if (!existing.assignedToId || String(existing.assignedToId) !== String(req.accountUserId)) {
            return res.status(403).json({ ok: false, error: 'Only the assigned engineer can confirm material receipt.' });
          }
          if (materialStatus === 'Received') return res.json({ ok: true, row: serviceCallView(existing, req) });
          if (materialStatus !== 'Issued') return res.status(409).json({ ok: false, error: 'Store must issue the material before you can confirm receipt.' });
          workflow.materialRequest = { ...workflow.materialRequest, status: 'Received', receivedBy: by, receivedAt: now.toISOString() };
          note = 'Engineer confirmed material received';
        } else if (stage === 'photo_proof') {
          workflow.action = { ...(workflow.action || {}), jobDone: true, resolvedAt: now.toISOString() };
          workflow.proof = { photoUrl: s(b.photoProofUrl, 600), extraPhotoUrls: reportMediaUrls(b.extraPhotoUrls), capturedAt: now.toISOString() };
          note = note || 'Photo proof of completed job captured';
        } else if (stage === 'signature') {
          workflow.signature = { signatureUrl: s(b.signatureUrl, 600), signedByName: s(b.signedByName, 120), signedAt: now.toISOString() };
          note = note || `Customer signature obtained${b.signedByName ? ` (${s(b.signedByName, 120)})` : ''}`;
        } else if (stage === 'closed') {
          const photo = reportMediaUrl(b.photoProofUrl || workflow.proof?.photoUrl);
          const signature = reportMediaUrl(b.signatureUrl || workflow.signature?.signatureUrl);
          if (!photo || !signature) return res.status(400).json({ ok: false, error: 'Upload the machine photo and customer signature before closing.' });
          if (b.photoProofUrl || Array.isArray(b.extraPhotoUrls)) {
            workflow.proof = {
              ...(workflow.proof || {}),
              photoUrl: photo,
              ...(Array.isArray(b.extraPhotoUrls) ? { extraPhotoUrls: reportMediaUrls(b.extraPhotoUrls) } : {}),
              capturedAt: now.toISOString(),
            };
          }
          if (b.signatureUrl) workflow.signature = { signatureUrl: signature, signedByName: s(b.signedByName, 120), signedAt: now.toISOString() };
          if (workflow.phone?.canClosePhone) workflow.phone = { ...workflow.phone, canClosePhone: false };
          workflow.action = { ...(workflow.action || {}), jobDone: true, resolvedAt: now.toISOString() };
          workflow.report = {
            reportUrl: s(b.reportUrl, 600), closureNote: s(b.closureNote, 500), closedBy: by, closedAt: now.toISOString(),
            defectiveComponents: s(b.defectiveComponents, 500),
            replacedComponents: s(b.replacedComponents, 500),
            engineerRemarks: s(b.engineerRemarks, 500),
          };
          for (const field of ['charges', 'labourCharges', 'otherCharges']) {
            if (b[field] !== undefined && b[field] !== '' && b[field] !== null) {
              const amount = Number(b[field]);
              if (!Number.isFinite(amount) || amount < 0 || amount > 999999999) {
                return res.status(400).json({ ok: false, error: 'Enter valid non-negative report charges.' });
              }
              workflow.report[field] = Math.round(amount * 100) / 100;
            }
          }
          note = note || 'Report shared & call closed';
        } else if (stage === 'registered' || stage === 'assigned') {
          note = note || (stage === 'assigned' ? 'Call assigned to engineer' : 'Call registered');
        }

        const status = stage === 'pending' ? 'Pending' : (stage === 'closed_remote' || stage === 'closed') ? 'Resolved' : (stage === 'material_received' || existing.status === 'Resolved') ? 'Open' : existing.status || 'Open';
        const timelineEntry = { stage, action: note || 'Stage updated', by, at: now.toISOString(), note: s(b.note, 200) };
        const result = await collection.updateOne(
          writableCall,
          {
            $set: { ...schedule, workflowStage: stage, workflow, status, updatedAt: now, updatedBy: req.accountUserId },
            $push: { workflowTimeline: { $each: [timelineEntry], $slice: -200 } },
          }
        );
        if (!result.matchedCount) return res.status(409).json({ ok: false, error: 'Assignment changed. Reload the call and try again.' });
        const row = await collection.findOne({ _id });
        res.json({ ok: true, row: serviceCallView(row, req) });
      } catch (err) { console.error('[service stage]', err); res.status(500).json({ ok: false, error: 'Could not update workflow stage.' }); }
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
    const scope = kind === 'service' ? serviceCallScope(req) : workshopScope(req), match = {};
    if (kind === 'workshop') {
      const queues = { spares: 'parts_requested', billing: 'billing', approval: 'approval_requested' };
      if (Object.hasOwn(queues, req.query.view)) match.workshopStage = queues[req.query.view];
    }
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
    if (kind === 'workshop' && !manage && (method === 'patch' || !workshopRoles.includes(req.accountRole))) return res.status(403).json({ ok: false, error: 'You do not have permission to save this workshop call.' });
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
      if (kind === 'service' && existing && existing.status !== 'Resolved' && data.status === 'Resolved' && awaitingMaterialReceipt(existing.workflow)) {
        return res.status(409).json({ ok: false, error: materialReceiptError });
      }
      if (kind === 'workshop' && method === 'patch' && existing?.workshopStage) {
        return res.status(409).json({ ok: false, error: 'Use the workshop workflow to update this call.' });
      }
      let isLegacyTask = false;
      let legacyExisting = null;
      if (method === 'patch' && !existing) {
        if (kind === 'service' && (await hasCollection(db, 'servicetasks'))) {
          legacyExisting = await db.collection('servicetasks').findOne({ _id });
          isLegacyTask = Boolean(legacyExisting);
        }
        if (!isLegacyTask) return res.status(404).json({ ok: false, error: 'Call not found.' });
      }
      if (isLegacyTask && req.body.assignedToId && data.status !== 'Resolved') {
        const assignment = await serviceAssignment(db, req.body, null, req.accountUserId, now);
        data = await resolveCallEquipment(db, req.body, data, null);
        try { data = { ...data, ...validateCall(data, kind) }; }
        catch (error) { error.status = 400; throw error; }
        const result = await collection.updateOne({ _id }, { $setOnInsert: {
          ...data, ...assignment.fields,
          source: 'servicetasks',
          createdByName: legacyExisting.title || 'Legacy Task',
          createdAt: legacyExisting.createdAt || legacyExisting.dueDate || now,
          ticketRaisedAt: legacyExisting.createdAt || null,
          customerAddress: data.customerAddress || legacyExisting.customerAddress || '',
          customerEmail: data.customerEmail || legacyExisting.customerEmail || '',
          updatedAt: now,
          taskTime: legacyExisting.taskTime || '',
          siteType: data.siteType || (/^onsite$/i.test(legacyExisting.siteType) ? 'Onsite' : /^offsite$/i.test(legacyExisting.siteType) ? 'Offsite' : ''),
          charges: Number(legacyExisting.charges || 0),
          labourCharges: Number(legacyExisting.labourCharges || 0),
          otherCharges: Number(legacyExisting.otherCharges || 0),
          grandTotal: Number(legacyExisting.grandTotal || 0),
          servicePdf: legacyExisting.servicePdf || '',
          legacyStatus: legacyExisting.status || '',
          assignmentHistory: [assignment.history],
        } }, { upsert: true });
        if (result.upsertedCount) await notifyServiceUser(db, assignment.fields.pendingAssigneeId, 'New service call assigned — Please accept', data.customerName, _id);
        return res.json({ ok: true });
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
      if (kind === 'workshop' && method === 'post') {
        data = {
          ...data, status: 'Waiting', assignedTo: '', assignedToId: null, scheduledDate: '',
          workshopStage: 'received', workshopVersion: 0,
          workshop: { receivedAt: now, receiptReference: String(req.body.receiptReference || '').trim().slice(0, 160), receivedCondition: String(req.body.receivedCondition || '').trim().slice(0, 500) },
        };
      }
      if (method === 'post') {
        const creator = await callAccount(db, req.accountUserId);
        await collection.updateOne({ _id }, { $setOnInsert: { ...data, createdBy: req.accountUserId, createdByName: creator?.name || req.accountName || 'User', ...(kind === 'service' ? { ...(assignment?.selfRequest ? { requestedAssigneeName: creator?.name || 'User' } : {}), assignmentHistory: assignment.history ? [assignment.history] : [] } : {}), createdAt: now, updatedAt: now } }, { upsert: true });
      } else { const result = await collection.updateOne({ _id }, { $set: { ...data, updatedAt: now }, ...(assignment?.history ? { $push: { assignmentHistory: { $each: [assignment.history], $slice: -100 } } } : {}) }); if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Call not found.' }); }
      // Tell the assignee when an admin assigns them (they must accept to confirm assignment).
      if (kind === 'service' && assignment?.history && assignment.fields?.pendingAssigneeId) {
        await notifyServiceUser(
          db,
          assignment.fields.pendingAssigneeId,
          'New service call assigned — Please accept',
          `${data.customerName || 'Customer'} · ${data.equipmentName || 'Equipment'}`,
          _id
        );
      } else if (kind === 'service' && assignment?.history && assignment.fields?.assignedToId) {
        await notifyServiceUser(db, assignment.fields.assignedToId, 'New service request assigned', `${data.customerName || 'Customer'} · ${data.equipmentName || 'Equipment'}`, _id);
      }
      res.json({ ok: true });
    } catch (error) { res.status(error.status || 500).json({ ok: false, error: error.status ? error.message : 'Could not save call.' }); }
  });
  return router;
}
