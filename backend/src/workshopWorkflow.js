import { ObjectId } from 'mongodb';
import { callAccount, callAdmin, callAssignees } from './serviceCallWorkflow.js';

export const workshopRoles = ['employee', 'user', 'sales'];

export function workshopScope(req) {
  if (callAdmin(req.accountRole)) return {};
  if (req.accountRole === 'inventory') return { workshopStage: 'parts_requested' };
  const id = String(req.accountUserId);
  const ids = ObjectId.isValid(id) ? [id, new ObjectId(id)] : [];
  return { $or: ['createdBy', 'assignedToId', 'pendingAssigneeId'].map(field => ({ [field]: { $in: ids } })) };
}

const text = (value, max = 5000) => String(value ?? '').trim().slice(0, max);
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const required = (value, label, max) => text(value, max) || fail(400, `${label} is required.`);
const activeEngineer = async (db, id) => {
  const account = await callAccount(db, id);
  if (!account || !workshopRoles.includes(account.role) || ['inactive', 'disabled'].includes(account.status)) {
    fail(400, 'Select an active engineer.');
  }
  return { assignedToId: String(account._id), assignedTo: account.name };
};

export function registerWorkshopRoutes(router, database, collectionName, notifyAssignment) {
  router.get('/assignees', async (req, res) => {
    if (!callAdmin(req.accountRole)) return res.status(403).json({ ok: false, error: 'Only administrators can assign engineers.' });
    try { res.json({ ok: true, rows: await callAssignees(await database(), req.query.q) }); }
    catch { res.status(500).json({ ok: false, error: 'Could not load engineers.' }); }
  });
  router.patch('/:id/workflow', async (req, res) => {
    try {
      if (!ObjectId.isValid(req.params.id)) fail(400, 'Invalid workshop call.');
      const db = await database(), collection = db.collection(collectionName);
      const match = { _id: new ObjectId(req.params.id), ...workshopScope(req) };
      const row = await collection.findOne(match);
      if (!row) fail(404, 'Workshop call not found.');
      const input = req.body || {};
      const now = new Date();
      const by = req.accountName || (await callAccount(db, req.accountUserId))?.name || req.accountRole;
      const update = await workshopTransition(db, row, input, req.accountRole, req.accountUserId, now);
      const version = row.workshopVersion ?? null;
      const result = await collection.updateOne({ ...match, workshopVersion: version }, {
        $set: { ...update.fields, workshopStage: update.stage, status: update.status, updatedAt: now },
        $inc: { workshopVersion: 1 },
        $push: { workshopHistory: { at: now, by, stage: update.stage, action: input.action } },
      });
      if (!result.matchedCount) fail(409, 'This call changed. Reopen it and try again.');
      if (input.action === 'assign') await notifyAssignment(db, update.fields.pendingAssigneeId, row);
      if (input.action === 'assign_installation') await notifyAssignment(db, update.fields.assignedToId, row, 'Workshop installation assigned');
      res.json({ ok: true, row: await collection.findOne({ _id: row._id }) });
    } catch (error) {
      res.status(error.status || 500).json({ ok: false, error: error.status ? error.message : 'Could not update the workshop call.' });
    }
  });
}

