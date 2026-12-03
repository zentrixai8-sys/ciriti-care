import React, { useMemo, useState } from 'react';
import {
  CalendarClock, CheckCircle2, ClipboardList, FileSignature, PackageCheck,
  Plus, ReceiptIndianRupee, RotateCcw, Trash2, Truck, Upload,
} from 'lucide-react';
import { fmtMoney, type OrthoCaseItem, type OrthoImplantCase, type OrthoImplantItem } from './erpApi';
import { uploadToCloudinary } from '../../utils/cloudinary';

/* ═══════════════════════════ SHARED FORM PRIMITIVES ═══════════════════════════ */

export const INPUT_CLS =
  'h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100 disabled:text-slate-500';

const CELL_CLS =
  'h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-800 outline-none focus:border-teal-500 disabled:bg-slate-100 disabled:text-slate-500';

export const StageHeaderBar: React.FC<{ stage: number; title: string; caption: string; tone?: string }> = ({
  stage, title, caption, tone = 'from-slate-800 to-slate-700',
}) => (
  <div className={`rounded-xl bg-gradient-to-r ${tone} px-4 py-2.5 text-white`}>
    <p className="text-[11px] font-black uppercase tracking-wide sm:text-xs">
      Stage {stage}: {title}
      <span className="ml-2 font-semibold normal-case text-white/70">| {caption}</span>
    </p>
  </div>
);

export const Field: React.FC<{
  label: string; required?: boolean; hint?: string; className?: string; children: React.ReactNode;
}> = ({ label, required, hint, className = '', children }) => (
  <div className={className}>
    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500">
      {label}{required && <span className="ml-0.5 text-rose-500">*</span>}
    </label>
    {children}
    {hint && <p className="mt-1 text-[10px] font-medium text-slate-400">{hint}</p>}
  </div>
);

export const ReadOnlyField: React.FC<{ label: string; value?: React.ReactNode; className?: string }> = ({
  label, value, className = '',
}) => (
  <div className={className}>
    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
    <p className="mt-0.5 break-words text-xs font-semibold text-slate-800">{value || '—'}</p>
  </div>
);

