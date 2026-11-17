import { SkeletonBlock } from './LoadingSkeleton';
﻿import React, { useEffect, useState } from 'react';
import { Target as TargetIcon, TrendingUp, ChevronRight } from 'lucide-react';
import { erpApi, type Target } from './erpApi';
import { CustomSelect } from './CustomSelect';

export function OverviewTargets({ userId, onOpen }: { userId?: string; onOpen: () => void }) {
  const [rows, setRows] = useState<Target[] | null>(null);
  const [selectedId, setSelectedId] = useState('');
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true, pending = false;
    setRows(null); setError('');
    const load = async () => {
      if (!userId || pending || document.visibilityState === 'hidden') return;
      pending = true;
      try {
        const result = await erpApi.targets(userId);
        if (active) { setRows(result.rows.filter(row => String(row.employeeId || '') === userId)); setError(''); }
      } catch { if (active) setError('Could not load your target and actual.'); }
      finally { pending = false; }
    };
    void load();
    const timer = window.setInterval(() => { void load(); }, 60000);
    const visible = () => { if (document.visibilityState === 'visible') void load(); };
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('focus', visible);
    return () => { active = false; clearInterval(timer); document.removeEventListener('visibilitychange', visible); window.removeEventListener('focus', visible); };
  }, [userId, retry]);
  const selected = rows?.find(row => row._id === selectedId) || rows?.find(row => row.period === 'monthly' && row.metric === 'amount') || rows?.find(row => row.metric === 'amount') || rows?.[0];
  const periods = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly' };
  const detail = selected ? periods[selected.period] + ' · ' + (selected.metric === 'amount' ? 'Order Amount' : 'New Clients') : error ? 'Unavailable' : rows ? 'No target assigned' : 'Loading...';
  const format = (value: number) => new Intl.NumberFormat('en-IN', selected?.metric === 'amount' ? { style: 'currency', currency: 'INR', maximumFractionDigits: 2 } : { maximumFractionDigits: 0 }).format(value);
  return <>
    {rows && rows.length > 1 && <div className="col-span-2 min-w-0"><CustomSelect ariaLabel="Overview target period and metric" value={selected?._id || ''} onChange={setSelectedId} options={rows.map(row => ({ value: row._id, label: periods[row.period] + ' · ' + (row.metric === 'amount' ? 'Order Amount' : 'New Clients') }))} /></div>}
    {([{ label: 'Target', field: 'target', icon: TargetIcon, tone: 'bg-amber-100 text-amber-800' }, { label: 'Actual', field: 'actual', icon: TrendingUp, tone: 'bg-emerald-100 text-emerald-800' }] as const).map(({ label, field, icon: Icon, tone }) => <button type="button" key={field} title={label + ': ' + detail} aria-label={'Open my ' + label.toLowerCase()} onClick={onOpen} className="group relative min-w-0 cursor-pointer rounded-2xl border border-slate-300 bg-slate-100 p-2.5 text-left shadow-sm transition-all hover:border-teal-600 hover:bg-teal-50 hover:shadow-md active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:rounded-3xl sm:p-4">
      <ChevronRight aria-hidden="true" className="absolute right-2 top-3 h-3.5 w-3.5 text-slate-500 sm:right-3 sm:top-4" />
      <span className={'inline-flex h-7 w-7 items-center justify-center rounded-lg sm:h-10 sm:w-10 sm:rounded-xl ' + tone}><Icon className="h-4 w-4 sm:h-5 sm:w-5" /></span>
      <p className="mt-1.5 break-words text-xl font-bold leading-tight tabular-nums text-slate-900 [overflow-wrap:anywhere] sm:mt-3 sm:text-2xl">{!rows && !error ? <SkeletonBlock className="h-6 w-20 max-w-full align-middle" /> : selected ? format(selected[field]) : '—'}</p>
      <p className="mt-0.5 text-[11px] font-semibold leading-4 text-slate-700 sm:mt-1 sm:text-xs">{label}</p>
      <p className="mt-1 break-words text-[9px] font-medium leading-3 text-slate-600 sm:text-[10px]">{!rows && !error ? <SkeletonBlock className="h-2 w-24 max-w-full" /> : detail}</p>
    </button>)}
    {error && <p role="alert" className="col-span-2 rounded-xl bg-red-50 p-3 text-xs text-red-800">{error}<button type="button" onClick={() => setRetry(v => v + 1)} className="ml-2 min-h-9 font-semibold underline">Retry</button></p>}
  </>;
}
