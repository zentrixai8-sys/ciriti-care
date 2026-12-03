import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, FileUp, LayoutGrid, Loader2, Receipt, Table2 } from 'lucide-react';
import { erpApi, fmtDate, fmtMoney, type CallRecord } from './erpApi';
import { LoadingSkeleton } from './LoadingSkeleton';
import { uploadToCloudinary } from '../../utils/cloudinary';

export function BillToMadePage() {
  const [rows, setRows] = useState<CallRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [revision, setRevision] = useState(0);

  const [invoiceFiles, setInvoiceFiles] = useState<Record<string, { url: string; name: string }>>({});
  const [invoiceNos, setInvoiceNos] = useState<Record<string, string>>({});
  const [uploadingId, setUploadingId] = useState('');
  const [savingId, setSavingId] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    erpApi
      .calls('workshop', { view: 'billing', page: String(page) })
      .then((res) => {
        if (!active) return;
        setRows(res.rows || []);
        setTotal(res.total || 0);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load pending bills.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, revision]);

  const uploadInvoice = async (callId: string, file?: File) => {
    if (!file) return;
    setUploadingId(callId);
    setError('');
    try {
      const up = await uploadToCloudinary(file, { folder: 'workshop-invoices' });
      if (up.url) {
        setInvoiceFiles((old) => ({ ...old, [callId]: { url: up.url, name: file.name } }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invoice upload failed.');
    } finally {
      setUploadingId('');
    }
  };

  const markBillMade = async (call: CallRecord) => {
    if (!call._id || savingId) return;
    const callId = call._id;
    setSavingId(callId);
    setError('');
    setSuccess('');
    try {
      await erpApi.workshopAction(callId, {
        action: 'bill_made',
        invoiceUrl: invoiceFiles[callId]?.url || '',
        invoiceNo: (invoiceNos[callId] || '').trim(),
      });
      setSuccess(`Bill marked as made for ${call.customerName}.`);
      setRevision((v) => v + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not mark bill as made.');
    } finally {
      setSavingId('');
    }
  };

  return (
    <section className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-white p-2 ring-1 ring-slate-200">
            <Receipt className="h-6 w-6 text-slate-800" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Bill to Made</h2>
            <p className="mt-0.5 text-xs font-medium text-slate-600">
              Workshop repair reports submitted for billing. Review details, optionally upload invoice, and mark Bill Made.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!loading && !error && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
              {total} pending
            </span>
          )}
          <div role="group" aria-label="View mode" className="inline-flex rounded-xl border border-slate-300 bg-white p-1">
            <button
              type="button"
              aria-pressed={viewMode === 'table'}
              onClick={() => setViewMode('table')}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition ${
                viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" /> Table
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'cards'}
              onClick={() => setViewMode('cards')}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition ${
                viewMode === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Cards
            </button>
          </div>
        </div>
      </div>

      {success && (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-900">
          {success}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}{' '}
          <button type="button" onClick={() => setRevision((v) => v + 1)} className="ml-2 font-bold underline">
            Retry
          </button>
        </p>
      )}

      {loading ? (
        <LoadingSkeleton label="Loading pending workshop bills" />
      ) : !rows.length ? (
        <div className="rounded-2xl border border-slate-300 bg-white p-10 text-center">
          <Receipt className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-3 text-sm font-bold text-slate-900">No pending bills</h3>
          <p className="mt-1 text-xs text-slate-600">All submitted workshop repair reports have been billed.</p>
        </div>
      ) : viewMode === 'table' ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-300 bg-white shadow-sm">
          <table className="erp-mobile-table w-full min-w-[1050px] text-left text-xs">
            <thead className="border-b border-slate-300 bg-slate-100 text-slate-900">
              <tr>
                <th className="p-3 font-bold">Customer &amp; Contact</th>
                <th className="p-3 font-bold">Equipment</th>
                <th className="p-3 font-bold">Engineer / Date</th>
                <th className="p-3 font-bold">Repair Details</th>
                <th className="p-3 font-bold">Charges &amp; Parts</th>
                <th className="p-3 font-bold">Invoice (Optional)</th>
                <th className="p-3 font-bold">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((call) => {
                const callId = call._id || '';
                const w = call.workshop;
                const parts = w?.approvalParts || [];
                const serviceCharges = w?.serviceCharges || 0;
                const otherCharges = w?.otherCharges || 0;
                const totalEstimate =
                  w?.estimatedTotal ??
                  serviceCharges + otherCharges + parts.reduce((sum, p) => sum + (p.amount || 0), 0);
                const uploaded = invoiceFiles[callId];
                const isUploading = uploadingId === callId;
                const isSaving = savingId === callId;

                return (
                  <tr key={callId} className="border-b border-slate-200 align-top last:border-0 even:bg-slate-50/60">
                    <td data-label="Customer & Contact" className="max-w-[220px] p-3">
                      <p className="font-bold text-slate-950">{call.customerName}</p>
                      {(call.contactPerson || call.phone) && (
                        <p className="mt-0.5 text-slate-700">{[call.contactPerson, call.phone].filter(Boolean).join(' · ')}</p>
                      )}
                      {call.customerAddress && <p className="mt-1 text-[11px] text-slate-500">{call.customerAddress}</p>}
                    </td>
                    <td data-label="Equipment" className="p-3">
                      <p className="font-semibold text-slate-900">{call.equipmentName}</p>
                      {call.serialNumber && <p className="mt-0.5 break-all text-[11px] text-slate-600">{call.serialNumber}</p>}
                    </td>
                    <td data-label="Engineer / Date" className="p-3">
                      <p className="font-semibold text-slate-900">{w?.repairEngineer || call.assignedTo || '—'}</p>
                      <p className="mt-0.5 text-[11px] text-slate-600">
                        {w?.reportSubmittedAt ? fmtDate(w.reportSubmittedAt) : fmtDate(call.createdAt)}
                      </p>
                    </td>
                    <td data-label="Repair Details" className="max-w-[260px] space-y-1 p-3">
                      {call.description && (
                        <p className="text-slate-700"><strong className="text-slate-900">Issue:</strong> {call.description}</p>
                      )}
                      {w?.repairPlan && (
                        <p className="whitespace-pre-wrap text-slate-700"><strong className="text-slate-900">Plan:</strong> {w.repairPlan}</p>
                      )}
                      {w?.approvalNote && (
                        <p className="whitespace-pre-wrap text-slate-700"><strong className="text-slate-900">Approval:</strong> {w.approvalNote}</p>
                      )}
                      {w?.partsIndent?.items && (
                        <p className="whitespace-pre-wrap text-slate-700">
                          <strong className="text-slate-900">Store Spares:</strong> {w.partsIndent.items}
                          {w.partsIndent.receiptReference ? ` (Ref: ${w.partsIndent.receiptReference})` : ''}
                        </p>
                      )}
                      {w?.repairReport && (
                        <p className="whitespace-pre-wrap text-slate-900"><strong>Report:</strong> {w.repairReport}</p>
                      )}
                    </td>
                    <td data-label="Charges & Parts" className="min-w-[190px] space-y-1 p-3">
                      {parts.length > 0 ? (
                        <ul className="space-y-0.5">
                          {parts.map((p, idx) => (
                            <li key={idx} className="flex items-center justify-between gap-2 text-[11px] text-slate-800">
                              <span>{[p.partName, p.itemName].filter(Boolean).join(' · ') || 'Part'} × {p.qty}</span>
                              <span className="font-semibold tabular-nums">{fmtMoney(p.amount || 0)}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[11px] text-slate-500">No parts added</p>
                      )}
                      <div className="space-y-0.5 border-t border-slate-200 pt-1 text-[11px]">
                        <p className="flex justify-between"><span>Service:</span><span className="font-semibold tabular-nums">{fmtMoney(serviceCharges)}</span></p>
                        <p className="flex justify-between"><span>Other:</span><span className="font-semibold tabular-nums">{fmtMoney(otherCharges)}</span></p>
                        <p className="flex justify-between text-xs font-bold text-slate-950"><span>Total:</span><span className="tabular-nums">{fmtMoney(totalEstimate)}</span></p>
                      </div>
                    </td>
                    <td data-label="Invoice (Optional)" className="min-w-[180px] space-y-1.5 p-3">
                      <input
                        type="text"
                        placeholder="Invoice No. (optional)"
                        value={invoiceNos[callId] || ''}
                        onChange={(e) => setInvoiceNos((old) => ({ ...old, [callId]: e.target.value }))}
                        className="min-h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs text-slate-900 outline-none focus:border-amber-600"
                      />
                      <label className="inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-800 hover:bg-slate-100">
                        {isUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}
                        {uploaded ? 'Change Invoice' : 'Upload Invoice'}
                        <input
                          type="file"
                          accept="image/*,.pdf,application/pdf"
                          disabled={isUploading || isSaving}
                          className="hidden"
                          onChange={(e) => {
                            void uploadInvoice(callId, e.target.files?.[0]);
                            e.currentTarget.value = '';
                          }}
                        />
                      </label>
                      {uploaded && (
                        <a
                          href={uploaded.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 underline"
                        >
                          {uploaded.name} <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </td>
                    <td data-label="Action" className="p-3">
                      <button
                        type="button"
                        disabled={isSaving || isUploading}
                        onClick={() => void markBillMade(call)}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white hover:bg-black disabled:opacity-50"
                      >
                        {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                        Bill Made
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((call) => {
            const callId = call._id || '';
            const w = call.workshop;
            const parts = w?.approvalParts || [];
            const serviceCharges = w?.serviceCharges || 0;
            const otherCharges = w?.otherCharges || 0;
            const totalEstimate =
              w?.estimatedTotal ??
              serviceCharges + otherCharges + parts.reduce((sum, p) => sum + (p.amount || 0), 0);
            const uploaded = invoiceFiles[callId];
            const isUploading = uploadingId === callId;
            const isSaving = savingId === callId;

            return (
              <article key={callId} className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-950">{call.customerName}</h3>
                      <p className="mt-0.5 text-xs font-medium text-slate-700">
                        {[call.equipmentName, call.serialNumber, call.phone].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900">
                      Pending Bill
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                    <div>
                      <span className="block text-[11px] text-slate-500">Engineer</span>
                      <span className="font-semibold text-slate-900">{w?.repairEngineer || call.assignedTo || '—'}</span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-slate-500">Submitted on</span>
                      <span className="font-semibold text-slate-900">
                        {w?.reportSubmittedAt ? fmtDate(w.reportSubmittedAt) : fmtDate(call.createdAt)}
                      </span>
                    </div>
                    {(call.contactPerson || call.customerAddress) && (
                      <div className="col-span-2">
                        <span className="block text-[11px] text-slate-500">Contact / Address</span>
                        <span className="text-slate-800">{[call.contactPerson, call.customerAddress].filter(Boolean).join(' · ')}</span>
                      </div>
                    )}
                    {call.description && (
                      <div className="col-span-2">
                        <span className="block text-[11px] text-slate-500">Issue reported</span>
                        <span className="text-slate-800">{call.description}</span>
                      </div>
                    )}
                    {w?.repairPlan && (
                      <div className="col-span-2">
                        <span className="block text-[11px] text-slate-500">Repair plan</span>
                        <span className="whitespace-pre-wrap text-slate-800">{w.repairPlan}</span>
                      </div>
                    )}
                    {w?.approvalNote && (
                      <div className="col-span-2">
                        <span className="block text-[11px] text-slate-500">Approval feedback</span>
                        <span className="whitespace-pre-wrap text-slate-800">{w.approvalNote}</span>
                      </div>
                    )}
                    {w?.partsIndent?.items && (
                      <div className="col-span-2">
                        <span className="block text-[11px] text-slate-500">Store spare parts issued</span>
                        <span className="whitespace-pre-wrap text-slate-800">
                          {w.partsIndent.items}
                          {w.partsIndent.receiptReference ? ` (Ref: ${w.partsIndent.receiptReference})` : ''}
                        </span>
                      </div>
                    )}
                    {w?.repairReport && (
                      <div className="col-span-2">
                        <span className="block text-[11px] text-slate-500">Completed repair report</span>
                        <span className="whitespace-pre-wrap font-medium text-slate-900">{w.repairReport}</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-200 p-3 text-xs">
                    <span className="block text-[11px] font-bold text-slate-700">Charges &amp; Parts Breakdown</span>
                    {parts.length > 0 ? (
                      <div className="space-y-1">
                        {parts.map((p, idx) => (
                          <div key={idx} className="flex items-center justify-between rounded bg-slate-50 px-2 py-1">
                            <span className="font-medium text-slate-800">
                              {[p.partName, p.itemName].filter(Boolean).join(' · ') || 'Part'} × {p.qty}
                            </span>
                            <span className="font-bold tabular-nums text-slate-950">{fmtMoney(p.amount || 0)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500">No parts added</p>
                    )}
                    <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-2">
                      <div>
                        <span className="block text-[11px] text-slate-500">Service charges</span>
                        <span className="font-bold tabular-nums text-slate-900">{fmtMoney(serviceCharges)}</span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-slate-500">Other charges</span>
                        <span className="font-bold tabular-nums text-slate-900">{fmtMoney(otherCharges)}</span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[11px] text-slate-500">Estimated Total</span>
                        <span className="text-sm font-bold tabular-nums text-slate-950">{fmtMoney(totalEstimate)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-200 pt-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      placeholder="Invoice No. (optional)"
                      value={invoiceNos[callId] || ''}
                      onChange={(e) => setInvoiceNos((old) => ({ ...old, [callId]: e.target.value }))}
                      className="min-h-10 rounded-xl border border-slate-300 px-3 text-xs text-slate-900 outline-none focus:border-amber-600"
                    />
                    <label className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100">
                      {isUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}
                      {uploaded ? 'Change Invoice (Optional)' : 'Upload Invoice (Optional)'}
                      <input
                        type="file"
                        accept="image/*,.pdf,application/pdf"
                        disabled={isUploading || isSaving}
                        className="hidden"
                        onChange={(e) => {
                          void uploadInvoice(callId, e.target.files?.[0]);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>
                  </div>
                  {uploaded && (
                    <a
                      href={uploaded.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 underline"
                    >
                      Uploaded: {uploaded.name} <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={isSaving || isUploading}
                      onClick={() => void markBillMade(call)}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-black disabled:opacity-50 sm:w-auto"
                    >
                      {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                      Bill Made
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {total > 25 && (
        <div className="flex items-center justify-between text-xs">
          <button disabled={page === 1 || loading} onClick={() => setPage((p) => p - 1)} className="min-h-10 disabled:opacity-40">
            Previous
          </button>
          <span>
            Page {page} of {Math.ceil(total / 25)}
          </span>
          <button disabled={page * 25 >= total || loading} onClick={() => setPage((p) => p + 1)} className="min-h-10 disabled:opacity-40">
            Next
          </button>
        </div>
      )}
    </section>
  );
}
