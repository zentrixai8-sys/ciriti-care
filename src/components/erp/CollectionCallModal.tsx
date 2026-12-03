import React, { useEffect, useState } from 'react';
import { FileText, RotateCcw, X } from 'lucide-react';
import { erpApi, fmtDate, fmtMoney, type ContractCollectionCall } from './erpApi';
import {
  collectionCompletedStep, collectionPendingStep, collectionStageInfo, collectionStageOfStep,
} from './collectionStages';
import {
  CollectionCycleHistory,
  CollectionStage1Summary, CollectionStage2Summary, CollectionStage2VisitForm,
  CollectionStage3OutcomeForm, CollectionStage3Summary, CollectionStepper,
  type CollectionStage2Payload, type CollectionStage3Payload,
} from './CollectionStageForms';

/**
 * Hosts the three stage-wise forms for one collection call. Only the stage that
 * is due is editable; earlier stages read back as record sheets. Choosing
 * "Reschedule" at Stage 3 sends the call back to Stage 1 as a new cycle.
 */
export const CollectionCallModal: React.FC<{
  call: ContractCollectionCall;
  userName: string;
  onClose: () => void;
  onUpdated: (updated: ContractCollectionCall) => Promise<void>;
}> = ({ call, userName, onClose, onUpdated }) => {
  const done = collectionCompletedStep(call.stage);
  const pending = collectionPendingStep(call.stage);
  const isClosed = call.stage === 'closed';

  const [viewing, setViewing] = useState(pending ?? 3);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    setViewing(collectionPendingStep(call.stage) ?? 3);
  }, [call.stage, call.cycle]);

  const advance = async (step: number, payload: Record<string, unknown>) => {
    const stage = collectionStageOfStep(step);
    if (!stage) return;
    setBusy(true); setErr('');
    try {
      const res = await erpApi.updateCollectionCallStage(call._id, { stage, ...payload });
      await onUpdated(res.row);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save this stage');
    } finally {
      setBusy(false);
    }
  };

  const submitStage2 = (v: CollectionStage2Payload) => advance(2, { ...v });
  const submitStage3 = (v: CollectionStage3Payload) => advance(3, { ...v });

  const renderStage = () => {
    if (viewing === 1) return <CollectionStage1Summary call={call} />;
    if (viewing === 2) {
      return done >= 2
        ? <CollectionStage2Summary call={call} />
        : <CollectionStage2VisitForm call={call} userName={userName} busy={busy} error={err} onSubmit={submitStage2} />;
    }
    return isClosed
      ? <CollectionStage3Summary call={call} />
      : <CollectionStage3OutcomeForm call={call} userName={userName} busy={busy} error={err} onSubmit={submitStage3} />;
  };

  const viewingRecordSheet = viewing === 1 || (viewing === 2 && done >= 2) || (viewing === 3 && isClosed);
  const balance = Math.max(0, (call.outstandingAmount || 0) - (call.totalCollected || 0));

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-black text-teal-700">{call.callNo}</span>
              <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${collectionStageInfo(call.stage).tone}`}>
                {collectionStageInfo(call.stage).label}
              </span>
              {(call.cycle || 1) > 1 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                  <RotateCcw className="h-3 w-3" /> Cycle {call.cycle}
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {call.customerName} · Outstanding {fmtMoney(call.outstandingAmount || 0)}
              {(call.totalCollected || 0) > 0 && ` · Collected ${fmtMoney(call.totalCollected)}`}
              {!isClosed && ` · Balance ${fmtMoney(balance)}`}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close collection call"
            className="shrink-0 rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Stage navigator */}
        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3">
          <CollectionStepper current={pending ?? 3} closed={isClosed} viewing={viewing} onView={setViewing} />
          <p className="mt-2 text-center text-[10px] font-semibold text-slate-500">
            {isClosed
              ? 'Collection complete — every stage sheet below is a read-only record.'
              : `Stage ${pending} is due${(call.cycle || 1) > 1 ? ` for cycle ${call.cycle}` : ''}. Completed stages open as read-only record sheets.`}
          </p>
        </div>

        {/* Active stage form or completed record sheet */}
        <div className="flex-1 overflow-y-auto">
          {viewingRecordSheet && err && (
            <p role="alert" className="mx-5 mt-5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{err}</p>
          )}
          {renderStage()}

          <CollectionCycleHistory call={call} />

          {/* Audit timeline */}
          {call.timeline && call.timeline.length > 0 && (
            <div className="mx-5 mb-5 text-xs">
              <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <FileText className="h-3.5 w-3.5" /> Audit Timeline
              </p>
              <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                {[...call.timeline].reverse().map((ev, i) => (
                  <div key={i} className="flex items-start justify-between gap-2 text-[11px]">
                    <div>
                      <span className="font-bold text-slate-800">{ev.action}</span>
                      <span className="text-slate-500"> · by {ev.by}</span>
                      {ev.cycle ? <span className="text-slate-400"> · cycle {ev.cycle}</span> : null}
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
