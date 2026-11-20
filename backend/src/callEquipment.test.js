import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { getDb, getClient } from './db.js';
import { callCoverage, callCustomerPipeline, callEquipmentPipeline, findCallEquipment, resolveCallEquipment } from './callEquipment.js';
import { callRouter, validateCall } from './routes/calls.js';

const today = '2026-11-19';
const customerId = new ObjectId(), otherId = new ObjectId(), equipmentId = new ObjectId();
const device = { _id: equipmentId, customerId: String(customerId), customerName: 'Sample Hospital', contactPerson: 'Sample Contact', phone: '9876543210', equipmentName: 'Patient monitor', brand: 'Sample brand', serialNumber: 'SN+A.01', contractType: 'Warranty', startDate: new Date('2026-01-01'), endDate: new Date('2026-12-31') };
const base = { customerName: device.customerName, contactPerson: '', phone: '', equipmentName: device.equipmentName, serialNumber: device.serialNumber, assignedTo: '', scheduledDate: '', description: 'Display issue', notes: '', status: 'Open', priority: 'Normal' };

test('warranty and AMC badges respect inclusive dates, upcoming contracts and missing coverage', () => {
  assert.equal(callCoverage(device, today).coverageLabel, 'Under warranty');
  assert.equal(callCoverage({ ...device, contractType: 'AMC', endDate: today }, today).coverageLabel, 'Under AMC');
  assert.equal(callCoverage({ ...device, endDate: '2026-11-18' }, today).coverageStatus, 'expired');
  assert.equal(callCoverage({ ...device, contractType: 'AMC', startDate: '2026-11-20' }, today).coverageStatus, 'upcoming');
  for (const row of [{ ...device, contractType: '' }, { ...device, contractType: 'testing' }, { ...device, endDate: null }, { ...device, startDate: '2027-01-01', endDate: '2026-01-01' }]) assert.equal(callCoverage(row, today).coverageStatus, 'unknown');
  assert.equal(callCoverage({ ...device, contractType: 'Value AMC' }, today).coverageLabel, 'Under VALUE AMC');
});

function memoryDb(devices = [device]) {
  const calls = new Map(), writes = [];
  const callCollection = {
    async findOne({ _id }) { return calls.get(String(_id)) || null; },
    async updateOne({ _id }, update) { const key = String(_id); writes.push(update); if (update.$setOnInsert && !calls.has(key)) calls.set(key, { _id, ...update.$setOnInsert }); if (update.$set && calls.has(key)) calls.set(key, { ...calls.get(key), ...update.$set }); return { matchedCount: calls.has(key) ? 1 : 0 }; },
  };
  return { calls, writes, collection(name) {
    if (['servicecalls', 'workshopcalls'].includes(name)) return callCollection;
    if (name === 'customerequipments') return { aggregate(pipeline) {
      const id = pipeline.find(stage => stage.$match?._id)?.$match._id;
      const serial = pipeline.find(stage => stage.$match?.serialNumber)?.$match.serialNumber;
      const customer = pipeline.find(stage => stage.$match?.customerId)?.$match.customerId;
      let rows = devices.filter(row => (!id || String(row._id) === String(id)) && (!serial?.$regex || new RegExp(serial.$regex, 'i').test(String(row.serialNumber))) && (!customer || String(row.customerId) === customer));
      rows = rows.map(row => ({ ...row })); return { async toArray() { return rows; } };
    } };
    return { async findOne({ _id }) { return String(_id) === String(customerId) ? { _id: customerId, hospitalName: device.customerName, fullName: device.contactPerson, mobile: device.phone } : null; } };
  } };
}