const YesNo: React.FC<{ value: boolean; onChange: (v: boolean) => void; name: string; disabled?: boolean }> = ({
  value, onChange, name, disabled,
}) => (
  <div className="flex items-center gap-2">
    {[{ k: true, l: 'Yes' }, { k: false, l: 'No' }].map((o) => (
      <label
        key={o.l}
        className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition ${
          value === o.k ? 'border-teal-500 bg-teal-50 text-teal-800' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
        } ${disabled ? 'pointer-events-none opacity-60' : ''}`}
      >
        <input
          type="radio" name={name} className="accent-teal-600" disabled={disabled}
          checked={value === o.k} onChange={() => onChange(o.k)}
        />
        {o.l}
      </label>
    ))}
  </div>
);

const StageActions: React.FC<{
  busy?: boolean; submitLabel: string; icon?: React.ReactNode; onCancel?: () => void; cancelLabel?: string;
}> = ({ busy, submitLabel, icon, onCancel, cancelLabel = 'Cancel' }) => (
  <div className="sticky bottom-0 -mx-5 flex justify-end gap-2 border-t border-slate-100 bg-white/95 px-5 py-3 backdrop-blur">
    {onCancel && (
      <button type="button" onClick={onCancel} className="min-h-11 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-600 hover:bg-slate-50">
        {cancelLabel}
      </button>
    )}
    <button
      type="submit" disabled={busy}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-teal-600 px-5 text-xs font-extrabold text-white shadow transition hover:bg-teal-700 disabled:opacity-60"
    >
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

export const emptyStageItem = (): OrthoCaseItem => ({
  itemId: '', itemName: '', kind: 'Implant', sizeSpec: '', batchLotNo: '', serialNo: '', expiryDate: '',
  requestedQty: 1, dispatchedQty: 1, usedQty: 0, openedUnusedQty: 0, returnedOkQty: 0,
  damagedQty: 0, missingQty: 0, unitPrice: 0, gstPercent: 5, conditionRemarks: '', varianceReason: '',
});

/* ═══════════════════════════ STAGE 1 — CALL REGISTER ═══════════════════════════ */

export interface Stage1Payload {
  callDate: string; callTime: string;
  hospitalName: string; surgeonName: string; surgeonPhone: string;
  patientName: string; patientAge: string; patientGender: 'Male' | 'Female' | 'Other' | '';
  surgeryType: string; surgeryDate: string; surgeryTime: string;
  requestedImplantsSummary: string; coordinator: string;
  priority: 'Normal' | 'Urgent' | 'Emergency';
  supplyMode: 'Loaner / Consignment' | 'Direct Sale';
  callNotes: string;
  items: OrthoCaseItem[];
}

export const Stage1CallRegisterForm: React.FC<{
  userName: string;
  inventory: OrthoImplantItem[];
  busy?: boolean;
  error?: string;
  onCancel: () => void;
  onSubmit: (values: Stage1Payload) => void | Promise<void>;
}> = ({ userName, inventory, busy, error = '', onCancel, onSubmit }) => {
  const now = new Date();
  const [form, setForm] = useState<Stage1Payload>({
    callDate: now.toISOString().slice(0, 10),
    callTime: now.toTimeString().slice(0, 5),
    hospitalName: '', surgeonName: '', surgeonPhone: '',
    patientName: '', patientAge: '', patientGender: '',
    surgeryType: 'Trauma',
    surgeryDate: now.toISOString().slice(0, 10),
    surgeryTime: '10:00',
    requestedImplantsSummary: '', coordinator: userName,
    priority: 'Normal', supplyMode: 'Loaner / Consignment', callNotes: '',
    items: [emptyStageItem()],
  });
  const [localError, setLocalError] = useState('');
  const set = <K extends keyof Stage1Payload>(k: K, v: Stage1Payload[K]) => setForm((f) => ({ ...f, [k]: v }));
  const setItem = (idx: number, patch: Partial<OrthoCaseItem>) =>
    setForm((f) => ({ ...f, items: f.items.map((row, i) => (i === idx ? { ...row, ...patch } : row)) }));

  const implants = useMemo(() => inventory.filter((i) => i.kind === 'Implant'), [inventory]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const items = form.items.filter((i) => i.itemName.trim());
    if (!items.length) { setLocalError('Add at least one requested implant in the schedule below.'); return; }
    setLocalError('');
    void onSubmit({ ...form, items });
  };

  return (
    <form onSubmit={submit} className="space-y-4 p-5 text-xs">
      <StageHeaderBar stage={1} title="Call Register" caption="Initial Request & Surgery Scheduling" tone="from-slate-800 to-slate-700" />
      <ErrorNote message={error || localError} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Call / Case ID">
          <input value="Auto-generated on save (ORT-YYYY-####)" disabled className={INPUT_CLS} />
        </Field>
        <Field label="Call Date" required>
          <input type="date" required value={form.callDate} onChange={(e) => set('callDate', e.target.value)} className={INPUT_CLS} />
        </Field>
        <Field label="Call Time" required>
          <input type="time" required value={form.callTime} onChange={(e) => set('callTime', e.target.value)} className={INPUT_CLS} />
        </Field>

        <Field label="Hospital / Clinic" required>
          <input required value={form.hospitalName} onChange={(e) => set('hospitalName', e.target.value)} placeholder="Hospital or clinic name" className={INPUT_CLS} />
        </Field>
        <Field label="Surgeon Name" required>
          <input required value={form.surgeonName} onChange={(e) => set('surgeonName', e.target.value)} placeholder="Dr." className={INPUT_CLS} />
        </Field>
        <Field label="Surgeon / OT Phone">
          <input value={form.surgeonPhone} onChange={(e) => set('surgeonPhone', e.target.value)} placeholder="Mobile number" className={INPUT_CLS} />
        </Field>

        <Field label="Patient Name">
          <input value={form.patientName} onChange={(e) => set('patientName', e.target.value)} placeholder="Patient name" className={INPUT_CLS} />
        </Field>
        <Field label="Age">
          <input value={form.patientAge} onChange={(e) => set('patientAge', e.target.value)} placeholder="e.g. 46 yrs" className={INPUT_CLS} />
        </Field>
        <Field label="Gender">
          <select value={form.patientGender} onChange={(e) => set('patientGender', e.target.value as Stage1Payload['patientGender'])} className={INPUT_CLS}>
            <option value="">Select</option><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
          </select>
        </Field>

        <Field label="Procedure / Surgery" required>
          <select value={form.surgeryType} onChange={(e) => set('surgeryType', e.target.value)} className={INPUT_CLS}>
            {['Trauma', 'Spine', 'Arthroplasty', 'Arthroscopy', 'Other'].map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </Field>
        <Field label="Surgery Date" required>
          <input type="date" required value={form.surgeryDate} onChange={(e) => set('surgeryDate', e.target.value)} className={INPUT_CLS} />
        </Field>
        <Field label="Surgery Time">
          <input type="time" value={form.surgeryTime} onChange={(e) => set('surgeryTime', e.target.value)} className={INPUT_CLS} />
        </Field>

        <Field label="Coordinator / Executive" required>
          <input required value={form.coordinator} onChange={(e) => set('coordinator', e.target.value)} placeholder="Who logged this call" className={INPUT_CLS} />
        </Field>
        <Field label="Priority">
          <select value={form.priority} onChange={(e) => set('priority', e.target.value as Stage1Payload['priority'])} className={INPUT_CLS}>
            {['Normal', 'Urgent', 'Emergency'].map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </Field>
        <Field label="Supply Mode">
          <select value={form.supplyMode} onChange={(e) => set('supplyMode', e.target.value as Stage1Payload['supplyMode'])} className={INPUT_CLS}>
            {['Loaner / Consignment', 'Direct Sale'].map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </Field>

        <Field label="Requested Implants (summary)" className="sm:col-span-2 lg:col-span-3">
          <input value={form.requestedImplantsSummary} onChange={(e) => set('requestedImplantsSummary', e.target.value)} placeholder="e.g. DF LCP 9H + 4.5mm cortical screws + large frag tray" className={INPUT_CLS} />
        </Field>
      </div>

      {/* Requested implant schedule */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[11px] font-extrabold uppercase tracking-wide text-slate-600">Requested Implant Schedule</p>
          <button type="button" onClick={() => set('items', [...form.items, emptyStageItem()])}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-teal-50 px-2.5 text-[11px] font-bold text-teal-700 hover:bg-teal-100">
            <Plus className="h-3.5 w-3.5" /> Add Row
          </button>
        </div>
        <div className="space-y-2">
          {form.items.map((row, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 rounded-xl border border-slate-200 bg-white p-2.5">
              <div className="col-span-12 flex items-start gap-2 sm:col-span-4">
                <span className="mt-6 w-5 shrink-0 text-center text-[11px] font-black text-slate-400">{idx + 1}</span>
                <div className="flex-1">
                  <label className="mb-0.5 block text-[10px] font-bold uppercase text-slate-500">Implant / Instrument Name</label>
                  {implants.length > 0 && (
                    <select
                      value={row.itemId}
                      aria-label={`Pick implant from master for row ${idx + 1}`}
                      onChange={(e) => {
                        const picked = implants.find((i) => i._id === e.target.value);
                        setItem(idx, picked
                          ? { itemId: picked._id, itemName: picked.name, kind: 'Implant', batchLotNo: picked.batchLotNo, serialNo: picked.serialNo, expiryDate: picked.expiryDate, unitPrice: picked.unitPrice, gstPercent: picked.gstPercent }
                          : { itemId: '' });
                      }}
                      className={`${CELL_CLS} mb-1`}
                    >
                      <option value="">— Custom / pick from master —</option>
                      {implants.map((inv) => (
                        <option key={inv._id} value={inv._id}>
                          {inv.name} (Avail: {Math.max(0, (inv.stockQty || 0) - (inv.reservedQty || 0))})
                        </option>
                      ))}
                    </select>
                  )}
                  <input value={row.itemName} onChange={(e) => setItem(idx, { itemName: e.target.value })} placeholder="Implant name" className={CELL_CLS} />
                </div>
              </div>
              <div className="col-span-6 sm:col-span-2">
                <label className="mb-0.5 block text-[10px] font-bold uppercase text-slate-500">Size / Spec</label>
                <input value={row.sizeSpec} onChange={(e) => setItem(idx, { sizeSpec: e.target.value })} placeholder="e.g. 9 Hole" className={CELL_CLS} />
              </div>
              <div className="col-span-6 sm:col-span-2">
                <label className="mb-0.5 block text-[10px] font-bold uppercase text-slate-500">Lot / Batch No.</label>
                <input value={row.batchLotNo} onChange={(e) => setItem(idx, { batchLotNo: e.target.value })} placeholder="LOT-…" className={CELL_CLS} />
              </div>
              <div className="col-span-6 sm:col-span-2">
                <label className="mb-0.5 block text-[10px] font-bold uppercase text-slate-500">Expiry</label>
                <input type="date" value={row.expiryDate} onChange={(e) => setItem(idx, { expiryDate: e.target.value })} className={CELL_CLS} />
              </div>
              <div className="col-span-3 sm:col-span-1">
                <label className="mb-0.5 block text-[10px] font-bold uppercase text-slate-500">Qty</label>
                <input type="number" min={1} value={row.requestedQty}
                  aria-label={`Requested quantity for row ${idx + 1}`}
                  onChange={(e) => { const q = Math.max(1, Number(e.target.value) || 1); setItem(idx, { requestedQty: q, dispatchedQty: q }); }}
                  className={CELL_CLS} />
              </div>
              <div className="col-span-3 sm:col-span-1">
                <label className="mb-0.5 block text-[10px] font-bold uppercase text-slate-500">Rate ₹</label>
                <input type="number" min={0} value={row.unitPrice}
                  aria-label={`Unit rate for row ${idx + 1}`}
                  onChange={(e) => setItem(idx, { unitPrice: Math.max(0, Number(e.target.value) || 0) })} className={CELL_CLS} />
              </div>
              {form.items.length > 1 && (
                <div className="col-span-12 flex justify-end">
                  <button type="button" onClick={() => set('items', form.items.filter((_, i) => i !== idx))}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-50 px-2.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100">
                    <Trash2 className="h-3.5 w-3.5" /> Remove row
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <Field label="Call / Surgical Spec Notes">
        <textarea rows={2} value={form.callNotes} onChange={(e) => set('callNotes', e.target.value)}
          placeholder="Sizes requested, special trays, OT/gate notes…"
          className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-teal-500" />
      </Field>

      <StageActions busy={busy} onCancel={onCancel} icon={<ClipboardList className="h-4 w-4" />}
        submitLabel="Save Call Register & Reserve Stock" />
    </form>
  );
};

/* ═══════════════════════ STAGE 2 — DELIVERY WITH CHALLAN ═══════════════════════ */

export interface Stage2Payload {
  challanNo: string; dispatchDate: string; dispatchTime: string; deliveredBy: string;
  expectedPickupDate: string;
  loanerTraySent: boolean; loanerTrayCount: number;
  receiverName: string; receiverRole: string; receiverPhone: string;
  otStoreSignStamp: string; otStoreStampUrl: string; proofPhotoUrl: string;
  items: OrthoCaseItem[];
}

export const Stage2DeliveryChallanForm: React.FC<{
  orthoCase: OrthoImplantCase;
  userName: string;
  busy?: boolean;
  error?: string;
  onSubmit: (values: Stage2Payload) => void | Promise<void>;
}> = ({ orthoCase, userName, busy, error = '', onSubmit }) => {
  const now = new Date();
  const [form, setForm] = useState<Stage2Payload>({
    challanNo: orthoCase.challanNo || '',
    dispatchDate: now.toISOString().slice(0, 10),
    dispatchTime: now.toTimeString().slice(0, 5),
    deliveredBy: orthoCase.deliveryExecutive || userName,
    expectedPickupDate: orthoCase.surgeryDate || '',
    loanerTraySent: false,
    loanerTrayCount: 1,
    receiverName: orthoCase.surgeonName || '',
    receiverRole: 'Doctor',
    receiverPhone: orthoCase.surgeonPhone || '',
    otStoreSignStamp: '', otStoreStampUrl: '', proofPhotoUrl: '',
    items: (orthoCase.items || []).map((i) => ({ ...i })),
  });
  const [localError, setLocalError] = useState('');
  const { upload, uploading, uploadError } = useUpload('ortho-handover');
  const set = <K extends keyof Stage2Payload>(k: K, v: Stage2Payload[K]) => setForm((f) => ({ ...f, [k]: v }));
  const setItem = (idx: number, patch: Partial<OrthoCaseItem>) =>
    setForm((f) => ({ ...f, items: f.items.map((row, i) => (i === idx ? { ...row, ...patch } : row)) }));

  const totalSent = form.items.reduce((s, i) => s + (i.dispatchedQty || 0), 0);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.receiverName.trim()) { setLocalError('Enter the name of the person receiving at the hospital.'); return; }
    if (totalSent <= 0) { setLocalError('Record a sent quantity for at least one implant.'); return; }
    const over = form.items.find((i) => i.dispatchedQty > i.requestedQty);
    if (over) { setLocalError(`Sent qty for "${over.itemName}" cannot exceed the registered qty (${over.requestedQty}).`); return; }
    setLocalError('');
    void onSubmit(form);
  };

  return (
    <form onSubmit={submit} className="space-y-4 p-5 text-xs">
      <StageHeaderBar stage={2} title="Delivery with Challan" caption="Dispatch & Hospital Receipt" tone="from-teal-800 to-teal-600" />
      <ErrorNote message={error || localError || uploadError} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Delivery Challan No." hint="Leave blank to auto-generate (DC-ORT-YYYY-####)">
          <input value={form.challanNo} onChange={(e) => set('challanNo', e.target.value)} placeholder="Auto" className={INPUT_CLS} />
        </Field>
        <Field label="Dispatch Date" required>
          <input type="date" required value={form.dispatchDate} onChange={(e) => set('dispatchDate', e.target.value)} className={INPUT_CLS} />
        </Field>
        <Field label="Dispatch Time" required>
          <input type="time" required value={form.dispatchTime} onChange={(e) => set('dispatchTime', e.target.value)} className={INPUT_CLS} />
        </Field>

        <Field label="Delivered By" required>
          <input required value={form.deliveredBy} onChange={(e) => set('deliveredBy', e.target.value)} placeholder="Delivery executive" className={INPUT_CLS} />
        </Field>
        <Field label="Expected Pickup Date" hint="When trays / unused implants are to be collected back">
          <input type="date" value={form.expectedPickupDate} min={form.dispatchDate}
            onChange={(e) => set('expectedPickupDate', e.target.value)} className={INPUT_CLS} />
        </Field>
        <Field label="Loaner Tray Sent">
          <YesNo name="loanerTray" value={form.loanerTraySent} onChange={(v) => set('loanerTraySent', v)} />
        </Field>
        <Field label="No. of Trays">
          <input type="number" min={0} value={form.loanerTrayCount} disabled={!form.loanerTraySent}
            aria-label="Number of loaner trays sent"
            onChange={(e) => set('loanerTrayCount', Math.max(0, Number(e.target.value) || 0))} className={INPUT_CLS} />
        </Field>

        <Field label="Received By (Name)" required>
          <input required value={form.receiverName} onChange={(e) => set('receiverName', e.target.value)} placeholder="Receiving doctor / HOD" className={INPUT_CLS} />
        </Field>
        <Field label="Receiver Role" required>
          <select value={form.receiverRole} onChange={(e) => set('receiverRole', e.target.value)} className={INPUT_CLS}>
            <option value="Doctor">Doctor</option><option value="HOD">HOD</option>
          </select>
        </Field>
        <Field label="Receiver Phone">
          <input value={form.receiverPhone} onChange={(e) => set('receiverPhone', e.target.value)} placeholder="Mobile number" className={INPUT_CLS} />
        </Field>

        <Field label="OT / Store Sign & Stamp (name)" className="sm:col-span-2">
          <input value={form.otStoreSignStamp} onChange={(e) => set('otStoreSignStamp', e.target.value)} placeholder="OT / store in-charge who stamped the challan" className={INPUT_CLS} />
        </Field>
        <Field label="Signed Challan / Stamp Photo">
          <label className={`inline-flex min-h-10 w-full cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
            form.proofPhotoUrl ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
            <Upload className="h-3.5 w-3.5" />
            {uploading ? 'Uploading…' : form.proofPhotoUrl ? 'Proof uploaded' : 'Upload photo'}
            <input type="file" accept="image/*" className="hidden"
              onChange={(e) => void upload(e.target.files?.[0], (url) => setForm((f) => ({ ...f, proofPhotoUrl: url, otStoreStampUrl: url })))} />
          </label>
        </Field>
      </div>

      {/* Dispatched items schedule */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200">
        <p className="border-b border-slate-100 bg-slate-50 px-3 py-2 text-[11px] font-extrabold uppercase tracking-wide text-slate-600">
          Dispatched Items Schedule
        </p>
        <table className="w-full min-w-[640px] text-left text-[11px]">
          <thead className="bg-teal-600/95 text-[10px] font-bold uppercase text-white">
            <tr>
              <th className="w-10 px-2.5 py-2">Sr.</th>
              <th className="px-2.5 py-2">Implant / Instrument Name</th>
              <th className="w-28 px-2.5 py-2">Size / Spec</th>
              <th className="w-32 px-2.5 py-2">Lot / Batch No.</th>
              <th className="w-32 px-2.5 py-2">Expiry</th>
              <th className="w-24 px-2.5 py-2 text-center">Sent Qty</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {form.items.map((row, idx) => (
              <tr key={idx} className="align-middle">
                <td className="px-2.5 py-2 font-black text-slate-400">{idx + 1}</td>
                <td className="px-2.5 py-2">
                  <p className="font-bold text-slate-900">{row.itemName}</p>
                  <p className="text-[10px] text-slate-500">Registered qty: {row.requestedQty}</p>
                </td>
                <td className="px-2.5 py-2">
                  <input value={row.sizeSpec} aria-label={`Size for ${row.itemName}`}
                    onChange={(e) => setItem(idx, { sizeSpec: e.target.value })} placeholder="Size" className={CELL_CLS} />
                </td>
                <td className="px-2.5 py-2">
                  <input value={row.batchLotNo} aria-label={`Lot or batch number for ${row.itemName}`}
                    onChange={(e) => setItem(idx, { batchLotNo: e.target.value })} placeholder="LOT-…" className={CELL_CLS} />
                </td>
                <td className="px-2.5 py-2">
                  <input type="date" value={row.expiryDate} aria-label={`Expiry for ${row.itemName}`}
                    onChange={(e) => setItem(idx, { expiryDate: e.target.value })} className={CELL_CLS} />
                </td>
                <td className="px-2.5 py-2">
                  <input type="number" min={0} max={row.requestedQty} value={row.dispatchedQty}
                    aria-label={`Sent quantity for ${row.itemName}`}
                    onChange={(e) => setItem(idx, { dispatchedQty: Math.max(0, Number(e.target.value) || 0) })}
                    className={`${CELL_CLS} text-center font-bold`} />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 text-[11px] font-extrabold text-slate-700">
              <td className="px-2.5 py-2" colSpan={5}>Total sent</td>
              <td className="px-2.5 py-2 text-center tabular-nums">{totalSent}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <StageActions busy={busy} icon={<Truck className="h-4 w-4" />} submitLabel="Confirm Delivery & Generate Challan" />
    </form>
  );
};

/* ═══════════════════ STAGE 3 — PICKUP & CONSUMED DETAILS ═══════════════════ */

export interface Stage3Payload {
  surgeryPerformed: boolean; notPerformedReason: string;
  pickupDate: string; pickedUpBy: string;
  patientRef: string; surgeryNotes: string;
  otInchargeName: string; otSurgeonSign: string; otSurgeonSignUrl: string;
  items: OrthoCaseItem[];
}

export const Stage3PickupConsumedForm: React.FC<{
  orthoCase: OrthoImplantCase;
  userName: string;
  busy?: boolean;
  error?: string;
  onSubmit: (values: Stage3Payload) => void | Promise<void>;
}> = ({ orthoCase, userName, busy, error = '', onSubmit }) => {
  const [performed, setPerformed] = useState<'' | 'yes' | 'no'>('');
  const [form, setForm] = useState<Omit<Stage3Payload, 'surgeryPerformed'>>({
    notPerformedReason: '',
    pickupDate: orthoCase.handover?.expectedPickupDate || new Date().toISOString().slice(0, 10),
    pickedUpBy: userName,
    patientRef: orthoCase.patientName || '',
    surgeryNotes: '',
    otInchargeName: orthoCase.surgeonName || '',
    otSurgeonSign: '', otSurgeonSignUrl: '',
    items: (orthoCase.items || []).map((i) => ({ ...i, usedQty: 0, damagedQty: 0, missingQty: 0, conditionRemarks: '' })),
  });
  const [localError, setLocalError] = useState('');
  const { upload, uploading, uploadError } = useUpload('ortho-pickup');
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const setItem = (idx: number, patch: Partial<OrthoCaseItem>) =>
    setForm((f) => ({ ...f, items: f.items.map((row, i) => (i === idx ? { ...row, ...patch } : row)) }));

  const returnedOf = (row: OrthoCaseItem) =>
    Math.max(0, row.dispatchedQty - (performed === 'yes' ? row.usedQty : 0) - row.damagedQty - row.missingQty);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!performed) { setLocalError('Select whether the surgery was performed.'); return; }
    if (performed === 'no' && !form.notPerformedReason.trim()) {
      setLocalError('Enter the reason the surgery was not performed.'); return;
    }
    const bad = form.items.find((r) => (performed === 'yes' ? r.usedQty : 0) + r.damagedQty + r.missingQty > r.dispatchedQty);
    if (bad) { setLocalError(`Consumed + damaged + missing for "${bad.itemName}" exceeds the delivered qty (${bad.dispatchedQty}).`); return; }
    if (!form.otInchargeName.trim()) { setLocalError('Enter the OT in-charge / surgeon name who verified the pickup.'); return; }
    setLocalError('');
    void onSubmit({ ...form, surgeryPerformed: performed === 'yes' });
  };

  return (
    <form onSubmit={submit} className="space-y-4 p-5 text-xs">
      <StageHeaderBar stage={3} title="Pickup & Consumed Details" caption="Post-Surgery Verification & Return" tone="from-cyan-800 to-cyan-600" />
      <ErrorNote message={error || localError || uploadError} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Surgery Performed" required>
          <div className="flex items-center gap-2">
            {(['yes', 'no'] as const).map((o) => (
              <label key={o} className={`inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                performed === o ? (o === 'yes' ? 'border-emerald-500 bg-emerald-50 text-emerald-800' : 'border-amber-500 bg-amber-50 text-amber-800') : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}>
                <input type="radio" name="surgeryPerformed" className="accent-teal-600" checked={performed === o} onChange={() => setPerformed(o)} />
                {o === 'yes' ? 'Yes' : 'No'}
              </label>
            ))}
          </div>
        </Field>
        <Field label="Reason (if No)" required={performed === 'no'} className="sm:col-span-2">
          <input value={form.notPerformedReason} disabled={performed !== 'no'}
            onChange={(e) => set('notPerformedReason', e.target.value)}
            placeholder={performed === 'no' ? 'e.g. Surgery postponed by patient' : 'Only required when surgery was not performed'}
            className={INPUT_CLS} />
        </Field>
        <Field label="Pickup / Return Date" required>
          <input type="date" required value={form.pickupDate} onChange={(e) => set('pickupDate', e.target.value)} className={INPUT_CLS} />
        </Field>

        <Field label="Picked Up By" required>
          <input required value={form.pickedUpBy} onChange={(e) => set('pickedUpBy', e.target.value)} placeholder="Pickup executive" className={INPUT_CLS} />
        </Field>
        <Field label="Patient / OT Reference">
          <input value={form.patientRef} disabled={performed !== 'yes'} onChange={(e) => set('patientRef', e.target.value)} placeholder="Patient or OT ref" className={INPUT_CLS} />
        </Field>
        <Field label="Consumption Notes" className="sm:col-span-2">
          <input value={form.surgeryNotes} disabled={performed !== 'yes'} onChange={(e) => set('surgeryNotes', e.target.value)} placeholder="Notes on what was used in OT" className={INPUT_CLS} />
        </Field>
      </div>

      {/* Consumed vs returned */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200">
        <p className="border-b border-slate-100 bg-slate-50 px-3 py-2 text-[11px] font-extrabold uppercase tracking-wide text-slate-600">
          Consumed vs. Returned Implant Details
        </p>
        <table className="w-full min-w-[760px] text-left text-[11px]">
          <thead className="bg-teal-600/95 text-[10px] font-bold uppercase text-white">
            <tr>
              <th className="w-10 px-2.5 py-2">Sr.</th>
              <th className="px-2.5 py-2">Item Name</th>
              <th className="w-24 px-2.5 py-2">Size</th>
              <th className="w-28 px-2.5 py-2">Lot / Batch No.</th>
              <th className="w-20 px-2.5 py-2 text-center">Consumed</th>
              <th className="w-20 px-2.5 py-2 text-center">Returned</th>
              <th className="w-24 px-2.5 py-2 text-center">Dmg / Miss</th>
              <th className="w-40 px-2.5 py-2">Condition / Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {form.items.map((row, idx) => (
              <tr key={idx}>
                <td className="px-2.5 py-2 font-black text-slate-400">{idx + 1}</td>
                <td className="px-2.5 py-2">
                  <p className="font-bold text-slate-900">{row.itemName}</p>
                  <p className="text-[10px] text-slate-500">Delivered: {row.dispatchedQty}</p>
                </td>
                <td className="px-2.5 py-2 text-slate-600">{row.sizeSpec || '—'}</td>
                <td className="px-2.5 py-2 text-slate-600">{row.batchLotNo || '—'}</td>
                <td className="px-2.5 py-2">
                  <input type="number" min={0} max={row.dispatchedQty} disabled={performed !== 'yes'}
                    aria-label={`Consumed quantity for ${row.itemName}`}
                    value={performed === 'yes' ? row.usedQty : 0}
                    onChange={(e) => setItem(idx, { usedQty: Math.max(0, Number(e.target.value) || 0) })}
                    className={`${CELL_CLS} border-purple-200 bg-purple-50/40 text-center font-bold`} />
                </td>
                <td className="px-2.5 py-2 text-center font-extrabold tabular-nums text-emerald-700">{returnedOf(row)}</td>
                <td className="px-2.5 py-2">
                  <div className="flex gap-1">
                    <input type="number" min={0} title="Damaged qty" aria-label={`Damaged quantity for ${row.itemName}`}
                      value={row.damagedQty} onChange={(e) => setItem(idx, { damagedQty: Math.max(0, Number(e.target.value) || 0) })}
                      className={`${CELL_CLS} border-amber-200 px-1 text-center`} />
                    <input type="number" min={0} title="Missing qty" aria-label={`Missing quantity for ${row.itemName}`}
                      value={row.missingQty} onChange={(e) => setItem(idx, { missingQty: Math.max(0, Number(e.target.value) || 0) })}
                      className={`${CELL_CLS} border-rose-200 px-1 text-center`} />
                  </div>
                </td>
                <td className="px-2.5 py-2">
                  <input value={row.conditionRemarks || ''} aria-label={`Condition remarks for ${row.itemName}`}
                    onChange={(e) => setItem(idx, { conditionRemarks: e.target.value })}
                    placeholder="Seal intact / opened…" className={CELL_CLS} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field label="OT In-charge / Surgeon Name" required>
          <input required value={form.otInchargeName} onChange={(e) => set('otInchargeName', e.target.value)} placeholder="Who verified the return" className={INPUT_CLS} />
        </Field>
        <Field label="OT / Surgeon Sign (name)">
          <input value={form.otSurgeonSign} onChange={(e) => set('otSurgeonSign', e.target.value)} placeholder="Signed by" className={INPUT_CLS} />
        </Field>
        <Field label="Signed Pickup Slip">
          <label className={`inline-flex min-h-10 w-full cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
            form.otSurgeonSignUrl ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
            <FileSignature className="h-3.5 w-3.5" />
            {uploading ? 'Uploading…' : form.otSurgeonSignUrl ? 'Signature uploaded' : 'Upload signed slip'}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => void upload(e.target.files?.[0], (url) => set('otSurgeonSignUrl', url))} />
          </label>
        </Field>
      </div>

      <StageActions busy={busy} icon={<RotateCcw className="h-4 w-4" />} submitLabel="Save Pickup & Consumption" />
    </form>
  );
};

/* ═══════════════ STAGE 4 — CONFIRM FOR BILLING & CLOSE ═══════════════ */

export interface Stage4Payload {
  billingStatus: 'Confirm' | 'No Bill' | 'Hold';
  confirmedBy: string; poRefNo: string; invoiceNo: string;
  finalBillAmount: number; caseClosureDate: string;
  caseStatus: 'Closed' | 'Pending'; closingRemarks: string;
}

export const Stage4BillingCloseForm: React.FC<{
  orthoCase: OrthoImplantCase;
  userName: string;
  busy?: boolean;
  error?: string;
  onSubmit: (values: Stage4Payload) => void | Promise<void>;
}> = ({ orthoCase, userName, busy, error = '', onSubmit }) => {
  const consumed = useMemo(
    () => (orthoCase.items || []).filter((i) => (i.usedQty || 0) > 0),
    [orthoCase.items],
  );
  const totals = useMemo(() => {
    const subtotal = consumed.reduce((s, i) => s + i.usedQty * i.unitPrice, 0);
    const gst = consumed.reduce((s, i) => s + (i.usedQty * i.unitPrice * (i.gstPercent || 0)) / 100, 0);
    return { subtotal, gst, total: subtotal + gst };
  }, [consumed]);

  // A case saved as "Hold" / "Pending" stays open, so reopen it pre-filled.
  const saved = orthoCase.billingConfirmation;
  const [form, setForm] = useState<Stage4Payload>({
    billingStatus: saved?.billingStatus ?? (consumed.length ? 'Confirm' : 'No Bill'),
    confirmedBy: saved?.confirmedBy || userName,
    poRefNo: saved?.poRefNo || '',
    invoiceNo: saved?.invoiceNo || orthoCase.invoiceNo || '',
    finalBillAmount: saved?.finalBillAmount ?? Math.round(totals.total * 100) / 100,
    caseClosureDate: saved?.caseClosureDate || new Date().toISOString().slice(0, 10),
    caseStatus: saved?.caseStatus ?? 'Closed',
    closingRemarks: saved?.closingRemarks || '',
  });
  const [localError, setLocalError] = useState('');
  const set = <K extends keyof Stage4Payload>(k: K, v: Stage4Payload[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.billingStatus === 'Confirm' && !form.invoiceNo.trim()) {
      setLocalError('Enter the invoice / bill number to confirm billing.'); return;
    }
    if (!form.confirmedBy.trim()) { setLocalError('Enter who is confirming this closure.'); return; }
    setLocalError('');
    void onSubmit(form);
  };

  return (
    <form onSubmit={submit} className="space-y-4 p-5 text-xs">
      <StageHeaderBar stage={4} title="Confirm for Billing & Close" caption="Final Verification, Invoicing & Closure" tone="from-emerald-800 to-emerald-600" />
      <ErrorNote message={error || localError} />

      {saved && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
          This case was saved on <strong>{saved.billingStatus}</strong> / <strong>{saved.caseStatus}</strong> and stayed open. Update the sheet below to close it.
        </p>
      )}

      {/* Consumption recap drives the bill */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3">
        <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-slate-600">Billable Consumption</p>
        {consumed.length === 0 ? (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
            No implant was consumed in this case — close it as <strong>No Bill</strong> unless a charge was agreed.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[520px] text-left text-[11px]">
              <thead className="bg-slate-100 text-[10px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-2.5 py-2">Item</th>
                  <th className="w-20 px-2.5 py-2 text-center">Used</th>
                  <th className="w-24 px-2.5 py-2 text-right">Rate</th>
                  <th className="w-16 px-2.5 py-2 text-center">GST %</th>
                  <th className="w-28 px-2.5 py-2 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {consumed.map((i, idx) => (
                  <tr key={idx}>
                    <td className="px-2.5 py-2 font-semibold text-slate-900">{i.itemName}{i.sizeSpec ? ` · ${i.sizeSpec}` : ''}</td>
                    <td className="px-2.5 py-2 text-center font-bold tabular-nums">{i.usedQty}</td>
                    <td className="px-2.5 py-2 text-right tabular-nums">{fmtMoney(i.unitPrice)}</td>
                    <td className="px-2.5 py-2 text-center tabular-nums">{i.gstPercent}%</td>
                    <td className="px-2.5 py-2 text-right font-bold tabular-nums">
                      {fmtMoney(i.usedQty * i.unitPrice * (1 + (i.gstPercent || 0) / 100))}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 text-[11px] font-extrabold text-slate-800">
                <tr><td className="px-2.5 py-1.5" colSpan={4}>Subtotal</td><td className="px-2.5 py-1.5 text-right tabular-nums">{fmtMoney(totals.subtotal)}</td></tr>
                <tr><td className="px-2.5 py-1.5" colSpan={4}>GST</td><td className="px-2.5 py-1.5 text-right tabular-nums">{fmtMoney(totals.gst)}</td></tr>
                <tr className="text-emerald-700"><td className="px-2.5 py-1.5" colSpan={4}>Computed Total</td><td className="px-2.5 py-1.5 text-right tabular-nums">{fmtMoney(totals.total)}</td></tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Billing Status" required className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            {(['Confirm', 'No Bill', 'Hold'] as const).map((o) => (
              <label key={o} className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition ${
                form.billingStatus === o ? 'border-emerald-500 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}>
                <input type="radio" name="billingStatus" className="accent-emerald-600"
                  checked={form.billingStatus === o} onChange={() => set('billingStatus', o)} />
                {o}
              </label>
            ))}
          </div>
        </Field>
        <Field label="Confirmed By" required>
          <input required value={form.confirmedBy} onChange={(e) => set('confirmedBy', e.target.value)} className={INPUT_CLS} />
        </Field>

        <Field label="PO / Approval Ref. No.">
          <input value={form.poRefNo} onChange={(e) => set('poRefNo', e.target.value)} placeholder="Hospital PO / approval ref" className={INPUT_CLS} />
        </Field>
        <Field label="Invoice / Bill No." required={form.billingStatus === 'Confirm'}>
          <input value={form.invoiceNo} onChange={(e) => set('invoiceNo', e.target.value)}
            placeholder={form.billingStatus === 'Confirm' ? 'GST invoice number' : 'Not required'}
            disabled={form.billingStatus === 'No Bill'} className={INPUT_CLS} />
        </Field>
        <Field label="Final Bill Amount (₹)" hint={consumed.length ? `Computed from consumption: ${fmtMoney(totals.total)}` : undefined}>
          <input type="number" min={0} step="0.01" value={form.finalBillAmount}
            disabled={form.billingStatus === 'No Bill'}
            onChange={(e) => set('finalBillAmount', Math.max(0, Number(e.target.value) || 0))} className={INPUT_CLS} />
        </Field>

        <Field label="Case Closure Date" required>
          <input type="date" required value={form.caseClosureDate} onChange={(e) => set('caseClosureDate', e.target.value)} className={INPUT_CLS} />
        </Field>
        <Field label="Case Status" required>
          <div className="flex items-center gap-2">
            {(['Closed', 'Pending'] as const).map((o) => (
              <label key={o} className={`inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                form.caseStatus === o ? 'border-teal-500 bg-teal-50 text-teal-800' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}>
                <input type="radio" name="caseStatus" className="accent-teal-600" checked={form.caseStatus === o} onChange={() => set('caseStatus', o)} />
                {o}
              </label>
            ))}
          </div>
        </Field>
        <Field label="Closing Remarks" className="sm:col-span-2 lg:col-span-3">
          <textarea rows={2} value={form.closingRemarks} onChange={(e) => set('closingRemarks', e.target.value)}
            placeholder="Any final notes for this case…"
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-teal-500" />
        </Field>
      </div>

      <StageActions busy={busy}
        icon={form.billingStatus === 'Confirm' ? <ReceiptIndianRupee className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
        submitLabel={form.billingStatus === 'Confirm' ? 'Confirm Billing & Close Case' : form.billingStatus === 'No Bill' ? 'Close Case Without Billing' : 'Put Billing on Hold & Save'} />
    </form>
  );
};

/* ═══════════════════════ COMPLETED-STAGE SUMMARIES ═══════════════════════ */

export const Stage1Summary: React.FC<{ orthoCase: OrthoImplantCase }> = ({ orthoCase }) => (
  <div className="space-y-3 p-5">
    <StageHeaderBar stage={1} title="Call Register" caption="Initial Request & Surgery Scheduling" tone="from-slate-800 to-slate-700" />
    <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
      <ReadOnlyField label="Call / Case ID" value={orthoCase.caseNo} />
      <ReadOnlyField label="Call Date & Time" value={[orthoCase.callDate, orthoCase.callTime].filter(Boolean).join(' ')} />
      <ReadOnlyField label="Hospital / Clinic" value={orthoCase.hospitalName} />
      <ReadOnlyField label="Surgeon Name" value={orthoCase.surgeonName} />
      <ReadOnlyField label="Patient Name" value={orthoCase.patientName} />
      <ReadOnlyField label="Age / Gender" value={[orthoCase.patientAge, orthoCase.patientGender].filter(Boolean).join(' / ')} />
      <ReadOnlyField label="Procedure / Surgery" value={orthoCase.surgeryType} />
      <ReadOnlyField label="Surgery Date & Time" value={[orthoCase.surgeryDate, orthoCase.surgeryTime].filter(Boolean).join(' ')} />
      <ReadOnlyField label="Coordinator / Exec." value={orthoCase.coordinator || orthoCase.requestedBy} />
      <ReadOnlyField label="Priority / Supply Mode" value={[orthoCase.priority, orthoCase.supplyMode].filter(Boolean).join(' · ')} />
      <ReadOnlyField className="col-span-2" label="Requested Implants"
        value={orthoCase.requestedImplantsSummary || (orthoCase.items || []).map((i) => `${i.itemName}${i.sizeSpec ? ` (${i.sizeSpec})` : ''} ×${i.requestedQty}`).join(', ')} />
      {orthoCase.callNotes && <ReadOnlyField className="col-span-2 sm:col-span-4" label="Call Notes" value={orthoCase.callNotes} />}
    </div>
  </div>
);

export const Stage2Summary: React.FC<{ orthoCase: OrthoImplantCase }> = ({ orthoCase }) => {
  const h = orthoCase.handover || {};
  return (
    <div className="space-y-3 p-5">
      <StageHeaderBar stage={2} title="Delivery with Challan" caption="Dispatch & Hospital Receipt" tone="from-teal-800 to-teal-600" />
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
        <ReadOnlyField label="Delivery Challan No." value={orthoCase.challanNo} />
        <ReadOnlyField label="Dispatch Date & Time" value={[h.dispatchDate, h.dispatchTime].filter(Boolean).join(' ')} />
        <ReadOnlyField label="Delivered By" value={h.deliveredBy || orthoCase.deliveryExecutive} />
        <ReadOnlyField label="Expected Pickup Date" value={h.expectedPickupDate} />
        <ReadOnlyField label="Loaner Tray Sent" value={h.loanerTraySent ? `Yes (${h.loanerTrayCount || 1})` : 'No'} />
        <ReadOnlyField label="Received By" value={[h.receiverName, h.receiverRole].filter(Boolean).join(' · ')} />
        <ReadOnlyField label="Receiver Phone" value={h.receiverPhone} />
        <ReadOnlyField label="OT / Store Sign & Stamp" value={h.otStoreSignStamp} />
        <ReadOnlyField label="Proof" value={h.proofPhotoUrl
          ? <a href={h.proofPhotoUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-teal-700 underline">View signed challan</a>
          : '—'} />
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[520px] text-left text-[11px]">
          <thead className="bg-slate-100 text-[10px] font-bold uppercase text-slate-500">
            <tr>
              <th className="w-10 px-2.5 py-2">Sr.</th><th className="px-2.5 py-2">Implant / Instrument</th>
              <th className="px-2.5 py-2">Size / Spec</th><th className="px-2.5 py-2">Lot / Batch</th>
              <th className="px-2.5 py-2">Expiry</th><th className="px-2.5 py-2 text-center">Sent Qty</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(h.challanItems || orthoCase.items || []).map((i, idx) => (
              <tr key={idx}>
                <td className="px-2.5 py-2 font-black text-slate-400">{idx + 1}</td>
                <td className="px-2.5 py-2 font-semibold text-slate-900">{i.itemName}</td>
                <td className="px-2.5 py-2 text-slate-600">{i.sizeSpec || '—'}</td>
                <td className="px-2.5 py-2 text-slate-600">{i.batchLotNo || '—'}</td>
                <td className="px-2.5 py-2 text-slate-600">{i.expiryDate || '—'}</td>
                <td className="px-2.5 py-2 text-center font-bold tabular-nums">{i.dispatchedQty}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const Stage3Summary: React.FC<{ orthoCase: OrthoImplantCase }> = ({ orthoCase }) => {
  const c = orthoCase.consumption || {};
  const r = orthoCase.reconciliation || {};
  return (
    <div className="space-y-3 p-5">
      <StageHeaderBar stage={3} title="Pickup & Consumed Details" caption="Post-Surgery Verification & Return" tone="from-cyan-800 to-cyan-600" />
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
        <ReadOnlyField label="Surgery Performed" value={c.surgeryPerformed ? 'Yes' : 'No'} />
        <ReadOnlyField label="Reason (if No)" value={c.notPerformedReason} />
        <ReadOnlyField label="Pickup / Return Date" value={r.pickupDate} />
        <ReadOnlyField label="Picked Up By" value={r.pickedUpBy || r.returnPickupBy} />
        <ReadOnlyField label="OT In-charge / Surgeon" value={r.otInchargeName} />
        <ReadOnlyField label="OT / Surgeon Sign" value={r.otSurgeonSign} />
        <ReadOnlyField label="Patient / OT Ref" value={c.patientRef} />
        <ReadOnlyField label="Reconciliation" value={r.balanced ? 'Balanced' : 'Variance recorded'} />
        {c.surgeryNotes && <ReadOnlyField className="col-span-2 sm:col-span-4" label="Consumption Notes" value={c.surgeryNotes} />}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[640px] text-left text-[11px]">
          <thead className="bg-slate-100 text-[10px] font-bold uppercase text-slate-500">
            <tr>
              <th className="w-10 px-2.5 py-2">Sr.</th><th className="px-2.5 py-2">Item Name</th>
              <th className="px-2.5 py-2">Size</th><th className="px-2.5 py-2">Lot / Batch</th>
              <th className="px-2.5 py-2 text-center">Consumed</th><th className="px-2.5 py-2 text-center">Returned</th>
              <th className="px-2.5 py-2">Condition / Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(orthoCase.items || []).map((i, idx) => (
              <tr key={idx}>
                <td className="px-2.5 py-2 font-black text-slate-400">{idx + 1}</td>
                <td className="px-2.5 py-2 font-semibold text-slate-900">{i.itemName}</td>
                <td className="px-2.5 py-2 text-slate-600">{i.sizeSpec || '—'}</td>
                <td className="px-2.5 py-2 text-slate-600">{i.batchLotNo || '—'}</td>
                <td className="px-2.5 py-2 text-center font-bold tabular-nums text-purple-700">{i.usedQty}</td>
                <td className="px-2.5 py-2 text-center font-bold tabular-nums text-emerald-700">{i.returnedOkQty}</td>
                <td className="px-2.5 py-2 text-slate-600">
                  {[i.conditionRemarks, i.damagedQty ? `Damaged ${i.damagedQty}` : '', i.missingQty ? `Missing ${i.missingQty}` : ''].filter(Boolean).join(' · ') || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const Stage4Summary: React.FC<{ orthoCase: OrthoImplantCase }> = ({ orthoCase }) => {
  const b = orthoCase.billingConfirmation;
  if (!b) return null;
  return (
    <div className="space-y-3 p-5">
      <StageHeaderBar stage={4} title="Confirm for Billing & Close" caption="Final Verification, Invoicing & Closure" tone="from-emerald-800 to-emerald-600" />
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:grid-cols-4">
        <ReadOnlyField label="Billing Status" value={b.billingStatus || 'Confirm'} />
        <ReadOnlyField label="Confirmed By" value={b.confirmedBy} />
        <ReadOnlyField label="PO / Approval Ref." value={b.poRefNo} />
        <ReadOnlyField label="Invoice / Bill No." value={b.invoiceNo || orthoCase.invoiceNo} />
        <ReadOnlyField label="Final Bill Amount" value={b.finalBillAmount ? fmtMoney(b.finalBillAmount) : '—'} />
        <ReadOnlyField label="Case Closure Date" value={b.caseClosureDate} />
        <ReadOnlyField label="Case Status" value={b.caseStatus || 'Closed'} />
        <ReadOnlyField label="Closed At" value={b.confirmedAt ? new Date(b.confirmedAt).toLocaleString('en-IN') : '—'} />
        {(b.closingRemarks || b.note) && (
          <ReadOnlyField className="col-span-2 sm:col-span-4" label="Closing Remarks" value={b.closingRemarks || b.note} />
        )}
      </div>
    </div>
  );
};

/* ═══════════════════════════ STAGE STEPPER ═══════════════════════════ */

export const STAGE_STEPS = [
  { step: 1, short: 'Call Register', icon: CalendarClock },
  { step: 2, short: 'Delivery w/ Challan', icon: Truck },
  { step: 3, short: 'Pickup & Consumed', icon: PackageCheck },
  { step: 4, short: 'Billing & Close', icon: ReceiptIndianRupee },
] as const;

export const StageStepper: React.FC<{
  current: number; closed?: boolean; viewing: number; onView: (step: number) => void;
}> = ({ current, closed, viewing, onView }) => (
  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
    {STAGE_STEPS.map((s) => {
      const done = closed || s.step < current;
      const active = s.step === current && !closed;
      const selected = s.step === viewing;
      const reachable = s.step <= current || closed;
      const Icon = s.icon;
      return (
        <button
          key={s.step} type="button" disabled={!reachable} onClick={() => onView(s.step)}
          aria-current={selected ? 'step' : undefined}
          className={`rounded-xl border px-2 py-2 text-center text-[10px] font-bold transition ${
            selected ? 'border-teal-600 bg-teal-600 text-white shadow-sm'
              : active ? 'border-teal-300 bg-teal-50 text-teal-800'
              : done ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              : 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400'}`}
        >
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
