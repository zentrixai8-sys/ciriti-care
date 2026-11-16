import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Target as TargetIcon, Plus, X, Pencil, Trash2, Loader2, RefreshCw,
  IndianRupee, UsersRound, TrendingUp, CheckCircle2, CalendarClock, User, Building2,
  LayoutGrid, List,
} from 'lucide-react';
import { erpApi, fmtMoney, type ErpUser, type EmployeeOption, type Target, type TargetPeriod, type TargetMetric } from './erpApi';
import { CustomSelect } from './CustomSelect';

const EASE = [0.2, 0.8, 0.25, 1] as const;

const PERIODS: { key: TargetPeriod; label: string }[] = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'yearly', label: 'Yearly' },
];
const METRICS: { key: TargetMetric; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'amount', label: 'Order Amount', icon: IndianRupee },
  { key: 'clients', label: 'New Clients', icon: UsersRound },
];

const periodLabel = (p: TargetPeriod) => PERIODS.find((x) => x.key === p)?.label || p;
const fmtMetric = (metric: TargetMetric, value: number) =>
  metric === 'amount' ? fmtMoney(value) : `${Math.round(value).toLocaleString('en-IN')} clients`;

const GLASS = 'rounded-[1.75rem] bg-white/70 ring-1 ring-black/[0.05] backdrop-blur-xl';

