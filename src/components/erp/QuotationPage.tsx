import { LoadingSkeleton } from './LoadingSkeleton';
import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Search, Inbox, FileText, IndianRupee, CalendarRange, CalendarDays,
  LayoutGrid, List, Building2, MapPin, Eye, X, Clock, Package, ReceiptText, Plus,
  ChevronLeft, ChevronRight, Download, PenLine, Loader2, Upload,
} from 'lucide-react';
import { erpApi, fmtDate, fmtMoney, get, type ErpUser, type EmployeeOption } from './erpApi';
import { generateQuotationPdf, type QuotationPdfData } from '../../utils/quotationPdf';
import { QuotationCompanyDetails } from './QuotationCompanyDetails';
import { storeQuotationPdf } from './quotationFiles';
import { DataTable, StatusPill, type Column } from './DataTable';
import { CreateQuotationModal, SalesPersonSelect } from './CreateQuotationModal';
import { QuotationSignatureField } from './QuotationSignatureField';
import type { QuotationSignature, QuotationSignatureInput } from '../../utils/quotationSignature';

const EASE = [0.2, 0.8, 0.25, 1] as const;

interface LineItem { productName?: string; hsnCode?: string; quantity?: number; price?: number; total?: number; specifications?: string[]; gstRate?: number }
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
  taxSummary?: { gstPercentage?: number | null; mixedGstRates?: boolean; taxAmount?: number; subTotal?: number; otherChargeTotal?: number; grandTotal?: number };
  status?: string;
  createdAt?: string;
  salesPerson?: string;
  quotationPdf?: string;
  employeeId?: string;
  createdBy?: { id: string; name: string };
  signature?: QuotationSignature | null;
}

const grand = (q: Quotation) => Number(q.taxSummary?.grandTotal ?? 0) || 0;

// Build the quotation PDF (Blob) client-side from the row — works for every quotation.
const buildPdf = (q: Quotation) => generateQuotationPdf(q as QuotationPdfData);
const viewQuotationPdf = async (q: Quotation) => {
  // Open while the click still has user activation; loading logos is asynchronous.
  const preview = window.open('about:blank', '_blank');
  if (preview) preview.opener = null;
  try {
    const url = URL.createObjectURL(await buildPdf(q));
    if (preview) preview.location.replace(url);
    else {
      const link = document.createElement('a'); link.href = url; link.download = `${q.quotationNo || 'quotation'}.pdf`; link.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (error) { preview?.close(); throw error; }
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
const StatTile: React.FC<{ icon: React.ComponentType<{ className?: string }>; label: string; value: string; tone: string; description: string }> = ({ icon: Icon, label, value, tone, description }) => (
  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -3 }} transition={{ duration: 0.3 }} className="erp-directory-stat group relative overflow-hidden rounded-3xl border border-slate-300 bg-gradient-to-br from-white to-slate-100 px-4 py-3 shadow-[0_4px_20px_-12px_rgba(15,23,42,0.18)] sm:px-5">
    <div aria-hidden="true" className={`absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-gradient-to-r ${tone} opacity-70`} /><div aria-hidden="true" className={`pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-gradient-to-br ${tone} opacity-[0.04]`} />
    <div className="relative flex items-start justify-between gap-2"><div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-700 sm:text-xs">{label}</p><p className="mt-1.5 break-words text-2xl font-semibold leading-none tracking-tight text-slate-950 tabular-nums sm:text-[34px]">{value}</p></div><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-md sm:h-12 sm:w-12`}><Icon className="h-4 w-4 sm:h-5 sm:w-5" /></span></div>
    <p className="relative mt-2 hidden border-t border-slate-300 pt-1.5 text-xs font-medium leading-4 text-slate-700 sm:block">{description}</p>
  </motion.div>
);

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
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-sm transition-shadow hover:shadow-xl"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-gradient-to-br from-slate-50 to-white p-3 sm:p-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 shrink-0 text-violet-500" />
            <span className="truncate font-mono text-xs sm:text-sm font-bold text-slate-900">{q.quotationNo || '—'}</span>
          </div>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-600"><CalendarDays className="h-3 w-3" /> {fmtDate(q.quotationDate)}</p>
        </div>
        <StatusPill value={q.status} />
      </div>

      <div className="flex-1 space-y-2 p-3 sm:space-y-3 sm:p-4">
        <div>
          <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800"><Building2 className="h-3.5 w-3.5 text-slate-600" /> {q.customer?.customerName || 'Unknown customer'}</div>
          {q.customer?.city && <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-700"><MapPin className="h-3 w-3" /> {q.customer.city}</p>}
        </div>

        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">Grand Total</p>
            <p className="text-lg sm:text-xl font-bold text-slate-900">{fmtMoney(grand(q))}</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600">
            <Package className="h-3 w-3" /> {q.products?.length ?? 0} item{(q.products?.length ?? 0) === 1 ? '' : 's'}
          </span>
        </div>

        {q.validity?.expiryDate && (
          <p className={`flex items-center gap-1 text-[11px] font-medium ${expired ? 'text-red-500' : 'text-slate-600'}`}>
            <Clock className="h-3 w-3" /> {expired ? 'Expired' : 'Valid till'} {fmtDate(q.validity.expiryDate)}
          </p>
        )}
      </div>

      <div className="border-t border-slate-200 p-3">
        <button onClick={() => onView(q)} className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-xs font-bold text-white transition-colors hover:bg-violet-700">
          <Eye className="h-3.5 w-3.5" /> View details
        </button>
      </div>
    </motion.article>
  );
};

