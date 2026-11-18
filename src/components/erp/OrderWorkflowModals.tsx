import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  CheckCircle2,
  XCircle,
  Truck,
  Upload,
  FileText,
  Wrench,
  ShieldCheck,
  Printer,
  ExternalLink,
  Loader2,
  Calendar,
  Hash,
  MapPin,
  UserCheck,
  Sparkles,
  Check,
  AlertCircle,
  Package,
  ClipboardCheck,
} from 'lucide-react';
import { erpApi, fmtMoney } from './erpApi';
import {
  STAGE_META,
  calculateAmcPreview,
  formatShortDate,
  getOrderCounts,
  getWorkflowStage,
  todayIso,
  uploadOrderDocument,
  type SalesOrderItem,
  type SalesOrderRow,
} from './orderWorkflowUtils';
import { InstallationReportModal } from './InstallationReportModal';

const inputCls =
  'mt-1 min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100';

// ───────────────────────── Reusable Document Upload Box ─────────────────────────
const DocumentUploadBox: React.FC<{
  label: string;
  hint: string;
  folder: string;
  url: string;
  fileName: string;
  onUploaded: (url: string, name: string) => void;
  onClear: () => void;
  disabled?: boolean;
}> = ({ label, hint, folder, url, fileName, onUploaded, onClear, disabled }) => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [err, setErr] = useState('');

  const handleFile = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setProgress(10);
    setErr('');
    try {
      const res = await uploadOrderDocument(file, folder, setProgress);
      onUploaded(res.url, res.originalName);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const isPdf = fileName.toLowerCase().endsWith('.pdf') || url.includes('application/pdf') || url.toLowerCase().endsWith('.pdf');

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold text-slate-800">{label}</label>
      {url ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3">
          <div className="flex min-w-0 items-center gap-3">
            {!isPdf ? (
              <img src={url} alt={fileName} className="h-12 w-12 shrink-0 rounded-xl border border-emerald-200 object-cover bg-white" />
            ) : (
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <FileText className="h-5 w-5" />
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-emerald-950">{fileName || 'Attached document'}</p>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
              >
                Preview file <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={onClear}
            className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Replace
          </button>
        </div>
      ) : (
        <label
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-center transition hover:border-violet-400 hover:bg-violet-50/30 ${
            disabled || uploading ? 'pointer-events-none opacity-60' : ''
          }`}
        >
          <input
            type="file"
            accept="image/*,.pdf"
            className="hidden"
            disabled={disabled || uploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              handleFile(file);
            }}
          />
          {uploading ? (
            <>
              <Loader2 className="h-6 w-6 animate-spin text-violet-600" />
              <p className="mt-2 text-xs font-semibold text-violet-800">Uploading... {progress}%</p>
            </>
          ) : (
            <>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                <Upload className="h-5 w-5" />
              </span>
              <p className="mt-2 text-xs font-bold text-slate-800">Click to attach Photo or PDF</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{hint}</p>
            </>
          )}
        </label>
      )}
      {err && (
        <p role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-rose-700">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {err}
        </p>
      )}
    </div>
  );
};

// ───────────────────────── Modal Shell ─────────────────────────
const ModalShell: React.FC<{
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: string;
  maxWidth?: string;
  onClose: () => void;
  busy?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ title, subtitle, icon, accent = 'from-slate-900 to-slate-800', maxWidth = 'max-w-2xl', onClose, busy, children, footer }) =>
  createPortal(
    <div
      className="fixed inset-0 z-[150] flex items-end justify-center bg-slate-950/55 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[92dvh] w-full ${maxWidth} flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl`}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-sm`}>
              {icon}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-slate-900">{title}</h2>
              {subtitle && <p className="truncate text-xs text-slate-600">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <footer className="shrink-0 border-t border-slate-200 bg-slate-50/80 px-5 py-3.5">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );

// ═══════════════════════════════════════════════════════════════════════════
// STAGE 2: SALES ORDER APPROVAL MODAL (Admin)
// ═══════════════════════════════════════════════════════════════════════════
export const OrderApprovalModal: React.FC<{
  order: SalesOrderRow;
  onClose: () => void;
  onUpdated: (row: SalesOrderRow) => void;
}> = ({ order, onClose, onUpdated }) => {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const items = Array.isArray(order.orderItems) ? order.orderItems : [];

  const submit = async (decision: 'approved' | 'rejected') => {
    if (busy) return;
    if (decision === 'rejected' && !note.trim()) {
      setError('Please enter a rejection reason in the note box.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await erpApi.approveSalesOrder(order._id, { expectedRevision: order.workflowRevision || 0, decision, note: note.trim() });
      onUpdated(res.row as SalesOrderRow);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save decision.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      title="Sales Order Approval"
      subtitle={`${order.orderNumber || order._id} · ${order.shippingAddress?.name || 'Customer'}`}
      icon={<ClipboardCheck className="h-5 w-5" />}
      accent="from-amber-500 to-orange-600"
      onClose={onClose}
      busy={busy}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="min-h-10 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => submit('rejected')}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
              Reject Order
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => submit('approved')}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 text-xs font-bold text-white shadow-sm hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Approve &amp; Move to Delivery
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Customer / Hospital</p>
            <p className="mt-1 text-sm font-bold text-slate-900">{order.shippingAddress?.name || '—'}</p>
            <p className="text-xs text-slate-600">
              {[order.shippingAddress?.phone, order.shippingAddress?.city].filter(Boolean).join(' · ')}
            </p>
            {order.shippingAddress?.address && <p className="mt-0.5 text-xs text-slate-500">{order.shippingAddress.address}</p>}
          </div>
          <div className="sm:text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Order Total</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-slate-950">{fmtMoney(order.totalPrice)}</p>
            <p className="text-xs text-slate-600">
              Created by <strong className="text-slate-800">{order.salesPersonName || order.createdByName || 'Admin'}</strong> ·{' '}
              <span className="capitalize">{order.paymentMethod || 'credit'}</span>
            </p>
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">Ordered Products ({items.length})</p>
          <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900">{item.productName}</p>
                  <p className="text-slate-500">
                    Qty: {item.quantity} × {fmtMoney(item.unitPrice)} {item.gstRate ? `+ ${item.gstRate}% GST` : ''}
                  </p>
                </div>
                <strong className="shrink-0 tabular-nums text-slate-900">{fmtMoney(item.total ?? item.subtotal)}</strong>
              </div>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-800">
            Approval Remarks / Rejection Reason
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note for approval, or mandatory reason if rejecting..."
              className={inputCls + ' resize-none'}
            />
          </label>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {error}
          </p>
        )}
      </div>
    </ModalShell>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// STAGE 3: DELIVERY & POD MODAL (with Installation Required Toggle per Product)
// ═══════════════════════════════════════════════════════════════════════════
export const OrderDeliveryModal: React.FC<{
  order: SalesOrderRow;
  onClose: () => void;
  onUpdated: (row: SalesOrderRow) => void;
}> = ({ order, onClose, onUpdated }) => {
  const allItems = useMemo(() => (Array.isArray(order.orderItems) ? order.orderItems : []), [order.orderItems]);
  const pendingIndexes = useMemo(
    () => allItems.map((it, idx) => ({ it, idx })).filter(({ it }) => !it.delivered),
    [allItems],
  );
  const deliveredItems = useMemo(
    () => allItems.map((it, idx) => ({ it, idx })).filter(({ it }) => Boolean(it.delivered)),
    [allItems],
  );

  // Selected items map: index -> { checked, installationRequired }
  const [selection, setSelection] = useState<Record<number, { checked: boolean; installationRequired: boolean }>>(() =>
    Object.fromEntries(pendingIndexes.map(({ idx }) => [idx, { checked: true, installationRequired: true }])),
  );
  const [podUrl, setPodUrl] = useState('');
  const [podName, setPodName] = useState('');
  const [deliveredDate, setDeliveredDate] = useState(() => todayIso());
  const [challanNo, setChallanNo] = useState('');
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const selectedList = pendingIndexes
    .filter(({ idx }) => selection[idx]?.checked)
    .map(({ idx }) => ({ index: idx, installationRequired: Boolean(selection[idx]?.installationRequired) }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!selectedList.length) {
      setError('Select at least one product that has been delivered.');
      return;
    }
    if (!podUrl) {
      setError('Please upload Proof of Delivery (POD) photo or PDF before confirming delivery.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await erpApi.deliverSalesOrder(order._id, { expectedRevision: order.workflowRevision || 0,
        items: selectedList,
        podUrl,
        podName,
        deliveredDate,
        challanNo: challanNo.trim(),
        remarks: remarks.trim(),
      });
      onUpdated(res.row as SalesOrderRow);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not record delivery.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      title="Record Product Delivery & Attach POD"
      subtitle={`${order.orderNumber || order._id} · ${order.shippingAddress?.name || 'Customer'}`}
      icon={<Truck className="h-5 w-5" />}
      accent="from-sky-600 to-indigo-600"
      onClose={onClose}
      busy={busy}
      footer={
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="min-h-10 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="delivery-pod-form"
            disabled={busy || !selectedList.length}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 px-5 text-xs font-bold text-white shadow-sm hover:from-sky-700 hover:to-indigo-700 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Mark {selectedList.length} {selectedList.length === 1 ? 'Product' : 'Products'} Delivered
          </button>
        </div>
      }
    >
      <form id="delivery-pod-form" onSubmit={submit} className="space-y-5">
        {/* Step 1: Select delivered products + Installation Required toggle */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
              1. Select Delivered Products &amp; Installation Requirement
            </p>
            <span className="text-[11px] font-semibold text-slate-500">
              {selectedList.length} of {pendingIndexes.length} selected
            </span>
          </div>

          {pendingIndexes.map(({ it, idx }) => {
            const state = selection[idx] || { checked: false, installationRequired: false };
            return (
              <div
                key={idx}
                className={`rounded-2xl border p-3.5 transition ${
                  state.checked ? 'border-sky-300 bg-sky-50/40' : 'border-slate-200 bg-white opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={state.checked}
                      onChange={(e) =>
                        setSelection((prev) => ({
                          ...prev,
                          [idx]: { ...state, checked: e.target.checked },
                        }))
                      }
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">{it.productName}</p>
                      <p className="text-xs text-slate-500">
                        Quantity: <strong className="text-slate-700">{it.quantity}</strong> · {fmtMoney(it.total ?? it.subtotal)}
                      </p>
                    </div>
                  </label>
                </div>

                {/* Installation Required Yes / No toggle */}
                {state.checked && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-sky-200/70 pt-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <Wrench className="h-3.5 w-3.5 text-violet-600" />
                      <span>Installation lagega? (Installation Required?)</span>
                    </div>
                    <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 shadow-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setSelection((prev) => ({
                            ...prev,
                            [idx]: { ...state, installationRequired: true },
                          }))
                        }
                        className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                          state.installationRequired
                            ? 'bg-violet-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        Yes (Installation Stage)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSelection((prev) => ({
                            ...prev,
                            [idx]: { ...state, installationRequired: false },
                          }))
                        }
                        className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                          !state.installationRequired
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        No (Direct Complete)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Step 2: POD Upload */}
        <DocumentUploadBox
          label="2. Proof of Delivery (POD) Attachment *"
          hint="Upload delivery challan photo, receiver signed copy, or PDF proof"
          folder="criticare/pod"
          url={podUrl}
          fileName={podName}
          onUploaded={(url, name) => {
            setPodUrl(url);
            setPodName(name);
          }}
          onClear={() => {
            setPodUrl('');
            setPodName('');
          }}
          disabled={busy}
        />

        {/* Step 3: Delivery Details */}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs font-bold text-slate-800">
            Delivery Date *
            <input
              type="date"
              required
              value={deliveredDate}
              onChange={(e) => setDeliveredDate(e.target.value)}
              className={inputCls}
            />
          </label>
          <label className="block text-xs font-bold text-slate-800">
            Challan / LR / Courier Ref (Optional)
            <input
              type="text"
              maxLength={120}
              value={challanNo}
              onChange={(e) => setChallanNo(e.target.value)}
              placeholder="e.g. DC-2026-045 / BlueDart"
              className={inputCls}
            />
          </label>
          <label className="block text-xs font-bold text-slate-800 sm:col-span-2">
            Delivery Remarks (Optional)
            <input
              type="text"
              maxLength={500}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Received by store manager / handed over in good condition..."
              className={inputCls}
            />
          </label>
        </div>

        {/* Already delivered products reference */}
        {deliveredItems.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Already Delivered ({deliveredItems.length})
            </p>
            <div className="mt-2 space-y-1.5">
              {deliveredItems.map(({ it, idx }) => (
                <div key={idx} className="flex items-center justify-between gap-2 text-xs text-slate-700">
                  <span className="truncate font-medium">
                    {it.productName} × {it.quantity}
                  </span>
                  <span className="shrink-0 text-[11px] font-semibold text-emerald-700">
                    Delivered {formatShortDate(it.deliveredDate)} · {it.installationRequired ? 'Install Req' : 'No Install'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {error}
          </p>
        )}
      </form>
    </ModalShell>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// STAGE 4 & FINAL: INSTALLATION, SERIAL NO, AMC (1-5 YR AUTO-CALC),
// REPORT GENERATION & SIGNED REPORT UPLOAD MODAL
// ═══════════════════════════════════════════════════════════════════════════
type InstallDraft = {
  serialNumber: string;
  installationDate: string;
  installedBy: string;
  siteLocation: string;
  installationNotes: string;
  amcEnabled: boolean;
  amcYears: number;
  amcStartDate: string;
  amcAnnualRate: string;
};

export const OrderInstallationModal: React.FC<{
  order: SalesOrderRow;
  defaultEngineerName?: string;
  onClose: () => void;
  onUpdated: (row: SalesOrderRow) => void;
}> = ({ order, defaultEngineerName = '', onClose, onUpdated }) => {
  const [liveOrder, setLiveOrder] = useState<SalesOrderRow>(order);
  const allItems = useMemo(() => (Array.isArray(liveOrder.orderItems) ? liveOrder.orderItems : []), [liveOrder.orderItems]);

  const installItems = useMemo(
    () =>
      allItems
        .map((it, idx) => ({ it, idx }))
        .filter(({ it }) => Boolean(it.delivered && it.installationRequired && it.installationStatus !== 'completed')),
    [allItems],
  );

  const [drafts, setDrafts] = useState<Record<number, InstallDraft>>(() =>
    Object.fromEntries(
      installItems.map(({ it, idx }) => {
        const instDate = it.installationDate || todayIso();
        return [
          idx,
          {
            serialNumber: it.serialNumbers?.join('\n') || it.serialNumber || '',
            installationDate: instDate,
            installedBy: it.installedBy || defaultEngineerName || liveOrder.salesPersonName || '',
            siteLocation: it.siteLocation || '',
            installationNotes: it.installationNotes || '',
            amcEnabled: Boolean(it.amcEnabled),
            amcYears: it.amcYears && it.amcYears >= 1 && it.amcYears <= 5 ? it.amcYears : 1,
            amcStartDate: it.amcStartDate || instDate,
            amcAnnualRate: it.amcAnnualRate ? String(it.amcAnnualRate) : '',
          },
        ];
      }),
    ),
  );

  const [savingDetails, setSavingDetails] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showReport, setShowReport] = useState(false);

  // Step B: Signed report upload fields
  const [signedReportUrl, setSignedReportUrl] = useState('');
  const [signedReportName, setSignedReportName] = useState('');
  const [customerSignatory, setCustomerSignatory] = useState('');
  const [finalizeRemarks, setFinalizeRemarks] = useState('');
  const [syncToEquipment, setSyncToEquipment] = useState(true);

  const allDetailsSaved = installItems.length > 0 && installItems.every(({ it }) => Boolean(it.serialNumber && it.reportNumber));

  const updateDraft = (idx: number, patch: Partial<InstallDraft>) => {
    setDrafts((prev) => {
      const cur = prev[idx];
      if (!cur) return prev;
      const next = { ...cur, ...patch };
      // If installationDate changed and amcStartDate matched old installationDate, sync it automatically
      if (patch.installationDate && cur.amcStartDate === cur.installationDate) {
        next.amcStartDate = patch.installationDate;
      }
      return { ...prev, [idx]: next };
    });
  };

  const handleSaveDetails = async (openReportAfter = false) => {
    if (savingDetails || finalizing) return;
    for (const { it, idx } of installItems) {
      const d = drafts[idx];
      if (!d?.serialNumber.trim()) {
        setError(`Enter Serial Number for "${it.productName}".`);
        return;
      }
      if (!d.installationDate) {
        setError(`Select Installation Date for "${it.productName}".`);
        return;
      }
    }
    setSavingDetails(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await erpApi.saveSalesOrderInstallation(liveOrder._id, { expectedRevision: liveOrder.workflowRevision || 0,
        items: installItems.map(({ idx }) => {
          const d = drafts[idx];
          return {
            index: idx,
            serialNumber: d.serialNumber.trim(),
            serialNumbers: d.serialNumber.split('\n').map(serial => serial.trim()).filter(Boolean),
            installationDate: d.installationDate,
            installedBy: d.installedBy.trim(),
            siteLocation: d.siteLocation.trim(),
            installationNotes: d.installationNotes.trim(),
            amcEnabled: d.amcEnabled,
            amcYears: d.amcEnabled ? d.amcYears : null,
            amcStartDate: d.amcEnabled ? d.amcStartDate || d.installationDate : undefined,
            amcAnnualRate: d.amcEnabled ? Number(d.amcAnnualRate) || 0 : 0,
          };
        }),
      });
      const updatedRow = res.row as SalesOrderRow;
      setLiveOrder(updatedRow);
      onUpdated(updatedRow);
      setSuccessMsg('Installation details & AMC calculation saved! Report is ready to print and sign.');
      if (openReportAfter) setShowReport(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save installation details.');
    } finally {
      setSavingDetails(false);
    }
  };

  const handleFinalize = async () => {
    if (finalizing || savingDetails) return;
    if (!allDetailsSaved) {
      setError('Save Serial Number & Installation details first, then print & attach the signed report.');
      return;
    }
    if (!signedReportUrl) {
      setError('Please upload the Signed Installation Report (photo or PDF) to finalize.');
      return;
    }
    setFinalizing(true);
    setError('');
    try {
      const res = await erpApi.finalizeSalesOrderInstallation(liveOrder._id, { expectedRevision: liveOrder.workflowRevision || 0,
        itemIndexes: installItems.map(({ idx }) => idx),
        signedReportUrl,
        signedReportName,
        customerSignatory: customerSignatory.trim(),
        finalizeRemarks: finalizeRemarks.trim(),
        syncToEquipment,
      });
      onUpdated(res.row as SalesOrderRow);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not finalize installation.');
    } finally {
      setFinalizing(false);
    }
  };

  return (
    <>
      <ModalShell
        title="Installation, AMC & Signed Report"
        subtitle={`${liveOrder.orderNumber || liveOrder._id} · ${liveOrder.shippingAddress?.name || 'Customer'}`}
        icon={<Wrench className="h-5 w-5" />}
        accent="from-violet-600 to-indigo-700"
        maxWidth="max-w-3xl"
        onClose={onClose}
        busy={savingDetails || finalizing}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={savingDetails || finalizing}
              onClick={onClose}
              className="min-h-10 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Close
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={savingDetails || finalizing}
                onClick={() => handleSaveDetails(true)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-violet-300 bg-violet-50 px-4 text-xs font-bold text-violet-800 hover:bg-violet-100 disabled:opacity-50"
              >
                {savingDetails ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
                Save &amp; Generate Report
              </button>
              <button
                type="button"
                disabled={savingDetails || finalizing || !allDetailsSaved || !signedReportUrl}
                onClick={handleFinalize}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 text-xs font-bold text-white shadow-sm hover:from-emerald-700 hover:to-teal-700 disabled:opacity-45"
              >
                {finalizing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Attach Signed Report &amp; Finalize
              </button>
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          {/* Guided 3-step banner */}
          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-violet-200 bg-violet-50/60 p-3 text-center">
            {[
              { step: 'Step 1', label: 'Serial No & AMC (1–5 Yr)', done: allDetailsSaved },
              { step: 'Step 2', label: 'Print & Collect Signature', done: allDetailsSaved },
              { step: 'Step 3', label: 'Upload Signed Report', done: Boolean(signedReportUrl) },
            ].map((s) => (
              <div
                key={s.step}
                className={`rounded-xl px-2 py-2 ${
                  s.done ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' : 'bg-white text-slate-700 ring-1 ring-violet-100'
                }`}
              >
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-75">{s.step}</p>
                <p className="mt-0.5 text-[11px] font-bold">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Step 1: Product-wise Installation & AMC Form */}
          <div className="space-y-4">
            {installItems.map(({ it, idx }) => {
              const d = drafts[idx];
              if (!d) return null;
              const amcCalc = d.amcEnabled
                ? calculateAmcPreview(d.amcStartDate || d.installationDate, d.amcYears, Number(d.amcAnnualRate) || 0)
                : null;

              return (
                <div key={idx} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                  {/* Product Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                        <Package className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{it.productName}</p>
                        <p className="text-[11px] text-slate-500">
                          Qty: {it.quantity} · Delivered {formatShortDate(it.deliveredDate)} · Value {fmtMoney(it.total ?? it.subtotal)}
                        </p>
                      </div>
                    </div>
                    {it.reportNumber && (
                      <span className="rounded-full bg-violet-100 px-2.5 py-1 font-mono text-[11px] font-bold text-violet-800">
                        {it.reportNumber}
                      </span>
                    )}
                  </div>

                  {/* Fields */}
                  <div className="space-y-4 p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-xs font-bold text-slate-800">
                        <span className="inline-flex items-center gap-1">
                          <Hash className="h-3.5 w-3.5 text-violet-600" />
                          Product Serial Numbers * (one per unit)
                        </span>
                        <textarea
                          required
                          rows={2}
                          value={d.serialNumber}
                          onChange={(e) => updateDraft(idx, { serialNumber: e.target.value })}
                          placeholder="e.g. SN-CMS8000-2026-041"
                          className={inputCls + ' font-mono'}
                        />
                      </label>

                      <label className="block text-xs font-bold text-slate-800">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-violet-600" />
                          Installation Date *
                        </span>
                        <input
                          type="date"
                          required
                          value={d.installationDate}
                          onChange={(e) => updateDraft(idx, { installationDate: e.target.value })}
                          className={inputCls}
                        />
                      </label>

                      <label className="block text-xs font-bold text-slate-800">
                        <span className="inline-flex items-center gap-1">
                          <UserCheck className="h-3.5 w-3.5 text-slate-500" />
                          Installation Engineer Name
                        </span>
                        <input
                          type="text"
                          maxLength={120}
                          value={d.installedBy}
                          onChange={(e) => updateDraft(idx, { installedBy: e.target.value })}
                          placeholder="Engineer name"
                          className={inputCls}
                        />
                      </label>

                      <label className="block text-xs font-bold text-slate-800">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-500" />
                          Ward / Dept / Site Location
                        </span>
                        <input
                          type="text"
                          maxLength={160}
                          value={d.siteLocation}
                          onChange={(e) => updateDraft(idx, { siteLocation: e.target.value })}
                          placeholder="e.g. ICU Ward 2 / OT Room 1"
                          className={inputCls}
                        />
                      </label>
                    </div>

                    {/* AMC Yes/No + 1 to 5 Year Dropdown + Live Auto-Calculation */}
                    <div className="rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-50/70 to-indigo-50/40 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="h-4 w-4 text-violet-700" />
                          <span className="text-xs font-bold text-slate-900">AMC Contract Included? (AMC hai ya nahi?)</span>
                        </div>
                        <div className="inline-flex rounded-xl border border-violet-200 bg-white p-0.5 shadow-xs">
                          <button
                            type="button"
                            onClick={() => updateDraft(idx, { amcEnabled: true })}
                            className={`rounded-lg px-3.5 py-1 text-xs font-bold transition ${
                              d.amcEnabled ? 'bg-violet-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            Yes (AMC)
                          </button>
                          <button
                            type="button"
                            onClick={() => updateDraft(idx, { amcEnabled: false })}
                            className={`rounded-lg px-3.5 py-1 text-xs font-bold transition ${
                              !d.amcEnabled ? 'bg-slate-800 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            No AMC
                          </button>
                        </div>
                      </div>

                      {d.amcEnabled && (
                        <div className="mt-3.5 space-y-3 border-t border-violet-200/70 pt-3.5">
                          <div className="grid gap-3 sm:grid-cols-3">
                            <label className="block text-xs font-bold text-slate-800">
                              AMC Duration (1–5 Years) *
                              <select
                                value={d.amcYears}
                                onChange={(e) => updateDraft(idx, { amcYears: Number(e.target.value) })}
                                className={inputCls + ' font-semibold'}
                              >
                                {[1, 2, 3, 4, 5].map((yr) => (
                                  <option key={yr} value={yr}>
                                    {yr} {yr === 1 ? 'Year' : 'Years'} ({yr * 12} Months)
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="block text-xs font-bold text-slate-800">
                              AMC Start Date
                              <input
                                type="date"
                                value={d.amcStartDate}
                                onChange={(e) => updateDraft(idx, { amcStartDate: e.target.value })}
                                className={inputCls}
                              />
                            </label>

                            <label className="block text-xs font-bold text-slate-800">
                              Annual AMC Rate (₹) <span className="font-normal text-slate-500">(optional)</span>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={d.amcAnnualRate}
                                onChange={(e) => updateDraft(idx, { amcAnnualRate: e.target.value })}
                                placeholder="e.g. 5000"
                                className={inputCls + ' tabular-nums'}
                              />
                            </label>
                          </div>

                          {/* Live Auto-Calculation Card */}
                          {amcCalc && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-white px-4 py-3 shadow-xs">
                              <div className="flex items-center gap-2.5">
                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                                  <Sparkles className="h-4 w-4" />
                                </span>
                                <div>
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                                    Auto-Calculated AMC Coverage
                                  </p>
                                  <p className="text-xs font-bold text-slate-900">
                                    {formatShortDate(amcCalc.startDate)} → {formatShortDate(amcCalc.endDate)}
                                  </p>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-3 text-right">
                                <div>
                                  <p className="text-[10px] font-semibold text-slate-500">Validity</p>
                                  <p className="text-xs font-bold text-slate-900">
                                    {amcCalc.years} Yr · {amcCalc.totalDays.toLocaleString('en-IN')} Days
                                  </p>
                                </div>
                                {amcCalc.totalAmount > 0 && (
                                  <div className="border-l border-slate-200 pl-3">
                                    <p className="text-[10px] font-semibold text-slate-500">Total AMC Value</p>
                                    <p className="text-sm font-extrabold tabular-nums text-emerald-700">
                                      {fmtMoney(amcCalc.totalAmount)}
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <label className="block text-xs font-bold text-slate-800">
                      Installation / Commissioning Remarks (Optional)
                      <input
                        type="text"
                        maxLength={500}
                        value={d.installationNotes}
                        onChange={(e) => updateDraft(idx, { installationNotes: e.target.value })}
                        placeholder="Calibration checked, staff training completed..."
                        className={inputCls}
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Step 2 & 3: Print Report + Attach Signed Copy to Finalize */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-900">Step 2 &amp; 3: Print Report, Get Signature &amp; Attach Signed Copy</p>
                <p className="text-[11px] text-slate-600">
                  {allDetailsSaved
                    ? 'Details saved! Print the installation report for customer signature, then upload the signed copy below.'
                    : 'Click "Save & Generate Report" below first to lock serial number & AMC dates into the report.'}
                </p>
              </div>
              {allDetailsSaved && (
                <button
                  type="button"
                  onClick={() => setShowReport(true)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white shadow-xs hover:bg-black"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Preview / Print Report
                </button>
              )}
            </div>

            <div className={!allDetailsSaved ? 'pointer-events-none opacity-50' : 'space-y-3'}>
              <DocumentUploadBox
                label="Upload Signed Installation Report *"
                hint="Attach scanned PDF or clear photo of the customer-signed report"
                folder="criticare/installation-reports"
                url={signedReportUrl}
                fileName={signedReportName}
                onUploaded={(url, name) => {
                  setSignedReportUrl(url);
                  setSignedReportName(name);
                }}
                onClear={() => {
                  setSignedReportUrl('');
                  setSignedReportName('');
                }}
                disabled={!allDetailsSaved || finalizing}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-bold text-slate-800">
                  Customer Signatory Name (Optional)
                  <input
                    type="text"
                    maxLength={160}
                    value={customerSignatory}
                    onChange={(e) => setCustomerSignatory(e.target.value)}
                    placeholder="e.g. Dr. Sharma / Biomedical Head"
                    className={inputCls}
                  />
                </label>
                <label className="block text-xs font-bold text-slate-800">
                  Final Handover Note (Optional)
                  <input
                    type="text"
                    maxLength={500}
                    value={finalizeRemarks}
                    onChange={(e) => setFinalizeRemarks(e.target.value)}
                    placeholder="Signed copy received & verified"
                    className={inputCls}
                  />
                </label>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={syncToEquipment}
                  onChange={(e) => setSyncToEquipment(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Auto-add installed equipment &amp; AMC dates to Customer Equipment Register</span>
              </label>
            </div>
          </div>

          {successMsg && (
            <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {successMsg}
            </p>
          )}
          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
              {error}
            </p>
          )}
        </div>
      </ModalShell>

      {showReport && (
        <InstallationReportModal
          order={liveOrder}
          items={installItems.map(({ it }) => it)}
          onClose={() => setShowReport(false)}
        />
      )}
    </>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// COMPLETE ORDER JOURNEY / DETAILS MODAL (Timeline + POD + Serial + AMC + Report)
// ═══════════════════════════════════════════════════════════════════════════
export const OrderDetailsModal: React.FC<{
  order: SalesOrderRow;
  canApprove: boolean;
  onClose: () => void;
  onOpenApprove: () => void;
  onOpenDelivery: () => void;
  onOpenInstallation: () => void;
}> = ({ order, canApprove, onClose, onOpenApprove, onOpenDelivery, onOpenInstallation }) => {
  const [printItems, setPrintItems] = useState<SalesOrderItem[] | null>(null);
  const stage = getWorkflowStage(order);
  const meta = STAGE_META[stage];
  const counts = getOrderCounts(order);
  const items = Array.isArray(order.orderItems) ? order.orderItems : [];

  const steps = [
    { key: 'created', label: 'Order Created', done: true },
    { key: 'approved', label: stage === 'rejected' ? 'Rejected' : 'Approved', done: meta.stepIndex >= 2, rejected: stage === 'rejected' },
    { key: 'delivery', label: 'Delivery & POD', done: counts.totalItems > 0 && counts.deliveredCount === counts.totalItems },
    {
      key: 'install',
      label: 'Installation & AMC',
      done: stage === 'completed' || (counts.installRequiredCount > 0 && counts.pendingInstallCount === 0),
    },
    { key: 'final', label: 'Final Completed', done: stage === 'completed' },
  ];

  return (
    <>
      <ModalShell
        title={`Order ${order.orderNumber || order._id}`}
        subtitle={`${order.shippingAddress?.name || 'Customer'} · ${fmtMoney(order.totalPrice)}`}
        icon={<Package className="h-5 w-5" />}
        accent="from-slate-800 to-slate-950"
        maxWidth="max-w-3xl"
        onClose={onClose}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Close
            </button>
            <div className="flex flex-wrap items-center gap-2">
              {stage === 'pending_approval' && canApprove && (
                <button
                  type="button"
                  onClick={onOpenApprove}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-amber-600 px-4 text-xs font-bold text-white hover:bg-amber-700"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Approve / Reject
                </button>
              )}
              {['approved', 'partially_delivered', 'pending_installation'].includes(stage) && counts.pendingDeliveryCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenDelivery}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-sky-600 px-4 text-xs font-bold text-white hover:bg-sky-700"
                >
                  <Truck className="h-4 w-4" />
                  Deliver &amp; Attach POD
                </button>
              )}
              {counts.pendingInstallCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenInstallation}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-xs font-bold text-white hover:bg-violet-700"
                >
                  <Wrench className="h-4 w-4" />
                  Installation &amp; Signed Report
                </button>
              )}
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          {/* Visual 5-step progress tracker */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Order-to-Delivery Progress</p>
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                {meta.label}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {steps.map((s, idx) => (
                <div key={s.key} className="text-center">
                  <div
                    className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ${
                      s.rejected
                        ? 'bg-rose-600 text-white'
                        : s.done
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {s.rejected ? <X className="h-3.5 w-3.5" /> : s.done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                  </div>
                  <p className="mt-1.5 text-[10px] font-semibold leading-tight text-slate-700">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Approval Info */}
          {order.approval?.status && order.approval.status !== 'pending' && (
            <div
              className={`rounded-2xl border p-3.5 text-xs ${
                order.approval.status === 'approved'
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                  : 'border-rose-200 bg-rose-50/70 text-rose-900'
              }`}
            >
              <p className="font-bold capitalize">
                Order {order.approval.status} by {order.approval.byName || 'Admin'} on {formatShortDate(order.approval.at)}
              </p>
              {order.approval.note && <p className="mt-1 opacity-85">Note: {order.approval.note}</p>}
            </div>
          )}

          {/* Product-by-product full breakdown */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Products &amp; Stage Status ({items.length})</p>
            {items.map((item, idx) => (
              <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{item.productName}</p>
                    <p className="text-xs text-slate-500">
                      Qty: {item.quantity} × {fmtMoney(item.unitPrice)} · Total: <strong className="text-slate-800">{fmtMoney(item.total ?? item.subtotal)}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        item.delivered ? 'bg-sky-50 text-sky-800 ring-1 ring-sky-200' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.delivered ? `Delivered (${formatShortDate(item.deliveredDate)})` : 'Pending Delivery'}
                    </span>
                    {item.delivered && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          !item.installationRequired
                            ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                            : item.installationStatus === 'completed'
                            ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                            : 'bg-violet-50 text-violet-800 ring-1 ring-violet-200'
                        }`}
                      >
                        {!item.installationRequired
                          ? 'No Installation Needed'
                          : item.installationStatus === 'completed'
                          ? 'Installation Finalized'
                          : item.installationStatus === 'report_generated'
                          ? 'Report Ready · Sign Pending'
                          : 'Installation Pending'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Delivery / POD Metadata */}
                {item.delivered && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                    {item.challanNo && <span>Challan: <strong className="text-slate-800">{item.challanNo}</strong></span>}
                    {item.deliveredBy && <span>By: {item.deliveredBy}</span>}
                    {item.podUrl && (
                      <a
                        href={item.podUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-100"
                      >
                        <FileText className="h-3 w-3" />
                        View POD
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}

                {/* Installation & AMC Metadata */}
                {item.delivered && item.installationRequired && item.serialNumber && (
                  <div className="mt-3 rounded-xl border border-violet-100 bg-violet-50/40 p-3 text-xs">
                    <div className="grid gap-2 sm:grid-cols-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-500">Serial Number</p>
                        <p className="font-mono font-bold text-slate-900">{item.serialNumber}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-500">Installed On</p>
                        <p className="font-semibold text-slate-800">
                          {formatShortDate(item.installationDate)} {item.installedBy ? `(${item.installedBy})` : ''}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-500">AMC Contract</p>
                        {item.amcEnabled ? (
                          <p className="font-bold text-emerald-700">
                            {item.amcYears} Yr ({formatShortDate(item.amcStartDate)} → {formatShortDate(item.amcEndDate)})
                          </p>
                        ) : (
                          <p className="text-slate-600">No AMC</p>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-violet-200/60 pt-2.5">
                      <button
                        type="button"
                        onClick={() => setPrintItems([item])}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 hover:bg-slate-50"
                      >
                        <Printer className="h-3 w-3" />
                        Print Installation Report
                      </button>
                      {item.signedReportUrl && (
                        <a
                          href={item.signedReportUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          View Signed Report
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </ModalShell>

      {printItems && (
        <InstallationReportModal order={order} items={printItems} onClose={() => setPrintItems(null)} />
      )}
    </>
  );
};