test('S/N resolves canonical product details and ignores forged browser coverage', async () => {
  const db = memoryDb();
  const saved = await resolveCallEquipment(db, { customerId: String(customerId), equipmentId: String(equipmentId), equipmentDetails: { coverageLabel: 'Forged AMC', brand: 'Forged' } }, base, null, today);
  assert.equal(saved.equipmentDetails.brand, device.brand);
  assert.equal(saved.equipmentDetails.coverageLabel, 'Under warranty');
  assert.equal(saved.equipmentDetails.startDate, '2026-01-01');
  assert.equal(String(saved.customerId), String(customerId));
  assert.equal(String(saved.equipmentId), String(equipmentId));
  assert.equal(saved.phone, device.phone);
  const auto = await resolveCallEquipment(db, {}, base, null, today);
  assert.equal(String(auto.equipmentId), String(equipmentId));
  const cleared = await resolveCallEquipment(db, { phone: '', contactPerson: '', equipmentId: String(equipmentId) }, base, null, today);
  assert.equal(cleared.phone, ''); assert.equal(cleared.contactPerson, '');
});

test('different customers, malformed IDs, changed serials and ambiguous serials cannot be silently linked', async () => {
  const db = memoryDb();
  await assert.rejects(resolveCallEquipment(db, { equipmentId: String(equipmentId), customerId: String(otherId) }, base), /different customer/);
  await assert.rejects(resolveCallEquipment(db, { customerId: String(otherId) }, base), /another customer/);
  await assert.rejects(resolveCallEquipment(db, { equipmentId: 'invalid' }, base), /valid equipment/);
  await assert.rejects(resolveCallEquipment(db, { equipmentId: String(equipmentId) }, { ...base, serialNumber: 'OTHER' }), /Serial number changed/);
  await assert.rejects(resolveCallEquipment(memoryDb([device, { ...device, _id: new ObjectId() }]), {}, base), error => error.status === 409);
  const matches = await findCallEquipment(memoryDb([device, { ...device, _id: new ObjectId() }]), { serialNumber: device.serialNumber });
  assert.equal(matches.exactMatchId, null);
});

test('manual unregistered equipment has no inherited AMC and deleted sources retain the saved call snapshot', async () => {
  const manual = await resolveCallEquipment(memoryDb([]), { equipmentDetails: { coverageLabel: 'Under AMC' } }, { ...base, serialNumber: 'UNKNOWN' });
  assert.equal(manual.equipmentDetails, null);
  assert.equal(manual.equipmentId, null);
  const original = { ...base, customerId, equipmentId, equipmentDetails: { ...device, ...callCoverage(device, today) } };
  const preserved = await resolveCallEquipment(memoryDb([]), { equipmentId: String(equipmentId), customerId: String(customerId) }, { ...base, notes: 'Replaced display' }, original);
  assert.equal(preserved.equipmentDetails, original.equipmentDetails);
  assert.equal(preserved.notes, 'Replaced display');
});

