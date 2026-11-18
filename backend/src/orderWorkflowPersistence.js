import { isEmployee } from './leaveChanges.js';
export function workflowAccess(role, userId, order, action = 'read') {
  const admin = ['admin','superadmin'].includes(role);
  if (action === 'approval') return admin;
  return admin || (isEmployee(role) && String(order.salesPersonId) === String(userId));
}
export async function saveWorkflowChange(collection, order, patch, action, actor) {
  const { finalizedItems, ...persisted } = patch;
  const result = await collection.updateOne({ _id: order._id, salesPersonId: order.salesPersonId ?? { $exists: false }, workflowRevision: order.workflowRevision ?? { $exists: false }, updatedAt: order.updatedAt ?? { $exists: false } }, {
    $set: persisted, $inc: { workflowRevision: 1 }, $push: { workflowEvents: { action, actorId: actor.id, actorName: actor.name, at: persisted.updatedAt } },
  });
  if (!result.matchedCount) { const error = Error('This order changed. Reload it before trying again.'); error.status = 409; throw error; }
}
