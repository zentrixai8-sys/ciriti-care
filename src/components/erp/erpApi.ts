import { reportExpiredSession } from '../../utils/erpSession';
import { setUploadAuthToken } from '../../utils/cloudinary';
import { getApiBaseUrl } from '../../utils/apiBase';
import type { AmcList, AmcHistory, AmcActivityInput, AmcRenewalInput, AmcCreateInput } from './amcTypes';
import type { StoreItem, StockMovement, StoreListResponse, StoreLookups, StoreReference, StoreHolderRow, StorePurchaseRow, StorePageResponse } from './storeTypes';
import type { CallKind, CallCustomerOption, CallEquipmentOption, CallAssignee } from './callTypes';
import type { ReportKind, ReportData, ReportChoices, VisitReportSubmission } from './reportTypes';
import type { DepartmentDashboardConfig } from './departmentDashboard';
export type { StoreItem, StockMovement } from './storeTypes';
export interface GpsDistanceSummary { distanceKm: number; gpsPoints: number; legs: number; employees: number; days: number; skippedPoints: number }
export interface GpsEmployeeDistance { _id: string; name: string; mobileNumber: string; distanceKm: number; gpsPoints: number }
export interface VisitGpsResponse { ok: boolean; rows: Record<string, unknown>[]; mobiles: string[]; total: number; page: number; limit: number; summary: GpsDistanceSummary; employeeDistances: GpsEmployeeDistance[] }
export interface TrainingVideo { _id?: string; type?: 'video' | 'manual'; title: string; module: string; description: string; url: string; }
export interface ManagedUser { pageAccess?: string[]; empCode?: string; department?: string; userId?: string; passwordSet?: boolean; _id?: string; source?: string; name: string; email: string; role: string; status: string; password?: string; signatureUrl?: string; signature?: import('../../utils/quotationSignature').QuotationSignatureInput | null; }
export interface CareerJob { applicationCount?: number; _id?: string; title: string; department: string; category: string; location: string; experience: string; type: string; description: string; responsibilities: string[]; qualifications: string[]; status: string; }
// Tiny fetch helper for the ERP admin UI — all endpoints are read-only.

const API_URL = getApiBaseUrl();