const handler = (router, method, path) => router.stack.find(layer => layer.route?.path === path && layer.route.methods[method]).route.stack[0].handle;
async function request(callback, body, id, role = 'admin') {
  const res = { code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
  await callback({ body, query: {}, params: { id }, accountRole: role, accountUserId: String(otherId) }, res); return res;
}
test('call save persists the lookup snapshot, retries safely and preserves it when updating notes', async () => {
  const db = memoryDb(), router = callRouter('service', { database: async () => db });
  const payload = { ...base, requestId: 'call-test-request-0001', customerId: String(customerId), equipmentId: String(equipmentId), equipmentDetails: { coverageLabel: 'Forged' } };
  const post = handler(router, 'post', '/');
  assert.equal((await request(post, payload)).code, 200);
  const stored = [...db.calls.values()][0];
  assert.equal(stored.equipmentDetails.brand, device.brand);
  assert.notEqual(stored.equipmentDetails.coverageLabel, 'Forged');
  assert.equal((await request(post, payload)).code, 200);
  assert.equal(db.writes.length, 1);
  assert.equal((await request(handler(router, 'patch', '/:id'), { ...payload, status: 'Resolved', notes: 'Display replaced' }, String(stored._id))).code, 200);
  assert.equal(db.calls.get(String(stored._id)).notes, 'Display replaced');
  assert.equal(db.calls.get(String(stored._id)).equipmentDetails.brand, device.brand);
  assert.equal((await request(post, { ...payload, requestId: 'call-test-request-0002', customerId: String(new ObjectId()) })).code, 400);
  assert.equal(db.writes.length, 2);
  let allowed = false;
  const denied = { status(code) { this.code = code; return this; }, json() {} };
  router.stack[0].handle({ accountRole: 'employee' }, denied, () => { allowed = true; });
  assert.equal(allowed, true);
  allowed = false;
  callRouter('workshop', { database: async () => db }).stack[0].handle({ accountRole: 'employee' }, denied, () => { allowed = true; });
  assert.equal(allowed, false); assert.equal(denied.code, 403);
  assert.throws(() => validateCall({ ...base, description: '' }, 'service'));
});

test('equipment lookup resolves real MongoDB joins, legacy records, numeric S/N and literal search', { skip: !process.env.MONGODB_URI }, async () => {
  const db = await getDb(), orderId = new ObjectId();
  const customers = [{ _id: customerId, hospitalName: 'Sample Hospital', fullName: 'Dr Sample', mobile: 9876543210 }, { _id: otherId, hospitalName: 'Other Hospital', mobile: '9876500000' }];
  const devices = [
    { ...device, customerId, equipment: device.equipmentName, make: device.brand, contactPerson: '', phone: '' },
    { ...device, _id: new ObjectId(), serialNumber: 'SNXA001', customerId: String(otherId), equipment: 'Other monitor' },
    { _id: new ObjectId(), serialNumber: 12345, hospitalName: ' sample hospital ', equipment: 'Legacy pump', contractType: 'AMC', startDate: new Date('2026-01-01'), endDate: new Date('2026-12-31') },
    { _id: new ObjectId(), serialNumber: 'FROM-ORDER', hospitalName: 'Unregistered hospital', salesOrderId: orderId, equipment: 'Order pump' },
  ];
  const virtual = async (documents, pipeline) => {
    const stages = pipeline.map(stage => {
      if (!stage.$lookup) return stage;
      const lookup = { ...stage.$lookup }, source = lookup.from;
      delete lookup.from;
      const records = source === (process.env.MONGODB_CUSTOMERS_COLLECTION || 'customers') ? customers : [{ _id: orderId, shippingAddress: { phone: '9876512345' } }];
      // Pipeline-only lookups accept virtual fixture documents without database writes.
      if (lookup.localField) lookup.let = { ...lookup.let, fixtureLocal: '$' + lookup.localField };
      lookup.pipeline = [ { $documents: records }, ...(lookup.localField ? [{ $match: { $expr: { $eq: ['$' + lookup.foreignField, '$$fixtureLocal'] } } }] : []), ...(lookup.pipeline || []) ];
      delete lookup.localField; delete lookup.foreignField;
      return { $lookup: lookup };
    });
    const result = await db.command({ aggregate: 1, pipeline: [{ $documents: documents }, ...stages], cursor: {} });
    return result.cursor.firstBatch;
  };
  const exact = await virtual(devices, callEquipmentPipeline({ serialNumber: 'SN+A.01', exact: true }));
  assert.equal(exact.length, 1); assert.equal(exact[0].equipmentName, device.equipmentName);
  assert.equal(exact[0].phone, '9876543210'); assert.equal(exact[0].contactPerson, 'Dr Sample');
  const legacy = await virtual(devices, callEquipmentPipeline({ serialNumber: '12345', customerId: String(customerId), exact: true }));
  assert.equal(legacy.length, 1); assert.equal(legacy[0].customerId, String(customerId));
  assert.equal((await virtual(devices, callEquipmentPipeline({ serialNumber: 'SN+A.01', customerId: String(otherId) }))).length, 0);
  const choices = await virtual(customers, callCustomerPipeline('sample'));
  assert.equal(choices.length, 1); assert.equal(choices[0].phone, '9876543210');
  const fromOrder = await virtual(devices, callEquipmentPipeline({ serialNumber: 'FROM-ORDER', exact: true }));
  assert.equal(fromOrder[0].phone, '9876512345');
  customers.push({ _id: new ObjectId(), hospitalName: 'Sample Hospital', mobile: '1111111111' });
  const ambiguous = await virtual(devices, callEquipmentPipeline({ serialNumber: '12345', exact: true }));
  assert.equal(ambiguous[0].customerId, ''); assert.equal(ambiguous[0].phone, '');
});
after(async () => { if (process.env.MONGODB_URI) await (await getClient()).close(); });
