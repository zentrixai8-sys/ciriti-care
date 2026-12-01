import React, { useRef, useState } from 'react';
import {
  Camera, CheckCircle2, Download, Eraser, Loader2, MapPin, Package,
  Phone, Plus, Receipt, Share2, Trash2, Upload,
} from 'lucide-react';
import { erpApi, fmtDate, fmtMoney, type CallRecord } from './erpApi';
import { ModuleDialog, moduleField } from './ModuleDialog';
import { CallEquipmentDetails } from './CallEquipmentDetails';
import { uploadToCloudinary } from '../../utils/cloudinary';
import { downloadServiceClosurePdf, downloadServiceEstimatePdf, type EstimateLineItem } from './serviceEstimatePdf';

type Mode = 'choose' | 'phone' | 'onsite' | 'close_onsite' | 'material';

export function CallProgressDialog({ call, userId, onClose, onSaved }: { call: CallRecord; userId?: string; onClose: () => void; onSaved: () => void }) {
  const canUpdate = !!call.canUpdate;
  const isPendingAcceptance = call.assignmentStatus === 'pending_acceptance' && (!userId || String(call.pendingAssigneeId || '') === String(userId));
  const wf = call.workflow || {};
  const hasOnsiteOrEst = Boolean(wf.onsite?.visitDate || wf.observation?.problemObserved || wf.estimate?.preparedAt);
  const materialStatus = wf.materialRequest?.status;

  const initialMode: Mode =
    call.status === 'Resolved'
      ? 'close_onsite'
      : materialStatus === 'Pending'
        ? 'material'
        : hasOnsiteOrEst
          ? 'close_onsite'
          : 'choose';

  const [mode, setMode] = useState<Mode>(initialMode);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  // Phone closure state
  const [phoneNote, setPhoneNote] = useState(wf.phone?.resolutionNote || call.notes || '');

  // Onsite + Estimate state
  const [visitDate, setVisitDate] = useState(wf.onsite?.visitDate || call.scheduledDate || new Date().toISOString().slice(0, 10));
  const [visitTime, setVisitTime] = useState(wf.onsite?.visitTime || call.taskTime || '10:00');
  const [problemObserved, setProblemObserved] = useState(wf.observation?.problemObserved || '');
  const [estimateItems, setEstimateItems] = useState<EstimateLineItem[]>(
    wf.estimate?.items?.length ? wf.estimate.items : [{ name: '', qty: 1, rate: 0, gstPercent: 18 }]
  );
  const [estimateNotes, setEstimateNotes] = useState(wf.estimate?.details || '');

  // Material request state
  const [materialItems, setMaterialItems] = useState<{ name: string; qty: number; note?: string }[]>(
    wf.materialRequest?.items?.length ? wf.materialRequest.items : [{ name: '', qty: 1, note: '' }]
  );
  const [materialNote, setMaterialNote] = useState(wf.materialRequest?.note || '');

  // Onsite closure state (Photo + Signature + Report)
  const [photoProofUrl, setPhotoProofUrl] = useState(wf.proof?.photoUrl || '');
  const [signatureUrl, setSignatureUrl] = useState(wf.signature?.signatureUrl || '');
  const [signedByName, setSignedByName] = useState(wf.signature?.signedByName || call.contactPerson || call.customerName || '');
  const [closureNote, setClosureNote] = useState(wf.report?.closureNote || '');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);

  const estimateTotal = estimateItems.reduce(
    (sum, it) => sum + (it.name.trim() ? it.qty * it.rate * (1 + it.gstPercent / 100) : 0),
    0
  );

  const uploadPhoto = async (file?: File) => {
    if (!file) return;
    setUploading(true); setError('');
    try {
      const up = await uploadToCloudinary(file, { folder: 'service-proof' });
      if (up.url) setPhotoProofUrl(up.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const captureCanvasSignature = () => {
    const el = canvasRef.current;
    if (!el) return '';
    return el.toDataURL('image/png');
  };

  const clearCanvas = () => {
    const el = canvasRef.current;
    if (el) el.getContext('2d')?.clearRect(0, 0, el.width, el.height);
    setSignatureUrl('');
  };

  const closeOverPhone = async () => {
    if (!call._id || busy) return;
    setBusy(true); setError('');
    try {
      await erpApi.updateServiceCallStage(call._id, {
        stage: 'closed_remote',
        resolutionNote: phoneNote || 'Resolved over phone call',
      });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to close call.');
    } finally {
      setBusy(false);
    }
  };

  const saveOnsiteAndEstimate = async () => {
    if (!call._id || busy) return;
    setBusy(true); setError('');
    try {
      const cleanEst = estimateItems.filter((it) => it.name.trim());
      await erpApi.updateServiceCallStage(call._id, {
        stage: 'estimate',
        visitDate,
        visitTime,
        problemObserved,
        estimateRequired: cleanEst.length > 0,
        estimateItems: cleanEst,
        estimateAmount: estimateTotal,
        estimateDetails: estimateNotes,
      });
      setMode('close_onsite');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save onsite visit & estimate.');
    } finally {
      setBusy(false);
    }
  };

  const submitMaterialRequest = async () => {
    if (!call._id || busy) return;
    const cleanMats = materialItems.filter((it) => it.name.trim());
    if (!cleanMats.length) {
      setError('Add at least one required material / spare part.');
      return;
    }
    setBusy(true); setError('');
    try {
      await erpApi.updateServiceCallStage(call._id, {
        stage: 'pending',
        pendingReason: 'Material Required',
        materialItems: cleanMats,
        pendingNote: materialNote,
      });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send material request to Store.');
    } finally {
      setBusy(false);
    }
  };

  const closeWithProofAndSignature = async () => {
    if (!call._id || busy) return;
    const sig = signatureUrl || captureCanvasSignature();
    if (!photoProofUrl) {
      setError('Please capture/upload job photo proof before closing.');
      return;
    }
    if (!sig) {
      setError('Please capture customer signature before closing.');
      return;
    }
    setBusy(true); setError('');
    try {
      let uploadedSig = sig;
      if (sig.startsWith('data:image/')) {
        const res = await fetch(sig);
        const blob = await res.blob();
        const file = new File([blob], 'customer-signature.png', { type: 'image/png' });
        const up = await uploadToCloudinary(file, { folder: 'service-signatures' });
        if (up.url) uploadedSig = up.url;
      }
      await erpApi.updateServiceCallStage(call._id, {
        stage: 'closed',
        photoProofUrl,
        signatureUrl: uploadedSig,
        signedByName,
        closureNote: closureNote || 'Service completed onsite with photo & signature.',
      });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not close call.');
    } finally {
      setBusy(false);
    }
  };

  const shareReportToClient = async () => {
    const sig = signatureUrl || captureCanvasSignature();
    await downloadServiceClosurePdf(call, {
      problemObserved,
      closureNote,
      photoUrl: photoProofUrl,
      signatureUrl: sig,
      signedByName,
    });
    const text = `Criti Care Service Report - ${call.customerName}\nEquipment: ${call.equipmentName} (${call.serialNumber || 'N/A'})\nStatus: Completed\nSummary: ${closureNote || 'Service job completed.'}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Criti Care Service Report', text }); } catch { /* ignore */ }
    } else if (call.phone) {
      const digits = call.phone.replace(/\D/g, '');
      if (digits.length >= 10) {
        window.open(`https://wa.me/${digits.length === 10 ? '91' + digits : digits}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
      }
    }
  };

  return (
    <ModuleDialog
      title={canUpdate ? 'Service Call Action & Resolution' : 'Service Request Details'}
      busy={busy || uploading}
      onClose={onClose}
      footer={
        <>
          {error && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" disabled={busy || uploading} onClick={onClose} className="min-h-10 rounded-xl border border-slate-300 px-4 text-xs font-semibold">
              Close
            </button>
          </div>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Call Info */}
        <section className="rounded-2xl border border-slate-200 bg-white p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-bold text-sm text-slate-900">{call.customerName}</h3>
              <p className="mt-0.5 font-semibold text-slate-700">{call.equipmentName} {call.serialNumber ? `· S/N: ${call.serialNumber}` : ''}</p>
              <p className="mt-1 text-slate-500">{[call.contactPerson, call.phone].filter(Boolean).join(' · ')}</p>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${call.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
              {call.status}
            </span>
          </div>
          <p className="mt-2 rounded-lg bg-slate-50 p-2 text-slate-700"><b>Issue:</b> {call.description}</p>
        </section>

        {call.equipmentDetails && <CallEquipmentDetails equipment={call.equipmentDetails} />}

        {/* Pending Acceptance Banner */}
        {isPendingAcceptance && !canUpdate && (
          <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-3">
            <div>
              <p className="text-xs font-bold text-amber-950">Assignment Pending Your Acceptance</p>
              <p className="mt-1 text-xs text-amber-900">Admin has assigned this service call to you. Accept to start working on it or decline if unavailable.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  if (!call._id || busy) return;
                  setBusy(true); setError('');
                  try { await erpApi.acceptServiceAssignment(call._id, 'accepted'); onSaved(); }
                  catch (e) { setError(e instanceof Error ? e.message : 'Could not accept assignment.'); }
                  finally { setBusy(false); }
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                Accept Call
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  if (!call._id || busy) return;
                  setBusy(true); setError('');
                  try { await erpApi.acceptServiceAssignment(call._id, 'declined'); onSaved(); }
                  catch (e) { setError(e instanceof Error ? e.message : 'Could not decline assignment.'); }
                  finally { setBusy(false); }
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
              >
                Decline
              </button>
            </div>
          </section>
        )}

        {/* Store Material Status Banner */}
        {materialStatus && (
          <div className={`rounded-xl border p-3 ${materialStatus === 'Issued' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
            <p className="font-bold">
              {materialStatus === 'Issued'
                ? `Store Issued Material (${wf.materialRequest?.issuedBy || 'Store'}) — You can now complete & close the call.`
                : 'Material Request Sent to Store — Waiting for Store to issue items.'}
            </p>
            {wf.materialRequest?.items?.length ? (
              <p className="mt-1 text-[11px]">
                Items: {wf.materialRequest.items.map((i) => `${i.name} (x${i.qty})`).join(', ')}
              </p>
            ) : null}
          </div>
        )}

        {canUpdate && call.status !== 'Resolved' && (
          <>
            {/* Mode Switcher Pills */}
            <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
              {[
                { key: 'choose', label: '1. Phone / Onsite' },
                { key: 'onsite', label: '2. Onsite & Estimate' },
                { key: 'close_onsite', label: '3. Photo, Sign & Close' },
                { key: 'material', label: 'Material Required (Store)' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setMode(t.key as Mode)}
                  className={`flex-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                    mode === t.key ? 'bg-slate-900 text-white shadow' : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {mode === 'choose' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMode('phone')}
                  className="flex flex-col items-start gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-left hover:bg-emerald-50"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white"><Phone className="h-4 w-4" /></span>
                  <span className="text-sm font-bold text-slate-900">Clear Over Phone</span>
                  <span className="text-[11px] text-slate-600">Solved remotely over phone call? Close ticket immediately.</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('onsite')}
                  className="flex flex-col items-start gap-1.5 rounded-2xl border border-sky-200 bg-sky-50/60 p-4 text-left hover:bg-sky-50"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600 text-white"><MapPin className="h-4 w-4" /></span>
                  <span className="text-sm font-bold text-slate-900">Plan Onsite Visit</span>
                  <span className="text-[11px] text-slate-600">Schedule visit, note problem observed, prepare Estimate PDF & close.</span>
                </button>
              </div>
            )}

            {mode === 'phone' && (
              <div className="space-y-3 rounded-2xl border border-emerald-200 bg-white p-4">
                <h4 className="font-bold text-slate-900">Close Over Phone</h4>
                <textarea
                  rows={3}
                  value={phoneNote}
                  onChange={(e) => setPhoneNote(e.target.value)}
                  placeholder="Enter phone resolution details..."
                  className={moduleField}
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void closeOverPhone()}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  Close Ticket Over Phone
                </button>
              </div>
            )}

            {mode === 'onsite' && (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                <h4 className="font-bold text-slate-900">Onsite Visit, Problem Observed & Estimate</h4>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="font-semibold text-slate-700">Visit Date<input type="date" value={visitDate} onChange={(e) => setVisitDate(e.target.value)} className={moduleField} /></label>
                  <label className="font-semibold text-slate-700">Visit Time<input type="time" value={visitTime} onChange={(e) => setVisitTime(e.target.value)} className={moduleField} /></label>
                </div>
                <label className="block font-semibold text-slate-700">
                  Problem Observed Onsite
                  <textarea rows={2} value={problemObserved} onChange={(e) => setProblemObserved(e.target.value)} placeholder="Describe fault / observation..." className={moduleField} />
                </label>

                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">Estimate Items (Optional)</span>
                    <button
                      type="button"
                      onClick={() => setEstimateItems([...estimateItems, { name: '', qty: 1, rate: 0, gstPercent: 18 }])}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white"
                    >
                      <Plus className="h-3 w-3" /> Add Item
                    </button>
                  </div>
                  {estimateItems.map((it, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-1.5">
                      <input value={it.name} onChange={(e) => { const n = [...estimateItems]; n[idx].name = e.target.value; setEstimateItems(n); }} placeholder="Part / Service" className="col-span-5 h-8 rounded-lg border border-slate-200 bg-white px-2" />
                      <input type="number" min={1} value={it.qty} onChange={(e) => { const n = [...estimateItems]; n[idx].qty = Math.max(1, Number(e.target.value) || 1); setEstimateItems(n); }} placeholder="Qty" className="col-span-2 h-8 rounded-lg border border-slate-200 bg-white px-2 text-center" />
                      <input type="number" min={0} value={it.rate} onChange={(e) => { const n = [...estimateItems]; n[idx].rate = Math.max(0, Number(e.target.value) || 0); setEstimateItems(n); }} placeholder="Rate" className="col-span-2 h-8 rounded-lg border border-slate-200 bg-white px-2" />
                      <input type="number" min={0} max={28} value={it.gstPercent} onChange={(e) => { const n = [...estimateItems]; n[idx].gstPercent = Math.max(0, Number(e.target.value) || 0); setEstimateItems(n); }} placeholder="GST%" className="col-span-2 h-8 rounded-lg border border-slate-200 bg-white px-2" />
                      <button type="button" onClick={() => setEstimateItems(estimateItems.filter((_, i) => i !== idx))} className="col-span-1 flex h-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-bold text-slate-800">Estimated Total: {fmtMoney(estimateTotal)}</span>
                    <button
                      type="button"
                      onClick={() => void downloadServiceEstimatePdf(call, { problemObserved, items: estimateItems.filter((i) => i.name.trim()), notes: estimateNotes })}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 hover:bg-slate-100"
                    >
                      <Receipt className="h-3.5 w-3.5" /> Download Estimate PDF
                    </button>
                  </div>
                  <input value={estimateNotes} onChange={(e) => setEstimateNotes(e.target.value)} placeholder="Estimate remarks / terms..." className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2" />
                </div>

                <div className="flex flex-wrap justify-between gap-2">
                  <button type="button" onClick={() => setMode('material')} className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 font-bold text-amber-800">
                    <Package className="h-3.5 w-3.5" /> Material Required (Store)
                  </button>
                  <button type="button" disabled={busy} onClick={() => void saveOnsiteAndEstimate()} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-4 font-bold text-white hover:bg-black disabled:opacity-50">
                    {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                    Save Onsite & Proceed to Close
                  </button>
                </div>
              </div>
            )}

            {mode === 'material' && (
              <div className="space-y-3 rounded-2xl border border-amber-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900">Request Material from Store</h4>
                    <p className="text-[11px] text-slate-500">These items will appear directly in Store Management. Once issued, you can close this call.</p>
                  </div>
                  <button type="button" onClick={() => setMaterialItems([...materialItems, { name: '', qty: 1, note: '' }])} className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white">
                    <Plus className="h-3 w-3" /> Add Item
                  </button>
                </div>
                {materialItems.map((m, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-1.5">
                    <input value={m.name} onChange={(e) => { const n = [...materialItems]; n[idx].name = e.target.value; setMaterialItems(n); }} placeholder="Spare part / material name" className="col-span-6 h-8 rounded-lg border border-slate-200 px-2" />
                    <input type="number" min={1} value={m.qty} onChange={(e) => { const n = [...materialItems]; n[idx].qty = Math.max(1, Number(e.target.value) || 1); setMaterialItems(n); }} placeholder="Qty" className="col-span-2 h-8 rounded-lg border border-slate-200 px-2 text-center" />
                    <input value={m.note || ''} onChange={(e) => { const n = [...materialItems]; n[idx].note = e.target.value; setMaterialItems(n); }} placeholder="Spec / note" className="col-span-3 h-8 rounded-lg border border-slate-200 px-2" />
                    <button type="button" onClick={() => setMaterialItems(materialItems.filter((_, i) => i !== idx))} className="col-span-1 flex h-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
                <input value={materialNote} onChange={(e) => setMaterialNote(e.target.value)} placeholder="Urgency / store remark..." className={moduleField} />
                <div className="flex justify-end gap-2">
                  <button type="button" disabled={busy} onClick={() => void submitMaterialRequest()} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-amber-600 px-4 font-bold text-white hover:bg-amber-700 disabled:opacity-50">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />}
                    Send Material Request to Store
                  </button>
                </div>
              </div>
            )}

            {mode === 'close_onsite' && (
              <div className="space-y-3 rounded-2xl border border-teal-200 bg-white p-4">
                <h4 className="font-bold text-slate-900">Final Closure: Photo Proof, Signature & Share Report</h4>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">1. Job Photo Proof *</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 font-bold text-slate-800 hover:bg-slate-100">
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                      {photoProofUrl ? 'Change Photo' : 'Take / Upload Photo'}
                      <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void uploadPhoto(e.target.files?.[0])} />
                    </label>
                    {photoProofUrl && <img src={photoProofUrl} alt="Job proof" className="h-14 w-20 rounded-lg border border-slate-200 object-cover" />}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="font-semibold text-slate-700">2. Customer Signature *</label>
                    <button type="button" onClick={clearCanvas} className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600"><Eraser className="h-3 w-3" /> Clear</button>
                  </div>
                  <input value={signedByName} onChange={(e) => setSignedByName(e.target.value)} placeholder="Customer / Hospital Signer Name" className="mb-2 h-8 w-full rounded-lg border border-slate-200 px-2.5" />
                  {signatureUrl ? (
                    <img src={signatureUrl} alt="Customer signature" className="h-24 w-full rounded-xl border border-slate-200 bg-slate-50 object-contain p-2" />
                  ) : (
                    <canvas
                      ref={canvasRef}
                      width={520}
                      height={140}
                      className="h-28 w-full touch-none rounded-xl border border-dashed border-slate-400 bg-slate-50 cursor-crosshair"
                      onPointerDown={(e) => {
                        drawingRef.current = true;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        const r = e.currentTarget.getBoundingClientRect();
                        const ctx = e.currentTarget.getContext('2d');
                        if (!ctx) return;
                        ctx.beginPath();
                        ctx.moveTo((e.clientX - r.left) * 520 / r.width, (e.clientY - r.top) * 140 / r.height);
                        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
                      }}
                      onPointerMove={(e) => {
                        if (!drawingRef.current) return;
                        const r = e.currentTarget.getBoundingClientRect();
                        const ctx = e.currentTarget.getContext('2d');
                        ctx?.lineTo((e.clientX - r.left) * 520 / r.width, (e.clientY - r.top) * 140 / r.height);
                        ctx?.stroke();
                      }}
                      onPointerUp={() => { drawingRef.current = false; }}
                    />
                  )}
                </div>

                <label className="block font-semibold text-slate-700">
                  Closure Note
                  <textarea rows={2} value={closureNote} onChange={(e) => setClosureNote(e.target.value)} placeholder="Work completed summary..." className={moduleField} />
                </label>

                <div className="flex flex-wrap justify-between gap-2 pt-1">
                  <button type="button" onClick={() => void shareReportToClient()} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 font-bold text-slate-800 hover:bg-slate-50">
                    <Share2 className="h-4 w-4" /> Download & Share Report
                  </button>
                  <button type="button" disabled={busy || uploading} onClick={() => void closeWithProofAndSignature()} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-teal-600 px-4 font-bold text-white shadow hover:bg-teal-700 disabled:opacity-50">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    Close Call
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {call.status === 'Resolved' && (
          <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
            <p className="font-bold text-emerald-900">Call Resolved ({wf.phone?.canClosePhone ? 'Closed Over Phone' : 'Closed Onsite'})</p>
            <p className="text-slate-700">{wf.report?.closureNote || wf.phone?.resolutionNote || call.notes || 'Completed'}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              {wf.estimate?.items?.length ? (
                <button type="button" onClick={() => void downloadServiceEstimatePdf(call, { estimateNo: wf.estimate?.estimateNo, problemObserved: wf.observation?.problemObserved, items: wf.estimate?.items || [], notes: wf.estimate?.details })} className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-800">
                  <Download className="h-3.5 w-3.5" /> Estimate PDF
                </button>
              ) : null}
              <button type="button" onClick={() => void shareReportToClient()} className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 font-bold text-white">
                <Share2 className="h-3.5 w-3.5" /> Share / Download Report
              </button>
            </div>
          </div>
        )}
      </div>
    </ModuleDialog>
  );
}
