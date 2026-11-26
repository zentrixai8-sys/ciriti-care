export const PAGE_ACCESS_OPTIONS = [
  { key: 'reports', label: 'Reports' },
  { key: 'training', label: 'Training Videos' }, { key: 'store', label: 'Store Management' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'service-calls', label: 'Service Calls' },
  { key: 'pms', label: 'PMS (Preventive Maintenance)' },
  { key: 'attendance', label: 'Attendance' }, { key: 'leaves', label: 'Leave' },
  { key: 'so', label: 'Sales Orders (SO)' }, { key: 'quotation', label: 'Quotation' },
  { key: 'tasks', label: 'One-Time Tasks' }, { key: 'equipment', label: 'Customer Equipment' },
  { key: 'amc', label: 'AMC Management' },
  { key: 'targets', label: 'Targets' }, { key: 'followup', label: 'Follow-up' },
  { key: 'dashboard', label: 'Dashboard' }, { key: 'enquiry', label: 'Enquiry' },
  { key: 'customers', label: 'Customers' }, { key: 'gps', label: 'GPS Tracking' },
  { key: 'catalog', label: 'Product Catalog' }, { key: 'parts', label: 'Product Parts' },
  { key: 'billing', label: 'Billing' }, { key: 'payments', label: 'Payment Follow-up' },
  { key: 'notices', label: 'Notifications' },
] as const;
export const DEFAULT_PAGE_ACCESS = ['attendance', 'leaves', 'so', 'quotation', 'tasks', 'equipment', 'amc', 'targets', 'followup', 'expenses', 'service-calls'] as const;
