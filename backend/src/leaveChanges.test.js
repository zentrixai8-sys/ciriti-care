import test from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { leaveChanges, resolveLeaveChange, leaveDecisionNotice } from './leaveChanges.js';

function fixture(action = 'edit') {
  const id = new ObjectId(), requestId = new ObjectId(), updatedAt = new Date('2026-11-16T10:00:00.001Z');
  const leave = { _id: id, updatedAt, reason: 'Original', status: 'approved', changeRequest: { id: requestId, action, status: 'pending', baseUpdatedAt: updatedAt, changes: { reason: 'Requested' } } };
  let writes = 0;
  const db = { collection: () => ({ findOne: async () => leave, updateOne: async (filter, update) => {
    assert.equal(filter['changeRequest.status'], 'pending');
    assert.equal(String(filter['changeRequest.id']), String(requestId));
    writes++;
    for (const [key, value] of Object.entries(update.$set)) {
      if (key.startsWith('changeRequest.')) leave.changeRequest[key.split('.')[1]] = value;
      else leave[key] = value;
    }
    return { matchedCount: 1 };
  } }) };
  return { db, leave, notice: { leaveId: id, requestId }, writes: () => writes };
}

test('validates edit details and rejects invalid dates and reversed ranges', () => {
  const body = { type: 'Casual', fromDate: '2026-11-16', toDate: '2026-11-18', reason: 'Updated' };
  assert.equal(leaveChanges(body).reason, 'Updated');
  assert.throws(() => leaveChanges({ ...body, fromDate: '2026-02-30' }));
  assert.throws(() => leaveChanges({ ...body, toDate: '2026-11-15' }));
  assert.throws(() => leaveChanges({ ...body, halfDay: true, session: 'invalid' }));
});
test('approval applies edit once while preserving leave approval status', async () => {
  const f = fixture();
  assert.equal(f.leave.reason, 'Original');
  await resolveLeaveChange(f.db, 'leaves', f.notice, 'approved', 'admin');
  assert.equal(f.leave.reason, 'Requested');
  assert.equal(f.leave.status, 'approved');
  await resolveLeaveChange(f.db, 'leaves', f.notice, 'approved', 'admin');
  assert.equal(f.writes(), 1);
});
test('rejecting a delete keeps the original leave', async () => {
  const f = fixture('delete');
  await resolveLeaveChange(f.db, 'leaves', f.notice, 'rejected', 'admin');
  assert.equal(f.leave.deletedAt, undefined);
  assert.equal(f.leave.reason, 'Original');
  await assert.rejects(resolveLeaveChange(f.db, 'leaves', f.notice, 'approved', 'admin'));
});
test('approved deletion is atomic and retryable', async () => {
  const f = fixture('delete');
  await resolveLeaveChange(f.db, 'leaves', f.notice, 'approved', 'admin');
  assert.ok(f.leave.deletedAt instanceof Date);
  assert.equal(f.leave.changeRequest.status, 'approved');
  await resolveLeaveChange(f.db, 'leaves', f.notice, 'approved', 'admin');
  assert.equal(f.writes(), 1);
});
test('stale requests, changed records and non-decision statuses cannot apply edits', async () => {
  const f = fixture();
  await assert.rejects(resolveLeaveChange(f.db, 'leaves', { ...f.notice, requestId: new ObjectId() }, 'approved', 'admin'));
  await assert.rejects(resolveLeaveChange(f.db, 'leaves', f.notice, 'read', 'admin'));
  f.leave.updatedAt = new Date('2026-11-16T10:00:00.002Z');
  await assert.rejects(resolveLeaveChange(f.db, 'leaves', f.notice, 'approved', 'admin'));
  assert.equal(f.leave.reason, 'Original');
  assert.equal(f.writes(), 0);
});

test('every edit/delete decision targets the requester with the correct outcome', () => {
  for (const action of ['edit', 'delete']) {
    for (const status of ['approved', 'rejected']) {
      const f = fixture(action);
      f.leave.changeRequest.requestedBy = 'requesting-employee';
      f.leave.employeeId = 'another-employee';
      const result = leaveDecisionNotice(f.leave, f.notice, status);
      assert.equal(result.recipientId, 'requesting-employee');
      assert.equal(result.decision, status);
      assert.ok(result.title.includes(action) && result.title.includes(status));
      assert.match(result.body, status === 'rejected' ? /unchanged/ : action === 'delete' ? /deleted/ : /applied/);
      assert.equal(leaveDecisionNotice(f.leave, f.notice, status)._id, result._id);
    }
  }
});

test('retrying a reviewed request still returns the leave for result notification recovery', async () => {
  const f = fixture('delete');
  await resolveLeaveChange(f.db, 'leaves', f.notice, 'approved', 'admin');
  const reviewed = await resolveLeaveChange(f.db, 'leaves', f.notice, 'approved', 'admin');
  assert.equal(reviewed._id, f.leave._id);
  assert.equal(f.writes(), 1);
});
