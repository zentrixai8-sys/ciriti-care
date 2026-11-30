import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { ObjectId } from 'mongodb';
import { quotationMasterSnapshots } from './quotationMaster.js';
import { validateQuotationSignature, quotationSignatureSnapshot, canSignQuotation, resolveQuotationSalesperson } from './quotationSignature.js';

const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aQZ0AAAAASUVORK5CYII=';
const imageUrl = 'https://res.cloudinary.com/example-account/image/upload/v1/criticare/quotation-signatures/signature.png';
const upload = async ({ buffer, folder, contentType }) => {
  assert.equal(buffer.toString('base64'), png.split(',')[1]);
  assert.equal(folder, 'quotation-signatures');
  assert.equal(contentType, 'image/png');
  return { url: imageUrl };
};
const snapshot = (data, salesperson, now, recorder) => quotationSignatureSnapshot(data, salesperson, now, recorder, upload);
const actor = { id: new ObjectId().toString(), name: 'Quotation creator' };
const input = { imageData: png, method: 'drawn', signedBy: 'Someone else', signedById: 'forged', signedAt: '2020-01-01' };

test('signature snapshots show the selected salesperson and record the administrator separately', async () => {
  const now = new Date('2026-11-19T10:00:00Z');
  const salesperson = { id: new ObjectId().toString(), name: 'Assigned salesperson' };
  const saved = await snapshot(validateQuotationSignature(input), salesperson, now, actor);
  assert.equal(saved.imageUrl, imageUrl);
  assert.equal(saved.imageData, undefined);
  assert.equal(saved.method, 'drawn');
  assert.equal(saved.signedBy, salesperson.name);
  assert.equal(saved.signedById, salesperson.id);
  assert.equal(saved.recordedById, actor.id);
  assert.equal(saved.recordedBy, actor.name);
  assert.equal(saved.signedAt, now);
  assert.equal(await snapshot(validateQuotationSignature(null), actor), null);
  await assert.rejects(() => snapshot(validateQuotationSignature(input), {}));
});

test('signature validation rejects URLs, executable image types, oversized and malformed files', () => {
  for (const imageData of ['https://example.com/signature.png', 'data:image/svg+xml;base64,PHN2Zy8+', 'data:image/png;base64,aGVsbG8=', 'data:image/png;base64,' + 'A'.repeat(300000), png.replace('IEND', 'oops') + 'invalid']) {
    assert.throws(() => validateQuotationSignature({ imageData }));
  }
  const oversizedDimensions = Buffer.from(png.split(',')[1], 'base64');
  oversizedDimensions.writeUInt32BE(1201, 16);
  assert.throws(() => validateQuotationSignature({ imageData: `data:image/png;base64,${oversizedDimensions.toString('base64')}` }));
  assert.equal(validateQuotationSignature({ imageData: png, method: 'uploaded' }).method, 'uploaded');
});

test('salespeople can sign only their own quotations, including legacy assigned quotations', () => {
  for (const role of ['employee', 'user', 'sales']) {
    assert.equal(canSignQuotation({ createdBy: actor }, role, actor.id), true);
    assert.equal(canSignQuotation({ employeeId: new ObjectId(actor.id) }, role, actor.id), true);
    assert.equal(canSignQuotation({ employeeId: actor.id, createdBy: { id: 'other' } }, role, actor.id), true);
    assert.equal(canSignQuotation({ employeeId: 'other', createdBy: actor }, role, actor.id), false);
    assert.equal(canSignQuotation({ employeeId: new ObjectId() }, role, actor.id), false);
    assert.equal(canSignQuotation({}, role, ''), false);
  }
  assert.equal(canSignQuotation({}, 'admin', actor.id), true);
  assert.equal(canSignQuotation({}, 'superadmin', actor.id), true);
});

function signatureRoute(row, role = 'employee', employee = { _id: new ObjectId(actor.id), username: actor.name }) {
  const routes = {};
  const source = readFileSync(new URL('./routes/erp.js', import.meta.url), 'utf8');
  const start = source.indexOf("router.patch('/quotations/:id/signature'");
  const end = source.indexOf("router.patch('/quotations/:id/pdf'", start);
  let update;
  vm.runInNewContext(source.slice(start, end), {
    router: { patch: (path, handler) => { routes[path] = handler; } }, ObjectId,
    validateQuotationSignature, quotationSignatureSnapshot: snapshot, canSignQuotation, resolveQuotationSalesperson,
    getDb: async () => ({ collection: name => name === 'employees'
      ? { findOne: async filter => String(filter._id) === String(employee._id) ? employee : null }
      : { findOne: async () => row, updateOne: async (_filter, change) => { update = change; return { matchedCount: 1 }; } } }),
    COL: { quotations: 'quotations', employees: 'employees' }, resolveOrderActor: async () => actor, Date, console,
  });
  return async (body, accountUserId = actor.id) => {
    const res = { code: 200, status(code) { this.code = code; return this; }, json(value) { this.body = value; return this; } };
    await routes['/quotations/:id/signature']({ params: { id: new ObjectId().toString() }, body, accountRole: role, accountUserId }, res);
    return { res, update };
  };
}

