import test from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { applyLeaveStatus, recoverLeaveStatusPush } from './leaveStatusPush.js';

function fixture(status = 'approved') {
  const leave = { _id: new ObjectId(), employeeId: new ObjectId(), type: 'Casual', status, statusPush: { eventId: 'decision-1', status, createdAt: new Date() } };
  let cleared = false;
  const db = { collection: name => name === 'leaves' ? {
    updateOne: async (filter) => { assert.equal(filter['statusPush.eventId'], 'decision-1'); cleared = true; },
  } : { findOne: async () => ({ notifications: { leave: true } }) } };
  return { leave, db, cleared: () => cleared };
}
for (const status of ['approved', 'rejected']) test(status + ' notifies only the leave owner and links to My Leaves', async () => {
  const f = fixture(status); let sent = 0;
  await recoverLeaveStatusPush(f.db, 'leaves', f.leave, async (id, target, payload) => {
    sent++; assert.equal(id, 'decision-1'); assert.deepEqual(target, { userIds: [String(f.leave.employeeId)] });
    assert.equal(payload.page, 'leaves'); assert.equal(payload.title, 'Leave ' + status);
  });
  assert.equal(sent, 1); assert.equal(f.cleared(), true);
});
test('queue failure retains the decision for a successful retry', async () => {
  const f = fixture();
  await assert.rejects(recoverLeaveStatusPush(f.db, 'leaves', f.leave, async () => { throw Error('Queue unavailable'); }));
  assert.equal(f.cleared(), false);
  await recoverLeaveStatusPush(f.db, 'leaves', f.leave, async () => {});
  assert.equal(f.cleared(), true);
});
test('pending status never sends an approval or rejection alert', async () => {
  const f = fixture('pending');
  await recoverLeaveStatusPush(f.db, 'leaves', f.leave, async () => assert.fail('Should not send'));
  assert.equal(f.cleared(), true);
});
test('decision and retry marker are saved atomically; repeated status does not rewrite', async () => {
  const id = new ObjectId(); let record = { _id: id, employeeId: new ObjectId(), status: 'pending' }, writes = 0;
  const db = { collection: () => ({ findOneAndUpdate: async (filter, update) => {
    if (record.status === filter.status.$ne) return null;
    writes++; Object.assign(record, update.$set); return record;
  }, findOne: async () => record }) };
  const saved = await applyLeaveStatus(db, 'leaves', String(id), 'approved');
  assert.equal(saved.statusPush.status, 'approved'); assert.ok(saved.statusPush.eventId);
  await applyLeaveStatus(db, 'leaves', String(id), 'approved'); assert.equal(writes, 1);
  const oldId = saved.statusPush.eventId;
  await applyLeaveStatus(db, 'leaves', String(id), 'rejected');
  assert.notEqual(record.statusPush.eventId, oldId); assert.equal(writes, 2);
});
