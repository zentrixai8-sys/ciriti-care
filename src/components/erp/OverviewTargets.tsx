import { SkeletonBlock } from './LoadingSkeleton';
﻿import React, { useEffect, useId, useRef, useState } from 'react';
import { Target as TargetIcon, TrendingUp, ChevronDown, ChevronRight } from 'lucide-react';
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
    {selected && <PlanVsActualBar target={selected.target} actual={selected.actual} format={format} onOpen={onOpen} />}
    {error && <p role="alert" className="col-span-2 rounded-xl bg-red-50 p-3 text-xs text-red-800">{error}<button type="button" onClick={() => setRetry(v => v + 1)} className="ml-2 min-h-9 font-semibold underline">Retry</button></p>}
  </>;
}

// Compact plan-vs-actual bar chart shown under the Target / Actual cards.
function PlanVsActualBar({ target, actual, format, onOpen }: { target: number; actual: number; format: (value: number) => string; onOpen: () => void }) {
  const max = Math.max(1, target, actual);
  const pct = target > 0 ? Math.round((actual / target) * 100) : 0;
  const bars = [{ label: 'Plan', value: target, colour: '#d97706' }, { label: 'Actual', value: actual, colour: pct >= 100 ? '#059669' : pct >= 60 ? '#0d9488' : '#dc2626' }];
  const W = 160, H = 96, base = 70, top = 14;
  return (
    <button type="button" onClick={onOpen} aria-label="Open my target comparison" className="col-span-2 min-w-0 rounded-2xl border border-slate-300 bg-white p-3 text-left shadow-sm transition-colors hover:border-teal-600 hover:bg-teal-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:rounded-3xl">
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-slate-800">Plan vs Actual</span>
        <span className={'rounded-full px-2 py-0.5 text-[10px] font-bold ' + (pct >= 100 ? 'bg-emerald-100 text-emerald-800' : pct >= 60 ? 'bg-teal-100 text-teal-800' : 'bg-rose-100 text-rose-800')}>{pct}%</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-20 w-full overflow-visible" role="img" aria-label={`Plan ${format(target)}, actual ${format(actual)}`}>
        {bars.map((b, i) => {
          const h = (b.value / max) * (base - top);
          const x = i === 0 ? W * 0.18 : W * 0.56;
          const bw = W * 0.26;
          const y = base - h;
          return (
            <g key={b.label}>
              <rect x={x} y={y} width={bw} height={Math.max(2, h)} rx={3} fill={b.colour} />
              <text x={x + bw / 2} y={y - 3} textAnchor="middle" className="fill-slate-700 text-[8px] font-bold">{format(b.value)}</text>
              <text x={x + bw / 2} y={base + 11} textAnchor="middle" className="fill-slate-600 text-[9px] font-semibold">{b.label}</text>
            </g>
          );
        })}
        <line x1={8} y1={base} x2={W - 8} y2={base} stroke="#94a3b8" strokeWidth={1} />
      </svg>
    </button>);
}

const salesPeriods = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly' } as const;
const orderAmount = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

export function SalesTargetOverview({ onOpen }: { onOpen: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const [rows, setRows] = useState<Target[] | null>(null);
  const [period, setPeriod] = useState<Target['period']>('monthly');
  const [metric, setMetric] = useState<Target['metric']>('amount');
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (expanded) sectionRef.current?.scrollIntoView({ block: 'nearest' });
  }, [expanded]);

  useEffect(() => {
    if (!expanded) return;
    let active = true;
    let pending = false;
    const load = async () => {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const result = await erpApi.targets();
        if (active) {
          setRows(result.rows.filter(row => row.employeeId));
          setError(false);
        }
      } catch { if (active) setError(true); }
      finally { pending = false; }
    };
    void load();
    const timer = window.setInterval(load, 30000);
    window.addEventListener('focus', load);
    document.addEventListener('visibilitychange', load);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', load);
      document.removeEventListener('visibilitychange', load);
    };
  }, [expanded, retry]);

  const comparable = rows?.filter(row => row.metric === metric);
  const available = (Object.keys(salesPeriods) as Target['period'][]).filter(key => comparable?.some(row => row.period === key));
  const selected = available.includes(period) ? period : available[0] || period;
  const format = (value: number) => metric === 'amount' ? orderAmount.format(value) : value.toLocaleString('en-IN');
  const visible = comparable?.filter(row => row.period === selected).sort((a, b) => (a.employeeName || '').localeCompare(b.employeeName || ''));
  return <section ref={sectionRef} className="rounded-2xl border border-slate-200 bg-white shadow-sm">
    <h3>
      <button type="button" aria-expanded={expanded} aria-controls={panelId} onClick={() => setExpanded(value => !value)}
        className="group flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-600">
        Sales Person
        <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-aria-expanded:rotate-180" />
      </button>
    </h3>
    <div id={panelId} hidden={!expanded}>
      {expanded && <div className="border-t border-slate-200 p-4">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <CustomSelect className="w-full sm:w-44" ariaLabel="Sales target metric" value={metric} onChange={value => setMetric(value as Target['metric'])}
            options={[{ value: 'amount', label: 'Order amount' }, { value: 'clients', label: 'New clients' }]} />
          {available.length > 1 && <CustomSelect className="w-full sm:w-36" ariaLabel="Sales target period" value={selected} onChange={value => setPeriod(value as Target['period'])}
            options={available.map(value => ({ value, label: salesPeriods[value] }))} />}
          {available.length === 1 && <span className="text-sm text-slate-600">{salesPeriods[selected]}</span>}
          <button type="button" onClick={onOpen} className="min-h-10 text-sm font-semibold text-teal-700">View targets</button>
        </div>
        {error && <p role="alert" className="text-sm text-red-700">Could not refresh sales targets. <button type="button" onClick={() => setRetry(value => value + 1)} className="font-semibold underline">Retry</button></p>}
        {!rows && !error && <SkeletonBlock className="h-16 w-full" />}
        {visible && !visible.length && <p className="text-sm text-slate-600">No salesperson targets are assigned for this metric.</p>}
        {!!visible?.length && <div className="overflow-x-auto">
          <table className="w-full text-left text-sm tabular-nums">
            <caption className="sr-only">{salesPeriods[selected]} {metric === 'amount' ? 'order amount' : 'new client'} targets</caption>
            <thead className="border-b border-slate-200 text-xs text-slate-600"><tr>
              <th scope="col" className="py-2 pr-3">Salesperson</th>
              <th scope="col" className="p-2 text-right">Target</th>
              <th scope="col" className="p-2 text-right">Achievement</th>
              <th scope="col" className="p-2 text-right">Remaining</th>
            </tr></thead>
            <tbody>{visible.map(row => <tr key={row._id} className="border-b border-slate-100 last:border-0">
              <th scope="row" className="py-2 pr-3 font-semibold">{row.employeeName || 'Employee'}</th>
              <td className="whitespace-nowrap p-2 text-right">{format(row.target)}</td>
              <td className="whitespace-nowrap p-2 text-right text-emerald-800">{format(row.actual)}</td>
              <td className="whitespace-nowrap p-2 text-right">{format(Math.max(0, row.target - row.actual))}</td>
            </tr>)}</tbody>
          </table>
        </div>}
      </div>}
    </div>
  </section>;
}