test('saving/replacing a signature invalidates the stale PDF without changing quotation amounts', async () => {
  const { res, update } = await signatureRoute({ createdBy: actor })({ signature: input });
  assert.equal(res.code, 200);
  assert.equal(update.$set.signature.signedById, actor.id);
  assert.equal(update.$unset.quotationPdf, '');
  assert.equal(update.$set.taxSummary, undefined);
  const cleared = await signatureRoute({ createdBy: actor })({ signature: null });
  assert.equal(cleared.res.body.signature, null);
  assert.equal(cleared.update.$unset.signature, '');
});

test('an admin adds the assigned salesperson signature, including previously unassigned quotations', async () => {
  const employee = { _id: new ObjectId(), username: 'Assigned sales representative' };
  const assigned = await signatureRoute({ employeeId: employee._id, createdBy: actor }, 'admin', employee)({ signature: input });
  assert.equal(assigned.res.code, 200);
  assert.equal(assigned.update.$set.signature.signedBy, employee.username);
  assert.equal(assigned.update.$set.signature.signedById, employee._id.toString());
  assert.equal(assigned.update.$set.signature.recordedById, actor.id);
  const unassigned = await signatureRoute({ createdBy: actor }, 'admin', employee)({ signature: input, employeeId: employee._id.toString() });
  assert.equal(unassigned.res.code, 200);
  assert.equal(String(unassigned.update.$set.employeeId), String(employee._id));
  const missing = await signatureRoute({ createdBy: actor }, 'admin', employee)({ signature: input });
  assert.equal(missing.res.code, 400);
  assert.equal(missing.update, undefined);
});

test('salesperson names resolve from employee records and employees cannot sign for someone else', async () => {
  const employee = { _id: new ObjectId(actor.id), username: 'Employee name from database' };
  const db = { collection: () => ({ findOne: async () => employee }) };
  const selected = await resolveQuotationSalesperson(db, 'employees', actor.id, { id: new ObjectId().toString(), name: 'Admin' }, 'admin');
  assert.equal(selected.name, employee.username);
  assert.equal((await resolveQuotationSalesperson(db, 'employees', undefined, actor, 'employee')).id, actor.id);
  await assert.rejects(resolveQuotationSalesperson(db, 'employees', new ObjectId().toString(), actor, 'employee'), error => error.status === 403);
  await assert.rejects(resolveQuotationSalesperson({ collection: () => ({ findOne: async () => null }) }, 'employees', actor.id, actor, 'admin'), error => error.status === 400);
});

test('invalid or unauthorized signature requests never write a quotation', async () => {
  const empty = await signatureRoute({ createdBy: actor })({});
  assert.equal(empty.res.code, 400); assert.equal(empty.update, undefined);
  const invalid = await signatureRoute({ createdBy: actor })({ signature: { imageData: 'invalid' } });
  assert.equal(invalid.res.code, 400); assert.equal(invalid.update, undefined);
  const denied = await signatureRoute({ createdBy: actor })({ signature: input }, new ObjectId().toString());
  assert.equal(denied.res.code, 403); assert.equal(denied.update, undefined);
  const missing = await signatureRoute(null)({ signature: input });
  assert.equal(missing.res.code, 404); assert.equal(missing.update, undefined);
});

test('creating a quotation stores an optional signature and the creator, preserving totals and unsigned support', async () => {
  const source = readFileSync(new URL('./routes/erp.js', import.meta.url), 'utf8');
  const start = source.indexOf("router.post('/quotations',");
  const end = source.indexOf("router.patch('/quotations/:id/signature'", start);
  let handler, inserted;
  vm.runInNewContext(source.slice(start, end), {
    router: { post: (_path, callback) => { handler = callback; } }, ObjectId,
    validateQuotationSignature, quotationSignatureSnapshot: snapshot, resolveQuotationSalesperson, quotationMasterSnapshots, Date, console,
    isEmployee: role => ['employee', 'user', 'sales'].includes(role),
    asObjectId: value => ObjectId.isValid(value) ? new ObjectId(value) : null,
    getDb: async () => ({ collection: name => name === 'employees' ? { findOne: async () => ({ _id: new ObjectId(actor.id), username: actor.name }) } : ({
      insertOne: async doc => { inserted = doc; return { insertedId: new ObjectId() }; },
      findOne: async () => inserted,
    }) }),
    COL: { quotations: 'quotations', employees: 'employees' }, resolveOrderActor: async () => actor,
    nextQuotationNo: async () => 'CCME-QA-1', clean: value => value,
  });
  const call = async signature => {
    inserted = undefined;
    const res = { code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
    await handler({ body: { customer: { customerName: 'QA Hospital' }, products: [{ productName: 'Monitor', quantity: 2, price: 1000 }], gstPercentage: 18, signature }, accountUserId: actor.id, accountRole: 'employee' }, res);
    return res;
  };
  const signed = await call(input);
  assert.equal(signed.code, 201);
  assert.equal(inserted.signature.signedById, actor.id);
  assert.equal(inserted.signature.imageUrl, imageUrl);
  assert.equal(inserted.signature.imageData, undefined);
  assert.equal(inserted.createdBy.id, actor.id);
  assert.equal(inserted.taxSummary.grandTotal, 2360);
  assert.equal((await call(null)).code, 201);
  assert.equal(inserted.signature, undefined);
  assert.equal(inserted.taxSummary.grandTotal, 2360);
  assert.equal((await call({ imageData: 'invalid' })).code, 400);
  assert.equal(inserted, undefined);
});
