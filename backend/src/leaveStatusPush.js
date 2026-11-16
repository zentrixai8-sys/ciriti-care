import { ObjectId } from 'mongodb';

// Persist the notification together with the decision, before contacting the queue.
export async function applyLeaveStatus(db, collection, id, status) {
  const leaves = db.collection(collection), now = new Date();
  const decision = { eventId: 'leave-status-' + id + '-' + new ObjectId(), status, createdAt: now };
  const leave = await leaves.findOneAndUpdate({ _id: new ObjectId(id), status: { $ne: status } }, {
    $set: { status, updatedAt: now, statusPush: decision },
  }, { returnDocument: 'after', includeResultMetadata: false });
  return leave || await leaves.findOne({ _id: new ObjectId(id) });
}

export async function recoverLeaveStatusPush(db, collection, leave, enqueue, now = new Date()) {
  const decision = leave.statusPush;
  if (!decision?.eventId) return;
  const settings = await db.collection(process.env.MONGODB_APP_SETTINGS_COLLECTION || 'appsettings').findOne({ key: 'notifications' });
  if (leave.employeeId && ['approved', 'rejected'].includes(decision.status) && settings?.notifications?.leave !== false && new Date(decision.createdAt).getTime() + 3 * 86400000 > now.getTime()) {
    await enqueue(decision.eventId, { userIds: [String(leave.employeeId)] }, {
      title: 'Leave ' + decision.status,
      body: 'Your ' + (leave.type || '') + ' leave request has been ' + decision.status + '.',
      tag: 'leave-status-' + leave._id, page: 'leaves',
    });
  }
  // A newer review must never have its notification cleared by an older attempt.
  await db.collection(collection).updateOne({ _id: leave._id, 'statusPush.eventId': decision.eventId }, { $unset: { statusPush: '' } });
}
