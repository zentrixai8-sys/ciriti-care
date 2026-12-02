import assert from 'node:assert/strict';
import test from 'node:test';
import { ObjectId } from 'mongodb';
import { workshopScope, workshopTransition } from './workshopWorkflow.js';

const repair = new ObjectId(), installer = new ObjectId(), admin = new ObjectId(), store = new ObjectId();
const buyer = new ObjectId();
const staff = [repair, installer].map((_id, index) => ({ _id, name: index ? 'Installer' : 'Repair engineer', role: 'employee' }));
const invoice = { _id: new ObjectId(), invoiceNo: 12, buyer: { customerId: buyer, name: 'Hospital' } };
const db = { collection: name => ({ findOne: async filter => name === 'billings'
  ? (filter.invoiceNo === invoice.invoiceNo ? invoice : null)
  : (staff.find(person => person._id.equals(filter._id)) || null) }) };

function fixture() {
  const row = { customerName: 'Hospital', customerId: buyer, status: 'Waiting' };
  const apply = async (role, id, action, fields = {}) => {
    const result = await workshopTransition(db, row, { action, ...fields }, role, id, new Date());
    row.workshopStage = result.stage;
    row.status = result.status;
    for (const [key, value] of Object.entries(result.fields)) {
      const parts = key.split('.');
      const leaf = parts.pop();
      const parent = parts.reduce((node, part) => (node[part] ??= {}), row);
      parent[leaf] = value;
    }
  };
  return { row, apply };
}

test('workshop flow waits for spares and approval, bills, then closes after installation and invoice deposit', async () => {
  const { row, apply } = fixture();
  await apply('admin', admin, 'assign', { engineerId: String(repair) });
  await assert.rejects(apply('employee', installer, 'request_parts', { notes: 'Seal x 1' }), { status: 403 });
  await apply('employee', repair, 'request_parts', { notes: 'Seal x 1' });
  assert.equal(row.status, 'Hold');
  assert.deepEqual(workshopScope({ accountRole: 'inventory' }), { workshopStage: 'parts_requested' });
  await assert.rejects(apply('employee', repair, 'submit_report', { notes: 'Repair complete' }), { status: 409 });
  await apply('inventory', store, 'receive_parts', { notes: 'Issue slip 32' });
  await assert.rejects(apply('employee', repair, 'submit_report', { notes: 'Repair complete' }), { status: 409 });
  await apply('employee', repair, 'request_approval', { notes: 'Replace pump seal' });
  await apply('admin', admin, 'approve');
  await apply('employee', repair, 'submit_report', { notes: 'Replaced seal and tested pump' });
  await assert.rejects(apply('admin', admin, 'link_invoice', { invoiceNo: 99 }), { status: 400 });
  await apply('admin', admin, 'link_invoice', { invoiceNo: 12 });
  await apply('admin', admin, 'assign_installation', { engineerId: String(installer), visitDate: '2026-12-09' });
  await assert.rejects(apply('employee', repair, 'close_installation', { notes: 'Installed', invoiceDeposit: 'Receipt 7' }), { status: 403 });
  await assert.rejects(apply('employee', installer, 'close_installation', { notes: 'Installed' }), { status: 400 });
  await apply('employee', installer, 'close_installation', { notes: 'Installed', invoiceDeposit: 'Receipt 7' });
  assert.equal(row.status, 'Completed');
  assert.equal(row.workshop.repairEngineer, 'Repair engineer');
  assert.equal(row.workshop.invoiceDeposit, 'Receipt 7');
});

test('approved repair with spares available can close through tracked courier dispatch', async () => {
  const { row, apply } = fixture();
  await apply('admin', admin, 'assign', { engineerId: String(repair) });
  await apply('employee', repair, 'request_approval', { notes: 'Replace seal from existing spares' });
  await apply('admin', admin, 'approve');
  await apply('employee', repair, 'submit_report', { notes: 'Repair complete' });
  await apply('admin', admin, 'link_invoice', { invoiceNo: 12 });
  await apply('admin', admin, 'plan_courier');
  await assert.rejects(apply('admin', admin, 'confirm_courier', { courier: 'Courier' }), { status: 400 });
  await apply('admin', admin, 'confirm_courier', { courier: 'Courier', trackingNumber: 'AWB-123' });
  assert.equal(row.status, 'Completed');
  assert.equal(row.workshop.trackingNumber, 'AWB-123');
});
