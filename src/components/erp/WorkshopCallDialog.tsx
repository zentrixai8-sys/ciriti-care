import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import { erpApi, fmtDate, type CallRecord, type ErpUser, type WorkshopStage } from './erpApi';
import { CallLookup } from './CallLookup';
import { CallEquipmentDetails } from './CallEquipmentDetails';
import { ModuleDialog, moduleField } from './ModuleDialog';
import type { CallAssignee } from './callTypes';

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
  close_installation: { label: 'Record installation and close', note: 'Installation report' },
} satisfies Record<string, { label: string; note?: string; optional?: boolean }>;
type Action = keyof typeof actions;

export function WorkshopCallDialog({ call, user, onClose, onUpdated, onBilling }: {
  call: CallRecord; user: ErpUser; onClose: () => void; onUpdated: (call: CallRecord) => void; onBilling?: () => void;
}) {
  const [action, setAction] = useState<Action | ''>('');
  const [fields, setFields] = useState<Record<string, string>>({});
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
    : stage === 'invoiced' && admin ? ['plan_courier', 'assign_installation']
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
      const { row } = await erpApi.workshopAction(call._id, { ...fields, action: nextAction });
      setAction(''); setFields({}); setEngineerName('');
      onUpdated(row);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not update this workshop call.'); }
    finally { setBusy(false); }
  };
  const entries = [
    ['Received on', details?.receivedAt || call.createdAt ? fmtDate(details?.receivedAt || call.createdAt) : ''],
    ['Receipt reference', details?.receiptReference], ['Condition at receipt', details?.receivedCondition],
    ['Raised by', call.createdByName], ['Assigned engineer', call.assignedTo], ['Waiting for acceptance from', call.pendingAssigneeName],
    ['Visit date', call.scheduledDate ? fmtDate(call.scheduledDate) : ''],
    ['Issue reported', call.description], ['Repair plan', details?.repairPlan], ['Approval feedback', details?.approvalNote],
    ['Spare parts indent', details?.partsIndent?.items], ['Store receipt reference', details?.partsIndent?.receiptReference],
    ['Repair report', details?.repairReport || call.notes], ['Repair engineer', details?.repairEngineer],
    ['Invoice number', details?.invoice?.number], ['Dispatch instructions', details?.dispatchInstructions],
    ['Courier', details?.courier], ['Tracking number', details?.trackingNumber], ['Installation instructions', details?.installationInstructions],
    ['Installation report', details?.installationReport], ['Invoice deposit', details?.invoiceDeposit],
    ['Closed on', details?.closedAt ? fmtDate(details.closedAt) : ''],
  ];

  return (
    <ModuleDialog title="Workshop Call" busy={busy} onClose={onClose}>
      <div className="space-y-4">
        <header className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className="inline-block rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">{labels[stage]}</span>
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
            {needsEngineer && <CallLookup<CallAssignee> label="Engineer" value={engineerName} onChange={value => { setEngineerName(value); set('engineerId', ''); }} onSelect={person => { setEngineerName(person.name); set('engineerId', person._id); }} load={erpApi.workshopAssignees} disabled={busy} placeholder="Search active engineers" emptyText="No matching engineers." optionLabel={person => person.name} renderOption={person => <span>{[person.name, person.department].filter(Boolean).join(' · ')}</span>} />}
            {selected === 'link_invoice' && input('invoiceNo', 'Invoice number from Billing', 'number')}
            {selected === 'assign_installation' && input('visitDate', 'Installation date', 'date')}
            {selected === 'confirm_courier' && <>{input('courier', 'Courier name')}{input('trackingNumber', 'Tracking number')}</>}
            {selected === 'close_installation' && input('invoiceDeposit', 'Invoice deposit reference or acknowledgement')}
            {config?.note && <label className="block text-xs font-semibold text-slate-800">{config.note}
              <textarea required={!config.optional} rows={3} maxLength={5000} value={fields.notes || ''} onChange={event => set('notes', event.target.value)} className={moduleField} />
            </label>}
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
            {config && <button type="submit" disabled={busy} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50 sm:w-auto">
              {busy && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}{config.label}
            </button>}
          </form>
        )}
        <dl className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
          {entries.filter(([, value]) => value).map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs font-semibold text-slate-600">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-900">{value}</dd></div>)}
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
