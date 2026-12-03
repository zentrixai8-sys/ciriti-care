import React, { useMemo, useState } from 'react';
import {
  CalendarClock, CheckCircle2, MapPin, RotateCcw, Upload, Wallet,
} from 'lucide-react';
import { fmtMoney, type CollectionPaymentMode, type ContractCollectionCall } from './erpApi';
import { uploadToCloudinary } from '../../utils/cloudinary';
import { COLLECTION_PAY_MODES, COLLECTION_PRIORITIES } from './collectionStages';
import { Field, INPUT_CLS, ReadOnlyField, StageHeaderBar } from './OrthoStageForms';

/* ═══════════════════════════ SHARED BITS ═══════════════════════════ */

const StageActions: React.FC<{
  busy?: boolean; submitLabel: string; icon?: React.ReactNode; onCancel?: () => void;
}> = ({ busy, submitLabel, icon, onCancel }) => (
  <div className="sticky bottom-0 -mx-5 flex justify-end gap-2 border-t border-slate-100 bg-white/95 px-5 py-3 backdrop-blur">
    {onCancel && (
      <button type="button" onClick={onCancel} className="min-h-11 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-600 hover:bg-slate-50">
        Cancel
      </button>
    )}
    <button type="submit" disabled={busy}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-teal-600 px-5 text-xs font-extrabold text-white shadow transition hover:bg-teal-700 disabled:opacity-60">
      {icon}{busy ? 'Saving…' : submitLabel}
    </button>
  </div>
);

const ErrorNote: React.FC<{ message: string }> = ({ message }) =>
  message ? <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{message}</p> : null;

