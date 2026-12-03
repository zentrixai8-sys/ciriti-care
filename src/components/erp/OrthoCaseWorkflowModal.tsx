import React, { useEffect, useState } from 'react';
import { AlertTriangle, Download, FileText, Share2, X } from 'lucide-react';
import { erpApi, fmtDate, type OrthoImplantCase } from './erpApi';
import { createImplantChallan } from './implantChallanPdf';
import { completedStep, EXCEPTIONS, pendingStep, stageInfo, stageOfStep } from './orthoStages';
import {
  Stage1Summary, Stage2DeliveryChallanForm, Stage2Summary,
  Stage3PickupConsumedForm, Stage3Summary, Stage4BillingCloseForm, Stage4Summary,
  StageStepper,
  type Stage2Payload, type Stage3Payload, type Stage4Payload,
} from './OrthoStageForms';

/**
 * Hosts the four stage-wise forms for one implant case. Only the stage that is
 * actually due is editable; earlier stages are shown as read-only record sheets
 * so the whole case history reads like the printed format.
 */
export const OrthoCaseWorkflowModal: React.FC<{
  orthoCase: OrthoImplantCase;
  userName: string;
  onClose: () => void;
  onUpdated: (updated: OrthoImplantCase) => Promise<void>;
}> = ({ orthoCase, userName, onClose, onUpdated }) => {
  const done = completedStep(orthoCase.stage);
  const pending = pendingStep(orthoCase.stage);
  const isClosed = orthoCase.stage === 'closed';

  const [viewing, setViewing] = useState(pending ?? 4);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [challanMessage, setChallanMessage] = useState('');

  const [exceptionFlag, setExceptionFlag] = useState(orthoCase.exceptionFlag || 'None');
  const [exceptionNote, setExceptionNote] = useState(orthoCase.exceptionNote || '');
  const [rescheduledDate, setRescheduledDate] = useState(orthoCase.surgeryDate || '');

  useEffect(() => {
    setViewing(pendingStep(orthoCase.stage) ?? 4);
  }, [orthoCase.stage]);

  const confirmedHandover = !!orthoCase.handover?.handoverConfirmedAt;
  const receiverDigits = (orthoCase.handover?.receiverPhone || '').replace(/\D/g, '');
  const whatsappRecipient =
    receiverDigits.length === 10 ? `91${receiverDigits}` : receiverDigits.length > 10 ? receiverDigits : '';

  const deliverChallan = async (share: boolean) => {
    setErr(''); setChallanMessage('');
    try {
      const file = createImplantChallan(orthoCase);
      if (share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Implant delivery challan' });
        return;
      }
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      if (share) setChallanMessage('PDF downloaded. Attach it when sending to the receiving doctor or HOD.');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setErr(error instanceof Error ? error.message : 'Could not prepare the challan.');
    }
  };

  const advance = async (step: number, payload: Record<string, unknown>) => {
    const stage = stageOfStep(step);
    if (!stage) return;
    setBusy(true); setErr('');
    try {
      const res = await erpApi.updateOrthoCaseStage(orthoCase._id, { stage, ...payload });
      await onUpdated(res.row);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save this stage');
    } finally {
      setBusy(false);
    }
  };

  const submitStage2 = (v: Stage2Payload) =>
    advance(2, { ...v, deliveryExecutive: v.deliveredBy });

  const submitStage3 = (v: Stage3Payload) =>
    advance(3, { ...v, returnPickupBy: v.pickedUpBy });

  const submitStage4 = (v: Stage4Payload) =>
    advance(4, { ...v, billingNote: v.closingRemarks });

  const saveException = async () => {
    setBusy(true); setErr('');
    try {
      const res = await erpApi.updateOrthoCaseStage(orthoCase._id, { exceptionFlag, exceptionNote, rescheduledDate });
      await onUpdated(res.row);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to save exception');
    } finally {
      setBusy(false);
    }
  };

  const renderStage = () => {
    if (viewing === 1) return <Stage1Summary orthoCase={orthoCase} />;
    if (viewing === 2) {
      return done >= 2
        ? <Stage2Summary orthoCase={orthoCase} />
        : <Stage2DeliveryChallanForm orthoCase={orthoCase} userName={userName} busy={busy} error={err} onSubmit={submitStage2} />;
    }
    if (viewing === 3) {
      return done >= 3
        ? <Stage3Summary orthoCase={orthoCase} />
        : <Stage3PickupConsumedForm orthoCase={orthoCase} userName={userName} busy={busy} error={err} onSubmit={submitStage3} />;
    }
    return isClosed
      ? <Stage4Summary orthoCase={orthoCase} />
      : <Stage4BillingCloseForm orthoCase={orthoCase} userName={userName} busy={busy} error={err} onSubmit={submitStage4} />;
  };

  const viewingCompletedStage = (viewing === 1) || (viewing <= done && !(viewing === 4 && !isClosed));

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-black text-teal-700">{orthoCase.caseNo}</span>
              <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${stageInfo(orthoCase.stage).tone}`}>
                {stageInfo(orthoCase.stage).label}
              </span>
              {orthoCase.exceptionFlag && orthoCase.exceptionFlag !== 'None' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                  <AlertTriangle className="h-3 w-3" /> {orthoCase.exceptionFlag}
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {orthoCase.hospitalName} · Dr. {orthoCase.surgeonName} · {orthoCase.surgeryType} ({fmtDate(orthoCase.surgeryDate)})
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close case" className="shrink-0 rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Stage navigator */}
        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3">
          <StageStepper current={pending ?? 4} closed={isClosed} viewing={viewing} onView={setViewing} />
          <p className="mt-2 text-center text-[10px] font-semibold text-slate-500">
            {isClosed
              ? 'Case closed — every stage sheet below is a read-only record.'
              : `Stage ${pending} is due. Completed stages open as read-only record sheets.`}
          </p>
        </div>

        {/* Active stage form or completed stage sheet */}
        <div className="flex-1 overflow-y-auto">
          {viewingCompletedStage && err && (
            <p role="alert" className="mx-5 mt-5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{err}</p>
          )}
          {renderStage()}

          {/* Challan actions once delivery is confirmed */}
          {confirmedHandover && (
            <section className="mx-5 mb-5 space-y-3 rounded-2xl border border-teal-200 bg-teal-50 p-4 text-xs">
              <div>
                <h3 className="font-bold text-teal-950">Implant Delivery Challan</h3>
                <p className="mt-1 text-slate-700">
                  {[orthoCase.challanNo, orthoCase.handover?.receiverName, orthoCase.handover?.receiverRole, '4 copies'].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void deliverChallan(false)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-teal-300 bg-white px-3 font-bold text-teal-900">
                  <Download aria-hidden="true" className="h-4 w-4" /> Download challan
                </button>
                <button type="button" onClick={() => void deliverChallan(true)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-700 px-3 font-bold text-white">
                  <Share2 aria-hidden="true" className="h-4 w-4" /> Share with doctor / HOD
                </button>
              </div>
              {challanMessage && (
                <p role="status" className="text-slate-700">
                  {challanMessage}
                  {whatsappRecipient && (
                    <> <a href={`https://wa.me/${whatsappRecipient}`} target="_blank" rel="noopener noreferrer" className="font-bold underline">Open recipient WhatsApp</a></>
                  )}
                </p>
              )}
            </section>
          )}

          {/* Exceptions & rescheduling — available at every stage */}
          <div className="mx-5 mb-5 space-y-2 rounded-2xl border border-rose-200/80 bg-rose-50/40 p-3 text-xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Exceptions, Alerts & Rescheduling</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <select value={exceptionFlag} onChange={(e) => setExceptionFlag(e.target.value)} aria-label="Exception flag"
                className="h-9 rounded-lg border border-rose-200 bg-white px-2">
                {EXCEPTIONS.map((ex) => <option key={ex} value={ex}>{ex}</option>)}
              </select>
              <input type="date" value={rescheduledDate} onChange={(e) => setRescheduledDate(e.target.value)}
                aria-label="Rescheduled surgery date" className="h-9 rounded-lg border border-rose-200 bg-white px-2" />
              <input value={exceptionNote} onChange={(e) => setExceptionNote(e.target.value)}
                placeholder="Exception / reschedule reason" className="h-9 rounded-lg border border-rose-200 bg-white px-2.5 sm:col-span-2" />
            </div>
            <div className="flex justify-end">
              <button type="button" disabled={busy} onClick={() => void saveException()}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-60">
                Save Exception / Reschedule
              </button>
            </div>
          </div>

          {/* Audit timeline */}
          {orthoCase.timeline && orthoCase.timeline.length > 0 && (
            <div className="mx-5 mb-5 text-xs">
              <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <FileText className="h-3.5 w-3.5" /> Audit Timeline
              </p>
              <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                {[...orthoCase.timeline].reverse().map((ev, i) => (
                  <div key={i} className="flex items-start justify-between gap-2 text-[11px]">
                    <div>
                      <span className="font-bold text-slate-800">{ev.action}</span>
                      <span className="text-slate-500"> · by {ev.by}</span>
                      {ev.note && <p className="text-[10px] text-slate-500">{ev.note}</p>}
                    </div>
                    <span className="shrink-0 text-[10px] text-slate-400">{fmtDate(ev.at)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