export async function workshopTransition(db, row, input, role, userId, now) {
  const stage = row.workshopStage || (row.status === 'Completed' ? 'completed' : 'received');
  const admin = callAdmin(role);
  const engineer = workshopRoles.includes(role) && String(row.assignedToId) === String(userId);
  const pendingEngineer = workshopRoles.includes(role) && !!row.pendingAssigneeId && String(row.pendingAssigneeId) === String(userId);
  const clearPending = { pendingAssigneeId: null, pendingAssigneeName: '' };
  const allowed = (permission, ...stages) => {
    if (!permission) fail(403, 'You cannot perform this workshop action.');
    if (!stages.includes(stage)) fail(409, 'This action is unavailable at the current stage.');
  };
  const notes = (label) => required(input.notes, label);
  const step = (next, status, fields = {}) => ({ stage: next, status, fields });

  switch (input.action) {
    case 'assign': {
      allowed(admin, 'received', 'awaiting_acceptance', 'assigned');
      const target = await activeEngineer(db, input.engineerId);
      return step('awaiting_acceptance', 'Waiting', {
        assignedToId: null, assignedTo: '', assignedAt: null,
        pendingAssigneeId: target.assignedToId, pendingAssigneeName: target.assignedTo,
        assignmentStatus: 'pending_acceptance',
      });
    }
    case 'accept_assignment':
      allowed(pendingEngineer, 'awaiting_acceptance');
      return step('assigned', 'Active', {
        ...clearPending, assignedToId: String(userId), assignedTo: row.pendingAssigneeName,
        assignedAt: now, assignmentStatus: 'accepted',
      });
    case 'decline_assignment':
      allowed(pendingEngineer, 'awaiting_acceptance');
      return step('received', 'Waiting', { ...clearPending, assignmentStatus: 'declined' });
    case 'request_approval': {
      allowed(engineer, 'assigned', 'parts_received');
      const num = (v) => { const n = Number(v || 0); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0; };
      const serviceCharges = num(input.serviceCharges);
      const otherCharges = num(input.otherCharges);
      const rawParts = Array.isArray(input.parts) ? input.parts : [];
      const approvalParts = rawParts
        .slice(0, 50)
        .map((p) => ({
          partName: text(p?.partName).slice(0, 160),
          itemName: text(p?.itemName).slice(0, 160),
          qty: Math.max(1, Math.floor(Number(p?.qty) || 1)),
          amount: num(p?.amount),
        }))
        .filter((p) => p.partName || p.itemName || p.amount > 0);
      const partsTotal = approvalParts.reduce((sum, p) => sum + p.amount, 0);
      const estimatedTotal = Math.round((serviceCharges + otherCharges + partsTotal) * 100) / 100;
      return step('approval_requested', 'Hold', {
        'workshop.repairPlan': notes('Diagnosis and repair plan'),
        'workshop.serviceCharges': serviceCharges,
        'workshop.otherCharges': otherCharges,
        'workshop.approvalParts': approvalParts,
        'workshop.estimatedTotal': estimatedTotal,
        'workshop.approvedAt': null,
      });
    }
    case 'approve':
      allowed(admin, 'approval_requested');
      return step('approved', 'Active', { 'workshop.approvedAt': now, 'workshop.approvalNote': text(input.notes) });
    case 'return_for_review':
      allowed(admin, 'approval_requested');
      return step('assigned', 'Active', { 'workshop.approvalNote': notes('Review feedback') });
    case 'request_parts':
      allowed(engineer, 'assigned', 'approved', 'parts_received');
      return step('parts_requested', 'Hold', {
        'workshop.partsIndent': { items: notes('Spare parts and quantities'), requestedAt: now, requestedBy: String(userId) },
      });
    case 'receive_parts': {
      allowed(admin || role === 'inventory', 'parts_requested');
      if (input.workshopIndentAt) {
        const requestedAt = row.workshop?.partsIndent?.requestedAt;
        if (!requestedAt || new Date(requestedAt).toISOString() !== input.workshopIndentAt) fail(409, 'This workshop indent changed. Reopen it and try again.');
        const issued = await db.collection('storeitems').findOne({ movements: { $elemMatch: {
          type: 'outward', referenceKind: 'workshop', referenceId: String(row._id), workshopIndentAt: input.workshopIndentAt,
        } } }, { projection: { _id: 1 } });
        if (!issued) fail(409, 'Record Stock OUT before releasing this indent.');
      }
      return step('parts_received', 'Active', {
        'workshop.partsIndent.receivedAt': now,
        'workshop.partsIndent.receiptReference': notes('Store receipt or issue reference'),
      });
    }
    case 'submit_report':
      allowed(engineer, 'approved', 'parts_received');
      if (!row.workshop?.approvedAt) fail(409, 'Request repair approval before submitting the report.');
      return step('billing', 'Waiting', {
        'workshop.repairReport': notes('Completed repair report'),
        'workshop.reportSubmittedAt': now,
        'workshop.repairEngineer': row.assignedTo,
      });
    case 'link_invoice': {
      allowed(admin, 'billing');
      const invoiceNo = Number(input.invoiceNo);
      if (!Number.isSafeInteger(invoiceNo) || invoiceNo < 1) fail(400, 'Enter the invoice number created in Billing.');
      const invoice = await db.collection(process.env.MONGODB_BILLINGS_COLLECTION || 'billings').findOne({ invoiceNo });
      if (!invoice) fail(400, 'Invoice not found in Billing.');
      const normalize = value => text(value).toLowerCase().replace(/\s+/g, ' ');
      const sameBuyer = row.customerId && invoice.buyer?.customerId
        ? String(row.customerId) === String(invoice.buyer.customerId)
        : normalize(row.customerName) === normalize(invoice.buyer?.name);
      if (!sameBuyer) fail(400, 'The invoice buyer must match the workshop customer.');
      return step('invoiced', 'Waiting', { 'workshop.invoice': { id: String(invoice._id), number: invoiceNo, date: invoice.invoiceDate } });
    }
    case 'bill_made': {
      allowed(admin || role === 'accounts', 'billing');
      const invoiceUrl = text(input.invoiceUrl).slice(0, 1000);
      const invoiceNo = text(input.invoiceNo).slice(0, 80);
      const fields = {
        'workshop.billMadeAt': now,
        'workshop.billMadeBy': String(userId),
      };
      if (invoiceUrl) fields['workshop.invoiceUrl'] = invoiceUrl;
      if (invoiceNo) fields['workshop.invoiceRef'] = invoiceNo;
      if (invoiceNo || invoiceUrl) {
        fields['workshop.invoice'] = { number: invoiceNo || 'Uploaded', url: invoiceUrl || undefined, date: now };
      }
      return step('invoiced', 'Waiting', fields);
    }
    case 'plan_courier':
      allowed(admin, 'invoiced');
      return step('courier', 'Waiting', { 'workshop.dispatchInstructions': text(input.notes) });
    case 'confirm_courier':
      allowed(admin, 'courier');
      return step('completed', 'Completed', {
        'workshop.courier': required(input.courier, 'Courier name', 160),
        'workshop.trackingNumber': required(input.trackingNumber, 'Tracking number', 160),
        'workshop.closedAt': now,
      });
    case 'assign_installation': {
      allowed(admin, 'invoiced');
      const date = text(input.visitDate, 10);
      const parsed = new Date(date);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) fail(400, 'Enter a valid installation date.');
      return step('installation', 'Active', {
        ...await activeEngineer(db, input.engineerId), assignedAt: now, scheduledDate: date,
        'workshop.installationInstructions': text(input.notes),
      });
    }
    case 'close_ticket':
      allowed(admin, 'invoiced');
      return step('completed', 'Completed', {
        'workshop.installationReport': text(input.notes) || 'Closed without installation',
        'workshop.closedAt': now,
      });
    case 'close_installation':
      allowed(engineer, 'installation');
      return step('completed', 'Completed', {
        'workshop.installationReport': notes('Installation report'),
        'workshop.installationPhotoUrl': text(input.installationPhotoUrl, 1000),
        'workshop.invoiceDeposit': text(input.invoiceDeposit, 500),
        'workshop.closedAt': now,
      });
    default:
      fail(400, 'Choose a valid workshop action.');
  }
}
