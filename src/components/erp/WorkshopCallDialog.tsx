import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Camera, ExternalLink, FileText, Loader2, Package, Plus, Trash2 } from 'lucide-react';
import { erpApi, fmtDate, fmtMoney, type CallRecord, type ErpUser, type WorkshopStage } from './erpApi';
import { CallLookup } from './CallLookup';
import { CallEquipmentDetails } from './CallEquipmentDetails';
import { ModuleDialog, moduleField } from './ModuleDialog';
import type { CallAssignee } from './callTypes';
import { uploadToCloudinary } from '../../utils/cloudinary';

const labels: Record<WorkshopStage, string> = {
  received: 'Awaiting assignment', awaiting_acceptance: 'Awaiting acceptance', assigned: 'Assigned for diagnosis', approval_requested: 'Awaiting repair approval',
  approved: 'Repair approved', parts_requested: 'Waiting for spares', parts_received: 'Spares released by Store',
  billing: 'Repair report submitted for billing', invoiced: 'Invoice linked', courier: 'Ready for courier dispatch',
  installation: 'Installation assigned', completed: 'Completed',
};

export const workshopStage = (call: CallRecord): WorkshopStage => call.workshopStage || (call.status === 'Completed' ? 'completed' : 'received');
export const workshopStageLabel = (call: CallRecord) => labels[workshopStage(call)];

const actions = {
  assign: { label: 'Assign engineer' },
  accept_assignment: { label: 'Accept assignment' },
  decline_assignment: { label: 'Decline assignment' },
  request_approval: { label: 'Request repair approval', note: 'Diagnosis and repair plan' },
  approve: { label: 'Approve repair', note: 'Approval note', optional: true },
  return_for_review: { label: 'Return for review', note: 'Review feedback' },
  request_parts: { label: 'Indent spare parts', note: 'Spare parts and quantities' },
  receive_parts: { label: 'Record parts received and released', note: 'Store receipt or issue reference' },
  submit_report: { label: 'Submit repair report for billing', note: 'Completed repair report' },
  link_invoice: { label: 'Link invoice' },
  plan_courier: { label: 'Forward for courier dispatch', note: 'Dispatch instructions', optional: true },
  confirm_courier: { label: 'Confirm dispatch and close' },
  assign_installation: { label: 'Assign installation visit', note: 'Installation instructions', optional: true },
  close_ticket: { label: 'Close ticket', note: 'Closure note (optional)', optional: true },
  close_installation: { label: 'Record installation and close', note: 'Installation report' },
} satisfies Record<string, { label: string; note?: string; optional?: boolean }>;
type Action = keyof typeof actions;

