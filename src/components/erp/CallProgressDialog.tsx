import React, { useId, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { erpApi, fmtDate, type CallRecord } from './erpApi';
import { ModuleDialog, moduleField } from './ModuleDialog';
import { CustomSelect } from './CustomSelect';
import { CallEquipmentDetails } from './CallEquipmentDetails';

export function CallProgressDialog({ call, onClose, onSaved }: { call: CallRecord; onClose: () => void; onSaved: () => void }) {
  const id = useId(), [status, setStatus] = useState(call.status), [notes, setNotes] = useState(call.notes), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const canUpdate = !!call.canUpdate;
  const save = async (event: React.FormEvent) => {
    event.preventDefault(); if (!canUpdate || busy || !call._id) return;
    setBusy(true); setError('');
    try { await erpApi.updateCallProgress(call._id, { status, notes }); onSaved(); }
    catch (error) { setError(error instanceof Error ? error.message : 'Could not update request.'); }
    finally { setBusy(false); }
  };
  return <ModuleDialog title={canUpdate ? 'Update assigned request' : 'Service request details'} busy={busy} onClose={onClose} footer={<>
    {error && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    <div className="flex justify-end gap-2"><button type="button" disabled={busy} onClick={onClose} className="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold">{canUpdate ? 'Cancel' : 'Close'}</button>{canUpdate && <button type="submit" form={id} disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{busy ? 'Saving...' : 'Save progress'}</button>}</div>
  </>}>
    <form id={id} onSubmit={save} className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="break-words font-bold text-slate-900">{call.customerName}</h3><p className="mt-1 text-sm font-semibold text-slate-800">{call.equipmentName}</p>{call.serialNumber && <p className="mt-1 break-all text-xs text-slate-700">S/N: {call.serialNumber}</p>}<p className="mt-2 text-xs text-slate-700">{[call.contactPerson, call.phone].filter(Boolean).join(' · ')}</p><dl className="mt-4 grid grid-cols-2 gap-3 text-xs">{[['Raised by', call.createdByName || 'User'], ['Raised on', fmtDate(call.createdAt)], ['Assigned to', call.assignedTo || 'Awaiting admin assignment'], ['Scheduled', call.scheduledDate ? fmtDate(call.scheduledDate) : 'Not scheduled']].map(([label, value]) => <div key={label} className="min-w-0"><dt className="font-medium text-slate-600">{label}</dt><dd className="mt-1 break-words font-semibold text-slate-900">{value}</dd></div>)}</dl></section>
      {call.equipmentDetails && <CallEquipmentDetails equipment={call.equipmentDetails} />}
      <div className="rounded-xl border border-slate-200 bg-white p-3"><p className="text-xs font-bold text-slate-700">Issue description</p><p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-900">{call.description}</p></div>
      {canUpdate ? <fieldset disabled={busy} className="space-y-4"><div><p className="mb-1 text-xs font-semibold text-slate-800">Status</p><CustomSelect constrainMenu ariaLabel="Request progress status" value={status} onChange={setStatus} options={['Open', 'Pending', 'Escalated', 'Resolved'].map(value => ({ value, label: value }))} /></div><label className="block text-xs font-semibold text-slate-800">Updates / completion notes<textarea value={notes} onChange={event => setNotes(event.target.value)} maxLength={5000} rows={4} className={moduleField} placeholder="Work completed, findings or next steps" /></label></fieldset> : <div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><p className="text-sm font-bold text-slate-900">{call.status}</p><p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">{call.notes || 'No progress notes yet.'}</p></div>}
    </form>
  </ModuleDialog>;
}
