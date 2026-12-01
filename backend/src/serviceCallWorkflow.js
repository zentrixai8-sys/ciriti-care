import { ObjectId } from 'mongodb';

export const callAdmin = role => ['admin', 'superadmin'].includes(role);
const staffRoles = ['employee', 'user', 'sales'];
const sources = () => [[process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees', 'employee'], [process.env.MONGODB_USERS_COLLECTION || 'users', 'client'], [process.env.MONGODB_ADMINS_COLLECTION || 'admins', 'admin']];
const projection = { username: 1, fullName: 1, name: 1, email: 1, empCode: 1, role: 1, status: 1, department: 1 };
const name = row => String(row.username || row.fullName || row.name || row.email || 'User').trim();
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
export async function callAccount(db, id) {
  if (!ObjectId.isValid(String(id))) return null;
  for (const [collection, role] of sources()) {
    const row = await db.collection(collection).findOne({ _id: new ObjectId(String(id)) }, { projection });
    if (row) return { ...row, role: row.role || role, name: name(row) };
  }
  return null;
}
export async function callAssignees(db, query = '') {
  const text = String(query).trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rows = await Promise.all(sources().slice(0, 2).map(async ([collection, fallback]) => {
    const filter = { status: { $nin: ['inactive', 'disabled'] }, $and: [{ $or: [{ role: { $in: staffRoles } }, ...(fallback === 'employee' ? [{ role: { $exists: false } }, { role: null }, { role: '' }] : [])] }] };
    if (text) filter.$and.push({ $or: ['username', 'name', 'fullName', 'email', 'empCode'].map(key => ({ [key]: { $regex: text, $options: 'i' } })) });
    return db.collection(collection).find(filter, { projection }).sort({ username: 1, name: 1, _id: 1 }).limit(50).toArray();
  }));
  return rows.flat().map(row => ({ _id: String(row._id), name: name(row), department: String(row.department || ''), empCode: String(row.empCode || '') })).sort((a, b) => a.name.localeCompare(b.name));
}
export function serviceCallScope(req) {
  if (callAdmin(req.accountRole)) return {};
  const id = String(req.accountUserId);
  if (!ObjectId.isValid(id)) fail(401, 'Please log in again.');
  const owner = { createdBy: { $in: [id, new ObjectId(id)] } };
  const assigned = { $or: [{ assignedToId: { $in: [id, new ObjectId(id)] } }, { pendingAssigneeId: { $in: [id, new ObjectId(id)] } }] };
  return req.query.view === 'raised' ? owner : req.query.view === 'assigned' ? assigned : { $or: [owner, assigned] };
}
export function serviceCallView(row, req) {
  const canManage = callAdmin(req.accountRole);
  const canUpdate = row.assignmentStatus !== 'pending_acceptance' && (canManage || (!!row.assignedToId && String(row.assignedToId) === String(req.accountUserId)));
  return { ...row, canManage, canUpdate };
}
export async function serviceAssignment(db, body, existing, actor, now) {
  const currentTarget = String(existing?.assignedToId || existing?.pendingAssigneeId || '');
  const id = body.assignedToId === undefined ? currentTarget : String(body.assignedToId || '').trim();
  if (!id && body.assignedTo && (!existing || body.assignedToId !== undefined)) fail(400, 'Select a sales person from the list.');
  let assigneeName = body.assignedToId === undefined ? (existing?.assignedTo || existing?.pendingAssigneeName || '') : '';
  if (id) {
    const account = await callAccount(db, id);
    if (!account || !staffRoles.includes(account.role) || ['inactive', 'disabled'].includes(account.status)) fail(400, 'Choose an active employee or sales person.');
    assigneeName = account.name;
  }
  const unconfirmedAssignment = Boolean(
    id && body.assignedToId !== undefined && existing?.assignedToId &&
    existing.status !== 'Resolved' && !['accepted', 'approved'].includes(existing.assignmentStatus)
  );
  const changed = id !== currentTarget || unconfirmedAssignment;
  if (!changed) {
    return {
      fields: {
        assignedToId: existing?.assignedToId || null,
        assignedTo: existing?.assignedTo || '',
        ...(existing?.pendingAssigneeId ? { pendingAssigneeId: existing.pendingAssigneeId, pendingAssigneeName: existing.pendingAssigneeName || '', assignmentStatus: existing.assignmentStatus || 'pending_acceptance' } : {}),
      },
      history: null,
    };
  }
  if (!id) {
    return {
      fields: { assignedToId: null, assignedTo: '', pendingAssigneeId: null, pendingAssigneeName: '', assignmentStatus: '' },
      history: { assignedToId: null, assignedTo: '', assignedBy: actor, at: now },
    };
  }
  return {
    fields: {
      assignedToId: null,
      assignedTo: '',
      pendingAssigneeId: id,
      pendingAssigneeName: assigneeName,
      pendingAssignedAt: now,
      pendingAssignedBy: actor,
      assignmentStatus: 'pending_acceptance',
    },
    history: { pendingAssigneeId: id, pendingAssigneeName: assigneeName, assignedBy: actor, at: now, status: 'pending_acceptance' },
  };
}
