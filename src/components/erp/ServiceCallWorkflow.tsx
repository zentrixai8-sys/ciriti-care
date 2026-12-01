import React, { useMemo, useState } from 'react';
import {
  Check, Loader2, X, Phone, MapPin, ShieldCheck, Eye, Receipt, Camera, PenLine,
  FileText, CheckCircle2, Clock, PhoneForwarded, PackageSearch, Upload,
} from 'lucide-react';
import { erpApi, fmtDate, fmtMoney, type CallRecord, type ServiceWorkflowStage } from './erpApi';
import { ModuleDialog, moduleField } from './ModuleDialog';
import { CustomSelect } from './CustomSelect';
import { uploadToCloudinary } from '../../utils/cloudinary';

const STEPS: { key: ServiceWorkflowStage; step: number; label: string }[] = [
  { key: 'registered', step: 1, label: 'Call Registered with Problem' },
  { key: 'assigned', step: 2, label: 'Assigned to Engineer' },
  { key: 'accepted', step: 3, label: 'Engineer Accepts Call' },
  { key: 'onsite_planned', step: 5, label: 'Plan Onsite Visit' },
  { key: 'asset_confirmed', step: 6, label: 'Asset / Warranty Confirmed' },
  { key: 'problem_observed', step: 7, label: 'Problem Observed Onsite' },
  { key: 'estimate', step: 8, label: 'Estimate Prepared' },
  { key: 'photo_proof', step: 10, label: 'Photo Proof of Job' },
  { key: 'signature', step: 11, label: 'Customer Signature' },
  { key: 'closed', step: 12, label: 'Report Shared & Closed' },
];
// Linear order used to decide which steps are already done.
const ORDER: ServiceWorkflowStage[] = [
  'registered', 'assigned', 'accepted', 'onsite_planned', 'asset_confirmed',
  'problem_observed', 'estimate', 'photo_proof', 'signature', 'closed',
];
const rank = (stage: ServiceWorkflowStage | undefined): number => {
  if (!stage || stage === 'registered') return 0;
  if (stage === 'closed_remote') return ORDER.length; // fully closed
  if (stage === 'pending') return ORDER.indexOf('estimate'); // sits after estimate
  const i = ORDER.indexOf(stage);
  return i < 0 ? 0 : i;
};

