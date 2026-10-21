// Tiny fetch helper for the ERP admin UI — all endpoints are read-only.

const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export interface ErpUser {
  email: string;
  name: string;
  phone?: string | number;
  role: string;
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
  error?: string;
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}/api/erp${path}`, {
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return (await res.json()) as T;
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
  const res = await fetch(`${API_URL}/api/erp${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
  if (!res.ok || !data?.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

export const erpApi = {
  dashboard: () => getJson<DashboardResponse>('/dashboard'),
  enquiries: () => getJson<ListResponse>('/enquiries'),
  updateEnquiry: (id: string, data: EnquiryUpdate) => patchJson<UpdateResponse>(`/enquiries/${id}`, data),
  quotations: () => getJson<ListResponse>('/quotations'),
  purchaseOrders: () => getJson<ListResponse>('/purchase-orders'),
  salesOrders: () => getJson<ListResponse>('/sales-orders'),
  products: () => getJson<ListResponse>('/products'),
};

// ── small formatting helpers shared by the pages ──

export const fmtDate = (v: unknown): string => {
  if (!v) return '—';
  const d = new Date(v as string);
  return isNaN(d.getTime()) ? String(v) : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const fmtMoney = (v: unknown): string => {
  const n = Number(v);
  if (!isFinite(n)) return '—';
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

// Safely read a nested value like get(row, 'customer.customerName')
export const get = (obj: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((acc, key) => (acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[key] : undefined), obj);
