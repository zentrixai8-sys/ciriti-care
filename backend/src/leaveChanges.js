import { ObjectId } from 'mongodb';

export const isEmployee = (role) => ['employee', 'user', 'sales'].includes(role);
export function leaveChanges(body) {
  const validDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(new Date(value).getTime()) && new Date(value).toISOString().slice(0, 10) === value;
  const halfDay = body.halfDay === true;
  if (!validDate(body.fromDate) || (!halfDay && !validDate(body.toDate))) throw new Error('Valid dates are required');
  const fromDate = new Date(body.fromDate), toDate = halfDay ? fromDate : new Date(body.toDate);
  if (toDate < fromDate || !['Casual', 'Sick', 'Earned', 'Unpaid', 'Other'].includes(body.type) || (halfDay && !['First Half', 'Second Half'].includes(body.session))) throw new Error('Invalid leave details');
  return { fromDate, toDate, type: body.type, halfDay, session: halfDay ? body.session : '', reason: String(body.reason || '').trim().slice(0, 2000) };
}

// One atomic leave update applies the decision and records its outcome. Retrying
// after a notification update failure cannot apply the change a second time.
export async function resolveLeaveChange(db, collection, notice, status, reviewerId) {
  if (!['approved', 'rejected'].includes(status)) throw new Error('Approve or reject this request');
  const leaves = db.collection(collection);
  const leave = await leaves.findOne({ _id: new ObjectId(notice.leaveId) });
  const request = leave?.changeRequest;
  if (!request || String(request.id) !== String(notice.requestId)) throw new Error('This request is no longer current');
  if (request.status === status) return leave;
  if (request.status !== 'pending') throw new Error('This request has already been reviewed');
  if (status === 'approved' && new Date(leave.updatedAt || 0).getTime() !== new Date(request.baseUpdatedAt || 0).getTime()) throw new Error('Leave changed since this request. Reject it and ask for a new request.');
  const now = new Date();
  const set = { 'changeRequest.status': status, 'changeRequest.reviewedAt': now, 'changeRequest.reviewedBy': reviewerId };
  if (status === 'approved') {
    Object.assign(set, request.action === 'delete' ? { deletedAt: now } : request.changes, { updatedAt: now });
  }
  const result = await leaves.updateOne({ _id: leave._id, 'changeRequest.id': request.id, 'changeRequest.status': 'pending', ...(status === 'approved' ? { updatedAt: leave.updatedAt } : {}) }, { $set: set });
  if (!result.matchedCount) throw new Error('Request changed. Refresh and try again.');
  return leave;
}

export function leaveDecisionNotice(leave, notice, status) {
  const action = leave.changeRequest.action;
  const approved = status === 'approved';
  return {
    _id: `leave-result-${notice.requestId}`,
    recipientId: String(leave.changeRequest.requestedBy || leave.employeeId),
    category: 'leave', entity: 'leave-result', leaveId: leave._id,
    requestId: notice.requestId, decision: status, action,
    title: `Leave ${action} request ${status}`,
    body: approved
      ? action === 'delete' ? 'Admin approved your delete request. Your leave has been deleted.' : 'Admin approved your edit request. Your requested changes have been applied.'
      : `Admin rejected your ${action} request. Your original leave is unchanged.`,
    requiresApproval: false, status: 'unread',
    createdAt: leave.changeRequest.reviewedAt || new Date(),
  };
}
