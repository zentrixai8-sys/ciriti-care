import { cloudinaryConfigured, uploadToCloudinary } from '../../utils/cloudinary';

export type OrderWorkflowStage =
  | 'pending_approval'
  | 'approved'
  | 'partially_delivered'
  | 'pending_installation'
  | 'completed'
  | 'rejected';

export interface SalesOrderItem {
  itemId?: string;
  productId?: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  gstRate?: number;
  subtotal?: number;
  tax?: number;
  total?: number;
  // Delivery stage fields
  delivered?: boolean;
  deliveredQty?: number;
  deliveredAt?: string;
  deliveredDate?: string;
  deliveredBy?: string;
  podUrl?: string;
  podName?: string;
  challanNo?: string;
  deliveryRemarks?: string;
  installationRequired?: boolean;
  // Installation stage fields
  installationStatus?: 'not_required' | 'pending' | 'report_generated' | 'completed';
  serialNumber?: string;
  serialNumbers?: string[];
  installationDate?: string;
  installedBy?: string;
  siteLocation?: string;
  installationNotes?: string;
  amcEnabled?: boolean;
  amcYears?: number | null;
  amcStartDate?: string;
  amcEndDate?: string;
  amcDays?: number;
  amcAnnualRate?: number;
  amcTotalAmount?: number;
  reportNumber?: string;
  reportGeneratedAt?: string;
  reportGeneratedBy?: string;
  signedReportUrl?: string;
  signedReportName?: string;
  customerSignatory?: string;
  finalizeRemarks?: string;
  installationCompletedAt?: string;
  installationCompletedBy?: string;
}

export interface DeliveryBatch {
  batchId?: string;
  itemIndexes?: number[];
  itemNames?: string[];
  deliveredDate?: string;
  deliveredAt?: string;
  deliveredBy?: string;
  podUrl?: string;
  podName?: string;
  challanNo?: string;
  remarks?: string;
}

export interface SalesOrderRow {
  workflowRevision?: number;
  _id: string;
  orderNumber?: string;
  orderDate?: string;
  createdAt?: string;
  salesPersonId?: string;
  salesPersonName?: string;
  createdByName?: string;
  source?: string;
  shippingAddress?: {
    name?: string;
    phone?: string;
    city?: string;
    address?: string;
  };
  orderItems?: SalesOrderItem[];
  deliveries?: DeliveryBatch[];
  subtotal?: number;
  taxPrice?: number;
  totalPrice?: number;
  paymentMethod?: string;
  status?: string;
  workflowStage?: OrderWorkflowStage;
  approval?: {
    status?: 'pending' | 'approved' | 'rejected';
    byName?: string;
    at?: string;
    note?: string;
  };
  notes?: string;
  [key: string]: unknown;
}

export function todayIso(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function formatShortDate(value?: string | null): string {
  if (!value) return '—';
  const raw = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function calculateAmcPreview(startDate: string, years: number, annualRate = 0) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !Number.isInteger(years) || years < 1 || years > 5) {
    return null;
  }
  const [y, m, d] = startDate.split('-').map(Number);
  const startUtc = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(startUtc.getTime())) return null;
  const targetYear = y + years;
  const maxDayInMonth = new Date(Date.UTC(targetYear, m, 0)).getUTCDate();
  const clampedDay = Math.min(d, maxDayInMonth);
  const endUtc = new Date(Date.UTC(targetYear, m - 1, clampedDay));
  endUtc.setUTCDate(endUtc.getUTCDate() - 1);
  const endDate = endUtc.toISOString().slice(0, 10);
  const totalDays = Math.round((endUtc.getTime() - startUtc.getTime()) / 86400000) + 1;
  const rate = Number.isFinite(annualRate) && annualRate > 0 ? Math.round(annualRate * 100) / 100 : 0;
  return {
    startDate,
    endDate,
    years,
    months: years * 12,
    totalDays,
    annualRate: rate,
    totalAmount: Math.round(rate * years * 100) / 100,
  };
}

