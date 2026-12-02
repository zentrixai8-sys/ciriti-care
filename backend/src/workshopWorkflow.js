import { ObjectId } from 'mongodb';
import { callAccount, callAdmin, callAssignees } from './serviceCallWorkflow.js';

export const workshopRoles = ['employee', 'user', 'sales'];

export function workshopScope(req) {
  if (callAdmin(req.accountRole)) return {};
  if (req.accountRole === 'inventory') return { workshopStage: 'parts_requested' };
  const id = String(req.accountUserId);
  return { assignedToId: { $in: ObjectId.isValid(id) ? [id, new ObjectId(id)] : [] } };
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

export function registerWorkshopRoutes(router, database, collectionName) {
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
  const allowed = (permission, ...stages) => {
    if (!permission) fail(403, 'You cannot perform this workshop action.');
    if (!stages.includes(stage)) fail(409, 'This action is unavailable at the current stage.');
  };
  const notes = (label) => required(input.notes, label);
  const step = (next, status, fields = {}) => ({ stage: next, status, fields });

  switch (input.action) {
    case 'assign':
      allowed(admin, 'received', 'assigned');
      return step('assigned', 'Active', { ...await activeEngineer(db, input.engineerId), assignedAt: now });
    case 'request_approval':
      allowed(engineer, 'assigned', 'parts_received');
      return step('approval_requested', 'Hold', { 'workshop.repairPlan': notes('Diagnosis and repair plan'), 'workshop.approvedAt': null });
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
    case 'receive_parts':
      allowed(admin || role === 'inventory', 'parts_requested');
      return step('parts_received', 'Active', {
        'workshop.partsIndent.receivedAt': now,
        'workshop.partsIndent.receiptReference': notes('Store receipt or issue reference'),
      });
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
    case 'close_installation':
      allowed(engineer, 'installation');
      return step('completed', 'Completed', {
        'workshop.installationReport': notes('Installation report'),
        'workshop.invoiceDeposit': required(input.invoiceDeposit, 'Invoice deposit reference or acknowledgement', 500),
        'workshop.closedAt': now,
      });
    default:
      fail(400, 'Choose a valid workshop action.');
  }
}