let sessionToken: string | undefined;
export function setErpSession(token?: string) {
  if (sessionToken !== token) pendingReads.clear();
  sessionToken = token;
  setUploadAuthToken(token);
}
async function authenticatedFetch(url: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (sessionToken && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${sessionToken}`);
  const token = headers.get('Authorization')?.replace(/^Bearer /, '');
  const response = await fetch(url, { ...init, headers });
  reportExpiredSession(response.status, token);
  return response;
}

export interface CustomerEquipment {
  _id?: string; hospitalName: string; contactPerson: string; equipmentName: string;
  brand: string; serialNumber: string; contractType: string; startDate: string; endDate: string;
}
export interface ErpUser {
  pageAccess?: string[];
  pushToken?: string;
  id?: string;
  email: string;
  name: string;
  phone?: string | number;
  role: string;
  department?: string;
  profilePicture?: string;
}

export async function manageLeave(id: string, token: string | undefined, details?: unknown) {
  if (!token) throw new Error('Please log out and log in again to edit or delete leaves.');
  const response = await authenticatedFetch(`${API_URL}/api/erp/leaves/${id}${details ? '/details' : ''}`, {
    method: details ? 'PATCH' : 'DELETE',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: details ? JSON.stringify(details) : undefined,
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(result.error || 'Could not save changes.');
}

export interface ListResponse<T = Record<string, unknown>> {
  ok: boolean;
  exists?: boolean;
  count: number;
  rows: T[];
  error?: string;
}

export interface DashboardResponse {
  ok: boolean;
  counts: {
    enquiries: number;
    quotations: number;
    purchaseOrders: number;
    salesOrders: number;
    products: number;
    customers: number;
  };
  recentEnquiries: Record<string, unknown>[];
  topProducts?: { name: string; qty: number; revenue: number; deals: number }[];
  productMix?: { name: string; value: number }[];
  revenueWeek?: { date: string; revenue: number; count: number }[];
  /** 'last7' = trailing week; 'recent' = the last 7 days that actually have quotations. */
  revenueWindow?: 'last7' | 'recent';
  implantWeek?: { date: string; count: number; value: number }[];
  implantWindow?: 'last7' | 'recent';
  implantTotal?: number;
  implantValue?: number;
  serviceCallWeek?: { date: string; count: number; value: number }[];
  serviceCallWindow?: 'last7' | 'recent';
  serviceCallTotal?: number;
  error?: string;
}

const pendingReads = new Map<string, Promise<unknown>>();
export function clearPendingErpReads() { pendingReads.clear(); }
export async function waitForErpRefresh() {
  // Let remounted page effects start their reads, then wait for their results.
  await new Promise((resolve) => window.setTimeout(resolve, 100));
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      Promise.allSettled([...pendingReads.values()]),
      new Promise((resolve) => { timeout = setTimeout(resolve, 15000); }),
    ]);
  } finally { if (timeout) clearTimeout(timeout); }
}
async function getJson<T>(path: string, { dedupe = true } = {}): Promise<T> {
  const pending = dedupe ? pendingReads.get(path) : undefined;
  if (pending) return pending as Promise<T>;
  const request = (async () => {
    const res = await authenticatedFetch(`${API_URL}/api/erp${path}`);
    if (!res.ok) {
      if (res.status === 404 && path.startsWith('/expenses')) {
        throw new Error('Expenses service is unavailable. Please contact your administrator to update the server.');
      }
      const result = await res.json().catch(() => null);
      throw new Error(result?.error || `Request failed (${res.status})`);
    }
    return await res.json() as T;
  })();
  pendingReads.set(path, request);
  try { return await request; }
  finally { if (pendingReads.get(path) === request) pendingReads.delete(path); }
}

export interface EnquiryUpdate {
  followUpStatus?: 'new' | 'in_progress' | 'done';
  remark?: string;
}

export interface UpdateResponse {
  ok: boolean;
  row?: Record<string, unknown>;
  error?: string;
}

async function patchJson<T>(path: string, body: unknown): Promise<T> {
  const res = await authenticatedFetch(`${API_URL}/api/erp${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
  if (!res.ok || !data?.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

async function postJson<T>(path: string, body: unknown, token?: string, baseUrl = API_URL): Promise<T> {
  const res = await authenticatedFetch(`${baseUrl}/api/erp${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
  if (!res.ok || !data?.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

async function deleteJson<T>(path: string): Promise<T> {
  const res = await authenticatedFetch(`${API_URL}/api/erp${path}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
  });
  const data = (await res.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
  if (!res.ok || !data?.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

export interface PaginatedResponse<T = Record<string, unknown>> {
  ok: boolean;
  rows: T[];
  page: number;
  limit: number;
  total: number;
  summary?: { totalValue: number; monthCount: number; avg: number };
  error?: string;
}

export interface QuotationQuery {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
}

export interface CustomerOption { _id: string; name: string; city?: string; mobile?: string }
export interface EmployeeOption { _id: string; name: string; empCode?: string; email?: string; weekOff?: string; shiftStart?: string; shiftEnd?: string; signatureUrl?: string }
export interface ProductOption { _id: string; productCode?: string; productName: string; hsnCode?: string; unitPrice?: number; gstRate?: number; productSource?: 'master'; specifications?: string[]; masterUpdatedAt?: string }
export interface MasterProduct { _id?: string; productCode: string; productName: string; companyName?: string; hsnCode: string; purchasePrice: number; salePrice: number; gstRate: number; specifications: string[]; status: 'active' | 'inactive'; sourceFile?: string; sourceRow?: number; updatedAt?: string }

export interface NewQuotation {
  customer: { customerId?: string; customerName: string; city?: string };
  employeeId?: string;
  gstPercentage?: number;
  validityDays?: number;
  products: { productId?: string; productName: string; hsnCode?: string; quantity: number; price: number; gstRate?: number; productSource?: 'master' }[];
  otherCharges?: { title: string; amount: number }[];
  termsAndConditions?: string;
  signature?: import('../../utils/quotationSignature').QuotationSignatureInput | null;
}

export type BillPaymentStatus = 'unpaid' | 'partial' | 'paid';

export interface CompanySettings {
  _id?: string | null;
  companyName: string;
  financialYear: string;
  companyAddress: string;
  form20B: string;
  form21B: string;
  gstNumber: string;
  stateName: string;
  stateCode: string;
  companyPhone: string;
  companyEmail: string;
  website: string;
  bankAccountName: string;
  bankName: string;
  accountNumber: string;
  branchName: string;
  ifscCode: string;
  swiftCode: string;
  jurisdiction: string;
  declarations: string[];
}

export interface InvoiceItem {
  _id?: string;
  slNo?: number;
  productId?: string;
  description: string;
  subDescription?: string;
  hsnSac?: string;
  batch?: string;
  exp?: string;
  quantity: number;
  unit?: string;
  rate: number;
  ratePer?: string;
  amount?: number;
}

export interface InvoiceTax {
  gstRate: number;
  discount: number;
  taxableValue: number;
  interState: boolean;
  cgstRate: number; cgstAmount: number;
  sgstRate: number; sgstAmount: number;
  igstRate: number; igstAmount: number;
  totalTax: number;
  roundOff: number;
  grandTotal: number;
}

export interface Billing {
  _id: string;
  invoiceNo: number;
  invoiceDate?: string;
  buyersOrderDate?: string | null;
  financialYear?: string;
  buyer: {
    customerId?: string;
    name: string;
    address?: string;
    city?: string;
    stateName?: string;
    stateCode?: string;
    gstin?: string;
    mobile?: string;
    email?: string;
  };
  items: InvoiceItem[];
  totalQuantity?: number;
  tax: InvoiceTax;
  amountInWords?: string;
  taxAmountInWords?: string;
  payment: { status: BillPaymentStatus; paidAmount: number; balance: number; mode?: string; paidAt?: string | null };
  notes?: string;
  sellerSnapshot?: CompanySettings;
  deliveryNote?: string;
  modeTermsOfPayment?: string;
  referenceNoAndDate?: string;
  otherReferences?: string;
  buyersOrderNo?: string;
  dispatchDocNo?: string;
  deliveryNoteDate?: string;
  dispatchedThrough?: string;
  destination?: string;
  termsOfDelivery?: string;
  createdAt?: string;
}

export interface BillingListResponse {
  ok: boolean;
  rows: Billing[];
  total: number;
  page: number;
  pages: number;
  stats: { total: number; totalValue: number; paidValue: number; dueValue: number };
  error?: string;
}

export interface NewBilling {
  buyer: Billing['buyer'];
  items: InvoiceItem[];
  gstRate?: number;
  discount?: number;
  paidAmount?: number;
  paymentMode?: string;
  invoiceDate?: string;
  buyersOrderDate?: string;
  notes?: string;
  deliveryNote?: string;
  modeTermsOfPayment?: string;
  referenceNoAndDate?: string;
  otherReferences?: string;
  buyersOrderNo?: string;
  dispatchDocNo?: string;
  deliveryNoteDate?: string;
  dispatchedThrough?: string;
  destination?: string;
  termsOfDelivery?: string;
}

export interface PaymentEntry {
  _id: string;
  amount: number;
  date: string;
  mode?: string;
  reference?: string;
  note?: string;
}

export type FollowUpState = 'overdue' | 'today' | 'upcoming' | 'none';

export interface PaymentFollowUp {
  _id: string;
  invoiceNo: number;
  invoiceDate?: string;
  buyer: Billing['buyer'];
  grandTotal: number;
  paidAmount: number;
  balance: number;
  status: BillPaymentStatus;
  ageDays: number;
  /** Paid before the itemised log existed, so it has no individual entry. */
  openingPaid: number;
  payments: PaymentEntry[];
  followUp?: { nextDate?: string | null; remark?: string } | null;
  followUpState: FollowUpState;
}

export interface PaymentFollowUpResponse {
  ok: boolean;
  rows: PaymentFollowUp[];
  stats: { outstanding: number; overdue: number; dueToday: number; billsPending: number; collected: number };
  error?: string;
}

export interface EmployeeExpense {
  _id: string; employeeId: string; employeeName?: string; empCode?: string; expenseType?: string;
  date?: string; time?: string; grandTotal: number; status?: string; displayStatus: string;
  expenseList?: { _id?: string; name: string; amount: number }[]; paymentMethod?: string;
  locationName?: string; reviewNote?: string; createdAt?: string;
}
export interface ExpenseInput {
  requestId: string; date: string; expenseType: string; paymentMethod: string;
  locationName: string; expenseList: { name: string; amount: number }[];
}
export interface ExpenseResponse {
  ok: boolean; rows: EmployeeExpense[]; total: number; page: number; limit: number;
  summary: { amount: number; paid: number; pending: number };
}

export interface EmployeeLinkedCounts {
  attendance: number;
  leaves: number;
  visits: number;
  followUps: number;
  quotations: number;
}

export interface EmployeeDeleteResponse {
  ok: boolean;
  deleted?: number;
  linked?: EmployeeLinkedCounts;
  totalLinked?: number;
  error?: string;
  hint?: string;
}

export interface Customer {
  _id: string;
  name: string;
  city?: string;
  state?: string;
  district?: string;
  address?: string;
  pincode?: string;
  mobile?: string;
  email?: string;
  gstin?: string;
  contactPerson?: string;
  status?: string;
  isApproved?: boolean;
  createdAt?: string;
}

export interface CustomerListResponse {
  ok: boolean;
  rows: Customer[];
  total: number;
  page: number;
  pages: number;
  cities: string[];
  stats: { total: number; active: number; inactive: number };
  error?: string;
}

export interface CustomerHistoryResponse {
  ok: boolean;
  customer: Customer;
  summary: {
    totalRevenue: number;
    totalBilled: number;
    totalPaid: number;
    totalPending: number;
    totalOrders: number;
    totalBills: number;
    totalProductsQty: number;
    uniqueProductsCount: number;
    totalQuotations: number;
    totalVisits: number;
    completedVisits: number;
    totalEquipment: number;
    totalServiceCalls: number;
  };
  productsPurchased: { productName: string; qty: number; revenue: number; orderCount: number; lastBoughtAt?: string }[];
  orders: { _id: string; orderNo: string; date?: string; amount: number; status: string; salesPerson?: string; items: Record<string, unknown>[] }[];
  billings: { _id: string; billNo: string; date?: string; totalAmount: number; paidAmount: number; pendingAmount: number; status: string }[];
  quotations: { _id: string; quotationNo: string; date?: string; grandTotal: number; status: string; salesPerson?: string; itemsCount: number; products: string[] }[];
  visits: { _id: string; source: string; date?: string; salesPerson?: string; personMet?: string; phone?: string; purpose?: string; interested?: string; discussionPoint?: string; nextMeetingDate?: string; status: string }[];
  equipment: { _id: string; equipmentName: string; brand?: string; serialNumber?: string; contractType?: string; startDate?: string; endDate?: string }[];
  calls: { _id: string; requestId?: string; equipmentName?: string; serialNumber?: string; assignedTo?: string; status: string; priority?: string; date?: string; description?: string }[];
}

export interface CustomerDeleteResponse {
  ok: boolean;
  deleted?: number;
  linked?: { quotations: number; billings: number };
  totalLinked?: number;
  error?: string;
  hint?: string;
}

export type TargetPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type TargetMetric = 'amount' | 'clients';

export interface Target {
  _id: string;
  period: TargetPeriod;
  metric: TargetMetric;
  target: number;
  note?: string;
  /** Assigned employee's id; null = company-wide (visible to everyone). */
  employeeId?: string | null;
  employeeName?: string;
  /** Live value computed from real orders for the current window. */
  actual: number;
  /** Progress percentage (actual / target). */
  pct: number;
  periodStart?: string;
  periodEnd?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TargetListResponse {
  ok: boolean;
  rows: Target[];
  error?: string;
}

export interface PayrollEmployee {
  _id: string;
  name: string;
  empCode?: string;
  designation?: string;
  department?: string;
  email?: string;
  phone?: string;
  salary: number;
  joiningDate?: string | null;
  bankName?: string;
  accountNumber?: string;
  ifsc?: string;
  pan?: string;
  uan?: string;
}

export interface PayrollPrefill {
  ok: boolean;
  employee: PayrollEmployee;
  daysInMonth: number;
  presentDays: number;
  leaveDays: number;
  error?: string;
}

export interface PayLine { label: string; amount: number }

export interface Payslip {
  _id: string;
  slipNo: string;
  employeeId: string;
  employeeName: string;
  empCode?: string;
  designation?: string;
  department?: string;
  month: number;
  year: number;
  workingDays: number;
  paidDays: number;
  lopDays: number;
  earnings: PayLine[];
  deductions: PayLine[];
  grossEarnings: number;
  totalDeductions: number;
  netPay: number;
  bank?: { name?: string; account?: string; ifsc?: string; pan?: string; uan?: string };
  note?: string;
  createdAt?: string;
}

export async function updateAccountPhoto(email: string, profilePicture: string): Promise<{ ok: boolean; user?: ErpUser; error?: string }> {
  const res = await authenticatedFetch(`${API_URL}/api/account/photo`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, profilePicture }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

export const erpApi = {
  orthoSummary: () => getJson<{
    ok: boolean;
    cases: {
      totalCases: number; requested: number; ready: number; dispatched: number;
      handover_confirmed: number; consumed: number; reconciled: number; billed: number;
      closed: number; exceptions: number; billedTotal: number;
    };
    inventory: {
      totalItems: number; totalStock: number; totalReserved: number;
      expiringSoon: number; expired: number;
    };
  }>('/orthopaedic-implants/summary'),
  orthoItems: (params: Record<string, string>) =>
    getJson<{ ok: boolean; rows: OrthoImplantItem[]; total: number; page: number; limit: number }>(
      `/orthopaedic-implants/items?${new URLSearchParams(params)}`
    ),
  createOrthoItem: (data: Partial<OrthoImplantItem>) =>
    postJson<{ ok: boolean; row: OrthoImplantItem }>('/orthopaedic-implants/items', data),
  updateOrthoItem: (id: string, data: Partial<OrthoImplantItem>) =>
    patchJson<{ ok: boolean; row: OrthoImplantItem }>(`/orthopaedic-implants/items/${id}`, data),
  deleteOrthoItem: (id: string) =>
    deleteJson<{ ok: boolean }>(`/orthopaedic-implants/items/${id}`),
  orthoCases: (params: Record<string, string>) =>
    getJson<{ ok: boolean; rows: OrthoImplantCase[]; total: number; page: number; limit: number }>(
      `/orthopaedic-implants/cases?${new URLSearchParams(params)}`, { dedupe: false }
    ),
  createOrthoCase: (data: Record<string, unknown>) =>
    postJson<{ ok: boolean; row: OrthoImplantCase }>('/orthopaedic-implants/cases', data),
  updateOrthoCaseStage: (id: string, data: Record<string, unknown>) =>
    patchJson<{ ok: boolean; row: OrthoImplantCase }>(`/orthopaedic-implants/cases/${id}/stage`, data),
  deleteOrthoCase: (id: string) =>
    deleteJson<{ ok: boolean }>(`/orthopaedic-implants/cases/${id}`),
  collectionSummary: () =>
    getJson<{ ok: boolean; summary: Record<string, number> }>('/contract-collection/summary'),
  collectionCalls: (params: Record<string, string>) =>
    getJson<{ ok: boolean; rows: ContractCollectionCall[]; total: number; page: number; limit: number }>(
      `/contract-collection/calls?${new URLSearchParams(params)}`, { dedupe: false }
    ),
  createCollectionCall: (data: Record<string, unknown>) =>
    postJson<{ ok: boolean; row: ContractCollectionCall }>('/contract-collection/calls', data),
  updateCollectionCallStage: (id: string, data: Record<string, unknown>) =>
    patchJson<{ ok: boolean; row: ContractCollectionCall }>(`/contract-collection/calls/${id}/stage`, data),
  deleteCollectionCall: (id: string) =>
    deleteJson<{ ok: boolean }>(`/contract-collection/calls/${id}`),
  reportOptions: () => getJson<ReportChoices>('/reports/options'),
  report: (kind: ReportKind, params: Record<string, string>) => getJson<ReportData>(`/reports/${kind}?${new URLSearchParams(params)}`),
  visitReportSubmissions: (params: Record<string, string>) => getJson<{ ok: boolean; rows: VisitReportSubmission[] }>(`/reports/visits/submissions?${new URLSearchParams(params)}`),
  submitVisitReport: (data: { month: string; note?: string }) => postJson<{ ok: boolean; row: VisitReportSubmission }>('/reports/visits/submit', data),
  reviewVisitReport: (id: string) => patchJson<{ ok: boolean; row: VisitReportSubmission }>(`/reports/visits/submissions/${id}/review`, {}),
  amcRecords: (params: Record<string, string>) => getJson<AmcList>('/amc-management?' + new URLSearchParams(params)),
  amcHistory: (id: string, page: number) => getJson<AmcHistory>(`/amc-management/${id}/history?page=${page}`),
  saveAmcActivity: (id: string, data: AmcActivityInput) => patchJson<{ ok: boolean }>(`/amc-management/${id}/activity`, data),
  createAmc: (data: AmcCreateInput) => postJson<{ ok: boolean; id: string }>('/amc-management', data),
  renewAmc: (id: string, data: AmcRenewalInput) => patchJson<{ ok: boolean }>(`/amc-management/${id}/renew`, data),
  trainingVideos: () => getJson<{ ok: boolean; rows: TrainingVideo[] }>('/training-videos'),
  saveTrainingVideo: (data: TrainingVideo) => data._id ? patchJson('/training-videos/' + data._id, data) : postJson('/training-videos', data),
  deleteTrainingVideo: (id: string) => deleteJson('/training-videos/' + id),
  storeItems: (params: Record<string,string>) => getJson<StoreListResponse>('/store-management?' + new URLSearchParams(params)),
  storeItem: (id: string) => getJson<{ ok: boolean; row: StoreItem }>('/store-management/' + id),
  storeLookups: () => getJson<StoreLookups>('/store-management/lookups'),
  storeReferences: (kind: string, q: string) => getJson<{ ok: boolean; rows: StoreReference[] }>('/store-management/references?' + new URLSearchParams({ kind, q })),
  storeMovements: (params: Record<string,string>) => getJson<StorePageResponse<StockMovement>>('/store-management/movements?' + new URLSearchParams(params)),
  storePurchases: (params: Record<string,string>) => getJson<StorePageResponse<StorePurchaseRow>>('/store-management/purchases?' + new URLSearchParams(params)),
  storeHolders: (params: Record<string,string>) => getJson<StorePageResponse<StoreHolderRow>>('/store-management/holders?' + new URLSearchParams(params)),
  storeExport: (params: Record<string,string>) => getJson<{ ok: boolean; rows: StoreItem[] }>('/store-management/export?' + new URLSearchParams(params)),
  saveStoreItem: (data: StoreItem) => data._id ? patchJson('/store-management/' + data._id, data) : postJson('/store-management', data),
  stockMovement: (id: string, data: StockMovement) => postJson<{ ok: boolean; movement: StockMovement }>('/store-management/' + id + '/movements', data),
  stockHistory: (id: string, page: number, params: Record<string,string> = {}) => getJson<StorePageResponse<StockMovement>>('/store-management/' + id + '/history?' + new URLSearchParams({ ...params, page: String(page) })),
  liveMeetings: () => getJson<{ ok: boolean; rows: Record<string, unknown>[] }>('/live-meetings'),
  customerEquipment: (params: Record<string, string>) => getJson<{ ok: boolean; rows: CustomerEquipment[]; total: number; summary?: { hospitals: number; brands: number }; page: number; limit: number }>(`/customer-equipment?${new URLSearchParams(params)}`),
  saveCustomerEquipment: (data: CustomerEquipment) => data._id
    ? patchJson<{ ok: boolean }>(`/customer-equipment/${data._id}`, data)
    : postJson<{ ok: boolean }>('/customer-equipment', data),
  updateEquipmentSerialNumber: (id: string, serialNumber: string) => patchJson<{ ok: boolean; serialNumber: string }>(`/customer-equipment/${id}/serial-number`, { serialNumber }),
  deleteCustomerEquipment: (id: string) => deleteJson<{ ok: boolean }>(`/customer-equipment/${id}`),
  calls: (kind: 'service' | 'workshop', params: Record<string, string>) => getJson<{ ok: boolean; rows: CallRecord[]; total: number; page: number; limit: number; unassigned?: number; breakdown: { parts: string[]; segments: number[] } }>(`/${kind}-calls?${new URLSearchParams(params)}`),
  callAssignees: (q: string) => getJson<{ ok: boolean; rows: CallAssignee[] }>(`/service-calls/assignees?${new URLSearchParams({ q })}`),
  callMaterials: (q: string) => getJson<{ rows: { _id: string; name: string; sku?: string; unit?: string }[] }>(`/service-calls/materials?${new URLSearchParams({ q })}`),
  workshopAssignees: (q: string) => getJson<{ ok: boolean; rows: CallAssignee[] }>(`/workshop-calls/assignees?${new URLSearchParams({ q })}`),
  workshopAction: (id: string, data: Record<string, unknown>) => patchJson<{ ok: boolean; row: CallRecord }>(`/workshop-calls/${id}/workflow`, data),
  updateCallProgress: (id: string, data: { status: string; notes: string }) => patchJson<{ ok: boolean }>(`/service-calls/${id}/progress`, data),
  callCustomers: (kind: CallKind, q: string) => getJson<{ ok: boolean; rows: CallCustomerOption[] }>(`/${kind}-calls/customers?${new URLSearchParams({ q })}`),
  callEquipment: (kind: CallKind, params: { serialNumber?: string; customerId?: string; equipmentId?: string }) => getJson<{ ok: boolean; rows: CallEquipmentOption[]; exactMatchId: string | null; hasMore: boolean }>(`/${kind}-calls/equipment?${new URLSearchParams(params)}`),
  saveCall: (kind: 'service' | 'workshop', data: CallRecord) => data._id ? patchJson<{ ok: boolean }>(`/${kind}-calls/${data._id}`, data) : postJson<{ ok: boolean }>(`/${kind}-calls`, data),
  deleteCall: (kind: 'service' | 'workshop', id: string) => deleteJson<{ ok: boolean }>(`/${kind}-calls/${id}`),
  deleteServiceCall: (id: string) => deleteJson<{ ok: boolean }>(`/service-calls/${id}`),
  decideServiceAssignment: (id: string, decision: 'approved' | 'rejected') => patchJson<{ ok: boolean }>(`/service-calls/${id}/assign-decision`, { decision }),
  acceptServiceAssignment: (id: string, decision: 'accepted' | 'declined') => patchJson<{ ok: boolean; row: CallRecord }>(`/service-calls/${id}/accept-assignment`, { decision }),
  storeServiceMaterialRequests: () => getJson<{ ok: boolean; rows: ServiceMaterialRequest[] }>('/store-management/service-material-requests'),
  issueServiceMaterialRequest: (id: string, dispatchKey: string) => patchJson<{ ok: boolean; row: ServiceMaterialRequest }>(`/store-management/service-material-requests/${id}/issue`, { dispatchKey }),
  updateServiceCallStage: (id: string, data: Record<string, unknown>) => patchJson<{ ok: boolean; row: CallRecord }>(`/service-calls/${id}/stage`, data),
  transferServiceCall: (id: string, data: { targetUserId: string; note?: string }) => patchJson<{ ok: boolean; row: CallRecord }>(`/service-calls/${id}/transfer`, data),
  updateServiceCallSerialNumber: (id: string, serialNumber: string) => patchJson<{ ok: boolean; row: CallRecord }>(`/service-calls/${id}/serial-number`, { serialNumber }),
  updateServiceReportMedia: (id: string, data: { photoProofUrl?: string; extraPhotoUrls?: string[]; signatureUrl?: string; signedByName?: string }) => patchJson<{ ok: boolean; row: CallRecord }>(`/service-calls/${id}/report-media`, data),
  pmsTasks: (params: Record<string, string>) => getJson<PmsListResponse>('/pms?' + new URLSearchParams(params)),
  pmsEngineers: (q: string) => getJson<{ ok: boolean; rows: CallAssignee[] }>(`/pms/engineers?${new URLSearchParams({ q })}`),
  savePmsTask: (data: PmsTask) => data._id ? patchJson<{ ok: boolean }>(`/pms/${data._id}`, data) : postJson<{ ok: boolean; id: string }>('/pms', data),
  importPmsTasks: (rows: Record<string, string>[]) => postJson<{ ok: boolean; imported: number; skipped: number; errors: string[] }>('/pms/import', { rows }),
  completePmsTask: (id: string, data: { status?: string; notes?: string; prePhotos: string[]; postPhotos: string[]; companyReportUrl?: string }) => patchJson<{ ok: boolean }>(`/pms/${id}/complete`, data),
  deletePmsTask: (id: string) => deleteJson<{ ok: boolean }>(`/pms/${id}`),
  careerJobs: () => getJson<{ ok: boolean; rows: CareerJob[]; stats: CareerStats }>('/career-jobs'),
  careerApplications: (params: Record<string, string>) => getJson<{ ok: boolean; rows: CareerApplication[]; total: number; page: number; limit: number }>(`/career-jobs/applications?${new URLSearchParams(params)}`),
  reviewCareerApplication: (id: string, status: string, reviewNote: string) => patchJson<{ ok: boolean }>(`/career-jobs/applications/${id}`, { status, reviewNote }),
  saveCareerJob: (data: CareerJob) => data._id ? patchJson<{ ok: boolean }>('/career-jobs/' + data._id, data) : postJson<{ ok: boolean }>('/career-jobs', data),
  userDepartments: () => getJson<{ ok: boolean; rows: { _id: string; name: string }[] }>('/user-management/departments'),
  addUserDepartment: (name: string) => postJson<{ ok: boolean; row: { _id: string; name: string } }>('/user-management/departments', { name }),
  managedUsers: (q: string, page: number) => getJson<{ ok: boolean; rows: ManagedUser[]; total: number }>('/user-management?' + new URLSearchParams({ q, page: String(page) })),
  saveManagedUser: (user: ManagedUser) => user._id ? patchJson<{ ok: boolean }>('/user-management/' + user.source + '/' + user._id, user) : postJson<{ ok: boolean }>('/user-management', user),
  mySignature: () => getJson<{ ok: boolean; signatureUrl: string }>('/profile/signature'),
  saveMySignature: (signature: import('../../utils/quotationSignature').QuotationSignatureInput | null) => patchJson<{ ok: boolean; signatureUrl: string }>('/profile/signature', { signature }),
  dismissNotifications: (ids: string[]) => postJson<{ ok: boolean }>('/notification-summary/dismiss', { ids }),
  notificationSummary: (employeeId?: string) => getJson<{ ok: boolean; dismissedIds?: string[]; notices?: { _id: string; title: string; body: string; createdAt: string }[]; expenses?: Record<string, unknown>[]; leaveDecisions?: { _id: string; title: string; body: string; decision: string; createdAt: string }[]; serviceResults?: { _id: string; title: string; body: string; createdAt: string; page?: string }[]; serviceRequests?: { _id: string; customerName?: string; equipmentName?: string; requestedAssigneeName?: string; requestedAt?: string; createdAt?: string }[]; leaves: Record<string, unknown>[]; tasks: Record<string, unknown>[]; visits: Record<string, unknown>[]; enquiries: Record<string, unknown>[] }>(`/notification-summary${employeeId ? `?employeeId=${encodeURIComponent(employeeId)}` : ''}`),
  requestLeaveChange: (id: string, action: 'edit' | 'delete', details?: unknown) => postJson<{ ok: boolean }>(`/leaves/${id}/change-request`, { action, details }),
  myDashboard: () => getJson<{
    ok: boolean; personal: boolean; department?: string; dashboardConfig?: DepartmentDashboardConfig;
    counts: Record<string, number>;
    recentTasks: Task[]; myServiceCalls?: MyServiceCall[]; myOngoingCalls?: MyServiceCall[];
  }>('/dashboard'),
  dashboard: () => getJson<DashboardResponse>('/dashboard'),
  // Real segment breakdowns for the dashboard KPI pie tiles (only tiles with data).
  kpiBreakdowns: () => getJson<{ ok: boolean; breakdowns: Record<string, { parts: string[]; segments: number[] }> }>('/kpi-breakdowns'),
  enquiries: () => getJson<ListResponse>('/enquiries'),
  updateEnquiry: (id: string, data: EnquiryUpdate) => patchJson<UpdateResponse>(`/enquiries/${id}`, data),
  deleteEnquiry: (id: string) => deleteJson<{ ok: boolean; deleted?: number }>(`/enquiries/${id}`),
  quotations: (params: QuotationQuery = {}) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.q) qs.set('q', params.q);
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return getJson<PaginatedResponse>(`/quotations${suffix}`);
  },
  createQuotation: (data: NewQuotation) => postJson<UpdateResponse>('/quotations', data),
  saveQuotationSignature: (id: string, signature: import('../../utils/quotationSignature').QuotationSignatureInput | null, employeeId?: string) =>
    patchJson<{ ok: boolean; signature: import('../../utils/quotationSignature').QuotationSignature | null; employeeId?: string; salesPerson?: string }>(`/quotations/${id}/signature`, { signature, employeeId }),
  saveQuotationPdf: (id: string, quotationPdf: string) =>
    patchJson<{ ok: boolean; quotationPdf?: string }>(`/quotations/${id}/pdf`, { quotationPdf }),
  customersList: (params: { page?: number; limit?: number; q?: string; city?: string; status?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.q) qs.set('q', params.q);
    if (params.city && params.city !== 'all') qs.set('city', params.city);
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return getJson<CustomerListResponse>(`/customers-list${suffix}`);
  },
  customerHistory: (id: string) => getJson<CustomerHistoryResponse>(`/customers/${id}/history`),
  exportCustomers: (params: { q: string; city: string; status: string }) =>
    getJson<{ ok: boolean; rows: Customer[] }>(`/customers-list/export?${new URLSearchParams(params)}`),
  updateCustomer: (id: string, data: Partial<Omit<Customer, '_id'>>) =>
    patchJson<{ ok: boolean; row?: Customer }>(`/customers/${id}`, data),
  // Resolves on 409 so the caller can show what the customer is still linked to.
  deleteCustomer: async (id: string, force = false): Promise<CustomerDeleteResponse> => {
    const res = await authenticatedFetch(`${API_URL}/api/erp/customers/${id}${force ? '?force=true' : ''}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    });
    const data = (await res.json().catch(() => ({}))) as CustomerDeleteResponse;
    if (res.status === 409) return data;
    if (!res.ok || !data?.ok) throw new Error(data?.error || `Request failed (${res.status})`);
    return data;
  },
  searchCustomers: (q: string) => getJson<{ rows: CustomerOption[] }>(`/customers?q=${encodeURIComponent(q)}`),
  createCustomer: (data: { name: string; city?: string; mobile?: string; email?: string }) =>
    postJson<{ ok: boolean; customer: CustomerOption }>('/customers', data),
  employees: () => getJson<{ rows: EmployeeOption[] }>('/employees'),
  team: () => getJson<{ rows: Record<string, unknown>[] }>('/team'),
  attendance: (params?: string | { date?: string; from?: string; to?: string; month?: number; year?: number; employeeId?: string; all?: boolean }, empId?: string) => {
    const qs = new URLSearchParams();
    if (typeof params === 'string') {
      qs.set('date', params);
      if (empId) qs.set('employeeId', empId);
    } else if (params) {
      if (params.date) qs.set('date', params.date);
      if (params.from) qs.set('from', params.from);
      if (params.to) qs.set('to', params.to);
      if (params.month) qs.set('month', String(params.month));
      if (params.year) qs.set('year', String(params.year));
      if (params.employeeId) qs.set('employeeId', params.employeeId);
      if (params.all) qs.set('all', 'true');
    }
    return getJson<{ ok: boolean; date: string; rows: Record<string, unknown>[] }>(`/attendance${qs.toString() ? `?${qs}` : ''}`);
  },
  attendanceRange: (from: string, to: string, employeeId?: string) => {
    const qs = new URLSearchParams({ from, to });
    if (employeeId) qs.set('employeeId', employeeId);
    return getJson<{ ok: boolean; rows: Record<string, unknown>[] }>(`/attendance?${qs}`);
  },
  checkIn: (data: { employeeId: string; latitude?: number | ''; longitude?: number | ''; address?: string }) =>
    postJson<{ ok: boolean; row?: Record<string, unknown> }>('/attendance/checkin', data),
  checkOut: (employeeId: string) => patchJson<{ ok: boolean; outDateTime?: string; totalHours?: string }>('/attendance/checkout', { employeeId }),
  markAttendance: (data: { employeeId: string; date?: string; status?: string; inTime?: string; outTime?: string; inDateTime?: string; outDateTime?: string; totalHours?: string; address?: string; remarks?: string }) =>
    postJson<{ ok: boolean; row?: Record<string, unknown> }>('/attendance/manual-mark', data),
  bulkMarkAttendance: (data: { date?: string; employeeIds: string[]; status?: string; inTime?: string; outTime?: string }) =>
    postJson<{ ok: boolean; count?: number }>('/attendance/bulk', data),
  deleteAttendance: (id: string) => deleteJson<{ ok: boolean; deleted?: number }>(`/attendance/${id}`),
  leaves: (employeeId?: string) => getJson<{ rows: Record<string, unknown>[] }>(`/leaves${employeeId ? `?employeeId=${employeeId}` : ''}`),
  applyLeave: (data: { employeeId: string; fromDate: string; toDate: string; type: string; reason: string; halfDay?: boolean; session?: string }) =>
    postJson<{ ok: boolean; row?: Record<string, unknown> }>('/leaves', data),
  updateLeave: (id: string, status: string) => patchJson<{ ok: boolean; status?: string }>(`/leaves/${id}`, { status }),
  updateEmployee: (id: string, data: { name?: string; email?: string; phone?: string; locationName?: string; status?: string; designation?: string; department?: string; shiftStart?: string; shiftEnd?: string; weekOff?: string; salary?: string }) =>
    patchJson<{ ok: boolean; row?: Record<string, unknown> }>(`/team/${id}`, data),
  createEmployee: (data: { name: string; email: string; password: string; phone?: string; designation?: string; department?: string; shiftStart?: string; shiftEnd?: string; weekOff?: string; salary?: string }) =>
    postJson<{ ok: boolean; row?: Record<string, unknown> }>('/team', data, undefined,
      typeof window !== 'undefined' && ['criticaremedicals.com', 'www.criticaremedicals.com'].includes(window.location.hostname) ? '' : API_URL),
  // Resolves (rather than throwing) on 409 so the caller can show what the
  // employee is still linked to and offer a forced delete.
  deleteEmployee: async (id: string, force = false): Promise<EmployeeDeleteResponse> => {
    const res = await authenticatedFetch(`${API_URL}/api/erp/team/${id}${force ? '?force=true' : ''}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    });
    const data = (await res.json().catch(() => ({}))) as EmployeeDeleteResponse;
    if (res.status === 409) return data;
    if (!res.ok || !data?.ok) throw new Error(data?.error || `Request failed (${res.status})`);
    return data;
  },
  createProduct: (data: { productName: string; productCode?: string; companyName?: string; category?: string; description?: string; imageUrl?: string; hsnCode?: string; unitPrice?: number; gstRate?: number; stock?: number; status?: string }) =>
    postJson<{ ok: boolean; row?: Record<string, unknown> }>('/products', data),
  updateProduct: (id: string, data: Partial<{ productName: string; productCode: string; companyName: string; category: string; description: string; imageUrl: string; hsnCode: string; unitPrice: number; gstRate: number; stock: number; status: string }>) =>
    patchJson<{ ok: boolean; row?: Record<string, unknown> }>(`/products/${id}`, data),
  deleteProduct: (id: string) => deleteJson<{ ok: boolean; deleted?: number }>(`/products/${id}`),
  searchProducts: (q: string) => getJson<{ rows: ProductOption[] }>(`/products-list?q=${encodeURIComponent(q)}`),
  searchQuotationProducts: (q: string) => getJson<{ rows: ProductOption[] }>(`/products-list?source=quotation&q=${encodeURIComponent(q)}`),
  masterProducts: (params: Record<string, string>) => getJson<{ ok: boolean; rows: MasterProduct[]; total: number; page: number; limit: number; stats: { total: number; active: number; inactive: number }; companies?: { name: string; count: number }[] }>(`/master?${new URLSearchParams(params)}`),
  saveMasterProduct: (product: MasterProduct) => product._id ? patchJson<{ ok: boolean; row: MasterProduct }>(`/master/${product._id}`, product) : postJson<{ ok: boolean; row: MasterProduct }>('/master', product),

  billings: (params: { page?: number; limit?: number; q?: string; status?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.q) qs.set('q', params.q);
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return getJson<BillingListResponse>(`/billings${suffix}`);
  },
  billing: (id: string) => getJson<{ ok: boolean; row: Billing; company: CompanySettings }>(`/billings/${id}`),
  createBilling: (data: NewBilling) => postJson<{ ok: boolean; row?: Billing }>('/billings', data),
  updateBilling: (id: string, data: Partial<NewBilling>) => patchJson<{ ok: boolean; row?: Billing }>(`/billings/${id}`, data),
  deleteBilling: (id: string) => deleteJson<{ ok: boolean; deleted?: number }>(`/billings/${id}`),
  paymentFollowUps: (params: { q?: string; scope?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.scope) qs.set('scope', params.scope);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return getJson<PaymentFollowUpResponse>(`/payment-followups${suffix}`);
  },
  addPayment: (id: string, data: { amount: number; date?: string; mode?: string; reference?: string; note?: string }) =>
    postJson<{ ok: boolean; row?: Billing }>(`/billings/${id}/payments`, data),
  deletePayment: (id: string, paymentId: string) =>
    deleteJson<{ ok: boolean; row?: Billing }>(`/billings/${id}/payments/${paymentId}`),
  saveFollowUp: (id: string, data: { nextDate?: string | null; remark?: string }) =>
    patchJson<{ ok: boolean; row?: Billing }>(`/billings/${id}/followup`, data),
  companySettings: () => getJson<{ ok: boolean; settings: CompanySettings }>('/company-settings'),
  saveCompanySettings: (data: Partial<CompanySettings>) =>
    patchJson<{ ok: boolean; settings: CompanySettings }>('/company-settings', data),
  // ── Sales field visits & follow-ups (GPS-tracked; new `salesvisits` collection) ──
  salesVisits: (date?: string, employeeId?: string) => {
    const qs = new URLSearchParams();
    if (date) qs.set('date', date);
    if (employeeId) qs.set('employeeId', employeeId);
    return getJson<{ ok: boolean; date: string; rows: Record<string, unknown>[] }>(`/sales-visits${qs.toString() ? `?${qs}` : ''}`);
  },
  salesVisitsRange: (from: string, to: string, employeeId?: string) => {
    const qs = new URLSearchParams({ from, to });
    if (employeeId) qs.set('employeeId', employeeId);
    return getJson<{ ok: boolean; rows: Record<string, unknown>[] }>(`/sales-visits?${qs}`);
  },
  startVisit: (data: { employeeId: string; shift: string; customerName: string; city?: string; purpose?: string; salesPersonName?: string; latitude?: number | ''; longitude?: number | ''; address?: string }) =>
    postJson<{ ok: boolean; row?: Record<string, unknown> }>('/sales-visits/start', data),
  createPlan: (data: { employeeId: string; shift: string; salesPersonName?: string; date?: string; companies: { name: string; city?: string; purpose?: string }[] }) =>
    postJson<{ ok: boolean; inserted?: number }>('/sales-visits/plan', data),
  createFollowUp: (data: { employeeId?: string; shift: string; salesPersonName?: string; date?: string; status?: string; companies: { name: string; city?: string; address?: string; purpose?: string }[] }) =>
    postJson<{ ok: boolean; inserted?: number }>('/follow-ups/plan', data),
  updateFollowUp: (id: string, status: string) =>
    patchJson<{ ok: boolean; row?: Record<string, unknown> }>(`/follow-ups/${id}`, { status }),
  departFollowUp: (id: string, data: { latitude?: number | ''; longitude?: number | ''; address?: string }) =>
    patchJson<{ ok: boolean; row?: Record<string, unknown> }>(`/follow-ups/${id}/depart`, data),
  arriveFollowUp: (id: string, data: { latitude?: number | ''; longitude?: number | ''; address?: string }) =>
    patchJson<{ ok: boolean; row?: Record<string, unknown> }>(`/follow-ups/${id}/arrive`, data),
  visits: (date?: string, employeeId?: string) => {
    const qs = new URLSearchParams();
    if (date) qs.set('date', date);
    if (employeeId) qs.set('employeeId', employeeId);
    return getJson<{ ok: boolean; rows: Record<string, unknown>[] }>(`/visits${qs.toString() ? `?${qs}` : ''}`);
  },
  visitsRange: (from: string, to: string, employeeId?: string) => {
    const qs = new URLSearchParams({ from, to });
    if (employeeId) qs.set('employeeId', employeeId);
    return getJson<{ ok: boolean; rows: Record<string, unknown>[] }>(`/visits?${qs}`);
  },
  visitLeads: (type: 'interested' | 'lost', employeeId?: string) => {
    const qs = new URLSearchParams({ type });
    if (employeeId) qs.set('employeeId', employeeId);
    return getJson<{ ok: boolean; rows: Record<string, unknown>[] }>(`/visits/leads?${qs}`);
  },
  markLead: (id: string, action: 'lost' | 'reopen', reason?: string) =>
    patchJson<{ ok: boolean; row?: Record<string, unknown> }>(`/visits/${id}/lead`, { action, reason }),
  myAttendanceToday: async (token?: string) => {
    if (!token) throw new Error('Please log out and log in again to load attendance.');
    const res = await authenticatedFetch(`${API_URL}/api/erp/attendance/today`, {
      headers: { Authorization: `Bearer ${token}` }, cache: 'no-store',
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Could not load attendance');
    return data as { ok: boolean; row: { inDateTime?: string; outDateTime?: string } | null };
  },
  markMyAttendance: (type: 'checkin' | 'checkout', latitude: number, longitude: number, address: string, accuracy: number) => {
    let token: string | undefined;
    try { token = (JSON.parse(localStorage.getItem('criticare.user') || 'null') as ErpUser | null)?.pushToken; } catch { /* Require a fresh login below. */ }
    if (!token) return Promise.reject(new Error('Session expired. Please log out and log in again to mark attendance.'));
    return postJson<{ ok: boolean; type: string; time: string }>('/attendance/mark', { type, latitude, longitude, address, accuracy }, token);
  },
  // GPS points captured by visits (Check In / Check Out) in GPS-log row shape
  visitGps: (params: { mobile?: string; month?: string; from?: string; to?: string; q?: string; page?: number; limit?: number } = {}) => {
    const qs = new URLSearchParams({ page: String(params.page || 1), limit: String(params.limit || 50) });
    if (params.mobile && params.mobile !== 'all') qs.set('mobile', params.mobile);
    if (params.month) qs.set('month', params.month);
    if (params.from) qs.set('from', params.from);
    if (params.to) qs.set('to', params.to);
    if (params.q) qs.set('q', params.q);
    return getJson<VisitGpsResponse>(`/visits/gps${qs.toString() ? `?${qs}` : ''}`);
  },
  clientVisitHistory: (id: string, page = 1) => getJson<{ ok: boolean; clientName: string; total: number; page: number; limit: number; rows: ClientVisitHistoryRow[] }>(`/visits/${encodeURIComponent(id)}/history?page=${page}`),
  visitSuggestions: (kind: 'company' | 'doctor', q: string, company = '') => getJson<{ ok: boolean; rows: { name: string; doctorName: string; address: string }[] }>(`/visits/suggestions?${new URLSearchParams({ kind, q, company })}`),
  createVisitPlan:(data: { employeeId?: string; shift: string; salesPersonName?: string; date?: string; companies: { name: string; doctorName?: string; city?: string; address?: string }[] }) =>
    postJson<{ ok: boolean; inserted?: number }>('/visits/plan', data),
  departVisitPlan: (id: string, data: { latitude?: number | ''; longitude?: number | ''; address?: string }) =>
    patchJson<{ ok: boolean; row?: Record<string, unknown> }>(`/visits/${id}/depart`, data),
  arriveVisitPlan: (id: string, data: { latitude?: number | ''; longitude?: number | ''; address?: string }) =>
    patchJson<{ ok: boolean; row?: Record<string, unknown> }>(`/visits/${id}/arrive`, data),
  completeVisit: (id: string) =>
    patchJson<{ ok: boolean; row?: Record<string, unknown> }>(`/visits/${id}/complete`, {}),
  saveVisitCheckout: (data: { visitId?: string; personName: string; contactNumber: string; purpose: string; interested?: string; discussionPoint?: string; nextMeetingDate?: string; latitude?: number | ''; longitude?: number | ''; address?: string }) =>
    postJson<{ ok: boolean; _id?: string }>('/visits/checkout', data),
  followUps: (date?: string, employeeId?: string) => {
    const qs = new URLSearchParams();
    if (date) qs.set('date', date);
    if (employeeId) qs.set('employeeId', employeeId);
    return getJson<{ ok: boolean; date: string; rows: Record<string, unknown>[] }>(`/follow-ups${qs.toString() ? `?${qs}` : ''}`);
  },
  departVisit: (id: string, data: { latitude?: number | ''; longitude?: number | ''; address?: string }) =>
    patchJson<{ ok: boolean }>(`/sales-visits/${id}/depart`, data),
  arriveVisit: (id: string, data: { latitude?: number | ''; longitude?: number | ''; address?: string }) =>
    patchJson<{ ok: boolean }>(`/sales-visits/${id}/arrive`, data),
  outVisit: (id: string, data: { latitude?: number | ''; longitude?: number | ''; address?: string; remark?: string }) =>
    patchJson<{ ok: boolean }>(`/sales-visits/${id}/out`, data),
  pingTrack: (id: string, data: { latitude: number; longitude: number }) =>
    postJson<{ ok: boolean }>(`/sales-visits/${id}/track`, data),
  purchaseOrders: () => getJson<ListResponse>('/purchase-orders'),
  searchOrderProducts: (q: string) => getJson<{ rows: ProductOption[] }>(`/products-list?source=catalog&q=${encodeURIComponent(q)}`),
  createSalesOrder: (data: { requestId: string; employeeId?: string; customer: { name: string; phone: string; city: string; address: string }; items: { productId?: string; productName: string; quantity: number; unitPrice: number; gstRate: number }[]; paymentMethod: string }) => postJson<{ ok: boolean; row: Record<string, unknown> }>('/sales-orders', data),
  expenses: (params: Record<string, string>) => getJson<ExpenseResponse>(`/expenses?${new URLSearchParams(params)}`),
  createExpense: (data: ExpenseInput) => postJson<{ ok: boolean }>('/expenses', data),
  reviewExpense: (id: string, status: string, note?: string) => patchJson<{ ok: boolean }>(`/expenses/${id}/status`, { status, note }),
  salesOrders: () => getJson<ListResponse>('/sales-orders'),
  deliveries: () => getJson<{ ok: boolean; rows: LegacyDeliveryTask[] }>('/deliveries'),
  // Tag a sales order with the responsible salesperson (drives per-employee targets).
  assignOrderSalesperson: (id: string, employeeId: string | null, employeeName?: string) =>
    patchJson<{ ok: boolean; row?: Record<string, unknown> }>(`/sales-orders/${id}/salesperson`, { employeeId, employeeName }),
  approveSalesOrder: (id: string, data: { expectedRevision?: number; decision: 'approved' | 'rejected'; note?: string }) =>
    patchJson<{ ok: boolean; row: Record<string, unknown> }>(`/sales-orders/${id}/approve`, data),
  deliverSalesOrder: (
    id: string,
    data: { expectedRevision?: number;
      items: { index: number; installationRequired: boolean }[];
      podUrl: string;
      podName?: string;
      deliveredDate?: string;
      challanNo?: string;
      remarks?: string;
    },
  ) => patchJson<{ ok: boolean; row: Record<string, unknown> }>(`/sales-orders/${id}/deliver`, data),
  saveSalesOrderInstallation: (
    id: string,
    data: { expectedRevision?: number;
      items: {
        index: number;
        serialNumber: string;
        serialNumbers?: string[];
        installationDate: string;
        installedBy?: string;
        siteLocation?: string;
        installationNotes?: string;
        amcEnabled: boolean;
        amcYears?: number | null;
        amcStartDate?: string;
        amcAnnualRate?: number;
      }[];
    },
  ) => patchJson<{ ok: boolean; row: Record<string, unknown> }>(`/sales-orders/${id}/installation`, data),
  finalizeSalesOrderInstallation: (
    id: string,
    data: { expectedRevision?: number;
      itemIndexes: number[];
      signedReportUrl: string;
      signedReportName?: string;
      customerSignatory?: string;
      finalizeRemarks?: string;
      syncToEquipment?: boolean;
    },
  ) => patchJson<{ ok: boolean; row: Record<string, unknown> }>(`/sales-orders/${id}/installation/finalize`, data),
  products: () => getJson<ListResponse>('/products'),
  parts: () => getJson<ListResponse>('/parts'),
  createPart: (data: { partName: string; productId?: string; companyId?: string; price?: number; gst?: number; totalPrice?: number; description?: string; imageUrl?: string; status?: string }) =>
    postJson<{ ok: boolean; row?: Record<string, unknown> }>('/parts', data),
  updatePart: (id: string, data: Partial<{ partName: string; productId: string; companyId: string; price: number; gst: number; totalPrice: number; description: string; imageUrl: string; status: string }>) =>
    patchJson<{ ok: boolean; row?: Record<string, unknown> }>(`/parts/${id}`, data),
  deletePart: (id: string) => deleteJson<{ ok: boolean; deleted?: number }>(`/parts/${id}`),
  // ── Real-time GPS logs & Excel upload (new `gpslogs` collection) ──
  gpsLogs: (params: { mobile?: string; from?: string; to?: string; q?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.mobile && params.mobile !== 'all') qs.set('mobile', params.mobile);
    if (params.from) qs.set('from', params.from);
    if (params.to) qs.set('to', params.to);
    if (params.q) qs.set('q', params.q);
    return getJson<{ ok: boolean; rows: Record<string, unknown>[]; mobiles: string[]; total: number }>(`/gps-logs${qs.toString() ? `?${qs}` : ''}`);
  },
  gpsBulk: (rows: Record<string, unknown>[], source = 'excel') =>
    postJson<{ ok: boolean; inserted?: number }>('/gps-logs/bulk', { rows, source }),
  gpsPing: (data: { mobileNumber?: string; name?: string; latitude: number; longitude: number; address?: string }) =>
    postJson<{ ok: boolean; row?: Record<string, unknown> }>('/gps-logs/ping', data),
  gpsClear: (source?: string) => deleteJson<{ ok: boolean; deleted?: number }>(`/gps-logs${source ? `?source=${source}` : ''}`),
  // ── Broadcast Notices (real-time notifications) ──
  broadcasts: () => getJson<{ ok: boolean; rows: Record<string, unknown>[] }>('/broadcasts'),
  sendBroadcast: (data: { title: string; message: string; type: 'urgent' | 'important' | 'info' }) =>
    postJson<{ ok: boolean; _id?: string }>('/broadcasts', data),
  dismissBroadcast: (id: string) =>
    patchJson<{ ok: boolean; message?: string }>(`/broadcasts/${id}`, {}),
  // ── Sales targets (admin-set; actual computed live from orders) ──
  // Pass employeeId to get that employee's own + company-wide targets.
  targets: (employeeId?: string) => getJson<TargetListResponse>(`/targets${employeeId ? `?employeeId=${encodeURIComponent(employeeId)}` : ''}`),
  saveTarget: (data: { period: TargetPeriod; metric: TargetMetric; target: number; note?: string; employeeId?: string | null; employeeName?: string }) =>
    postJson<{ ok: boolean; row: Target }>('/targets', data),
  updateTarget: (id: string, data: { target?: number; note?: string }) =>
    patchJson<{ ok: boolean; row: Target }>(`/targets/${id}`, data),
  deleteTarget: (id: string) => deleteJson<{ ok: boolean; deleted?: number }>(`/targets/${id}`),
  // ── Payroll / salary slips ──
  payrollPrefill: (employeeId: string, month: number, year: number) =>
    getJson<PayrollPrefill>(`/payroll/prefill?employeeId=${encodeURIComponent(employeeId)}&month=${month}&year=${year}`),
  payslips: (params: { employeeId?: string; month?: number; year?: number } = {}) => {
    const qs = new URLSearchParams();
    if (params.employeeId) qs.set('employeeId', params.employeeId);
    if (params.month) qs.set('month', String(params.month));
    if (params.year) qs.set('year', String(params.year));
    const suffix = qs.toString() ? `?${qs}` : '';
    return getJson<{ ok: boolean; rows: Payslip[] }>(`/payslips${suffix}`);
  },
  savePayslip: (data: {
    employeeId: string; employeeName: string; empCode?: string; designation?: string; department?: string;
    month: number; year: number; workingDays: number; paidDays: number; lopDays: number;
    earnings: PayLine[]; deductions: PayLine[];
    bankName?: string; accountNumber?: string; ifsc?: string; pan?: string; uan?: string; note?: string;
  }) => postJson<{ ok: boolean; row: Payslip }>('/payslips', data),
  deletePayslip: (id: string) => deleteJson<{ ok: boolean; deleted?: number }>(`/payslips/${id}`),
  // ── Global UI settings (chart style / theme / font) ──
  uiSettings: () => getJson<{ ok: boolean; ui: { chartStyle: string; theme: string; font: string } }>('/settings/ui'),
  saveUiSettings: (ui: { chartStyle: string; theme: string; font: string }) =>
    patchJson<{ ok: boolean; ui: { chartStyle: string; theme: string; font: string } }>('/settings/ui', { ui }),
  // ── Department mobile dashboard layouts ──
  departmentDashboards: () => getJson<{ ok: boolean; configs: Record<string, DepartmentDashboardConfig> }>('/settings/department-dashboards'),
  saveDepartmentDashboards: (configs: Record<string, DepartmentDashboardConfig>) =>
    patchJson<{ ok: boolean; configs: Record<string, DepartmentDashboardConfig> }>('/settings/department-dashboards', { configs }),
  // ── Attendance settings (auto out-punch) ──
  attendanceSettings: () => getJson<{ ok: boolean; autoOutPunch: { enabled: boolean; time: string } }>('/settings/attendance'),
  saveAttendanceSettings: (autoOutPunch: { enabled: boolean; time: string }) =>
    patchJson<{ ok: boolean; autoOutPunch: { enabled: boolean; time: string } }>('/settings/attendance', { autoOutPunch }),
  // ── Notification settings (which categories are sent) ──
  notificationSettings: () => getJson<{ ok: boolean; notifications: Record<string, boolean> }>('/settings/notifications'),
  saveNotificationSettings: (notifications: Record<string, boolean>) =>
    patchJson<{ ok: boolean; notifications: Record<string, boolean> }>('/settings/notifications', { notifications }),
  // ── Notification feed (attendance, tasks, edit/delete approvals) ──
  notices: (status?: string) => getJson<NoticeListResponse>(`/notices${status ? `?status=${status}` : ''}`),
  createNotice: (data: NewNotice) => postJson<{ ok: boolean; row?: Notice; skipped?: boolean }>('/notices', data),
  updateNotice: (id: string, status: string) => patchJson<{ ok: boolean }>(`/notices/${id}`, { status }),
  markAllNotices: () => postJson<{ ok: boolean; updated?: number }>('/notices/read-all', {}),
  // ── One-time tasks ──
  tasks: (employeeId?: string) => getJson<{ ok: boolean; rows: Task[] }>(`/tasks${employeeId ? `?employeeId=${encodeURIComponent(employeeId)}` : ''}`),
  createTask: (data: NewTask) => postJson<{ ok: boolean; row: Task }>('/tasks', data),
  updateTask: (id: string, data: Partial<NewTask> & { status?: string; remark?: string; requirement?: string }) =>
    patchJson<{ ok: boolean; row: Task }>(`/tasks/${id}`, data),
  deleteTask: (id: string) => deleteJson<{ ok: boolean; deleted?: number }>(`/tasks/${id}`),
  uploadFolders: () => getJson<{ ok: boolean; folders: string[] }>('/uploads/folders'),
  uploadedFiles: (folder: string) =>
    getJson<{ ok: boolean; folder: string; files: UploadedFileItem[] }>(`/uploads/list?folder=${encodeURIComponent(folder)}`),
  terms: () => getJson<{ ok: boolean; rows: TermItem[] }>('/terms'),
  saveTerm: (data: TermItem) =>
    data._id
      ? patchJson<{ ok: boolean; row: TermItem }>(`/terms/${data._id}`, data)
      : postJson<{ ok: boolean; row: TermItem }>('/terms', data),
  deleteTerm: (id: string) => deleteJson<{ ok: boolean }>(`/terms/${id}`),
};

export interface TermItem {
  _id?: string;
  title: string;
  description: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface LegacyDeliveryTask {
  _id: string;
  employeeId: string;
  employeeName: string;
  title: string;
  hospitalName: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: { productName: string; quantity: number }[];
  dueDate?: string | null;
  deliveryTime?: string;
  isDeliveryStarted: boolean;
  isDeliveryCompleted: boolean;
  status: string;
  billStatus?: string;
  receiverName?: string;
  receiverPhone?: string;
  chalan?: string;
  customerSignature?: string;
  deliveryTaskPdf?: string;
  createdAt?: string | null;
}

export interface UploadedFileItem {
  name: string;
  folder: string;
  relativePath: string;
  url: string;
  bytes: number;
  modifiedAt: string;
  isPdf: boolean;
}

export interface Task {
  _id: string;
  doctorName: string;
  hospital?: string;
  city?: string;
  purpose?: string;
  dueDate?: string | null;
  assignedToId: string;
  assignedToName?: string;
  assignedByName?: string;
  status: 'pending' | 'completed';
  remark?: string;
  requirement?: string;
  completedAt?: string | null;
  createdAt?: string;
}
export interface NewTask {
  doctorName: string;
  hospital?: string;
  city?: string;
  purpose?: string;
  dueDate?: string;
  assignedToId: string;
  assignedToName?: string;
  assignedByName?: string;
}

export interface Notice {
  _id: string;
  category: string;
  title: string;
  body?: string;
  actorName?: string;
  actorRole?: string;
  entity?: string;
  requiresApproval?: boolean;
  status: 'pending' | 'unread' | 'read' | 'approved' | 'rejected' | 'dismissed';
  createdAt?: string;
}
export interface NoticeListResponse {
  ok: boolean;
  rows: Notice[];
  counts: { pending: number; unread: number };
  error?: string;
}
export interface NewNotice {
  category: string;
  title: string;
  body?: string;
  actorName?: string;
  actorRole?: string;
  entity?: string;
  requiresApproval?: boolean;
}

// Fire-and-forget: record a user edit/delete so the admin gets an approval notice.
// Reads the logged-in user from local storage for the actor name/role.
export function notifyActivity(action: 'edit' | 'delete', entity: string, name: string): void {
  let actorName = 'A user'; let actorRole = '';
  try {
    const u = JSON.parse(localStorage.getItem('criticare.user') || 'null') as ErpUser | null;
    if (u) { actorName = u.name || u.email || actorName; actorRole = u.role || ''; }
  } catch { /* ignore */ }
  const category = action === 'edit' ? 'editApproval' : 'deleteApproval';
  const title = `${actorName} ${action === 'edit' ? 'edited' : 'deleted'} ${entity}`;
  erpApi.createNotice({ category, title, body: name, actorName, actorRole, entity, requiresApproval: true }).catch(() => { /* non-blocking */ });
}

// ── small formatting helpers shared by the pages ──

export const fmtDate = (v: unknown): string => {
  if (!v) return '—';
  const d = new Date(v as string);
  // All-numeric dd/mm/yyyy so dates read as figures and line up under each
  // other in tables (paired with the ERP's tabular digits).
  return isNaN(d.getTime())
    ? String(v)
    : d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export const fmtMoney = (v: unknown): string => {
  const n = Number(v);
  if (!isFinite(n)) return '—';
  // Always two decimals, so a column of amounts has a consistent width.
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// Safely read a nested value like get(row, 'customer.customerName')
export const get = (obj: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((acc, key) => (acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[key] : undefined), obj);

export interface ClientVisitHistoryRow {
  _id: string; customerName?: string; doctorName?: string; salesPersonName?: string; employeeName?: string;
  historyDate?: string; date?: string; createdAt?: string; status?: string;
  departDateTime?: string; arriveDateTime?: string; outDateTime?: string; stayDuration?: string;
  personName?: string; contactNumber?: string; purpose?: string; interested?: string; discussionPoint?: string; nextMeetingDate?: string; remark?: string; address?: string; city?: string;
}

export interface CareerStats { totalJobs: number; published: number; applications: number; shortlisted: number; general: number }
export interface CareerApplication { _id: string; jobId?: string; jobTitle: string; name: string; email: string; phone: string; city: string; experience: string; message?: string; resumeUrl?: string; resumeName?: string; status: string; reviewNote?: string; createdAt?: string }

export interface PmsTask {
  _id?: string; customerName: string; contactPerson?: string; phone?: string; equipmentName: string; serialNumber?: string;
  location?: string; city?: string; month?: string; startDate?: string; endDate?: string;
  assignedToId?: string | null; assignedTo?: string; assignedAt?: string; status?: string;
  prePhotos?: string[]; postPhotos?: string[]; companyReportUrl?: string; notes?: string;
  completedAt?: string; completedByName?: string; createdByName?: string; createdAt?: string;
}
export interface PmsListResponse {
  ok: boolean; rows: PmsTask[]; total: number; page: number; limit: number; today: string;
  summary: { total: number; pending: number; in_progress: number; done: number; overdue: number };
}
export interface OrthoImplantItem {
  _id: string;
  code: string;
  name: string;
  kind: 'Implant' | 'Instrument Set' | 'Consumable';
  category: string;
  batchLotNo: string;
  serialNo: string;
  expiryDate: string;
  sterilityStatus: string;
  stockQty: number;
  reservedQty: number;
  unitPrice: number;
  gstPercent: number;
  location: string;
  bomItems?: string[];
  notes?: string;
}

export interface OrthoCaseItem {
  itemId: string;
  itemName: string;
  kind: 'Implant' | 'Instrument Set' | 'Consumable';
  /** Stage 2 challan column "Size / Spec" */
  sizeSpec: string;
  batchLotNo: string;
  serialNo: string;
  expiryDate: string;
  requestedQty: number;
  dispatchedQty: number;
  usedQty: number;
  openedUnusedQty: number;
  returnedOkQty: number;
  damagedQty: number;
  missingQty: number;
  unitPrice: number;
  gstPercent: number;
  /** Stage 3 column "Condition / Remarks" */
  conditionRemarks?: string;
  varianceReason?: string;
}

export type OrthoStage =
  | 'requested'
  | 'ready'
  | 'dispatched'
  | 'handover_confirmed'
  | 'consumed'
  | 'reconciled'
  | 'billed'
  | 'closed';

export interface OrthoImplantCase {
  _id: string;
  caseNo: string;
  stage: OrthoStage;
  hospitalName: string;
  customerId?: string;
  surgeonName: string;
  surgeonPhone?: string;
  surgeryType: string;
  surgeryDate: string;
  surgeryTime?: string;
  priority: 'Normal' | 'Urgent' | 'Emergency';
  supplyMode: 'Loaner / Consignment' | 'Direct Sale';
  callNotes?: string;
  requestedBy?: string;
  /* ── Stage 1: Call Register ── */
  callDate?: string;
  callTime?: string;
  patientName?: string;
  patientAge?: string;
  patientGender?: 'Male' | 'Female' | 'Other' | '';
  coordinator?: string;
  requestedImplantsSummary?: string;
  challanNo?: string;
  invoiceNo?: string;
  deliveryExecutive?: string;
  items: OrthoCaseItem[];
  readiness?: Record<string, unknown>;
  dispatch?: Record<string, unknown>;
  /* ── Stage 2: Delivery with Challan ── */
  handover?: {
    receiverName?: string; receiverRole?: string; receiverPhone?: string; handoverConfirmedAt?: string;
    proofPhotoUrl?: string; signedChallanUrl?: string; challanCopies?: number;
    dispatchDate?: string; dispatchTime?: string; deliveredBy?: string;
    /** Stage 2 "Expected Pickup Date" — when trays / unused implants are to be collected back. */
    expectedPickupDate?: string;
    loanerTraySent?: boolean; loanerTrayCount?: number;
    otStoreSignStamp?: string; otStoreStampUrl?: string;
    challanItems?: Pick<OrthoCaseItem, 'itemName' | 'sizeSpec' | 'batchLotNo' | 'serialNo' | 'expiryDate' | 'dispatchedQty'>[];
  };
  /* ── Stage 3: Pickup & Consumed ── */
  consumption?: {
    surgeryPerformed?: boolean; notPerformedReason?: string; patientRef?: string; surgeryNotes?: string;
    loggedBy?: string; loggedAt?: string;
  };
  reconciliation?: {
    pickupDate?: string; pickedUpBy?: string; returnPickupBy?: string;
    otInchargeName?: string; otSurgeonSign?: string; otSurgeonSignUrl?: string;
    totalDispatched?: number; totalUsed?: number; totalReturnedOk?: number;
    totalDamaged?: number; totalMissing?: number; balanced?: boolean;
    stockRestored?: boolean; reconciledAt?: string;
  };
  /* ── Stage 4: Confirm for Billing & Close ── */
  billingConfirmation?: {
    confirmedAt: string; confirmedBy: string; note?: string;
    billingStatus?: 'Confirm' | 'No Bill' | 'Hold';
    poRefNo?: string; invoiceNo?: string; finalBillAmount?: number;
    caseClosureDate?: string; caseStatus?: 'Closed' | 'Pending'; closingRemarks?: string;
  };
  billing?: {
    invoiceNo?: string;
    rateContractApplied?: string;
    discountPercent?: number;
    creditDays?: number;
    subtotal?: number;
    gstAmount?: number;
    totalAmount?: number;
    paidAmount?: number;
    paymentStatus?: string;
    paymentRef?: string;
    billedAt?: string;
  };
  exceptionFlag?: string;
  exceptionNote?: string;
  timeline?: { stage: string; action: string; by: string; at: string; note?: string }[];
  createdAt?: string;
  updatedAt?: string;
}

/* ───────────────────────── CONTRACT COLLECTION CALL ───────────────────────── */

export type CollectionStage = 'planned' | 'visited' | 'closed';
export type CollectionOutcome = 'Close' | 'Reschedule';
export type CollectionPaymentMode = 'None' | 'Cash' | 'Cheque' | 'NEFT / RTGS' | 'UPI' | 'Adjustment';

export interface CollectionVisit {
  visitDate?: string;
  visitTime?: string;
  visitedBy?: string;
  metPerson?: string;
  metDesignation?: string;
  siteConfirmed?: boolean;
  discussionSummary?: string;
  amountCollected?: number;
  paymentMode?: CollectionPaymentMode;
  paymentRef?: string;
  receiptNo?: string;
  proofPhotoUrl?: string;
  visitRemarks?: string;
  loggedBy?: string;
  loggedAt?: string;
}

export interface CollectionCycle {
  cycle: number;
  plannedVisitDate?: string;
  plannedVisitTime?: string;
  visit?: CollectionVisit;
  outcome?: CollectionOutcome;
  rescheduleReason?: string;
  commitmentDate?: string;
  newVisitDate?: string;
  decidedBy?: string;
  decidedAt?: string;
}

export interface ContractCollectionCall {
  _id: string;
  callNo: string;
  stage: CollectionStage;
  cycle: number;
  /* ── Stage 1: Plan Visit by Own ── */
  customerName: string;
  customerId?: string;
  contactPerson?: string;
  phone?: string;
  contractRef?: string;
  invoiceRef?: string;
  outstandingAmount: number;
  dueDate?: string;
  plannedVisitDate: string;
  plannedVisitTime?: string;
  location?: string;
  assignedTo?: string;
  priority: 'Normal' | 'Urgent' | 'Critical';
  planNotes?: string;
  plannedBy?: string;
  plannedAt?: string;
  /* ── Stage 2: Visit Customer / Site ── */
  visit?: CollectionVisit;
  /* ── Stage 3: Outcome — Close or Reschedule ── */
  outcome?: {
    outcome?: CollectionOutcome;
    finalCollected?: number;
    balanceRemaining?: number;
    closureDate?: string;
    closedBy?: string;
    closingRemarks?: string;
    decidedAt?: string;
  };
  totalCollected: number;
  cycles?: CollectionCycle[];
  closedAt?: string;
  closedBy?: string;
  timeline?: { stage: string; cycle?: number; action: string; by: string; at: string; note?: string }[];
  createdAt?: string;
  updatedAt?: string;
}

/** An assigned service call as shown on the employee home page. */
export interface MyServiceCall {
  _id: string;
  customerName?: string;
  equipmentName?: string;
  serialNumber?: string;
  status?: string;
  priority?: string;
  scheduledDate?: string;
  taskTime?: string;
  workflowStage?: string;
  assignmentStatus?: string;
  createdAt?: string;
  needsAcceptance?: boolean;
}

export interface CallRecord { _id?: string; requestId?: string; customerName: string; contactPerson: string; phone: string; equipmentName: string; serialNumber: string; assignedTo: string; scheduledDate: string; description: string; notes: string; status: string; priority: string; createdAt?: string; ticketRaisedAt?: string | null; customerAddress?: string; customerEmail?: string; customerId?: string | null; equipmentId?: string | null; equipmentDetails?: CallEquipmentOption | null; assignedToId?: string | null; pendingAssigneeId?: string | null; pendingAssigneeName?: string; createdBy?: string; createdByName?: string; assignedAt?: string; canManage?: boolean; canUpdate?: boolean; requestSelfAssign?: boolean; assignmentStatus?: string; requestedAssigneeId?: string | null; requestedAssigneeName?: string; requestedAt?: string; siteType?: string; charges?: number; labourCharges?: number; otherCharges?: number; grandTotal?: number; servicePdf?: string; legacyStatus?: string; taskTime?: string; category?: string; source?: string; workflowStage?: ServiceWorkflowStage; workflow?: ServiceWorkflow; workflowTimeline?: ServiceTimelineEntry[]; receiptReference?: string; receivedCondition?: string; workshopStage?: WorkshopStage; workshop?: WorkshopDetails; workshopHistory?: { at: string; by: string; stage: WorkshopStage; action: string }[] }

export type WorkshopStage = 'received' | 'awaiting_acceptance' | 'assigned' | 'approval_requested' | 'approved' | 'parts_requested' | 'parts_received' | 'billing' | 'invoiced' | 'courier' | 'installation' | 'completed';
export interface WorkshopDetails {
  receivedAt?: string;
  receiptReference?: string;
  receivedCondition?: string;
  repairPlan?: string;
  serviceCharges?: number;
  otherCharges?: number;
  estimatedTotal?: number;
  approvalParts?: { partName: string; itemName?: string; qty: number; amount: number }[];
  approvedAt?: string;
  approvalNote?: string;
  partsIndent?: { items: string; requestedAt?: string; receivedAt?: string; receiptReference?: string };
  repairReport?: string;
  repairEngineer?: string;
  reportSubmittedAt?: string;
  invoice?: { id?: string; number: number | string; url?: string; date?: string };
  invoiceUrl?: string;
  invoiceRef?: string;
  billMadeAt?: string;
  dispatchInstructions?: string;
  courier?: string;
  trackingNumber?: string;
  installationInstructions?: string;
  installationReport?: string;
  installationPhotoUrl?: string;
  invoiceDeposit?: string;
  closedAt?: string;
}

export type ServiceWorkflowStage =
  | 'registered' | 'assigned' | 'accepted' | 'closed_remote' | 'onsite_planned'
  | 'asset_confirmed' | 'problem_observed' | 'estimate' | 'pending' | 'material_received' | 'photo_proof' | 'signature' | 'closed';

export interface ServiceMaterialRequestItem {
  name: string;
  qty: number;
  unit?: string;
  note?: string;
}

export interface ServiceMaterialRequest {
  _id?: string;
  dispatchKey?: string;
  callId: string;
  requestId?: string;
  customerName: string;
  equipmentName?: string;
  engineerId?: string;
  engineerName?: string;
  requestedBy?: string;
  items: ServiceMaterialRequestItem[];
  note?: string;
  status: 'Pending' | 'Requested' | 'Issued';
  requestedAt?: string;
  issuedBy?: string;
  issuedAt?: string;
}

export interface ServiceWorkflow {
  accepted?: { acceptedBy?: string; acceptedAt?: string };
  phone?: { canClosePhone?: boolean; resolutionNote?: string; closedAt?: string; closedBy?: string };
  onsite?: { visitDate?: string; visitTime?: string; plannedBy?: string; plannedAt?: string };
  asset?: { assetSerialNo?: string; warrantyStatus?: string; contractStatus?: string; confirmedAt?: string };
  observation?: { problemObserved?: string; observedAt?: string };
  estimate?: {
    required?: boolean;
    estimateNo?: string;
    amount?: number;
    spareCharges?: number;
    labourCharges?: number;
    otherCharges?: number;
    details?: string;
    items?: { name: string; qty: number; rate: number; gstPercent: number; hsnCode?: string }[];
    preparedAt?: string;
    materialRequired?: boolean;
  };
  action?: { jobDone?: boolean; pendingReason?: string; pendingNote?: string; markedAt?: string; resolvedAt?: string };
  materialRequest?: {
    required?: boolean;
    status?: 'Pending' | 'Requested' | 'Issued' | 'Received';
    items?: ServiceMaterialRequestItem[];
    note?: string;
    requestedBy?: string;
    requestedAt?: string;
    issuedBy?: string;
    issuedAt?: string;
    receivedBy?: string;
    receivedAt?: string;
  };
  proof?: { photoUrl?: string; extraPhotoUrls?: string[]; capturedAt?: string };
  signature?: { signatureUrl?: string; signedByName?: string; signedAt?: string };
  report?: {
    reportUrl?: string; closureNote?: string; closedBy?: string; closedAt?: string;
    defectiveComponents?: string; replacedComponents?: string; engineerRemarks?: string;
    charges?: number; labourCharges?: number; otherCharges?: number;
  };
}

export interface ServiceTimelineEntry { stage: string; action: string; by: string; at: string; note?: string }
