import { Package, ShieldCheck } from 'lucide-react';
import { fmtDate } from './erpApi';
import type { CallEquipmentOption } from './callTypes';

export function CallCoverageBadge({ equipment }: { equipment?: CallEquipmentOption | null }) {
  if (!equipment) return null;
  const tone = equipment.coverageStatus === 'active' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : equipment.coverageStatus === 'expired' ? 'border-red-200 bg-red-50 text-red-800' : equipment.coverageStatus === 'upcoming' ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-slate-300 bg-slate-100 text-slate-700';
  return <span title={`Coverage recorded ${fmtDate(equipment.coverageCheckedOn)}${equipment.endDate ? `; valid until ${fmtDate(equipment.endDate)}` : ''}`} className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold leading-4 ${tone}`}><ShieldCheck className="h-3 w-3 shrink-0" />{equipment.coverageLabel}</span>;
}

export function CallEquipmentDetails({ equipment, onClear, disabled }: { equipment: CallEquipmentOption; onClear?: () => void; disabled?: boolean }) {
  return <section aria-label="Registered product details" className="rounded-2xl border border-slate-300 bg-slate-50 p-3 sm:p-4">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex min-w-0 flex-1 gap-2.5"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 ring-1 ring-slate-200"><Package className="h-5 w-5" /></span><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Registered equipment</p><h3 className="mt-0.5 break-words text-sm font-bold text-slate-950">{equipment.equipmentName || 'Equipment'}</h3></div></div>
      <CallCoverageBadge equipment={equipment} />
    </div>
    <dl className="mt-3 grid min-w-0 grid-cols-2 gap-x-4 gap-y-3 text-xs">
      <div><dt className="text-slate-600">Make / brand</dt><dd className="mt-0.5 break-words font-semibold text-slate-900">{equipment.brand || 'Not recorded'}</dd></div>
      <div><dt className="text-slate-600">Serial number</dt><dd className="mt-0.5 break-all font-semibold text-slate-900">{equipment.serialNumber}</dd></div>
      <div><dt className="text-slate-600">Contract</dt><dd className="mt-0.5 font-semibold text-slate-900">{equipment.contractType || 'Not recorded'}</dd></div>
      <div><dt className="text-slate-600">Valid until</dt><dd className="mt-0.5 font-semibold text-slate-900">{equipment.endDate ? fmtDate(equipment.endDate) : 'Not recorded'}</dd></div>
    </dl>
    {equipment.startDate && <p className="mt-3 border-t border-slate-200 pt-2 text-[11px] text-slate-600">Coverage from {fmtDate(equipment.startDate)}{equipment.endDate ? ` to ${fmtDate(equipment.endDate)}` : ''}</p>}
    {onClear && <button type="button" disabled={disabled} onClick={onClear} className="mt-2 min-h-8 text-xs font-semibold text-slate-700 underline underline-offset-2 disabled:opacity-50">Clear equipment selection</button>}
  </section>;
}