// ── Table view ──
const TargetsTable: React.FC<{
  rows: Target[];
  admin: boolean;
  userId?: string;
  busyId: string;
  onEdit: (t: Target) => void;
  onRemove: (t: Target) => void;
}> = ({ rows, admin, userId, busyId, onEdit, onRemove }) => (
  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className={`overflow-hidden ${GLASS}`}>
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="border-b border-slate-200/70 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <th className="px-4 py-3">Metric</th>
            <th className="px-4 py-3">Period</th>
            <th className="px-4 py-3">Assignee</th>
            <th className="px-4 py-3 text-right">Actual</th>
            <th className="px-4 py-3 text-right">Target</th>
            <th className="px-4 py-3 w-[180px]">Progress</th>
            {admin && <th className="px-4 py-3 text-right">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => {
            const Icon = METRICS.find((m) => m.key === t.metric)?.icon || IndianRupee;
            const done = t.pct >= 100;
            const mine = !admin && t.employeeId === userId;
            return (
              <tr key={t._id} className="border-b border-slate-100 last:border-0 hover:bg-white/60">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#3a3a3a] to-[#1f1f1f] text-[#f6d55c]"><Icon className="h-3.5 w-3.5" /></span>
                    <span className="font-semibold text-slate-800">{t.metric === 'amount' ? 'Order Amount' : 'New Clients'}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    <CalendarClock className="h-3 w-3" /> {periodLabel(t.period)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${t.employeeId ? 'bg-sky-50 text-sky-700' : 'bg-slate-100 text-slate-500'}`}>
                    {t.employeeId ? <User className="h-3 w-3" /> : <Building2 className="h-3 w-3" />}
                    {mine ? 'You' : (t.employeeId ? (t.employeeName || 'Employee') : 'Company-wide')}
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-800">{fmtMetric(t.metric, t.actual)}</td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-500">{fmtMetric(t.metric, t.target)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200/70">
                      <div className={`h-full rounded-full ${done ? 'bg-gradient-to-r from-emerald-400 to-emerald-600' : 'bg-gradient-to-r from-[#f6d55c] to-[#e8a33d]'}`} style={{ width: `${Math.min(t.pct, 100)}%` }} />
                    </div>
                    <span className={`shrink-0 text-xs font-bold tabular-nums ${done ? 'text-emerald-600' : 'text-[#8a6500]'}`}>{t.pct}%</span>
                  </div>
                </td>
                {admin && (
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => onEdit(t)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700" title="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                      <button onClick={() => onRemove(t)} disabled={busyId === t._id} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600" title="Delete">
                        {busyId === t._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </motion.div>
);

export const TargetsPage: React.FC<{ user?: ErpUser; admin?: boolean }> = ({ user, admin = true }) => {
  const reduceMotion = useReducedMotion();
  const [rows, setRows] = useState<Target[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState<'cards' | 'table'>('table');
  const [isMobile, setIsMobile] = useState(false);
  const [filterEmp, setFilterEmp] = useState<string>('');     // '' = all, '__company' = company-wide, else employeeId
  const [filterPeriod, setFilterPeriod] = useState<'' | TargetPeriod>('');
  // On phones the wide table can't fit — always fall back to stacked cards.
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  const effectiveView: 'cards' | 'table' = isMobile ? 'cards' : view;

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Target | null>(null);
  const [period, setPeriod] = useState<TargetPeriod>('monthly');
  const [metric, setMetric] = useState<TargetMetric>('amount');
  const [empId, setEmpId] = useState<string>('');        // '' = company-wide
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [formError, setFormError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = admin ? await erpApi.targets() : await erpApi.targets(user?.id);
      setRows(res.rows || []);
    } catch {
      setError('Could not load targets. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [admin, user?.id]);
  useEffect(() => {
    if (!admin) return;
    erpApi.employees().then((r) => setEmployees(r.rows || [])).catch(() => { /* dropdown stays empty */ });
  }, [admin]);

  const openNew = () => {
    setEditing(null);
    setPeriod('monthly'); setMetric('amount'); setEmpId(''); setValue(''); setNote('');
    setFormError('');
    setFormOpen(true);
  };
  const openEdit = (t: Target) => {
    setEditing(t);
    setPeriod(t.period); setMetric(t.metric); setEmpId(t.employeeId || ''); setValue(String(t.target)); setNote(t.note || '');
    setFormError('');
    setFormOpen(true);
  };

  const submit = async () => {
    const target = Number(value);
    if (!isFinite(target) || target <= 0) { setFormError('Enter a valid target greater than 0.'); return; }
    setSaving(true); setFormError('');
    try {
      if (editing) {
        await erpApi.updateTarget(editing._id, { target, note });
      } else {
        const employeeName = empId ? (employees.find((e) => e._id === empId)?.name || '') : '';
        await erpApi.saveTarget({ period, metric, target, note, employeeId: empId || null, employeeName });
      }
      setFormOpen(false);
      await load();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not save target.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (t: Target) => {
    if (!window.confirm(`Delete this ${periodLabel(t.period).toLowerCase()} ${t.metric === 'amount' ? 'order-amount' : 'new-clients'} target?`)) return;
    setBusyId(t._id);
    try { await erpApi.deleteTarget(t._id); await load(); }
    catch { setError('Could not delete target.'); }
    finally { setBusyId(''); }
  };

  const filtered = useMemo(() => rows.filter((r) => {
    if (filterPeriod && r.period !== filterPeriod) return false;
    if (filterEmp === '__company' && r.employeeId) return false;
    if (filterEmp && filterEmp !== '__company' && r.employeeId !== filterEmp) return false;
    return true;
  }), [rows, filterEmp, filterPeriod]);

  const summary = useMemo(() => {
    const met = filtered.filter((r) => r.pct >= 100).length;
    const avg = filtered.length ? Math.round(filtered.reduce((s, r) => s + Math.min(r.pct, 100), 0) / filtered.length) : 0;
    return { total: filtered.length, met, avg };
  }, [filtered]);

  const filtersActive = !!filterEmp || !!filterPeriod;
  // Employees that actually appear in targets (for the filter dropdown).
  const assigneeOptions = useMemo(() => {
    const map = new Map<string, string>();
    rows.forEach((r) => { if (r.employeeId) map.set(r.employeeId, r.employeeName || 'Employee'); });
    return Array.from(map, ([id, name]) => ({ id, name }));
  }, [rows]);

  const alreadyExists = !editing && rows.some((r) => r.period === period && r.metric === metric && (r.employeeId || '') === empId);

  const assignLabel = (t: Target) => (t.employeeId ? (t.employeeName || 'Employee') : 'Company-wide');

  return (
    <div className="min-w-0 space-y-3 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-nowrap items-center justify-between gap-2 sm:flex-wrap sm:gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:flex-none sm:gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 sm:rounded-2xl bg-gradient-to-br from-[#3a3a3a] to-[#1f1f1f] text-[#f6d55c] shadow-md ring-1 ring-white/10">
            <TargetIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-semibold tracking-tight text-[#1f1f1f]">{admin ? 'Sales Targets' : 'My Targets'}</h2>
            <p className="mt-0.5 text-[10px] leading-4 text-slate-500 sm:text-xs">{admin ? 'Assign targets to your team and track live progress from real orders.' : 'Your assigned targets, tracked live from orders.'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* view toggle (hidden on phones — cards are forced there) */}
          <div className="hidden items-center rounded-full bg-white p-1 shadow-sm ring-1 ring-black/5 sm:flex">
            {([['cards', LayoutGrid], ['table', List]] as const).map(([v, Icon]) => (
              <button key={v} onClick={() => setView(v)} title={v === 'cards' ? 'Card view' : 'Table view'}
                className={`flex h-8 w-8 items-center justify-center rounded-full transition ${view === v ? 'bg-[#2b2b2b] text-white' : 'text-slate-500 hover:text-[#2b2b2b]'}`}>
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
          <button onClick={load} aria-label="Refresh" className="erp-refresh-icon text-slate-500" title="Refresh"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /></button>
          {admin && (
            <button onClick={openNew} className="inline-flex items-center gap-1.5 rounded-full bg-[#2b2b2b] px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-black">
              <Plus className="h-4 w-4" /> New target
            </button>
          )}
        </div>
      </div>

      {/* Summary tiles */}
      {rows.length > 0 && (
        <div className="grid grid-cols-3 gap-0 overflow-hidden rounded-2xl border border-white/80 bg-white/80 py-3 shadow-sm sm:gap-3 sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent sm:py-0 sm:shadow-none">
          {[
            { label: admin ? 'Targets set' : 'My targets', value: summary.total, icon: TargetIcon },
            { label: 'Targets met', value: summary.met, icon: CheckCircle2 },
            { label: 'Avg progress', value: `${summary.avg}%`, icon: TrendingUp },
          ].map(({ label, value: v, icon: Icon }) => (
            <div key={label} className="flex min-w-0 flex-col items-center gap-1 border-r border-slate-100 px-2 last:border-r-0 sm:flex-row sm:gap-3 sm:rounded-[1.75rem] sm:border-0 sm:bg-white/70 sm:px-4 sm:py-3 sm:ring-1 sm:ring-black/5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#f6d55c]/30 sm:h-9 sm:w-9 sm:rounded-xl text-[#8a6500]"><Icon className="h-4 w-4" /></span>
              <div className="text-center sm:text-left">
                <p className="text-lg sm:text-xl font-bold tabular-nums text-[#1f1f1f]">{v}</p>
                <p className="mt-0.5 text-[10px] leading-4 text-slate-500 sm:text-[11px]">{label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {!admin && rows.length > 0 && <div className="flex items-center gap-2 sm:hidden">
        <div role="group" aria-label="Target frequency" className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto overscroll-x-contain py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[{ key: '', label: 'All' }, ...PERIODS].map((frequency) => <button type="button" key={frequency.key} onClick={() => setFilterPeriod(frequency.key as '' | TargetPeriod)} aria-pressed={filterPeriod === frequency.key} className={`min-h-9 shrink-0 rounded-full border px-3 text-[10px] font-semibold transition-colors ${filterPeriod === frequency.key ? 'border-[#2b2b2b] bg-[#2b2b2b] text-[#f6d55c]' : 'border-slate-200/70 bg-white/70 text-slate-500'}`}>{frequency.label}</button>)}
        </div>
        <span className="shrink-0 text-[10px] text-slate-400">{filtered.length}/{rows.length}</span>
      </div>}
      {/* Filters */}
      {rows.length > 0 && (
        <div className={`${admin ? 'flex' : 'hidden sm:flex'} flex-wrap items-center gap-2`}>
          {admin && (
            <CustomSelect
              className="w-[calc(50%-0.25rem)] sm:w-48"
              value={filterEmp}
              onChange={setFilterEmp}
              options={[
                { value: '', label: 'All salespeople' },
                { value: '__company', label: 'Company-wide' },
                ...assigneeOptions.map((a) => ({ value: a.id, label: a.name })),
              ]}
            />
          )}
          <CustomSelect
            className="w-[calc(50%-0.25rem)] sm:w-44"
            value={filterPeriod}
            onChange={(v) => setFilterPeriod(v as '' | TargetPeriod)}
            options={[
              { value: '', label: 'All frequencies' },
              ...PERIODS.map((p) => ({ value: p.key, label: p.label })),
            ]}
          />
          {filtersActive && (
            <button onClick={() => { setFilterEmp(''); setFilterPeriod(''); }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-500 shadow-sm transition hover:border-slate-400 hover:text-[#2b2b2b]">
              <X className="h-3.5 w-3.5" /> Clear
            </button>
          )}
          <span className="ml-auto text-xs text-slate-400">{filtered.length} of {rows.length}</span>
        </div>
      )}

      {error && <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      {/* Target cards */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : rows.length === 0 ? (
        <div className={`${GLASS} flex flex-col items-center justify-center gap-3 py-16 text-center`}>
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f6d55c]/25 text-[#8a6500]"><TargetIcon className="h-6 w-6" /></span>
          <div>
            <p className="text-base font-semibold text-slate-800">{admin ? 'No targets yet' : 'No targets assigned'}</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{admin ? 'Assign a daily, weekly, monthly or yearly target for order amount or new clients — progress updates automatically from orders.' : 'Your manager hasn’t set any targets for you yet. They’ll show up here once assigned.'}</p>
          </div>
          {admin && <button onClick={openNew} className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#2b2b2b] px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-black"><Plus className="h-4 w-4" /> Create your first target</button>}
        </div>
      ) : filtered.length === 0 ? (
        <div className={`${GLASS} flex flex-col items-center justify-center gap-2 py-14 text-center`}>
          <p className="text-sm font-semibold text-slate-700">No targets match these filters</p>
          <button onClick={() => { setFilterEmp(''); setFilterPeriod(''); }} className="inline-flex items-center gap-1 text-xs font-medium text-[#8a6500] hover:underline"><X className="h-3 w-3" /> Clear filters</button>
        </div>
      ) : effectiveView === 'table' ? (
        <TargetsTable rows={filtered} admin={admin} userId={user?.id} busyId={busyId} onEdit={openEdit} onRemove={remove} />
      ) : (
        <motion.div
          initial={reduceMotion ? false : 'hidden'} animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }}
          className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          <AnimatePresence>
            {filtered.map((t) => {
              const Icon = METRICS.find((m) => m.key === t.metric)?.icon || IndianRupee;
              const pctClamped = Math.min(t.pct, 100);
              const done = t.pct >= 100;
              const remaining = Math.max(t.target - t.actual, 0);
              const mine = !admin && t.employeeId === user?.id;
              return (
                <motion.div
                  key={t._id}
                  layout
                  variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } } }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="group relative flex flex-col overflow-hidden rounded-[20px] border border-white/90 bg-white/90 p-3.5 shadow-sm transition-shadow hover:shadow-md sm:rounded-[1.75rem] sm:bg-white/70 sm:p-5"
                >
                  <div aria-hidden className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-[#f6d55c]/0 blur-2xl transition-colors duration-300 group-hover:bg-[#f6d55c]/30" />
                  {/* top row */}
                  <div className="relative flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#3a3a3a] to-[#1f1f1f] text-[#f6d55c] shadow-sm ring-1 ring-white/10">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{t.metric === 'amount' ? 'Order Amount' : 'New Clients'}</p>
                        <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                          <CalendarClock className="h-3 w-3" /> {periodLabel(t.period)}
                        </span>
                      </div>
                    </div>
                    {admin && (
                      <div className="flex items-center gap-1 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                        <button onClick={() => openEdit(t)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700" title="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                        <button onClick={() => remove(t)} disabled={busyId === t._id} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600" title="Delete">
                          {busyId === t._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* assignee */}
                  <div className="relative mt-2 sm:mt-3">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${t.employeeId ? 'bg-sky-50 text-sky-700' : 'bg-slate-100 text-slate-500'}`}>
                      {t.employeeId ? <User className="h-3 w-3" /> : <Building2 className="h-3 w-3" />}
                      {mine ? 'Assigned to you' : assignLabel(t)}
                    </span>
                  </div>

                  {/* numbers */}
                  <div className="relative mt-3 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-xl font-bold tabular-nums sm:text-2xl text-[#1f1f1f]">{fmtMetric(t.metric, t.actual)}</p>
                      <p className="text-[11px] text-slate-500">of {fmtMetric(t.metric, t.target)} target</p>
                    </div>
                    <span className={`inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 text-sm font-bold tabular-nums ${done ? 'bg-emerald-100 text-emerald-700' : 'bg-[#f6d55c]/30 text-[#8a6500]'}`}>
                      {done && <CheckCircle2 className="h-3.5 w-3.5" />}{t.pct}%
                    </span>
                  </div>

                  {/* progress bar */}
                  <div role="progressbar" aria-label={`${periodLabel(t.period)} ${t.metric === 'amount' ? 'order amount' : 'new clients'} target progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0, pctClamped)} className="relative mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 sm:h-2.5">
                    <motion.div
                      initial={reduceMotion ? false : { width: 0 }}
                      animate={{ width: `${pctClamped}%` }}
                      transition={{ duration: 0.9, ease: EASE, delay: 0.1 }}
                      className={`h-full rounded-full ${done ? 'bg-gradient-to-r from-emerald-400 to-emerald-600' : 'bg-gradient-to-r from-[#f6d55c] to-[#e8a33d]'}`}
                    />
                  </div>

                  <p className="relative mt-2 text-[10px] leading-4 text-slate-500 sm:mt-2.5 sm:text-[11px]">
                    {done
                      ? <span className="font-semibold text-emerald-600">Target achieved 🎉</span>
                      : <>{fmtMetric(t.metric, remaining)} to go</>}
                    {t.note && <span className="mt-2 block break-words border-t border-slate-100 pt-2 text-slate-400">“{t.note}”</span>}
                  </p>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Form modal (admin only) */}
      <AnimatePresence>
        {admin && formOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={() => !saving && setFormOpen(false)}
          >
            <motion.div
              initial={{ y: 30, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 20, opacity: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[1.75rem] bg-white p-6 shadow-2xl sm:rounded-[1.75rem]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-[#1f1f1f]">{editing ? 'Edit target' : 'New target'}</h3>
                <button onClick={() => !saving && setFormOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-4 w-4" /></button>
              </div>

              {/* employee */}
              <label className="mt-5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Assign to</label>
              <select
                value={empId} onChange={(e) => setEmpId(e.target.value)} disabled={!!editing}
                className={`mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#2b2b2b] ${editing ? 'cursor-not-allowed opacity-60' : ''}`}
              >
                <option value="">Company-wide (everyone)</option>
                {employees.map((e) => (
                  <option key={e._id} value={e._id}>{e.name}{e.empCode ? ` · ${e.empCode}` : ''}</option>
                ))}
              </select>

              {/* metric */}
              <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-slate-500">Metric</label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {METRICS.map(({ key, label, icon: Icon }) => (
                  <button key={key} type="button" disabled={!!editing}
                    onClick={() => setMetric(key)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${metric === key ? 'border-[#2b2b2b] bg-[#2b2b2b] text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'} ${editing ? 'cursor-not-allowed opacity-60' : ''}`}>
                    <Icon className="h-4 w-4" /> {label}
                  </button>
                ))}
              </div>

              {/* period */}
              <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-slate-500">Period</label>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {PERIODS.map(({ key, label }) => (
                  <button key={key} type="button" disabled={!!editing}
                    onClick={() => setPeriod(key)}
                    className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${period === key ? 'border-[#f6d55c] bg-[#f6d55c]/30 text-[#8a6500]' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'} ${editing ? 'cursor-not-allowed opacity-60' : ''}`}>
                    {label}
                  </button>
                ))}
              </div>
              {editing && <p className="mt-1.5 text-[11px] text-slate-400">Assignee, metric & period can’t be changed — delete and create a new one instead.</p>}

              {/* value */}
              <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Target {metric === 'amount' ? 'amount (₹)' : 'number of clients'}
              </label>
              <div className="mt-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 focus-within:border-[#2b2b2b]">
                {metric === 'amount' ? <IndianRupee className="h-4 w-4 text-slate-400" /> : <UsersRound className="h-4 w-4 text-slate-400" />}
                <input
                  type="number" min={1} value={value} onChange={(e) => setValue(e.target.value)}
                  placeholder={metric === 'amount' ? 'e.g. 500000' : 'e.g. 10'}
                  className="w-full bg-transparent py-2.5 text-sm text-slate-800 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                  autoFocus
                />
              </div>

              {/* note */}
              <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-slate-500">Note <span className="font-normal normal-case text-slate-400">(optional)</span></label>
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={120}
                placeholder="e.g. Festive season push"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#2b2b2b]" />

              {alreadyExists && (
                <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-700">A {periodLabel(period).toLowerCase()} {metric === 'amount' ? 'order-amount' : 'new-clients'} target for this assignee already exists — saving will replace it.</p>
              )}
              {formError && <p className="mt-3 text-sm text-red-600">{formError}</p>}

              <button onClick={submit} disabled={saving}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#2b2b2b] py-3 text-sm font-semibold text-white shadow-md transition hover:bg-black disabled:opacity-60">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <TargetIcon className="h-4 w-4" />}
                {editing ? 'Save changes' : 'Set target'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TargetsPage;