export function WorkshopCallDialog({ call, user, onClose, onUpdated, onBilling }: {
  call: CallRecord; user: ErpUser; onClose: () => void; onUpdated: (call: CallRecord) => void; onBilling?: () => void;
}) {
  const [action, setAction] = useState<Action | ''>('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [parts, setParts] = useState<{ partName: string; itemName: string; qty: number; amount: number }[]>([{ partName: '', itemName: '', qty: 1, amount: 0 }]);
  const [indentItems, setIndentItems] = useState<{ rowId: string; name: string; qty: number; note: string }[]>(() => [{ rowId: crypto.randomUUID(), name: '', qty: 1, note: '' }]);
  const [indentNote, setIndentNote] = useState('');
  const [installPhotoUrl, setInstallPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [engineerName, setEngineerName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const stage = workshopStage(call);
  const details = call.workshop;
  const admin = ['admin', 'superadmin'].includes(user.role);
  const engineer = !admin && user.role !== 'inventory' && !!user.id && String(call.assignedToId) === String(user.id);
  const pendingEngineer = !admin && user.role !== 'inventory' && !!user.id && String(call.pendingAssigneeId) === String(user.id);
  const available: Action[] =
    stage === 'received' && admin ? ['assign']
    : stage === 'awaiting_acceptance' && admin ? ['assign']
    : stage === 'awaiting_acceptance' && pendingEngineer ? ['accept_assignment', 'decline_assignment']
    : stage === 'assigned' && admin ? ['assign']
    : stage === 'assigned' && engineer ? ['request_approval', 'request_parts']
    : stage === 'approval_requested' && admin ? ['approve', 'return_for_review']
    : stage === 'approved' && engineer ? ['submit_report', 'request_parts']
    : stage === 'parts_requested' && (admin || user.role === 'inventory') ? ['receive_parts']
    : stage === 'parts_received' && engineer ? [details?.approvedAt ? 'submit_report' : 'request_approval', 'request_parts']
    : stage === 'billing' && admin ? ['link_invoice']
    : stage === 'invoiced' && admin ? ['assign_installation', 'close_ticket']
    : stage === 'courier' && admin ? ['confirm_courier']
    : stage === 'installation' && engineer ? ['close_installation']
    : [];
  const selected = action && available.includes(action) ? action : available.length === 1 ? available[0] : '';
  const config: { label: string; note?: string; optional?: boolean } | undefined = selected ? actions[selected] : undefined;
  const needsEngineer = selected === 'assign' || selected === 'assign_installation';
  const set = (key: string, value: string) => setFields(current => ({ ...current, [key]: value }));
  const input = (key: string, label: string, type = 'text') => (
    <label className="block min-w-0 text-xs font-semibold text-slate-800">{label}
      <input required type={type} min={type === 'number' ? 1 : undefined} value={fields[key] || ''} onChange={event => set(key, event.target.value)} className={moduleField} />
    </label>
  );
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (selected) void submit(selected);
  };
  const submit = async (nextAction: Action) => {
    if (!call._id || busy) return;
    if (needsEngineer && !fields.engineerId) { setError('Select an engineer from the search results.'); return; }
    setBusy(true); setError('');
    try {
      const payload: Record<string, unknown> = { ...fields, action: nextAction };
      if (nextAction === 'request_approval') {
        payload.parts = parts.filter(p => p.partName.trim() || p.itemName.trim() || p.amount > 0);
      }
      if (nextAction === 'request_parts') {
        const valid = indentItems.filter(i => i.name.trim());
        if (!valid.length) { setError('Add at least one spare part / material.'); setBusy(false); return; }
        const lines = valid.map(i => `${i.name.trim()} × ${i.qty}${i.note.trim() ? ` · ${i.note.trim()}` : ''}`);
        if (indentNote.trim()) lines.push(`Remark: ${indentNote.trim()}`);
        payload.notes = lines.join('\n');
      }
      if (nextAction === 'close_installation') {
        if (!installPhotoUrl) { setError('Please upload installation photo before closing.'); setBusy(false); return; }
        payload.installationPhotoUrl = installPhotoUrl;
      }
      const { row } = await erpApi.workshopAction(call._id, payload);
      setAction(''); setFields({}); setParts([{ partName: '', itemName: '', qty: 1, amount: 0 }]); setIndentItems([{ rowId: crypto.randomUUID(), name: '', qty: 1, note: '' }]); setIndentNote(''); setInstallPhotoUrl(''); setEngineerName('');
      onUpdated(row);
      if (nextAction === 'assign' || nextAction === 'assign_installation' || nextAction === 'close_ticket') onClose();
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not update this workshop call.'); }
    finally { setBusy(false); }
  };
  const entries = [
    ['Received on', details?.receivedAt || call.createdAt ? fmtDate(details?.receivedAt || call.createdAt) : ''],
    ['Receipt reference', details?.receiptReference], ['Condition at receipt', details?.receivedCondition],
    ['Raised by', call.createdByName], ['Assigned engineer', call.assignedTo], ['Waiting for acceptance from', call.pendingAssigneeName],
    ['Visit date', call.scheduledDate ? fmtDate(call.scheduledDate) : ''],
    ['Issue reported', call.description], ['Repair plan', details?.repairPlan],
    ['Service charges', details?.serviceCharges ? fmtMoney(details.serviceCharges) : ''],
    ['Other charges', details?.otherCharges ? fmtMoney(details.otherCharges) : ''],
    ['Parts / items', details?.approvalParts?.length ? details.approvalParts.map(p => `${[p.partName, p.itemName].filter(Boolean).join(' · ') || 'Part'} (x${p.qty})${p.amount ? ` — ${fmtMoney(p.amount)}` : ''}`).join('\n') : ''],
    ['Estimated total', details?.estimatedTotal ? fmtMoney(details.estimatedTotal) : ''],
    ['Approval feedback', details?.approvalNote],
    ['Spare parts indent', details?.partsIndent?.items], ['Store receipt reference', details?.partsIndent?.receiptReference],
    ['Repair report', details?.repairReport || call.notes], ['Repair engineer', details?.repairEngineer],
    ['Invoice number', details?.invoice?.number ? String(details.invoice.number) : details?.invoiceRef || ''], ['Dispatch instructions', details?.dispatchInstructions],
    ['Courier', details?.courier], ['Tracking number', details?.trackingNumber], ['Installation instructions', details?.installationInstructions],
    ['Installation report', details?.installationReport], ['Invoice deposit', details?.invoiceDeposit],
    ['Closed on', details?.closedAt ? fmtDate(details.closedAt) : ''],
  ];

  return (
    <ModuleDialog title="Workshop Call" busy={busy} onClose={onClose}>
      <div className="space-y-4">
        <header className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-block rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">{labels[stage]}</span>
            {(details?.invoiceUrl || details?.invoice?.url) && (
              <a
                href={details.invoiceUrl || details.invoice?.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                <FileText className="h-3.5 w-3.5" /> View Invoice <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <h3 className="mt-2 break-words text-base font-bold text-slate-900">{call.customerName}</h3>
          <p className="break-words text-sm text-slate-700">{[call.equipmentName, call.serialNumber, call.phone].filter(Boolean).join(' · ')}</p>
        </header>
        {available.length > 0 && (
          <form onSubmit={save} className="space-y-3 rounded-2xl border border-slate-300 bg-white p-4">
            {stage === 'billing' && onBilling && (
              <button type="button" onClick={onBilling} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-3 text-sm font-semibold">
                Open Billing <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
            {available.length > 1 && (
              <div className="grid gap-2 sm:grid-cols-2" aria-label="Available actions">
                {available.map(value => (
                  <button key={value} type="button" disabled={busy} aria-pressed={pendingEngineer ? undefined : selected === value} onClick={() => {
                    if (pendingEngineer) { void submit(value); return; }
                    setAction(value); setFields({}); setEngineerName(''); setError('');
                  }} className={pendingEngineer && value === 'accept_assignment'
                    ? 'min-h-11 rounded-xl bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50'
                    : 'min-h-11 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold aria-pressed:border-amber-500 aria-pressed:bg-amber-50 disabled:opacity-50'}>
                    {actions[value].label}
                  </button>
                ))}
              </div>
            )}
            {stage === 'approval_requested' && admin && (
              <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs">
                <p className="font-bold text-amber-950">Requested Repair &amp; Estimate Details</p>
                {details?.repairPlan && (
                  <div className="rounded-lg bg-white p-2.5 ring-1 ring-amber-200/70">
                    <span className="block text-[11px] font-semibold text-slate-500">Diagnosis &amp; repair plan</span>
                    <p className="mt-0.5 whitespace-pre-wrap break-words font-medium text-slate-900">{details.repairPlan}</p>
                  </div>
                )}
                {!!details?.approvalParts?.length && (
                  <div className="rounded-lg bg-white p-2.5 ring-1 ring-amber-200/70">
                    <span className="mb-1.5 block text-[11px] font-semibold text-slate-500">Parts</span>
                    <div className="space-y-1">
                      {details.approvalParts.map((p, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-2 rounded bg-slate-50 px-2 py-1 text-slate-800">
                          <span className="font-medium">{[p.partName, p.itemName].filter(Boolean).join(' · ') || 'Part'} × {p.qty}</span>
                          <span className="font-bold tabular-nums text-slate-950">{fmtMoney(p.amount || 0)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 rounded-lg bg-white p-2.5 ring-1 ring-amber-200/70 sm:grid-cols-3">
                  <div>
                    <span className="block text-[11px] text-slate-500">Service charges</span>
                    <span className="font-bold tabular-nums text-slate-900">{fmtMoney(details?.serviceCharges || 0)}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500">Other charges</span>
                    <span className="font-bold tabular-nums text-slate-900">{fmtMoney(details?.otherCharges || 0)}</span>
                  </div>
                  <div className="col-span-2 sm:col-span-1 sm:text-right">
                    <span className="block text-[11px] text-slate-500">Estimated Total</span>
                    <span className="text-sm font-bold tabular-nums text-slate-950">
                      {fmtMoney(details?.estimatedTotal ?? ((details?.serviceCharges || 0) + (details?.otherCharges || 0) + (details?.approvalParts || []).reduce((s, p) => s + (p.amount || 0), 0)))}
                    </span>
                  </div>
                </div>
              </div>
            )}
            {needsEngineer && <CallLookup<CallAssignee> label="Engineer" value={engineerName} onChange={value => { setEngineerName(value); set('engineerId', ''); }} onSelect={person => { setEngineerName(person.name); set('engineerId', person._id); }} load={erpApi.workshopAssignees} disabled={busy} placeholder="Search active engineers" emptyText="No matching engineers." optionLabel={person => person.name} renderOption={person => <span>{[person.name, person.department].filter(Boolean).join(' · ')}</span>} />}
            {selected === 'link_invoice' && input('invoiceNo', 'Invoice number from Billing', 'number')}
            {selected === 'assign_installation' && input('visitDate', 'Installation date', 'date')}
            {selected === 'confirm_courier' && <>{input('courier', 'Courier name')}{input('trackingNumber', 'Tracking number')}</>}
            {selected === 'close_installation' && (
              <div className="space-y-3">
                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-slate-800">Installation Photo *</span>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-bold text-slate-800 hover:bg-slate-100">
                      {uploadingPhoto ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                      {installPhotoUrl ? 'Change Photo' : 'Upload Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={busy || uploadingPhoto}
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.currentTarget.value = '';
                          if (!file) return;
                          setUploadingPhoto(true); setError('');
                          try {
                            const up = await uploadToCloudinary(file, { folder: 'workshop-installation' });
                            if (up.url) setInstallPhotoUrl(up.url);
                          } catch (err) {
                            setError(err instanceof Error ? err.message : 'Photo upload failed.');
                          } finally {
                            setUploadingPhoto(false);
                          }
                        }}
                      />
                    </label>
                    {installPhotoUrl && (
                      <a href={installPhotoUrl} target="_blank" rel="noopener noreferrer">
                        <img src={installPhotoUrl} alt="Installation proof" className="h-14 w-20 rounded-lg border border-slate-200 object-cover" />
                      </a>
                    )}
                  </div>
                </div>
                <label className="block min-w-0 text-xs font-semibold text-slate-800">
                  Invoice deposit reference or acknowledgement (optional)
                  <input type="text" value={fields.invoiceDeposit || ''} onChange={e => set('invoiceDeposit', e.target.value)} className={moduleField} />
                </label>
              </div>
            )}
            {selected === 'request_approval' && (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">Parts</span>
                    <button type="button" onClick={() => setParts(old => [...old, { partName: '', itemName: '', qty: 1, amount: 0 }])} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 hover:bg-slate-100">
                      <Plus className="h-3 w-3" /> Add part
                    </button>
                  </div>
                  <div className="hidden grid-cols-[1fr_72px_100px_34px] gap-2 px-2 text-[11px] font-semibold text-slate-500 sm:grid">
                    <span>Parts name</span>
                    <span className="text-center">Qty</span>
                    <span>Amount (₹)</span>
                    <span />
                  </div>
                  {parts.map((part, idx) => (
                    <div key={idx} className="grid grid-cols-[1fr_68px_90px_auto] items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 sm:grid-cols-[1fr_72px_100px_34px]">
                      <input type="text" placeholder="Parts name" value={part.partName} onChange={e => setParts(old => old.map((p, i) => i === idx ? { ...p, partName: e.target.value } : p))} className="min-h-9 min-w-0 rounded-lg border border-slate-300 px-2.5 text-xs text-slate-900 outline-none focus:border-amber-600" />
                      <input type="number" min={1} placeholder="Qty" value={part.qty} onChange={e => setParts(old => old.map((p, i) => i === idx ? { ...p, qty: Math.max(1, Number(e.target.value) || 1) } : p))} className="min-h-9 min-w-0 rounded-lg border border-slate-300 px-2 text-center text-xs text-slate-900 outline-none focus:border-amber-600" />
                      <input type="number" min={0} step="0.01" placeholder="Amount ₹" value={part.amount || ''} onChange={e => setParts(old => old.map((p, i) => i === idx ? { ...p, amount: Math.max(0, Number(e.target.value) || 0) } : p))} className="min-h-9 min-w-0 rounded-lg border border-slate-300 px-2.5 text-xs text-slate-900 outline-none focus:border-amber-600" />
                      {parts.length > 1 ? (
                        <button type="button" aria-label="Remove part" onClick={() => setParts(old => old.filter((_, i) => i !== idx))} className="inline-flex min-h-9 w-[34px] items-center justify-center rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : <span className="w-[34px]" />}
                    </div>
                  ))}
                </div>
                <div className="grid gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
                  <label className="block min-w-0 text-xs font-semibold text-slate-800">Service charges (₹)
                    <input type="number" min={0} step="0.01" placeholder="0" value={fields.serviceCharges || ''} onChange={e => set('serviceCharges', e.target.value)} className={moduleField} />
                  </label>
                  <label className="block min-w-0 text-xs font-semibold text-slate-800">Other charges (₹)
                    <input type="number" min={0} step="0.01" placeholder="0" value={fields.otherCharges || ''} onChange={e => set('otherCharges', e.target.value)} className={moduleField} />
                  </label>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-900 ring-1 ring-slate-200">
                  <span>Estimated Total</span>
                  <span className="text-sm tabular-nums">{fmtMoney((Number(fields.serviceCharges) || 0) + (Number(fields.otherCharges) || 0) + parts.reduce((s, p) => s + (Number(p.amount) || 0), 0))}</span>
                </div>
              </div>
            )}
            {selected === 'request_parts' && (
              <div className="space-y-3 rounded-2xl border border-amber-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Request Material from Store</h4>
                    <p className="text-[11px] text-slate-500">Store will receive this request. Store will record Stock OUT and generate challan to release spares.</p>
                  </div>
                  <button type="button" onClick={() => setIndentItems([...indentItems, { rowId: crypto.randomUUID(), name: '', qty: 1, note: '' }])} className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white">
                    <Plus className="h-3 w-3" /> Add Item
                  </button>
                </div>
                {indentItems.map((m, idx) => (
                  <div key={m.rowId} className="grid grid-cols-6 items-end gap-2 sm:grid-cols-12">
                    <div className="col-span-6 min-w-0">
                      <CallLookup label="Spare part / material" value={m.name} disabled={busy} maxLength={200} allowManualEntry
                        load={erpApi.callMaterials}
                        onChange={name => setIndentItems(items => items.map(item => item.rowId === m.rowId ? { ...item, name } : item))}
                        onSelect={part => setIndentItems(items => items.map(item => item.rowId === m.rowId ? { ...item, name: part.name } : item))}
                        placeholder="Search or type a material name"
                        emptyText="No matching Store material. You can keep the name you typed."
                        optionLabel={part => [part.name, part.sku].filter(Boolean).join(', ')}
                        renderOption={part => <>
                          <span className="block break-words text-sm font-semibold text-slate-900">{part.name}</span>
                          <span className="block text-xs text-slate-600">{[part.sku, part.unit].filter(Boolean).join(' · ')}</span>
                        </>} />
                    </div>
                    <input type="number" aria-label="Material quantity" inputMode="numeric" min={1} value={m.qty} onChange={e => { const n = [...indentItems]; n[idx].qty = Math.max(1, Number(e.target.value) || 1); setIndentItems(n); }} placeholder="Qty" className="col-span-2 min-h-11 min-w-0 rounded-lg border border-slate-200 px-2 text-center text-xs" />
                    <input value={m.note} onChange={e => { const n = [...indentItems]; n[idx].note = e.target.value; setIndentItems(n); }} placeholder="Spec / note" className="col-span-4 min-h-11 min-w-0 rounded-lg border border-slate-200 px-2 text-xs sm:col-span-3" />
                    <button type="button" aria-label="Remove material item" onClick={() => setIndentItems(indentItems.length > 1 ? indentItems.filter((_, i) => i !== idx) : [{ rowId: crypto.randomUUID(), name: '', qty: 1, note: '' }])} className="col-span-6 flex min-h-11 items-center justify-center rounded-lg bg-rose-50 text-rose-600 sm:col-span-1"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
                <input value={indentNote} onChange={e => setIndentNote(e.target.value)} placeholder="Urgency / store remark..." className={moduleField} />
                {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
                <div className="flex justify-end">
                  <button type="submit" disabled={busy} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-amber-600 px-4 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />}
                    Send Material Request to Store
                  </button>
                </div>
              </div>
            )}
            {selected !== 'request_parts' && config?.note && <label className="block text-xs font-semibold text-slate-800">{config.note}
              <textarea required={!config.optional} rows={3} maxLength={5000} value={fields.notes || ''} onChange={event => set('notes', event.target.value)} className={moduleField} />
            </label>}
            {selected !== 'request_parts' && error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
            {selected !== 'request_parts' && config && <button type="submit" disabled={busy} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50 sm:w-auto">
              {busy && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}{config.label}
            </button>}
          </form>
        )}
        <dl className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
          {entries.filter(([, value]) => value).map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs font-semibold text-slate-600">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-900">{value}</dd></div>)}
          {details?.installationPhotoUrl && (
            <div className="min-w-0 sm:col-span-2">
              <dt className="text-xs font-semibold text-slate-600">Installation photo</dt>
              <dd className="mt-1">
                <a href={details.installationPhotoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 underline">
                  <img src={details.installationPhotoUrl} alt="Installation proof" className="h-14 w-20 rounded-lg border border-slate-200 object-cover" />
                  View Photo <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </dd>
            </div>
          )}
        </dl>
        {call.equipmentDetails && <CallEquipmentDetails equipment={call.equipmentDetails} />}
        {!!call.workshopHistory?.length && <details className="rounded-xl border border-slate-200 bg-white p-3">
          <summary className="cursor-pointer text-sm font-bold">Workshop history</summary>
          <ol className="mt-3 space-y-2">{[...call.workshopHistory].reverse().map((item, index) => <li key={item.at + index} className="text-xs text-slate-700">{labels[item.stage]} · {item.by} · {new Date(item.at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</li>)}</ol>
        </details>}
      </div>
    </ModuleDialog>
  );
}
