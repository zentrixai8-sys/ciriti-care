export type ReportKind = 'travel' | 'visits' | 'expenses' | 'performance' | 'sales' | 'customer-sales' | 'targets';
export interface VisitReportSubmission {
  _id: string;
  month: string;
  employeeId: string;
  employeeName: string;
  empCode?: string;
  planned: number;
  completed: number;
  pending: number;
  completionRate: number;
  note?: string;
  status: 'Submitted' | 'Reviewed';
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}
export type ReportFormat = 'text' | 'date' | 'money' | 'number' | 'decimal' | 'distance' | 'percent';
export interface ReportColumn { key: string; label: string; format: ReportFormat }
export interface ReportSummary extends ReportColumn { value: number }
export interface ReportData {
  ok: boolean; kind: ReportKind; title: string; month: string; employeeId: string; notes: string[];
  columns: ReportColumn[]; rows: Record<string, string | number>[]; summary: ReportSummary[];
  total: number; page: number; limit: number; generatedAt: string;
}
export interface ReportChoices { ok: boolean; employees: Array<{ _id: string; name: string; empCode: string }>; reports: Array<{ key: ReportKind; title: string }> }
export function reportValue(value: unknown, format: ReportFormat, pdf = false): string {
  if (value === undefined || value === null || value === '') return pdf ? '-' : '—';
  if (format === 'date') { const parts = String(value).slice(0, 10).split('-'); return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : String(value); }
  if (format === 'text') return String(value);
  const n = Number(value); if (!Number.isFinite(n)) return pdf ? '-' : '—';
  const digits = format === 'number' ? 0 : format === 'distance' ? 3 : 2;
  const text = n.toLocaleString('en-IN', { minimumFractionDigits: format === 'money' ? 2 : 0, maximumFractionDigits: digits });
  return format === 'money' ? (pdf ? 'INR ' : '₹') + text : format === 'percent' ? text + '%' : text;
}