export function ServiceCallWorkflow({ call, canUpdate, userName, onClose, onUpdated }: {
  call: CallRecord; canUpdate: boolean; userName?: string; onClose: () => void; onUpdated: (row: CallRecord) => void;
}) {
  const current: ServiceWorkflowStage = call.workflowStage || 'registered';
  const wf = call.workflow || {};
  const isTerminal = current === 'closed' || current === 'closed_remote';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  // Per-stage input state
  const [f, setF] = useState({
    acceptedBy: userName || call.assignedTo || '',
    resolutionNote: '',
    visitDate: call.scheduledDate || '',
    visitTime: call.taskTime || '',
    assetSerialNo: call.serialNumber || '',
    warrantyStatus: 'In Warranty',
    contractStatus: 'No Contract',
    problemObserved: '',
    estimateRequired: false,
    estimateAmount: '',
    estimateDetails: '',
    pendingReason: 'Part Order',
    pendingNote: '',
    photoProofUrl: wf.proof?.photoUrl || '',
    signatureUrl: wf.signature?.signatureUrl || '',
    signedByName: call.customerName || '',
    reportUrl: wf.report?.reportUrl || '',
    closureNote: '',
    note: '',
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((o) => ({ ...o, [k]: v }));

  const curRank = rank(current);
  const stepState = (key: ServiceWorkflowStage) => {
    if (current === 'closed_remote') return key === 'closed' ? 'done' : rank(key) <= rank('accepted') ? 'done' : 'skip';
    const r = rank(key);
    if (r < curRank) return 'done';
    if (r === curRank && current !== 'registered') return 'done';
    return 'upcoming';
  };

  const submit = async (stage: ServiceWorkflowStage, extra: Record<string, unknown> = {}) => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const res = await erpApi.updateServiceCallStage(call._id!, { stage, note: f.note, ...extra });
      onUpdated(res.row);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update the workflow stage.');
    } finally {
      setBusy(false);
    }
  };

  const upload = async (file: File | undefined, field: 'photoProofUrl' | 'signatureUrl' | 'reportUrl') => {
    if (!file) return;
    setUploading(true); setError('');
    try {
      const up = await uploadToCloudinary(file, { folder: 'service-calls' });
      if (up.url) set(field, up.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const StageIcon = ({ s }: { s: ServiceWorkflowStage }) => {
    const map: Record<string, React.ReactNode> = {
      registered: <Phone className="h-3.5 w-3.5" />, assigned: <PhoneForwarded className="h-3.5 w-3.5" />,
      accepted: <Check className="h-3.5 w-3.5" />, onsite_planned: <MapPin className="h-3.5 w-3.5" />,
      asset_confirmed: <ShieldCheck className="h-3.5 w-3.5" />, problem_observed: <Eye className="h-3.5 w-3.5" />,
      estimate: <Receipt className="h-3.5 w-3.5" />, photo_proof: <Camera className="h-3.5 w-3.5" />,
      signature: <PenLine className="h-3.5 w-3.5" />, closed: <FileText className="h-3.5 w-3.5" />,
    };
    return <>{map[s] || <Clock className="h-3.5 w-3.5" />}</>;
  };

  // The action panel shown for the current stage.
  const actions = useMemo(() => {
    if (!canUpdate || isTerminal) return null;
    const btn = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-white disabled:opacity-50';
    switch (current) {
      case 'registered':
        return (
          <button type="button" disabled={busy} onClick={() => submit('assigned')} className={`${btn} bg-slate-900`}>
            <PhoneForwarded className="h-4 w-4" /> Mark Assigned to Engineer
          </button>
        );
      case 'assigned':
        return (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">Engineer name
              <input value={f.acceptedBy} onChange={(e) => set('acceptedBy', e.target.value)} className={moduleField} placeholder="Engineer who accepts" />
            </label>
            <button type="button" disabled={busy} onClick={() => submit('accepted', { acceptedBy: f.acceptedBy })} className={`${btn} bg-slate-900`}>
              <Check className="h-4 w-4" /> Engineer Accepts Call
            </button>
          </div>
        );
      case 'accepted':
        return (
          <div className="space-y-3">
            <p className="text-sm font-bold text-slate-800">Can the engineer close this over the phone?</p>
            <label className="block text-xs font-semibold text-slate-700">Resolution note (if closing remotely)
              <textarea value={f.resolutionNote} onChange={(e) => set('resolutionNote', e.target.value)} rows={2} className={moduleField} placeholder="How the issue was resolved over the phone" />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => submit('closed_remote', { resolutionNote: f.resolutionNote })} className={`${btn} bg-teal-600`}>
                <Phone className="h-4 w-4" /> Yes — Close Remotely
              </button>
              <button type="button" disabled={busy} onClick={() => submit('onsite_planned', { visitDate: f.visitDate, visitTime: f.visitTime })} className={`${btn} bg-slate-900`}>
                <MapPin className="h-4 w-4" /> No — Plan Onsite Visit
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-semibold text-slate-700">Visit date
                <input type="date" value={f.visitDate} onChange={(e) => set('visitDate', e.target.value)} className={moduleField} />
              </label>
              <label className="block text-xs font-semibold text-slate-700">Visit time
                <input type="time" value={f.visitTime} onChange={(e) => set('visitTime', e.target.value)} className={moduleField} />
              </label>
            </div>
          </div>
        );
      case 'onsite_planned':
        return (
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <label className="block text-xs font-semibold text-slate-700">Asset serial no.
                <input value={f.assetSerialNo} onChange={(e) => set('assetSerialNo', e.target.value)} className={moduleField} />
              </label>
              <div><p className="mb-1 text-xs font-semibold text-slate-700">Warranty</p>
                <CustomSelect value={f.warrantyStatus} onChange={(v) => set('warrantyStatus', v)} options={['In Warranty', 'Out of Warranty', 'Warranty Expired'].map((v) => ({ value: v, label: v }))} />
              </div>
              <div><p className="mb-1 text-xs font-semibold text-slate-700">Contract</p>
                <CustomSelect value={f.contractStatus} onChange={(v) => set('contractStatus', v)} options={['No Contract', 'AMC Active', 'CMC Active', 'Contract Expired'].map((v) => ({ value: v, label: v }))} />
              </div>
            </div>
            <button type="button" disabled={busy} onClick={() => submit('asset_confirmed', { assetSerialNo: f.assetSerialNo, warrantyStatus: f.warrantyStatus, contractStatus: f.contractStatus })} className={`${btn} bg-slate-900`}>
              <ShieldCheck className="h-4 w-4" /> Confirm Asset & Warranty
            </button>
          </div>
        );
      case 'asset_confirmed':
        return (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">Problem observed onsite
              <textarea value={f.problemObserved} onChange={(e) => set('problemObserved', e.target.value)} rows={3} className={moduleField} placeholder="What the engineer found at site" />
            </label>
            <button type="button" disabled={busy} onClick={() => submit('problem_observed', { problemObserved: f.problemObserved })} className={`${btn} bg-slate-900`}>
              <Eye className="h-4 w-4" /> Log Problem Observed
            </button>
          </div>
        );
      case 'problem_observed':
        return (
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" checked={f.estimateRequired} onChange={(e) => set('estimateRequired', e.target.checked)} className="h-4 w-4" />
              Estimate required
            </label>
            {f.estimateRequired && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-slate-700">Estimate amount (₹)
                  <input type="number" min={0} value={f.estimateAmount} onChange={(e) => set('estimateAmount', e.target.value)} className={moduleField} />
                </label>
                <label className="block text-xs font-semibold text-slate-700">Details
                  <input value={f.estimateDetails} onChange={(e) => set('estimateDetails', e.target.value)} className={moduleField} placeholder="Parts / labour" />
                </label>
              </div>
            )}
            <button type="button" disabled={busy} onClick={() => submit('estimate', { estimateRequired: f.estimateRequired, estimateAmount: Number(f.estimateAmount) || 0, estimateDetails: f.estimateDetails })} className={`${btn} bg-slate-900`}>
              <Receipt className="h-4 w-4" /> {f.estimateRequired ? 'Save Estimate' : 'No Estimate — Continue'}
            </button>
          </div>
        );
      case 'estimate':
        return (
          <div className="space-y-3">
            <p className="text-sm font-bold text-slate-800">Action taken — is the job done?</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => submit('photo_proof', { photoProofUrl: f.photoProofUrl })} className={`${btn} bg-emerald-600`}>
                <CheckCircle2 className="h-4 w-4" /> Yes — Job Done
              </button>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3">
              <p className="mb-2 text-xs font-bold text-rose-800">No — mark pending</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div><p className="mb-1 text-xs font-semibold text-slate-700">Reason</p>
                  <CustomSelect value={f.pendingReason} onChange={(v) => set('pendingReason', v)} options={['Part Order', 'Customer Approval', 'Taken to Workshop'].map((v) => ({ value: v, label: v }))} />
                </div>
                <label className="block text-xs font-semibold text-slate-700">Note
                  <input value={f.pendingNote} onChange={(e) => set('pendingNote', e.target.value)} className={moduleField} />
                </label>
              </div>
              <button type="button" disabled={busy} onClick={() => submit('pending', { pendingReason: f.pendingReason, pendingNote: f.pendingNote })} className={`${btn} mt-2 bg-rose-600`}>
                <PackageSearch className="h-4 w-4" /> Mark Pending
              </button>
            </div>
          </div>
        );
      case 'pending':
        return (
          <div className="space-y-2">
            <p className="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-800">
              Pending: {wf.action?.pendingReason}{wf.action?.pendingNote ? ` — ${wf.action.pendingNote}` : ''}
            </p>
            <button type="button" disabled={busy} onClick={() => submit('photo_proof', { photoProofUrl: f.photoProofUrl })} className={`${btn} bg-emerald-600`}>
              <CheckCircle2 className="h-4 w-4" /> Resolved — Continue to Proof
            </button>
          </div>
        );
      case 'photo_proof':
        return (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">Capture photo proof of the completed job</p>
            {f.photoProofUrl && <img src={f.photoProofUrl} alt="Job proof" className="h-28 w-auto rounded-xl border border-slate-200 object-cover" />}
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <Upload className="h-4 w-4" /> {uploading ? 'Uploading…' : 'Upload photo'}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => void upload(e.target.files?.[0], 'photoProofUrl')} />
            </label>
            <button type="button" disabled={busy || uploading} onClick={() => submit('signature', { signatureUrl: f.signatureUrl })} className={`${btn} bg-slate-900`}>
              <Camera className="h-4 w-4" /> Save Proof & Continue
            </button>
          </div>
        );
      case 'signature':
        return (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">Signed by (customer / user)
              <input value={f.signedByName} onChange={(e) => set('signedByName', e.target.value)} className={moduleField} />
            </label>
            {f.signatureUrl && <img src={f.signatureUrl} alt="Signature" className="h-20 w-auto rounded-xl border border-slate-200 bg-white object-contain" />}
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <Upload className="h-4 w-4" /> {uploading ? 'Uploading…' : 'Upload signature'}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => void upload(e.target.files?.[0], 'signatureUrl')} />
            </label>
            <button type="button" disabled={busy || uploading} onClick={() => submit('signature', { signatureUrl: f.signatureUrl, signedByName: f.signedByName })} className={`${btn} bg-slate-900`}>
              <PenLine className="h-4 w-4" /> Save Signature
            </button>
            <button type="button" disabled={busy} onClick={() => submit('closed', { reportUrl: f.reportUrl, closureNote: f.closureNote })} className={`${btn} ml-2 bg-emerald-700`}>
              <FileText className="h-4 w-4" /> Share Report & Close
            </button>
          </div>
        );
      default:
        return null;
    }
  }, [current, canUpdate, isTerminal, busy, uploading, f, wf]);

  return (
    <ModuleDialog title="Service Call Workflow" busy={busy} onClose={onClose} footer={
      <div className="flex items-center justify-between gap-3">
        <p className="hidden text-[11px] text-slate-500 sm:block">Step-by-step onsite / remote resolution</p>
        <button type="button" onClick={onClose} className="ml-auto min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800">Close</button>
      </div>
    }>
      <div className="space-y-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <h3 className="break-words font-bold text-slate-900">{call.customerName}</h3>
          <p className="mt-1 text-sm font-semibold text-slate-800">{call.equipmentName}{call.serialNumber ? ` · S/N ${call.serialNumber}` : ''}</p>
          <p className="mt-2 text-xs text-slate-600">{[call.contactPerson, call.phone].filter(Boolean).join(' · ')}</p>
          {isTerminal && (
            <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white">
              <CheckCircle2 className="h-3.5 w-3.5" /> {current === 'closed_remote' ? 'Closed Remotely' : 'Call Closed'}
            </span>
          )}
        </section>

        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}

        {/* Step tracker */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <ol className="space-y-1.5">
            {STEPS.map((st) => {
              const state = stepState(st.key);
              return (
                <li key={st.key} className="flex items-center gap-3">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    state === 'done' ? 'bg-emerald-500 text-white' : state === 'skip' ? 'bg-slate-100 text-slate-400' : current === st.key ? 'bg-sky-600 text-white ring-2 ring-sky-200' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {state === 'done' ? <Check className="h-3.5 w-3.5" /> : <StageIcon s={st.key} />}
                  </span>
                  <span className={`text-xs font-semibold ${state === 'done' ? 'text-slate-900' : state === 'skip' ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                    {st.step}. {st.label}
                  </span>
                  {current === st.key && <span className="ml-auto rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">Current</span>}
                </li>
              );
            })}
          </ol>
        </div>

        {/* Current-stage action */}
        {actions && (
          <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-sky-800">Next action</p>
            {actions}
            <label className="mt-3 block text-[11px] font-semibold text-slate-600">Note (optional)
              <input value={f.note} onChange={(e) => set('note', e.target.value)} className={moduleField} placeholder="Add a short note for the timeline" />
            </label>
          </div>
        )}
        {!canUpdate && !isTerminal && (
          <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">Only the assigned engineer or an administrator can advance this workflow.</p>
        )}

        {/* Captured details */}
        {(wf.estimate?.amount || wf.asset?.assetSerialNo || wf.onsite?.visitDate) && (
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs">
            {wf.onsite?.visitDate && <div><dt className="text-slate-500">Onsite visit</dt><dd className="font-semibold text-slate-900">{fmtDate(wf.onsite.visitDate)} {wf.onsite.visitTime}</dd></div>}
            {wf.asset?.warrantyStatus && <div><dt className="text-slate-500">Warranty / contract</dt><dd className="font-semibold text-slate-900">{wf.asset.warrantyStatus} · {wf.asset.contractStatus}</dd></div>}
            {!!wf.estimate?.amount && <div><dt className="text-slate-500">Estimate</dt><dd className="font-semibold text-slate-900">{fmtMoney(wf.estimate.amount)}</dd></div>}
            {wf.proof?.photoUrl && <div><dt className="text-slate-500">Proof</dt><dd><a href={wf.proof.photoUrl} target="_blank" rel="noreferrer" className="font-semibold text-sky-700 underline">View photo</a></dd></div>}
          </div>
        )}

        {/* Timeline */}
        {!!call.workflowTimeline?.length && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Timeline</p>
            <ul className="space-y-2">
              {[...call.workflowTimeline].reverse().map((t, i) => (
                <li key={i} className="flex gap-2 text-xs">
                  <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-sky-400" />
                  <span className="text-slate-700"><span className="font-semibold text-slate-900">{t.action}</span> — {t.by}, {fmtDate(t.at)}{t.note ? ` · ${t.note}` : ''}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <button type="button" onClick={onClose} aria-label="Close" className="sr-only"><X /></button>
    </ModuleDialog>
  );
}
