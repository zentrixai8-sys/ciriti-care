import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Search, RefreshCw, Inbox, FileText, IndianRupee, CalendarRange, CalendarDays,
  LayoutGrid, List, Building2, MapPin, Eye, X, Clock, Package, ReceiptText, Plus,
  ChevronLeft, ChevronRight, Download,
} from 'lucide-react';
import { erpApi, fmtDate, fmtMoney, get, type ErpUser } from './erpApi';
import { generateQuotationPdf, type QuotationPdfData } from '../../utils/quotationPdf';
import { DataTable, StatusPill, type Column } from './DataTable';
import { CreateQuotationModal } from './CreateQuotationModal';

const EASE = [0.2, 0.8, 0.25, 1] as const;

interface LineItem { productName?: string; hsnCode?: string; quantity?: number; price?: number; total?: number }
interface Charge { title?: string; amount?: number }
interface Quotation {
  _id?: string;
  quotationNo?: string;
  quotationDate?: string;
  customer?: { customerName?: string; city?: string };
  products?: LineItem[];
  otherCharges?: Charge[];
  termsAndConditions?: string | { term?: string }[];
  validity?: { days?: number; expiryDate?: string };
  taxSummary?: { gstPercentage?: number; taxAmount?: number; subTotal?: number; otherChargeTotal?: number; grandTotal?: number };
  status?: string;
  createdAt?: string;
  salesPerson?: string;
  quotationPdf?: string;
}

const grand = (q: Quotation) => Number(q.taxSummary?.grandTotal ?? 0) || 0;

// Build the quotation PDF (Blob) client-side from the row — works for every quotation.
const buildPdf = (q: Quotation) => generateQuotationPdf(q as QuotationPdfData);
const viewQuotationPdf = async (q: Quotation) => {
  const url = URL.createObjectURL(await buildPdf(q));
  window.open(url, '_blank', 'noopener,noreferrer');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};
const downloadQuotationPdf = async (q: Quotation) => {
  const url = URL.createObjectURL(await buildPdf(q));
  const a = document.createElement('a');
  a.href = url; a.download = `${q.quotationNo || 'quotation'}.pdf`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};

// Terms may be a plain string (created here) or an array of { term } objects (legacy data).
const termsText = (v: unknown): string => {
  if (!v) return '';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map((t) => (typeof t === 'string' ? t : ((t as { term?: string })?.term ?? ''))).filter(Boolean).join('\n');
  return '';
};

