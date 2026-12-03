import type { OrthoStage } from './erpApi';

/**
 * The orthopaedic implant case runs through four operational stages that mirror
 * the printed "Orthopedic Implant Stage-Wise Workflow & Format" sheet:
 *
 *   1. Call Register            → request logged, stock reserved
 *   2. Delivery with Challan    → implants dispatched & received at hospital
 *   3. Pickup & Consumed        → post-surgery consumption / return recorded
 *   4. Confirm Billing & Close  → invoice raised (or not) and case closed
 *
 * The stored `stage` has more granular values for backward compatibility, so
 * each one maps onto the four-stage sheet below.
 */
export const STAGE_META: { key: OrthoStage; step: number; label: string; short: string; tone: string }[] = [
  { key: 'requested', step: 1, label: '1. Call Register', short: 'Call Register', tone: 'bg-sky-50 text-sky-700 border-sky-200' },
  { key: 'handover_confirmed', step: 2, label: '2. Delivery with Challan', short: 'Delivery', tone: 'bg-teal-50 text-teal-700 border-teal-200' },
  { key: 'reconciled', step: 3, label: '3. Pickup & Consumed', short: 'Pickup', tone: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  { key: 'closed', step: 4, label: '4. Billing & Close', short: 'Closed', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
];

export const stageInfo = (stage: OrthoStage) => {
  const current = stage === 'consumed' ? 'handover_confirmed' : stage === 'billed' ? 'reconciled' : stage;
  return STAGE_META.find((item) => item.key === current) || STAGE_META[0];
};

/** Number of stage forms already completed for a case (1–4). */
export const completedStep = (stage: OrthoStage) => stageInfo(stage).step;

/** The stage form that still has to be filled in, or null once the case is closed. */
export const pendingStep = (stage: OrthoStage) => {
  const done = completedStep(stage);
  return done >= 4 ? null : done + 1;
};

/** The stored stage a given stage form advances the case to. */
export const stageOfStep = (step: number): OrthoStage | null =>
  STAGE_META.find((s) => s.step === step)?.key ?? null;

export const EXCEPTIONS = [
  'None',
  'Surgery Postponed',
  'Cancelled',
  'Partial Dispatch',
  'Missing Tray/Part',
  'Damaged Seal/Item',
  'Unconfirmed Handover',
];
