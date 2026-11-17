import { SkeletonBlock } from './LoadingSkeleton';
import React from 'react';
export function DirectoryStat({ label, value, icon: Icon, tone = 'from-[#2b2b2b] to-black', description, loading = false }: {
  label: string; value: string; icon: React.ComponentType<{ className?: string }>; tone?: string; description: string; loading?: boolean;
}) {
  return <div className="erp-directory-stat group relative overflow-hidden rounded-3xl border border-slate-300 bg-gradient-to-br from-white to-slate-100 px-4 py-3 shadow-[0_4px_20px_-12px_rgba(15,23,42,0.18)] sm:px-5">
    <div aria-hidden="true" className={`absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-gradient-to-r ${tone} opacity-70`} /><div aria-hidden="true" className={`pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-gradient-to-br ${tone} opacity-[0.04]`} />
    <div className="relative flex items-start justify-between gap-2"><div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-700 sm:text-xs">{label}</p><p className="mt-1.5 break-words text-2xl font-semibold leading-tight tracking-tight text-slate-950 tabular-nums sm:text-3xl">{loading ? <SkeletonBlock className="h-7 w-24 max-w-full align-middle sm:h-8" /> : value}</p></div><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-md sm:h-12 sm:w-12`}><Icon className="h-5 w-5" /></span></div>
    <p className="relative mt-2 hidden border-t border-slate-300 pt-1.5 text-xs font-medium leading-4 text-slate-700 sm:block">{description}</p>
  </div>;
}
