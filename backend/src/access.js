import { employeePageAccess } from './pageAccess.js';
import { ObjectId } from 'mongodb';
import { getDb } from './db.js';
import { tokenHash } from './push.js';

const endpoints = {
  hr: ['expenses', 'career-jobs', 'team', 'employees', 'attendance', 'leaves', 'payroll', 'payslips'],
  sales: ['customer-equipment', 'enquiries', 'customers', 'customers-list', 'quotations', 'sales-orders', 'targets', 'sales-visits', 'follow-ups', 'visits', 'gps-logs', 'tasks', 'broadcasts'],
  accounts: ['expenses', 'billings', 'payment-followups', 'company-settings', 'workshop-calls'],
  inventory: ['products', 'parts', 'store-management', 'workshop-calls'],
};
export function canAccess(role, path, method = 'GET', pages) {
  if (path.split('/')[1] === 'reports') return method === 'GET' && ['admin', 'superadmin', 'employee', 'user', 'sales'].includes(role);
  if (path.split('/')[1] === 'training-videos' && method === 'GET' && ['admin','superadmin','employee','user','sales','hr','accounts','inventory'].includes(role)) return true;
  const permission = employeePageAccess(role, path, method, pages);
  if (permission !== null) return permission;
  if (role === 'user') role = 'sales';
  if (role === 'hr' && method === 'GET' && path === '/user-management/departments') return true;
  if (['admin', 'superadmin', 'employee'].includes(role)) return true;
  const resource = path.split('/').filter(Boolean)[0];
  if (resource === 'push') return true;
  if (path === '/settings/ui' && method === 'GET') return true;
  if (path === '/settings/department-dashboards' && method === 'GET') return true;
  if (path === '/notification-summary' && method === 'GET' || path === '/notification-summary/dismiss' && method === 'POST') return true;
  if (endpoints[role]?.includes(resource)) return true;
  const lookups = {
    sales: ['employees', 'products-list', 'company-settings'],
    accounts: ['employees', 'customers', 'customers-list', 'products-list', 'quotations', 'sales-orders'],
    inventory: ['products-list'],
  };
  return method === 'GET' && !!lookups[role]?.includes(resource);
}

export async function departmentAccess(req, res, next) {
  if (req.path === '/push/config') return next();
  const token = req.get('authorization')?.replace(/^Bearer /, '');
  if (!token) return res.status(401).json({ ok: false, error: 'Please log in again.' });
  try {
    const db = await getDb();
    const session = await db.collection('pushsessions').findOne({ tokenHash: tokenHash(token), expiresAt: { $gt: new Date() } });
    if (!session || !ObjectId.isValid(session.userId)) return res.status(401).json({ ok: false, error: 'Session expired. Please log in again.' });
    let account;
    for (const [collection, fallback] of [[process.env.MONGODB_USERS_COLLECTION || 'users', 'client'], [process.env.MONGODB_ADMINS_COLLECTION || 'admins', 'admin'], [process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees', 'employee']]) {
      account = await db.collection(collection).findOne({ _id: new ObjectId(session.userId) }, { projection: { role: 1, status: 1, pageAccess: 1, department: 1 } });
      if (account) { account.role ||= fallback; break; }
    }
    if (!account || ['inactive', 'disabled'].includes(account.status)) return res.status(401).json({ ok: false, error: 'Account is unavailable.' });
    if (!canAccess(account.role, req.path, req.method, account.pageAccess)) return res.status(403).json({ ok: false, error: 'Your department does not have access to this module.' });
    if (['user', 'employee', 'sales'].includes(account.role) && req.path.startsWith('/attendance') && req.method !== 'GET' && req.path !== '/attendance/mark') return res.status(403).json({ ok: false, error: 'Use the live attendance punch. Manual attendance changes require an administrator.' });
    if (['user', 'employee', 'sales'].includes(account.role) && req.path.startsWith('/targets') && req.method !== 'GET') return res.status(403).json({ ok: false, error: 'Only an administrator can change sales targets.' });
    req.accountRole = account.role;
    req.accountDepartment = account.department || '';
    req.accountUserId = session.userId;
    next();
  } catch { res.status(500).json({ ok: false, error: 'Could not verify access.' }); }
}