// ── detail modal ──
const QuotationModal: React.FC<{ q: Quotation; user?: ErpUser; onClose: () => void; onUpdated: (row: Quotation) => void }> = ({ q, user, onClose, onUpdated }) => {
  const still = useReducedMotion();
  const [editingSignature, setEditingSignature] = useState(false);
  const [signature, setSignature] = useState<QuotationSignatureInput | null>();
  const savedImage = q.signature?.imageUrl || q.signature?.imageData;
  const [signatureBusy, setSignatureBusy] = useState(false);
  const [savingSignature, setSavingSignature] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const isAdmin = !!user && ['admin', 'superadmin'].includes(user.role);
  const [signatureEmployeeId, setSignatureEmployeeId] = useState(q.employeeId || (!isAdmin ? user?.id || '' : ''));
  const [signatureEmployees, setSignatureEmployees] = useState<EmployeeOption[]>([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const ownerId = q.employeeId || q.createdBy?.id;
  const canSign = !!q._id && (!!user && (['admin', 'superadmin'].includes(user.role) || (!!ownerId && String(ownerId) === user.id)));
  const signatureName = q.employeeId ? q.salesPerson || q.signature?.signedBy || 'Selected salesperson' : signatureEmployees.find((employee) => employee._id === signatureEmployeeId)?.name || (!isAdmin ? user?.name : undefined);
  useEffect(() => {
    if (!editingSignature || q.employeeId || !isAdmin) return;
    let alive = true; setEmployeesLoading(true);
    erpApi.employees().then((result) => { if (alive) setSignatureEmployees(result.rows); })
      .catch(() => { if (alive) setActionError('Could not load salespeople. Please close and reopen the signature editor.'); })
      .finally(() => { if (alive) setEmployeesLoading(false); });
    return () => { alive = false; };
  }, [editingSignature, q.employeeId, isAdmin]);
  const close = () => { if (!savingSignature && !signatureBusy) onClose(); };
  const saveSignature = async () => {
    if (!q._id || signature === undefined) return;
    setSavingSignature(true); setActionError('');
    try {
      const result = await erpApi.saveQuotationSignature(q._id, signature, q.employeeId || signatureEmployeeId || undefined);
      onUpdated({ ...q, signature: result.signature, quotationPdf: undefined, employeeId: result.employeeId || q.employeeId, salesPerson: result.salesPerson || q.salesPerson });
      setEditingSignature(false);
    } catch (err) { setActionError(err instanceof Error ? err.message : 'Could not save signature.'); }
    finally { setSavingSignature(false); }
  };
  const download = async () => {
    setPdfBusy(true); setActionError('');
    try { await downloadQuotationPdf(q); }
    catch (err) { setActionError(err instanceof Error ? err.message : 'Could not generate the PDF.'); }
    finally { setPdfBusy(false); }
  };
  const savePdf = async () => {
    if (!q._id) return;
    setPdfBusy(true); setActionError('');
    try {
      const quotationPdf = await storeQuotationPdf(q._id, q.quotationNo, await buildPdf(q));
      onUpdated({ ...q, quotationPdf });
    } catch (err) { setActionError(err instanceof Error ? err.message : 'Could not store the quotation PDF.'); }
    finally { setPdfBusy(false); }
  };
  const t = q.taxSummary || {};
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={close}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={still ? false : { opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.3, ease: EASE }}
        onClick={(e) => e.stopPropagation()}
        className="erp-form-theme flex max-h-[calc(100dvh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        {/* header */}
        <div className="erp-form-header flex items-start justify-between gap-3 border-b border-slate-200 bg-gradient-to-br from-violet-50 to-white p-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-mono text-lg font-bold text-slate-900">{q.quotationNo || 'Quotation'}</h3>
              <StatusPill value={q.status} />
            </div>
            <p className="mt-0.5 text-sm text-slate-700">{fmtDate(q.quotationDate)}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={download} disabled={pdfBusy || savingSignature || signatureBusy} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-violet-500 disabled:opacity-50">
              {pdfBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />} PDF
            </button>
            <button onClick={close} disabled={savingSignature || signatureBusy} aria-label="Close quotation" className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
          </div>
        </div>

        <div data-lenis-prevent className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          <QuotationCompanyDetails />
          {canSign && !q.quotationPdf?.startsWith('https://res.cloudinary.com/') && (
            <button type="button" onClick={savePdf} disabled={pdfBusy || savingSignature || signatureBusy}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 disabled:opacity-50">
              <Upload className="h-4 w-4" /> Store PDF on Cloudinary
            </button>
          )}

          {/* customer + validity */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-300 bg-slate-50 p-3">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">Customer</p>
              <p className="font-semibold text-slate-800">{q.customer?.customerName || '—'}</p>
              {q.customer?.city && <p className="text-xs text-slate-700">{q.customer.city}</p>}
            </div>
            <div className="rounded-xl border border-slate-300 bg-slate-50 p-3">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">Validity</p>
              <p className="font-semibold text-slate-800">{q.validity?.days ? `${q.validity.days} days` : '—'}</p>
              {q.validity?.expiryDate && <p className={`text-xs ${isExpired(q) ? 'text-red-500' : 'text-slate-700'}`}>{isExpired(q) ? 'Expired ' : 'Till '}{fmtDate(q.validity.expiryDate)}</p>}
            </div>
          </div>

          {/* line items */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700"><Package className="h-3.5 w-3.5" /> Items</p>
            <div className="overflow-hidden rounded-xl border border-slate-300">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-700">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Product</th>
                    <th className="px-3 py-2 text-center font-semibold">Qty</th>
                    <th className="px-3 py-2 text-right font-semibold">Price</th>
                    <th className="px-3 py-2 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(q.products ?? []).map((p, i) => (
                    <tr key={i} className="border-t border-slate-200">
                      <td className="px-3 py-2">
                        <div className="font-medium text-slate-800">{p.productName || '—'}</div>
                        {p.hsnCode && <div className="text-[11px] text-slate-600">HSN: {p.hsnCode}</div>}
                        {!!p.specifications?.length && <p className="mt-2 whitespace-pre-line text-xs leading-5 text-slate-600">{p.specifications.join('\n')}</p>}
                      </td>
                      <td className="px-3 py-2 text-center text-slate-600">{p.quantity ?? '—'}</td>
                      <td className="px-3 py-2 text-right text-slate-600">{fmtMoney(p.price)}</td>
                      <td className="px-3 py-2 text-right font-semibold text-slate-800">{fmtMoney(p.total)}</td>
                    </tr>
                  ))}
                  {(q.products ?? []).length === 0 && (
                    <tr><td colSpan={4} className="px-3 py-6 text-center text-sm text-slate-600">No line items.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* tax summary */}
          <div className="rounded-xl border border-slate-300 bg-slate-50 p-4">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700"><ReceiptText className="h-3.5 w-3.5" /> Summary</p>
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-slate-700">Subtotal</dt><dd className="font-medium text-slate-800">{fmtMoney(t.subTotal)}</dd></div>
              {(q.otherCharges ?? []).map((c, i) => (
                <div key={i} className="flex justify-between"><dt className="text-slate-700">{c.title || 'Charge'}</dt><dd className="font-medium text-slate-800">{fmtMoney(c.amount)}</dd></div>
              ))}
              {t.taxAmount != null && <div className="flex justify-between"><dt className="text-slate-700">{t.mixedGstRates ? 'GST (mixed rates)' : `GST (${t.gstPercentage ?? 0}%)`}</dt><dd className="font-medium text-slate-800">{fmtMoney(t.taxAmount)}</dd></div>}
              <div className="mt-1 flex justify-between border-t border-slate-300 pt-2 text-base"><dt className="font-bold text-slate-900">Grand Total</dt><dd className="font-black text-violet-700">{fmtMoney(t.grandTotal)}</dd></div>
            </dl>
          </div>

          {termsText(q.termsAndConditions) && (
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-700">Terms &amp; Conditions</p>
              <p className="whitespace-pre-line rounded-xl border border-slate-300 bg-white p-3 text-xs leading-relaxed text-slate-600">{termsText(q.termsAndConditions)}</p>
            </div>
          )}
          {editingSignature ? <div className="space-y-3">
            {!q.employeeId && isAdmin && <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-700">Salesperson</p>
              <SalesPersonSelect employees={signatureEmployees} value={signatureEmployeeId} onChange={(id) => { setSignatureEmployeeId(id); setSignature(null); }} disabled={savingSignature || signatureBusy || employeesLoading} />
            </div>}
            <QuotationSignatureField key={signatureEmployeeId} value={signature ?? null} savedImage={signature === undefined ? savedImage : undefined} onChange={setSignature} signerName={signatureName} disabled={savingSignature || !signatureEmployeeId} onBusyChange={setSignatureBusy} />
            <div className="flex justify-end gap-2">
              <button type="button" disabled={savingSignature || signatureBusy} onClick={() => { setEditingSignature(false); setSignature(undefined); }} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Cancel</button>
              <button type="button" disabled={savingSignature || signatureBusy || signature === undefined || (!!signature && !signatureEmployeeId)} onClick={saveSignature} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{savingSignature && <Loader2 className="h-4 w-4 animate-spin" />} Save signature</button>
            </div>
          </div> : <div className="rounded-xl border border-slate-300 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700">Salesperson signature</p>
              {canSign && <button type="button" onClick={() => { setSignature(undefined); setEditingSignature(true); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"><PenLine className="h-4 w-4" /> {q.signature ? 'Change signature' : 'Add signature'}</button>}
            </div>
            {q.signature ? <div className="mt-3 rounded-lg bg-white p-3">
              {savedImage && <img src={savedImage} alt={`Signature of ${q.signature.signedBy}`} className="h-20 max-w-full object-contain" />}
              <p className="mt-2 text-sm font-semibold text-slate-900">{q.signature.signedBy}</p>
              <p className="text-xs text-slate-600">Signed {fmtDate(q.signature.signedAt)}</p>
            </div> : <p className="mt-2 text-xs text-slate-600">No signature added.</p>}
          </div>}
          {actionError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}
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
  const [pdfError, setPdfError] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);
  const openPdf = async (quotation: Quotation, download = false) => {
    setPdfBusy(true); setPdfError('');
    try { await (download ? downloadQuotationPdf(quotation) : viewQuotationPdf(quotation)); }
    catch (err) { setPdfError(err instanceof Error ? err.message : 'Could not generate the quotation PDF. Please try again.'); }
    finally { setPdfBusy(false); }
  };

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
        {!!get(r, 'customer.city') && <div className="text-xs text-slate-700">{String(get(r, 'customer.city'))}</div>}
      </div>
    ) },
    { key: 'salesPerson', label: 'Sales Person', render: (v) => (v ? String(v) : <span className="text-slate-500">—</span>) },
    { key: 'taxSummary.grandTotal', label: 'Amount', align: 'right', render: (v) => fmtMoney(v) },
    { key: 'quotationDate', label: 'Date', render: (v) => fmtDate(v) },
    { key: 'validity.expiryDate', label: 'Valid Till', render: (v, r) =>
      v ? <span className={isExpired(r as Quotation) ? 'font-medium text-red-500' : 'text-slate-600'}>{fmtDate(v)}</span> : <span className="text-slate-500">—</span>
    },
    { key: 'status', label: 'Status', render: (v) => <StatusPill value={v} /> },
    { key: '_id', label: 'PDF', align: 'right', render: (_v, r) => {
      const q = r as Quotation;
      return (
        <div className="flex items-center justify-end gap-1.5">
          <button onClick={() => openPdf(q)} disabled={pdfBusy} title="View PDF" className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition-colors hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 disabled:opacity-50"><Eye className="h-4 w-4" /></button>
          <button onClick={() => openPdf(q, true)} disabled={pdfBusy} title="Download PDF" className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50"><Download className="h-4 w-4" /></button>
          <button onClick={() => setViewing(q)} title="Details" className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition-colors hover:border-cyan-300 hover:bg-cyan-50 hover:text-cyan-700"><ReceiptText className="h-4 w-4" /></button>
        </div>
      );
    } },
  ];

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><span className="rounded-lg bg-white p-2 ring-1 ring-slate-200"><FileText className="h-6 w-6 text-slate-800" /></span><div><h2 className="text-base font-bold text-slate-900 sm:text-lg">Quotation directory</h2><p className="mt-1 text-xs font-medium text-slate-600">{stats.total.toLocaleString('en-IN')} quotations in the directory</p></div></div>
        <button type="button" onClick={() => setCreating(true)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#2b2b2b] px-4 text-sm font-semibold text-white hover:bg-black sm:px-5"><Plus className="h-4 w-4" />Create Quotation</button>
      </div>

      {/* Detailed Stats Cards */}
      <motion.div initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3, ease: EASE }} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatTile icon={FileText} label="Total quotations" value={stats.total.toLocaleString('en-IN')} tone="from-[#2b2b2b] to-black" description="All quotations in your directory" />
        <StatTile icon={IndianRupee} label="Total value" value={fmtCompact(stats.totalValue)} tone="from-emerald-500 to-green-600" description="Total quoted amount" />
        <StatTile icon={CalendarRange} label="This month" value={stats.month.toLocaleString('en-IN')} tone="from-slate-600 to-slate-800" description="Quotations created this month" />
        <StatTile icon={ReceiptText} label="Avg value" value={fmtCompact(stats.avg)} tone="from-amber-600 to-amber-700" description="Average amount per quotation" />
      </motion.div>

      {/* Toolbar */}
      <motion.div initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1, ease: EASE }} className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 sm:min-w-[200px] sm:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by quotation no, customer, city…"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-base sm:text-sm font-medium text-slate-900 placeholder:text-slate-600 placeholder:opacity-100 outline-none transition-all focus:border-amber-600 focus:ring-2 focus:ring-amber-100"
          />
        </div>

        <div className="hidden sm:flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50/50 p-1">
          <button onClick={() => setView('cards')} className={`flex h-8 w-9 items-center justify-center rounded-lg transition-all ${view === 'cards' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-700 hover:text-slate-700'}`} title="Card view"><LayoutGrid className="h-4 w-4" /></button>
          <button onClick={() => setView('list')} className={`flex h-8 w-9 items-center justify-center rounded-lg transition-all ${view === 'list' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-700 hover:text-slate-700'}`} title="List view"><List className="h-4 w-4" /></button>
        </div>


      </motion.div>

      {/* Content */}
      {pdfError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{pdfError}</p>}
      <div className="flex items-center justify-between sm:hidden"><span className="text-xs font-semibold text-slate-700">Quotation list</span></div>
      {view === 'list' && (
        <div className="hidden sm:block"><DataTable columns={columns} rows={filtered as Record<string, unknown>[]} loading={loading} error={error} emptyText="No quotations found." hideToolbar /></div>
      )}
      <div className={view === 'list' ? 'sm:hidden' : ''}>
      {loading ? <LoadingSkeleton layout="cards" rows={6} label="Loading quotations" /> : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-12 text-center text-sm text-red-600">{error}</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-300 bg-white py-16 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100"><Inbox className="h-7 w-7 text-slate-500" /></div>
          <p className="text-sm text-slate-600">{query || statusFilter !== 'all' ? 'No quotations match this filter.' : 'No quotations found.'}</p>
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
          <p className="text-xs text-slate-700">
            Showing <span className="font-semibold text-slate-700">{(page - 1) * PAGE_SIZE + 1}</span>–
            <span className="font-semibold text-slate-700">{Math.min(page * PAGE_SIZE, total)}</span> of{' '}
            <span className="font-semibold text-slate-700">{total.toLocaleString('en-IN')}</span>
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-violet-300 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            {pageNumbers(page, totalPages).map((p, i) =>
              p === '…' ? (
                <span key={`e${i}`} className="px-1.5 text-xs text-slate-600">…</span>
              ) : (
                <button
                  key={p}
                  onClick={() => setPage(p as number)}
                  className={`h-8 min-w-8 rounded-lg px-2 text-xs font-bold transition-colors ${
                    p === page ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/25' : 'border border-slate-300 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-700'
                  }`}
                >
                  {p}
                </button>
              )
            )}
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-violet-300 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Detail modal */}
      <AnimatePresence>
        {viewing && <QuotationModal key={viewing._id} q={viewing} user={user} onClose={() => setViewing(null)} onUpdated={(row) => { setViewing(row); setRows((current) => current.map((item) => item._id === row._id ? row : item)); }} />}
      </AnimatePresence>

      {/* Create modal */}
      <AnimatePresence>
        {creating && (
          <CreateQuotationModal
            user={user}
            onClose={() => setCreating(false)}
            onCreated={(_row, warning) => { setCreating(false); setPdfError(warning || ''); if (page === 1) load(); else setPage(1); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
