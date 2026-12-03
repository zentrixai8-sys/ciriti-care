import type { CollectionStage } from './erpApi';

/**
 * Contract Collection Call runs through three stage-wise steps:
 *
 *   1. Plan Visit by Own     → stage 'planned'
 *   2. Visit Customer / Site → stage 'visited'
 *   3. Outcome: Close or Reschedule?
 *        Close      → stage 'closed'  (collection complete)
 *        Reschedule → back to stage 'planned' with a new date (next cycle)
 */
export const COLLECTION_STAGE_META: {
  key: CollectionStage; step: number; label: string; short: string; tone: string;
}[] = [
  { key: 'planned', step: 1, label: '1. Plan Visit by Own', short: 'Planned', tone: 'bg-slate-100 text-slate-700 border-slate-300' },
  { key: 'visited', step: 2, label: '2. Visit Customer / Site', short: 'Visited', tone: 'bg-sky-50 text-sky-700 border-sky-200' },
  { key: 'closed', step: 3, label: '3. Close (Collection Complete)', short: 'Closed', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
];

export const collectionStageInfo = (stage: CollectionStage) =>
  COLLECTION_STAGE_META.find((s) => s.key === stage) || COLLECTION_STAGE_META[0];

/** Number of stage forms completed for the current cycle (1–3). */
export const collectionCompletedStep = (stage: CollectionStage) => collectionStageInfo(stage).step;

/** The stage form still to be filled, or null once the call is closed. */
export const collectionPendingStep = (stage: CollectionStage) => {
  const done = collectionCompletedStep(stage);
  return done >= 3 ? null : done + 1;
};

/** The stored stage a given stage form advances the call to. */
export const collectionStageOfStep = (step: number): CollectionStage | null =>
  COLLECTION_STAGE_META.find((s) => s.step === step)?.key ?? null;

export const COLLECTION_PRIORITIES = ['Normal', 'Urgent', 'Critical'] as const;

export const COLLECTION_PAY_MODES = ['None', 'Cash', 'Cheque', 'NEFT / RTGS', 'UPI', 'Adjustment'] as const;