// Compact Indian currency for the stat tiles: ₹1.37 Cr, ₹10.53 L, ₹8,500.
const fmtCompact = (n: number) => {
  const v = Number(n) || 0;
  if (v >= 1e7) return `₹${(v / 1e7).toFixed(2)} Cr`;
  if (v >= 1e5) return `₹${(v / 1e5).toFixed(2)} L`;
  return `₹${v.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
};
const isExpired = (q: Quotation) => !!q.validity?.expiryDate && new Date(q.validity.expiryDate).getTime() < Date.now();

// ── stat tile ──
const StatTile: React.FC<{ icon: React.ComponentType<{ className?: string }>; label: string; value: string; tone: string }> = ({ icon: Icon, label, value, tone }) => {
  const still = useReducedMotion();
  return (
    <motion.div
      initial={still ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      whileHover={still ? undefined : { y: -4 }}
      className="group overflow-hidden rounded-2xl bg-white/80 p-3 sm:bg-white/60 sm:p-5 ring-1 ring-white/80 backdrop-blur-sm transition-all hover:bg-white/70 hover:ring-[#f6d55c]/50"
    >
      <div className="flex flex-col-reverse items-start gap-2 sm:flex-row sm:justify-between sm:gap-3">
        <div className="min-w-0 w-full sm:w-auto sm:flex-1">
          <div className="mb-1 text-[9px] sm:mb-1.5 sm:text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
          <div className="break-words text-xl font-semibold leading-tight tabular-nums sm:truncate sm:text-4xl sm:font-light tracking-tight text-[#1f1f1f]">{value}</div>
        </div>
        <span className={`flex h-7 w-7 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-lg sm:rounded-full bg-gradient-to-br ${tone} text-white shadow-lg shadow-slate-900/10 transition-transform group-hover:scale-110`}>
          <Icon className="h-3.5 w-3.5 sm:h-6 sm:w-6" />
        </span>
      </div>
    </motion.div>
  );
};

// ── quotation card ──
const QuotationCard: React.FC<{ q: Quotation; index: number; onView: (q: Quotation) => void }> = ({ q, index, onView }) => {
  const still = useReducedMotion();
  const expired = isExpired(q);
  return (
    <motion.article
      initial={still ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.5), ease: EASE }}
      whileHover={still ? undefined : { y: -4 }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm transition-shadow hover:shadow-xl"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-br from-slate-50 to-white p-3 sm:p-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 shrink-0 text-violet-500" />
            <span className="truncate font-mono text-xs sm:text-sm font-bold text-slate-900">{q.quotationNo || '—'}</span>
          </div>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-400"><CalendarDays className="h-3 w-3" /> {fmtDate(q.quotationDate)}</p>
        </div>
        <StatusPill value={q.status} />
      </div>

      <div className="flex-1 space-y-2 p-3 sm:space-y-3 sm:p-4">
        <div>
          <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800"><Building2 className="h-3.5 w-3.5 text-slate-400" /> {q.customer?.customerName || 'Unknown customer'}</div>
          {q.customer?.city && <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3 w-3" /> {q.customer.city}</p>}
        </div>

        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Grand Total</p>
            <p className="text-lg sm:text-xl font-bold text-slate-900">{fmtMoney(grand(q))}</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600">
            <Package className="h-3 w-3" /> {q.products?.length ?? 0} item{(q.products?.length ?? 0) === 1 ? '' : 's'}
          </span>
        </div>

        {q.validity?.expiryDate && (
          <p className={`flex items-center gap-1 text-[11px] font-medium ${expired ? 'text-red-500' : 'text-slate-400'}`}>
            <Clock className="h-3 w-3" /> {expired ? 'Expired' : 'Valid till'} {fmtDate(q.validity.expiryDate)}
          </p>
        )}
      </div>

      <div className="border-t border-slate-100 p-3">
        <button onClick={() => onView(q)} className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-xs font-bold text-white transition-colors hover:bg-violet-700">
          <Eye className="h-3.5 w-3.5" /> View details
        </button>
      </div>
    </motion.article>
  );
};

// ── detail modal ──
const QuotationModal: React.FC<{ q: Quotation; onClose: () => void }> = ({ q, onClose }) => {
  const still = useReducedMotion();
  const t = q.taxSummary || {};
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={still ? false : { opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.3, ease: EASE }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        {/* header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-br from-violet-50 to-white p-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-mono text-lg font-bold text-slate-900">{q.quotationNo || 'Quotation'}</h3>
              <StatusPill value={q.status} />
            </div>
            <p className="mt-0.5 text-sm text-slate-500">{fmtDate(q.quotationDate)}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {q.quotationPdf && (
              <a href={q.quotationPdf} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-violet-500">
                <Download className="h-3.5 w-3.5" /> PDF
              </a>
            )}
            <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
          </div>
        </div>

        <div data-lenis-prevent className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          {/* customer + validity */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Customer</p>
              <p className="font-semibold text-slate-800">{q.customer?.customerName || '—'}</p>
              {q.customer?.city && <p className="text-xs text-slate-500">{q.customer.city}</p>}
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Validity</p>
              <p className="font-semibold text-slate-800">{q.validity?.days ? `${q.validity.days} days` : '—'}</p>
              {q.validity?.expiryDate && <p className={`text-xs ${isExpired(q) ? 'text-red-500' : 'text-slate-500'}`}>{isExpired(q) ? 'Expired ' : 'Till '}{fmtDate(q.validity.expiryDate)}</p>}
            </div>
          </div>

          {/* line items */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500"><Package className="h-3.5 w-3.5" /> Items</p>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Product</th>
                    <th className="px-3 py-2 text-center font-semibold">Qty</th>
                    <th className="px-3 py-2 text-right font-semibold">Price</th>
                    <th className="px-3 py-2 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(q.products ?? []).map((p, i) => (
                    <tr key={i} className="border-t border-slate-100">
                      <td className="px-3 py-2">
                        <div className="font-medium text-slate-800">{p.productName || '—'}</div>
                        {p.hsnCode && <div className="text-[11px] text-slate-400">HSN: {p.hsnCode}</div>}
                      </td>
                      <td className="px-3 py-2 text-center text-slate-600">{p.quantity ?? '—'}</td>
                      <td className="px-3 py-2 text-right text-slate-600">{fmtMoney(p.price)}</td>
                      <td className="px-3 py-2 text-right font-semibold text-slate-800">{fmtMoney(p.total)}</td>
                    </tr>
                  ))}
                  {(q.products ?? []).length === 0 && (
                    <tr><td colSpan={4} className="px-3 py-6 text-center text-sm text-slate-400">No line items.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* tax summary */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500"><ReceiptText className="h-3.5 w-3.5" /> Summary</p>
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd className="font-medium text-slate-800">{fmtMoney(t.subTotal)}</dd></div>
              {(q.otherCharges ?? []).map((c, i) => (
                <div key={i} className="flex justify-between"><dt className="text-slate-500">{c.title || 'Charge'}</dt><dd className="font-medium text-slate-800">{fmtMoney(c.amount)}</dd></div>
              ))}
              {t.taxAmount != null && <div className="flex justify-between"><dt className="text-slate-500">GST ({t.gstPercentage ?? 0}%)</dt><dd className="font-medium text-slate-800">{fmtMoney(t.taxAmount)}</dd></div>}
              <div className="mt-1 flex justify-between border-t border-slate-200 pt-2 text-base"><dt className="font-bold text-slate-900">Grand Total</dt><dd className="font-black text-violet-700">{fmtMoney(t.grandTotal)}</dd></div>
            </dl>
          </div>

          {termsText(q.termsAndConditions) && (
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">Terms &amp; Conditions</p>
              <p className="whitespace-pre-line rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-600">{termsText(q.termsAndConditions)}</p>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

const PAGE_SIZE = 12;

// Compact page list with ellipses, e.g. 1 … 4 5 6 … 20
function pageNumbers(current: number, totalP: number): (number | string)[] {
  if (totalP <= 7) return Array.from({ length: totalP }, (_, i) => i + 1);
  const pages: (number | string)[] = [1];
  if (current > 3) pages.push('…');
  for (let i = Math.max(2, current - 1); i <= Math.min(totalP - 1, current + 1); i++) pages.push(i);
  if (current < totalP - 2) pages.push('…');
  pages.push(totalP);
  return pages;
}

export const QuotationPage: React.FC<{ user?: ErpUser }> = ({ user }) => {
  const still = useReducedMotion();
  const [rows, setRows] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [view, setView] = useState<'cards' | 'list'>('list');
  const [statusFilter] = useState<string>('all');
  const [viewing, setViewing] = useState<Quotation | null>(null);
  const [creating, setCreating] = useState(false);

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<{ totalValue: number; monthCount: number; avg: number }>({ totalValue: 0, monthCount: 0, avg: 0 });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Fetch only the current page from the server (low egress / low read count).
  const load = useCallback(() => {
    setLoading(true);
    setError('');
    erpApi.quotations({ page, limit: PAGE_SIZE, q: debouncedQuery, status: statusFilter })
      .then((r) => {
        setRows((r.rows as Quotation[]) || []);
        setTotal(r.total || 0);
        if (r.summary) setSummary(r.summary);
      })
      .catch(() => setError('Could not load quotations. Is the backend running?'))
      .finally(() => setLoading(false));
  }, [page, debouncedQuery, statusFilter]);

  useEffect(() => { load(); }, [load]);

  // Debounce the search box and reset to page 1 when the query changes.
  useEffect(() => {
    const t = window.setTimeout(() => { setDebouncedQuery(query.trim()); setPage(1); }, 350);
    return () => window.clearTimeout(t);
  }, [query]);

  const stats = { total, totalValue: summary.totalValue, month: summary.monthCount, avg: summary.avg };
  const filtered = rows; // filtering/pagination happen on the server now

  const columns: Column[] = [
    { key: 'quotationNo', label: 'Quotation No', mono: true },
    { key: 'customer.customerName', label: 'Customer', render: (v, r) => (
      <div>
        <div className="font-semibold text-slate-800">{String(v ?? '—')}</div>
        {!!get(r, 'customer.city') && <div className="text-xs text-slate-500">{String(get(r, 'customer.city'))}</div>}
      </div>
    ) },
    { key: 'salesPerson', label: 'Sales Person', render: (v) => (v ? String(v) : <span className="text-slate-300">—</span>) },
    { key: 'taxSummary.grandTotal', label: 'Amount', align: 'right', render: (v) => fmtMoney(v) },
    { key: 'quotationDate', label: 'Date', render: (v) => fmtDate(v) },
    { key: 'validity.expiryDate', label: 'Valid Till', render: (v, r) =>
      v ? <span className={isExpired(r as Quotation) ? 'font-medium text-red-500' : 'text-slate-600'}>{fmtDate(v)}</span> : <span className="text-slate-300">—</span>
    },
    { key: 'status', label: 'Status', render: (v) => <StatusPill value={v} /> },
    { key: '_id', label: 'PDF', align: 'right', render: (_v, r) => {
      const q = r as Quotation;
      return (
        <div className="flex items-center justify-end gap-1.5">
          <button onClick={() => viewQuotationPdf(q)} title="View PDF" className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"><Eye className="h-4 w-4" /></button>
          <button onClick={() => downloadQuotationPdf(q)} title="Download PDF" className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"><Download className="h-4 w-4" /></button>
          <button onClick={() => setViewing(q)} title="Details" className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-cyan-300 hover:bg-cyan-50 hover:text-cyan-700"><ReceiptText className="h-4 w-4" /></button>
        </div>
      );
    } },
  ];

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between gap-2 sm:hidden">
        <div><h2 className="text-sm font-semibold text-slate-900">Your quotations</h2><p className="mt-0.5 text-[11px] text-slate-500">Track proposals and customer quotes</p></div>
        <button onClick={() => setCreating(true)} className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl bg-[#2b2b2b] px-3 text-xs font-semibold text-white"><Plus className="h-4 w-4" /> Create</button>
      </div>
      {/* Header Banner */}
      <motion.div
        initial={still ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="relative hidden sm:block overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-700 px-6 py-5 shadow-lg sm:px-8"
      >
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-16 left-1/4 h-56 w-56 rounded-full bg-white/5 blur-3xl" />
        <div className="relative flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">Quotations</h1>
            <p className="mt-1 text-sm font-medium text-violet-100">Manage and track all your quotations in one place</p>
          </div>
          <button onClick={load} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white/10 backdrop-blur-sm px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/20">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </motion.div>

      {/* Detailed Stats Cards */}
      <motion.div initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3, ease: EASE }} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatTile icon={FileText} label="Total quotations" value={stats.total.toLocaleString('en-IN')} tone="from-[#2b2b2b] to-black" />
        <StatTile icon={IndianRupee} label="Total value" value={fmtCompact(stats.totalValue)} tone="from-emerald-500 to-green-600" />
        <StatTile icon={CalendarRange} label="This month" value={stats.month.toLocaleString('en-IN')} tone="from-[#2b2b2b] to-black" />
        <StatTile icon={ReceiptText} label="Avg value" value={fmtCompact(stats.avg)} tone="from-[#f6d55c] to-[#ffc700]" />
      </motion.div>

      {/* Toolbar */}
      <motion.div initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1, ease: EASE }} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm">
        <div className="relative min-w-0 flex-1 sm:min-w-[200px] sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by quotation no, customer, city…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3 text-base sm:text-sm text-slate-900 outline-none transition-all focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
          />
        </div>

        <div className="hidden sm:flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/50 p-1">
          <button onClick={() => setView('cards')} className={`flex h-8 w-9 items-center justify-center rounded-lg transition-all ${view === 'cards' ? 'bg-violet-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`} title="Card view"><LayoutGrid className="h-4 w-4" /></button>
          <button onClick={() => setView('list')} className={`flex h-8 w-9 items-center justify-center rounded-lg transition-all ${view === 'list' ? 'bg-violet-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`} title="List view"><List className="h-4 w-4" /></button>
        </div>

        <button onClick={() => setCreating(true)} className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-violet-600/30 transition-all hover:shadow-xl hover:shadow-violet-600/40">
          <Plus className="h-5 w-5" /> Create Quotation
        </button>
      </motion.div>

      {/* Content */}
      <div className="flex items-center justify-between sm:hidden"><span className="text-xs font-semibold text-slate-700">Quotation list</span><button onClick={load} aria-label="Refresh quotations" className="inline-flex min-h-9 items-center gap-1.5 text-[11px] font-medium text-slate-500"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh</button></div>
      {view === 'list' && (
        <div className="hidden sm:block"><DataTable columns={columns} rows={filtered as Record<string, unknown>[]} loading={loading} error={error} emptyText="No quotations found." hideToolbar /></div>
      )}
      <div className={view === 'list' ? 'sm:hidden' : ''}>
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-56 animate-pulse rounded-2xl border border-slate-200/70 bg-white shadow-sm" />)}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-12 text-center text-sm text-red-600">{error}</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white py-16 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100"><Inbox className="h-7 w-7 text-slate-300" /></div>
          <p className="text-sm text-slate-400">{query || statusFilter !== 'all' ? 'No quotations match this filter.' : 'No quotations found.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((q, i) => <QuotationCard key={q._id ?? i} q={q} index={i} onView={setViewing} />)}
        </div>
      )}

      </div>

      {/* Pagination */}
      {!loading && !error && total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-500">
            Showing <span className="font-semibold text-slate-700">{(page - 1) * PAGE_SIZE + 1}</span>–
            <span className="font-semibold text-slate-700">{Math.min(page * PAGE_SIZE, total)}</span> of{' '}
            <span className="font-semibold text-slate-700">{total.toLocaleString('en-IN')}</span>
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-violet-300 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            {pageNumbers(page, totalPages).map((p, i) =>
              p === '…' ? (
                <span key={`e${i}`} className="px-1.5 text-xs text-slate-400">…</span>
              ) : (
                <button
                  key={p}
                  onClick={() => setPage(p as number)}
                  className={`h-8 min-w-8 rounded-lg px-2 text-xs font-bold transition-colors ${
                    p === page ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/25' : 'border border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-700'
                  }`}
                >
                  {p}
                </button>
              )
            )}
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-violet-300 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Detail modal */}
      <AnimatePresence>
        {viewing && <QuotationModal q={viewing} onClose={() => setViewing(null)} />}
      </AnimatePresence>

      {/* Create modal */}
      <AnimatePresence>
        {creating && (
          <CreateQuotationModal
            user={user}
            onClose={() => setCreating(false)}
            onCreated={() => { setCreating(false); if (page === 1) load(); else setPage(1); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