const useUpload = (folder: string) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const upload = async (file: File | undefined, onDone: (url: string) => void) => {
    if (!file) return;
    setBusy(true); setError('');
    try {
      const up = await uploadToCloudinary(file, { folder });
      if (up.url) onDone(up.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  };
  return { upload, uploading: busy, uploadError: error };
};

/* ═══════════════════ STAGE 1 — PLAN VISIT BY OWN ═══════════════════ */

export interface CollectionStage1Payload {
  customerName: string; contactPerson: string; phone: string;
  contractRef: string; invoiceRef: string;
  outstandingAmount: number; dueDate: string;
  plannedVisitDate: string; plannedVisitTime: string;
  location: string; assignedTo: string;
  priority: 'Normal' | 'Urgent' | 'Critical';
  planNotes: string;
}

export const CollectionStage1PlanForm: React.FC<{
  userName: string;
  busy?: boolean;
  error?: string;
  onCancel: () => void;
  onSubmit: (values: CollectionStage1Payload) => void | Promise<void>;
}> = ({ userName, busy, error = '', onCancel, onSubmit }) => {
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState<CollectionStage1Payload>({
    customerName: '', contactPerson: '', phone: '',
    contractRef: '', invoiceRef: '',
    outstandingAmount: 0, dueDate: '',
    plannedVisitDate: today, plannedVisitTime: '11:00',
    location: '', assignedTo: userName,
    priority: 'Normal', planNotes: '',
  });
  const [localError, setLocalError] = useState('');
  const set = <K extends keyof CollectionStage1Payload>(k: K, v: CollectionStage1Payload[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim()) { setLocalError('Enter the customer / client name.'); return; }
    if (!form.plannedVisitDate) { setLocalError('Pick the planned visit date.'); return; }
    setLocalError('');
    void onSubmit(form);
  };

  return (
    <form onSubmit={submit} className="space-y-4 p-5 text-xs">
      <StageHeaderBar stage={1} title="Plan Visit by Own" caption="Contract Follow-Up & Collection Planning" tone="from-slate-800 to-slate-700" />
      <ErrorNote message={error || localError} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Collection Call ID">
          <input value="Auto-generated on save (CC-YYYY-####)" disabled className={INPUT_CLS} />
        </Field>
        <Field label="Customer / Client" required className="lg:col-span-2">
          <input required value={form.customerName} onChange={(e) => set('customerName', e.target.value)}
            placeholder="Customer or client name" className={INPUT_CLS} />
        </Field>

        <Field label="Contact Person">
          <input value={form.contactPerson} onChange={(e) => set('contactPerson', e.target.value)}
            placeholder="Who to meet" className={INPUT_CLS} />
        </Field>
        <Field label="Phone">
          <input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="Mobile number" className={INPUT_CLS} />
        </Field>
        <Field label="Assigned Executive" required>
          <input required value={form.assignedTo} onChange={(e) => set('assignedTo', e.target.value)}
            placeholder="Who will visit" className={INPUT_CLS} />
        </Field>

        <Field label="Contract Ref. No.">
          <input value={form.contractRef} onChange={(e) => set('contractRef', e.target.value)}
            placeholder="AMC / contract reference" className={INPUT_CLS} />
        </Field>
        <Field label="Invoice / Bill Ref.">
          <input value={form.invoiceRef} onChange={(e) => set('invoiceRef', e.target.value)}
            placeholder="Invoice number" className={INPUT_CLS} />
        </Field>
        <Field label="Outstanding Amount (₹)" required>
          <input type="number" min={0} step="0.01" required value={form.outstandingAmount}
            onChange={(e) => set('outstandingAmount', Math.max(0, Number(e.target.value) || 0))} className={INPUT_CLS} />
        </Field>

        <Field label="Payment Due Date">
          <input type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} className={INPUT_CLS} />
        </Field>
        <Field label="Planned Visit Date" required>
          <input type="date" required value={form.plannedVisitDate}
            onChange={(e) => set('plannedVisitDate', e.target.value)} className={INPUT_CLS} />
        </Field>
        <Field label="Planned Visit Time">
          <input type="time" value={form.plannedVisitTime}
            onChange={(e) => set('plannedVisitTime', e.target.value)} className={INPUT_CLS} />
        </Field>

        <Field label="Priority">
          <select value={form.priority} onChange={(e) => set('priority', e.target.value as CollectionStage1Payload['priority'])} className={INPUT_CLS}>
            {COLLECTION_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </Field>
        <Field label="Visit Location / Site Address" className="sm:col-span-2">
          <input value={form.location} onChange={(e) => set('location', e.target.value)}
            placeholder="Office / site address" className={INPUT_CLS} />
        </Field>

        <Field label="Plan Notes" className="sm:col-span-2 lg:col-span-3">
          <textarea rows={2} value={form.planNotes} onChange={(e) => set('planNotes', e.target.value)}
            placeholder="What to discuss, documents to carry, prior commitments…"
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-teal-500" />
        </Field>
      </div>

      <StageActions busy={busy} onCancel={onCancel} icon={<CalendarClock className="h-4 w-4" />} submitLabel="Save Visit Plan" />
    </form>
  );
};

/* ═══════════════ STAGE 2 — VISIT CUSTOMER / SITE ═══════════════ */

export interface CollectionStage2Payload {
  visitDate: string; visitTime: string; visitedBy: string;
  metPerson: string; metDesignation: string; siteConfirmed: boolean;
  discussionSummary: string;
  amountCollected: number; paymentMode: CollectionPaymentMode;
  paymentRef: string; receiptNo: string;
  proofPhotoUrl: string; visitRemarks: string;
}

export const CollectionStage2VisitForm: React.FC<{
  call: ContractCollectionCall;
  userName: string;
  busy?: boolean;
  error?: string;
  onSubmit: (values: CollectionStage2Payload) => void | Promise<void>;
}> = ({ call, userName, busy, error = '', onSubmit }) => {
  const now = new Date();
  const [form, setForm] = useState<CollectionStage2Payload>({
    visitDate: call.plannedVisitDate || now.toISOString().slice(0, 10),
    visitTime: call.plannedVisitTime || now.toTimeString().slice(0, 5),
    visitedBy: call.assignedTo || userName,
    metPerson: call.contactPerson || '',
    metDesignation: '', siteConfirmed: true,
    discussionSummary: '',
    amountCollected: 0, paymentMode: 'None',
    paymentRef: '', receiptNo: '',
    proofPhotoUrl: '', visitRemarks: '',
  });
  const [localError, setLocalError] = useState('');
  const { upload, uploading, uploadError } = useUpload('collection-visit');
  const set = <K extends keyof CollectionStage2Payload>(k: K, v: CollectionStage2Payload[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const balance = Math.max(0, (call.outstandingAmount || 0) - form.amountCollected);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.visitDate) { setLocalError('Enter the actual visit date.'); return; }
    if (!form.metPerson.trim()) { setLocalError('Enter who you met at the customer / site.'); return; }
    if (form.amountCollected > 0 && form.paymentMode === 'None') {
      setLocalError('Select the payment mode for the amount collected.'); return;
    }
    if (form.amountCollected > 0 && !form.paymentRef.trim() && form.paymentMode !== 'Cash') {
      setLocalError('Enter the cheque / UTR / transaction reference for this payment.'); return;
    }
    setLocalError('');
    void onSubmit(form);
  };

  return (
    <form onSubmit={submit} className="space-y-4 p-5 text-xs">
      <StageHeaderBar stage={2} title="Visit Customer / Site" caption="On-Site Follow-Up & Collection" tone="from-sky-800 to-sky-600" />
      <ErrorNote message={error || localError || uploadError} />

      {/* Plan recap */}
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5 sm:grid-cols-4">
        <ReadOnlyField label="Customer" value={call.customerName} />
        <ReadOnlyField label="Planned For" value={[call.plannedVisitDate, call.plannedVisitTime].filter(Boolean).join(' ')} />
        <ReadOnlyField label="Outstanding" value={fmtMoney(call.outstandingAmount || 0)} />
        <ReadOnlyField label="Cycle" value={`Visit cycle ${call.cycle || 1}`} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Actual Visit Date" required>
          <input type="date" required value={form.visitDate} onChange={(e) => set('visitDate', e.target.value)} className={INPUT_CLS} />
        </Field>
        <Field label="Visit Time">
          <input type="time" value={form.visitTime} onChange={(e) => set('visitTime', e.target.value)} className={INPUT_CLS} />
        </Field>
        <Field label="Visited By" required>
          <input required value={form.visitedBy} onChange={(e) => set('visitedBy', e.target.value)} className={INPUT_CLS} />
        </Field>

        <Field label="Met Person" required>
          <input required value={form.metPerson} onChange={(e) => set('metPerson', e.target.value)}
            placeholder="Name of person met" className={INPUT_CLS} />
        </Field>
        <Field label="Designation">
          <input value={form.metDesignation} onChange={(e) => set('metDesignation', e.target.value)}
            placeholder="e.g. Accounts Head" className={INPUT_CLS} />
        </Field>
        <Field label="Site / Location Confirmed">
          <div className="flex items-center gap-2">
            {[{ k: true, l: 'Yes' }, { k: false, l: 'No' }].map((o) => (
              <label key={o.l} className={`inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                form.siteConfirmed === o.k ? 'border-teal-500 bg-teal-50 text-teal-800' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}>
                <input type="radio" name="siteConfirmed" className="accent-teal-600"
                  checked={form.siteConfirmed === o.k} onChange={() => set('siteConfirmed', o.k)} />
                <MapPin className="h-3 w-3" /> {o.l}
              </label>
            ))}
          </div>
        </Field>

        <Field label="Discussion Summary" className="sm:col-span-2 lg:col-span-3">
          <textarea rows={2} value={form.discussionSummary} onChange={(e) => set('discussionSummary', e.target.value)}
            placeholder="What the customer said about the outstanding payment…"
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-teal-500" />
        </Field>
      </div>

      {/* Collection block */}
      <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5">
        <p className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-800">Payment Collected on This Visit</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Amount Collected (₹)">
            <input type="number" min={0} step="0.01" value={form.amountCollected}
              onChange={(e) => set('amountCollected', Math.max(0, Number(e.target.value) || 0))} className={INPUT_CLS} />
          </Field>
          <Field label="Payment Mode" required={form.amountCollected > 0}>
            <select value={form.paymentMode} onChange={(e) => set('paymentMode', e.target.value as CollectionPaymentMode)} className={INPUT_CLS}>
              {COLLECTION_PAY_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Field>
          <Field label="Cheque / UTR / Txn Ref." required={form.amountCollected > 0 && form.paymentMode !== 'Cash'}>
            <input value={form.paymentRef} onChange={(e) => set('paymentRef', e.target.value)}
              disabled={form.paymentMode === 'None'} placeholder="Reference number" className={INPUT_CLS} />
          </Field>
          <Field label="Receipt No.">
            <input value={form.receiptNo} onChange={(e) => set('receiptNo', e.target.value)}
              disabled={form.paymentMode === 'None'} placeholder="Receipt issued" className={INPUT_CLS} />
          </Field>
        </div>
        <p className="text-[11px] font-bold text-emerald-900">
          Balance after this visit: <span className="tabular-nums">{fmtMoney(balance)}</span>
          {balance === 0 && form.amountCollected > 0 && <span className="ml-2 text-emerald-700">· fully recovered</span>}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field label="Receipt / Proof Photo">
          <label className={`inline-flex min-h-10 w-full cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
            form.proofPhotoUrl ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
            <Upload className="h-3.5 w-3.5" />
            {uploading ? 'Uploading…' : form.proofPhotoUrl ? 'Proof uploaded' : 'Upload photo'}
            <input type="file" accept="image/*" className="hidden"
              onChange={(e) => void upload(e.target.files?.[0], (url) => set('proofPhotoUrl', url))} />
          </label>
        </Field>
        <Field label="Visit Remarks" className="sm:col-span-2">
          <input value={form.visitRemarks} onChange={(e) => set('visitRemarks', e.target.value)}
            placeholder="Anything else worth recording" className={INPUT_CLS} />
        </Field>
      </div>

      <StageActions busy={busy} icon={<Wallet className="h-4 w-4" />} submitLabel="Save Visit Details" />
    </form>
  );
};

/* ═══════════ STAGE 3 — OUTCOME: CLOSE OR RESCHEDULE ═══════════ */

export interface CollectionStage3Payload {
  outcome: 'Close' | 'Reschedule';
  // Close
  finalCollected: number; closureDate: string; closedBy: string; closingRemarks: string;
  // Reschedule
  newVisitDate: string; newVisitTime: string; rescheduleReason: string;
  commitmentDate: string; decidedBy: string;
}

export const CollectionStage3OutcomeForm: React.FC<{
  call: ContractCollectionCall;
  userName: string;
  busy?: boolean;
  error?: string;
  onSubmit: (values: CollectionStage3Payload) => void | Promise<void>;
}> = ({ call, userName, busy, error = '', onSubmit }) => {
  const today = new Date().toISOString().slice(0, 10);
  const collected = call.totalCollected || 0;
  const balance = useMemo(
    () => Math.max(0, (call.outstandingAmount || 0) - collected),
    [call.outstandingAmount, collected],
  );

  const [outcome, setOutcome] = useState<'' | 'Close' | 'Reschedule'>('');
  const [form, setForm] = useState<Omit<CollectionStage3Payload, 'outcome'>>({
    finalCollected: collected,
    closureDate: today,
    closedBy: userName,
    closingRemarks: '',
    newVisitDate: '', newVisitTime: '11:00',
    rescheduleReason: '', commitmentDate: '',
    decidedBy: userName,
  });
  const [localError, setLocalError] = useState('');
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!outcome) { setLocalError('Select the outcome — close the call or reschedule the visit.'); return; }
    if (outcome === 'Reschedule') {
      if (!form.newVisitDate) { setLocalError('Pick the new planned visit date.'); return; }
      if (form.newVisitDate < today) { setLocalError('The new visit date cannot be in the past.'); return; }
      if (!form.rescheduleReason.trim()) { setLocalError('Enter why this visit is being rescheduled.'); return; }
    } else if (!form.closedBy.trim()) {
      setLocalError('Enter who is closing this collection call.'); return;
    }
    setLocalError('');
    void onSubmit({ ...form, outcome });
  };

  return (
    <form onSubmit={submit} className="space-y-4 p-5 text-xs">
      <StageHeaderBar stage={3} title="Outcome: Close or Reschedule?" caption="Decide the Next Step for This Collection" tone="from-amber-700 to-amber-500" />
      <ErrorNote message={error || localError} />

      {/* Visit recap */}
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5 sm:grid-cols-4">
        <ReadOnlyField label="Outstanding" value={fmtMoney(call.outstandingAmount || 0)} />
        <ReadOnlyField label="Collected So Far" value={fmtMoney(collected)} />
        <ReadOnlyField label="Balance" value={fmtMoney(balance)} />
        <ReadOnlyField label="Visit Cycle" value={`${call.cycle || 1}`} />
      </div>

      {/* Outcome switch */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button type="button" onClick={() => setOutcome('Close')}
          className={`rounded-2xl border-2 p-3.5 text-left transition ${
            outcome === 'Close' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 bg-white hover:border-emerald-300'}`}>
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" /> CLOSE
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500">Collection complete — close this call.</p>
        </button>
        <button type="button" onClick={() => setOutcome('Reschedule')}
          className={`rounded-2xl border-2 p-3.5 text-left transition ${
            outcome === 'Reschedule' ? 'border-rose-500 bg-rose-50' : 'border-slate-200 bg-white hover:border-rose-300'}`}>
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-rose-700">
            <RotateCcw className="h-4 w-4" /> RESCHEDULE
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500">Set a new date — starts the next visit cycle.</p>
        </button>
      </div>

      {outcome === 'Close' && (
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Total Collected (₹)" required hint={`Outstanding was ${fmtMoney(call.outstandingAmount || 0)}`}>
            <input type="number" min={0} step="0.01" value={form.finalCollected}
              onChange={(e) => set('finalCollected', Math.max(0, Number(e.target.value) || 0))} className={INPUT_CLS} />
          </Field>
          <Field label="Closure Date" required>
            <input type="date" required value={form.closureDate} onChange={(e) => set('closureDate', e.target.value)} className={INPUT_CLS} />
          </Field>
          <Field label="Closed By" required>
            <input required value={form.closedBy} onChange={(e) => set('closedBy', e.target.value)} className={INPUT_CLS} />
          </Field>
          <Field label="Closing Remarks" className="sm:col-span-2 lg:col-span-3">
            <textarea rows={2} value={form.closingRemarks} onChange={(e) => set('closingRemarks', e.target.value)}
              placeholder="Final note on this collection…"
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-teal-500" />
          </Field>
          <p className="text-[11px] font-bold text-emerald-900 sm:col-span-2 lg:col-span-3">
            Balance left after closure: <span className="tabular-nums">
              {fmtMoney(Math.max(0, (call.outstandingAmount || 0) - form.finalCollected))}
            </span>
          </p>
        </div>
      )}

      {outcome === 'Reschedule' && (
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-rose-200 bg-rose-50/40 p-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="New Planned Visit Date" required>
            <input type="date" required min={today} value={form.newVisitDate}
              onChange={(e) => set('newVisitDate', e.target.value)} className={INPUT_CLS} />
          </Field>
          <Field label="New Visit Time">
            <input type="time" value={form.newVisitTime} onChange={(e) => set('newVisitTime', e.target.value)} className={INPUT_CLS} />
          </Field>
          <Field label="Customer Commitment Date" hint="Date the customer promised payment by">
            <input type="date" value={form.commitmentDate} onChange={(e) => set('commitmentDate', e.target.value)} className={INPUT_CLS} />
          </Field>
          <Field label="Decided By" required>
            <input required value={form.decidedBy} onChange={(e) => set('decidedBy', e.target.value)} className={INPUT_CLS} />
          </Field>
          <Field label="Reason for Reschedule" required className="sm:col-span-1 lg:col-span-2">
            <input required value={form.rescheduleReason} onChange={(e) => set('rescheduleReason', e.target.value)}
              placeholder="e.g. Accounts head unavailable, cheque promised next week" className={INPUT_CLS} />
          </Field>
          <p className="rounded-xl bg-white/70 px-3 py-2 text-[11px] font-semibold text-rose-800 sm:col-span-2 lg:col-span-3">
            Saving this starts <strong>cycle {(call.cycle || 1) + 1}</strong> — the call goes back to Stage 1 with the new date,
            and this cycle is kept in the visit history.
          </p>
        </div>
      )}

      <StageActions busy={busy}
        icon={outcome === 'Reschedule' ? <RotateCcw className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
        submitLabel={outcome === 'Reschedule' ? 'Reschedule & Start Next Cycle' : 'Close — Collection Complete'} />
    </form>
  );
};

/* ═══════════════════════ COMPLETED-STAGE SUMMARIES ═══════════════════════ */

export const CollectionStage1Summary: React.FC<{ call: ContractCollectionCall }> = ({ call }) => (
  <div className="space-y-3 p-5">
    <StageHeaderBar stage={1} title="Plan Visit by Own" caption="Contract Follow-Up & Collection Planning" tone="from-slate-800 to-slate-700" />
    <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
      <ReadOnlyField label="Collection Call ID" value={call.callNo} />
      <ReadOnlyField label="Customer / Client" value={call.customerName} />
      <ReadOnlyField label="Contact Person" value={[call.contactPerson, call.phone].filter(Boolean).join(' · ')} />
      <ReadOnlyField label="Assigned Executive" value={call.assignedTo} />
      <ReadOnlyField label="Contract Ref." value={call.contractRef} />
      <ReadOnlyField label="Invoice / Bill Ref." value={call.invoiceRef} />
      <ReadOnlyField label="Outstanding Amount" value={fmtMoney(call.outstandingAmount || 0)} />
      <ReadOnlyField label="Payment Due Date" value={call.dueDate} />
      <ReadOnlyField label="Planned Visit" value={[call.plannedVisitDate, call.plannedVisitTime].filter(Boolean).join(' ')} />
      <ReadOnlyField label="Priority" value={call.priority} />
      <ReadOnlyField label="Visit Cycle" value={`${call.cycle || 1}`} />
      <ReadOnlyField label="Planned By" value={call.plannedBy} />
      {call.location && <ReadOnlyField className="col-span-2 sm:col-span-4" label="Location / Site" value={call.location} />}
      {call.planNotes && <ReadOnlyField className="col-span-2 sm:col-span-4" label="Plan Notes" value={call.planNotes} />}
    </div>
  </div>
);

export const CollectionStage2Summary: React.FC<{ call: ContractCollectionCall }> = ({ call }) => {
  const v = call.visit || {};
  return (
    <div className="space-y-3 p-5">
      <StageHeaderBar stage={2} title="Visit Customer / Site" caption="On-Site Follow-Up & Collection" tone="from-sky-800 to-sky-600" />
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
        <ReadOnlyField label="Visit Date & Time" value={[v.visitDate, v.visitTime].filter(Boolean).join(' ')} />
        <ReadOnlyField label="Visited By" value={v.visitedBy} />
        <ReadOnlyField label="Met Person" value={[v.metPerson, v.metDesignation].filter(Boolean).join(' · ')} />
        <ReadOnlyField label="Site Confirmed" value={v.siteConfirmed ? 'Yes' : 'No'} />
        <ReadOnlyField label="Amount Collected" value={fmtMoney(v.amountCollected || 0)} />
        <ReadOnlyField label="Payment Mode" value={v.paymentMode} />
        <ReadOnlyField label="Cheque / UTR Ref." value={v.paymentRef} />
        <ReadOnlyField label="Receipt No." value={v.receiptNo} />
        <ReadOnlyField label="Proof" value={v.proofPhotoUrl
          ? <a href={v.proofPhotoUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-teal-700 underline">View receipt photo</a>
          : '—'} />
        <ReadOnlyField label="Balance After Visit"
          value={fmtMoney(Math.max(0, (call.outstandingAmount || 0) - (call.totalCollected || 0)))} />
        {v.discussionSummary && <ReadOnlyField className="col-span-2 sm:col-span-4" label="Discussion Summary" value={v.discussionSummary} />}
        {v.visitRemarks && <ReadOnlyField className="col-span-2 sm:col-span-4" label="Visit Remarks" value={v.visitRemarks} />}
      </div>
    </div>
  );
};

export const CollectionStage3Summary: React.FC<{ call: ContractCollectionCall }> = ({ call }) => {
  const o = call.outcome;
  if (!o) return null;
  return (
    <div className="space-y-3 p-5">
      <StageHeaderBar stage={3} title="Close (Collection Complete)" caption="Final Outcome & Closure" tone="from-emerald-800 to-emerald-600" />
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:grid-cols-4">
        <ReadOnlyField label="Outcome" value={o.outcome} />
        <ReadOnlyField label="Total Collected" value={fmtMoney(o.finalCollected || 0)} />
        <ReadOnlyField label="Balance Remaining" value={fmtMoney(o.balanceRemaining || 0)} />
        <ReadOnlyField label="Closure Date" value={o.closureDate} />
        <ReadOnlyField label="Closed By" value={o.closedBy} />
        <ReadOnlyField label="Total Visit Cycles" value={`${call.cycle || 1}`} />
        {o.closingRemarks && <ReadOnlyField className="col-span-2 sm:col-span-4" label="Closing Remarks" value={o.closingRemarks} />}
      </div>
    </div>
  );
};

/* ═══════════════════════ PAST CYCLES (reschedule history) ═══════════════════════ */

export const CollectionCycleHistory: React.FC<{ call: ContractCollectionCall }> = ({ call }) => {
  const cycles = (call.cycles || []).filter((c) => c.outcome === 'Reschedule');
  if (!cycles.length) return null;
  return (
    <div className="mx-5 mb-5 text-xs">
      <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
        <RotateCcw className="h-3.5 w-3.5" /> Previous Visit Cycles ({cycles.length} rescheduled)
      </p>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[640px] text-left text-[11px]">
          <thead className="bg-slate-100 text-[10px] font-bold uppercase text-slate-500">
            <tr>
              <th className="w-16 px-2.5 py-2">Cycle</th>
              <th className="px-2.5 py-2">Planned</th>
              <th className="px-2.5 py-2">Visited</th>
              <th className="px-2.5 py-2 text-right">Collected</th>
              <th className="px-2.5 py-2">Reschedule Reason</th>
              <th className="px-2.5 py-2">New Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cycles.map((c) => (
              <tr key={c.cycle}>
                <td className="px-2.5 py-2 font-black text-slate-400">#{c.cycle}</td>
                <td className="px-2.5 py-2 text-slate-600">{[c.plannedVisitDate, c.plannedVisitTime].filter(Boolean).join(' ') || '—'}</td>
                <td className="px-2.5 py-2 text-slate-600">{c.visit?.visitDate || '—'}</td>
                <td className="px-2.5 py-2 text-right font-bold tabular-nums">{fmtMoney(c.visit?.amountCollected || 0)}</td>
                <td className="px-2.5 py-2 text-slate-600">{c.rescheduleReason || '—'}</td>
                <td className="px-2.5 py-2 font-semibold text-rose-700">{c.newVisitDate || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ═══════════════════════════ STAGE STEPPER ═══════════════════════════ */

export const COLLECTION_STEPS = [
  { step: 1, short: 'Plan Visit', icon: CalendarClock },
  { step: 2, short: 'Visit Customer', icon: MapPin },
  { step: 3, short: 'Close / Reschedule', icon: CheckCircle2 },
] as const;

export const CollectionStepper: React.FC<{
  current: number; closed?: boolean; viewing: number; onView: (step: number) => void;
}> = ({ current, closed, viewing, onView }) => (
  <div className="grid grid-cols-3 gap-1.5">
    {COLLECTION_STEPS.map((s) => {
      const done = closed || s.step < current;
      const active = s.step === current && !closed;
      const selected = s.step === viewing;
      const reachable = s.step <= current || closed;
      const Icon = s.icon;
      return (
        <button key={s.step} type="button" disabled={!reachable} onClick={() => onView(s.step)}
          aria-current={selected ? 'step' : undefined}
          className={`rounded-xl border px-2 py-2 text-center text-[10px] font-bold transition ${
            selected ? 'border-teal-600 bg-teal-600 text-white shadow-sm'
              : active ? 'border-teal-300 bg-teal-50 text-teal-800'
              : done ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              : 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400'}`}>
          <span className="flex items-center justify-center gap-1">
            {done && !selected ? <CheckCircle2 className="h-3 w-3" /> : <Icon className="h-3 w-3" />}
            Stage {s.step}
          </span>
          <span className="mt-0.5 block truncate">{s.short}</span>
        </button>
      );
    })}
  </div>
);
