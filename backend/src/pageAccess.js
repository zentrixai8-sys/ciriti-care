export const DEFAULT_PAGE_ACCESS = ['attendance', 'leaves', 'so', 'quotation', 'tasks', 'equipment', 'amc', 'targets', 'followup', 'expenses', 'service-calls', 'reports', 'payments'];
const resources = { training: ['training-videos'], store: ['store-management'], expenses: ['expenses'], dashboard: ['dashboard', 'kpi-breakdowns'], enquiry: ['enquiries'], customers: ['customers', 'customers-list'], gps: ['gps-logs', 'visits'], catalog: ['products', 'products-list'], parts: ['parts'], billing: ['billings'], payments: ['payment-followups'], notices: ['notices', 'notification-summary'], attendance: ['attendance'], leaves: ['leaves'], so: ['sales-orders', 'deliveries'], delivery: ['deliveries', 'sales-orders'], quotation: ['quotations'], tasks: ['tasks'], equipment: ['customer-equipment'], targets: ['targets'], followup: ['sales-visits', 'follow-ups', 'visits', 'broadcasts'] };
resources.amc = ['amc-management'];
resources.reports = ['reports'];
resources['service-calls'] = ['service-calls'];
resources['workshop-calls'] = ['workshop-calls'];
resources.pms = ['pms'];
resources['orthopaedic-implant'] = ['orthopaedic-implants'];
resources['collection-calls'] = ['contract-collection'];
resources.terms = ['terms'];
export const ALL_PAGE_ACCESS = Object.keys(resources);
export function employeePageAccess(role, path, method, saved) {
  if (!['user', 'employee', 'sales'].includes(role)) return null;
  const pages = Array.isArray(saved) ? saved : DEFAULT_PAGE_ACCESS;
  if (method === 'GET' && ['/dashboard', '/products', '/products-list', '/notification-summary'].includes(path)) return true;
  if (method === 'POST' && path === '/notification-summary/dismiss') return true;
  const resource = path.split('/').filter(Boolean)[0];
  if (resource === 'service-calls' && ['GET', 'POST', 'PATCH'].includes(method)) return true;
  if (resource === 'workshop-calls' && ['GET', 'POST', 'PATCH'].includes(method)) return true;
  if (resource === 'pms' && pages.includes('pms') && ['GET', 'PATCH'].includes(method)) return true;
  if (resource === 'expenses' && ['GET', 'POST'].includes(method)) return true;
  if (resource === 'upload' || resource === 'uploads') return true;
  if (resource === 'push' || (['/settings/ui', '/settings/department-dashboards'].includes(path) && method === 'GET')) return true;
  if (path === '/profile/signature' && ['GET', 'PATCH'].includes(method)) return true;
  if (Object.entries(resources).some(([page, names]) => pages.includes(page) && names.includes(resource))) return true;
  if (method === 'GET') {
    if (resource === 'employees' && pages.some(p => ['attendance','leaves','tasks','targets','followup','quotation','so'].includes(p))) return true;
    if (['products-list','company-settings','customers-list','customers','terms'].includes(resource) && pages.some(p=>['quotation','so','billing','payments','catalog','parts'].includes(p))) return true;
  }
  return false;
}