export function getWorkflowStage(row: SalesOrderRow): OrderWorkflowStage {
  if (row.workflowStage) return row.workflowStage;
  const s = String(row.status || 'pending').toLowerCase();
  if (['cancelled', 'canceled', 'rejected'].includes(s)) return 'rejected';
  if (['delivered', 'completed', 'fulfilled'].includes(s)) return 'completed';
  if (s === 'processing' || s === 'approved') return 'approved';
  return 'pending_approval';
}

export function getOrderCounts(row: SalesOrderRow) {
  const items = Array.isArray(row.orderItems) ? row.orderItems : [];
  const totalItems = items.length;
  const deliveredItems = items.filter((i) => Boolean(i.delivered));
  const pendingDeliveryItems = items.filter((i) => !i.delivered);
  const installRequiredItems = items.filter((i) => Boolean(i.delivered && i.installationRequired));
  const pendingInstallItems = installRequiredItems.filter((i) => i.installationStatus !== 'completed');
  const reportReadyItems = installRequiredItems.filter((i) => i.installationStatus === 'report_generated');
  const completedInstallItems = installRequiredItems.filter((i) => i.installationStatus === 'completed');
  return {
    totalItems,
    deliveredCount: deliveredItems.length,
    pendingDeliveryCount: pendingDeliveryItems.length,
    installRequiredCount: installRequiredItems.length,
    pendingInstallCount: pendingInstallItems.length,
    reportReadyCount: reportReadyItems.length,
    completedInstallCount: completedInstallItems.length,
  };
}

export const STAGE_META: Record<
  OrderWorkflowStage,
  { label: string; shortLabel: string; badgeClass: string; dotClass: string; stepIndex: number }
> = {
  pending_approval: {
    label: 'Pending Approval',
    shortLabel: 'Approval',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    dotClass: 'bg-amber-500',
    stepIndex: 1,
  },
  approved: {
    label: 'Ready for Delivery',
    shortLabel: 'Delivery',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-800',
    dotClass: 'bg-sky-500',
    stepIndex: 2,
  },
  partially_delivered: {
    label: 'Partially Delivered',
    shortLabel: 'Partial POD',
    badgeClass: 'border-indigo-200 bg-indigo-50 text-indigo-800',
    dotClass: 'bg-indigo-500',
    stepIndex: 2,
  },
  pending_installation: {
    label: 'Installation Stage',
    shortLabel: 'Installation',
    badgeClass: 'border-violet-200 bg-violet-50 text-violet-800',
    dotClass: 'bg-violet-600',
    stepIndex: 3,
  },
  completed: {
    label: 'Completed (Final)',
    shortLabel: 'Completed',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    dotClass: 'bg-emerald-500',
    stepIndex: 4,
  },
  rejected: {
    label: 'Rejected',
    shortLabel: 'Rejected',
    badgeClass: 'border-rose-200 bg-rose-50 text-rose-800',
    dotClass: 'bg-rose-500',
    stepIndex: 0,
  },
};

export async function uploadOrderDocument(
  file: File,
  folder: string,
  onProgress?: (percent: number) => void,
): Promise<{ url: string; originalName: string }> {
  const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'application/pdf'];
  const lower = file.name.toLowerCase();
  const isAllowed =
    allowedTypes.includes(file.type) ||
    ['.png', '.jpg', '.jpeg', '.webp', '.pdf'].some((ext) => lower.endsWith(ext));
  if (!isAllowed) {
    throw new Error('Please upload an image (JPG, PNG, WEBP) or PDF document.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('File must be 10 MB or smaller.');
  }

  if (cloudinaryConfigured()) {
    const res = await uploadToCloudinary(file, { folder, onProgress });
    return { url: res.url, originalName: res.originalName };
  }

  throw new Error('Document storage is not configured. Contact your administrator before uploading proof.');
}
