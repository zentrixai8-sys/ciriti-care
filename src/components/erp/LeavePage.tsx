import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Plus, X, Check, Loader2, CalendarDays, RefreshCw, Inbox, CalendarRange, Search, LayoutGrid, List as ListIcon, Filter, Pencil, Trash2 } from 'lucide-react';
import { erpApi, fmtDate, manageLeave, type ErpUser, type EmployeeOption } from './erpApi';
import { CustomSelect } from './CustomSelect';

const EASE = [0.2, 0.8, 0.25, 1] as const;
const LEAVE_TYPES = ['Casual', 'Sick', 'Earned', 'Unpaid', 'Other'];

interface Leave {
  _id?: string; employeeId?: string; employeeName?: string; empCode?: string;
  fromDate?: string; toDate?: string; type?: string; reason?: string; status?: string; createdAt?: string;
  halfDay?: boolean; session?: string;
  changeRequest?: { action: 'edit' | 'delete'; status: string; requestedAt?: string; reviewedAt?: string };
}

const StatusChip: React.FC<{ s?: string }> = ({ s }) => {
  const v = (s || 'pending').toLowerCase();
  const cls = v === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : v === 'rejected' ? 'bg-red-50 text-red-600 border-red-200'
      : 'bg-amber-50 text-amber-700 border-amber-200';
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold capitalize ${cls}`}><span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />{v}</span>;
};

// ── apply leave modal ──
const ApplyModal: React.FC<{ empId: string; admin?: boolean; initial?: Leave; token?: string; onClose: () => void; onApplied: () => void }> = ({ empId, admin, initial, token, onClose, onApplied }) => {
  const still = useReducedMotion();
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [forEmp, setForEmp] = useState(initial?.employeeId || (admin ? '' : empId));
  useEffect(() => {
    if (admin) erpApi.employees().then((r) => setEmployees(r.rows || [])).catch(() => { /* ignore */ });
  }, [admin]);
  const [type, setType] = useState(initial?.type || 'Casual');
  const [fromDate, setFromDate] = useState(initial?.fromDate?.slice(0, 10) || '');
  const [toDate, setToDate] = useState(initial?.toDate?.slice(0, 10) || '');
  const [halfDay, setHalfDay] = useState(initial?.halfDay || false);
  const [session, setSession] = useState(initial?.session || 'First Half');
  const [reason, setReason] = useState(initial?.reason || '');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const save = async () => {
    if (!forEmp) { setErr('Select the employee.'); return; }
    const to = halfDay ? fromDate : toDate; // half day = a single date
    if (!fromDate || !to) { setErr(halfDay ? 'Select the date.' : 'Select from and to dates.'); return; }
    if (to < fromDate) { setErr('To date cannot be before from date.'); return; }
    setSaving(true); setErr('');
    try {
      const details = { employeeId: forEmp, fromDate, toDate: to, type, reason, halfDay, session: halfDay ? session : '' };
      if (initial?._id) {
        if (admin) await manageLeave(initial._id, token, details);
        else await erpApi.requestLeaveChange(initial._id, 'edit', details);
      }
      else await erpApi.applyLeave(details);
      onApplied();
    }
    catch (e) { setErr(e instanceof Error ? e.message : 'Failed to apply.'); }
    finally { setSaving(false); }
  };
  const fld = 'min-h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-base outline-none transition-all sm:text-sm focus:border-cyan-400 focus:bg-white focus:ring-2 focus:ring-cyan-100';
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !saving && onClose()}
      className="fixed inset-0 z-[85] flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <motion.div initial={still ? false : { opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.25, ease: EASE }} onClick={(e) => e.stopPropagation()} className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <h3 className="text-lg font-bold text-slate-900">{initial ? (admin ? 'Edit leave application' : 'Request leave changes') : 'Apply for leave'}</h3>
          <button onClick={() => !saving && onClose()} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>
        <div className="space-y-4 p-5">
          {initial && !admin && <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">Changes will apply after admin approval. Your current leave stays unchanged until then.</p>}
          {admin && (
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Employee</label>
              <CustomSelect value={forEmp} onChange={setForEmp} options={[{ value: '', label: 'Select employee' }, ...employees.map((e) => ({ value: e._id, label: `${e.name}${e.empCode ? ` (${e.empCode})` : ''}` }))]} />
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Leave type</label>
            <CustomSelect value={type} onChange={setType} options={LEAVE_TYPES.map((t) => ({ value: t, label: t }))} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Duration</label>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
              {[{ v: false, l: 'Full Day' }, { v: true, l: 'Half Day' }].map((o) => (
                <button key={o.l} type="button" onClick={() => setHalfDay(o.v)}
                  className={`rounded-lg py-2 text-sm font-bold transition-colors ${halfDay === o.v ? 'bg-white text-cyan-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>{o.l}</button>
              ))}
            </div>
          </div>
          {halfDay ? (
            <div className="grid grid-cols-2 gap-4">
              <div><label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Date</label><input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className={fld} /></div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Session</label>
                <CustomSelect value={session} onChange={setSession} options={[{ value: 'First Half', label: 'First Half' }, { value: 'Second Half', label: 'Second Half' }]} />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div><label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">From</label><input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className={fld} /></div>
              <div><label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">To</label><input type="date" value={toDate} min={fromDate} onChange={(e) => setToDate(e.target.value)} className={fld} /></div>
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Reason</label>
            <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for leave…" className={fld + ' resize-none'} />
          </div>
          {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{err}</p>}
        </div>
        <div className="flex gap-3 border-t border-slate-100 p-4">
          <button onClick={() => !saving && onClose()} className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button onClick={save} disabled={saving} className="flex flex-[1.4] items-center justify-center gap-2 rounded-xl bg-cyan-600 py-2.5 text-sm font-bold text-white shadow-lg shadow-cyan-600/25 hover:bg-cyan-500 disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {initial ? (admin ? 'Save changes' : 'Send for approval') : 'Apply'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export const LeavePage: React.FC<{ user: ErpUser; admin: boolean }> = ({ user, admin }) => {
  const still = useReducedMotion();
  const empId = user.id || '';
  const [rows, setRows] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [editing, setEditing] = useState<Leave | null>(null);
  const [deleting, setDeleting] = useState<Leave | null>(null);
  const [error, setError] = useState('');
  const removeLeave = async () => {
    if (!deleting?._id) return;
    setBusyId(deleting._id); setError('');
    try {
      if (admin) { await manageLeave(deleting._id, user.pushToken); setRows((previous) => previous.filter((row) => row._id !== deleting._id)); }
      else { await erpApi.requestLeaveChange(deleting._id, 'delete'); load(); }
      setDeleting(null);
    }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not delete leave.'); }
    finally { setBusyId(''); }
  };
  const editActions = (leave: Leave) => admin && leave._id && (
    <div className="flex justify-end gap-1.5">
      <button onClick={() => setEditing(leave)} disabled={busyId === leave._id} title="Edit leave" aria-label={`Edit leave for ${leave.employeeName || 'employee'}`} className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><Pencil className="h-3.5 w-3.5" /> Edit</button>
      <button onClick={() => { setError(''); setDeleting(leave); }} disabled={busyId === leave._id} title="Delete leave" aria-label={`Delete leave for ${leave.employeeName || 'employee'}`} className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-100 bg-red-50 px-2 text-[11px] font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
    </div>
  );

  const load = () => {
    if (!admin && !empId) { setRows([]); setLoading(false); return; }
    setLoading(true); setError('');
    erpApi.leaves(admin ? undefined : empId)
      .then((r) => setRows((r.rows as Leave[]) || []))
      .catch(() => setError('Could not load leave applications. Please refresh.'))
      .finally(() => setLoading(false));
  };
  useEffect(load, [admin, empId]);
  useEffect(() => {
    if (admin) return;
    const refresh = () => { if (!document.hidden) load(); };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, [admin, empId]);

  const setStatus = async (id: string, status: string) => {
    setBusyId(id);
    try { await erpApi.updateLeave(id, status); load(); } finally { setBusyId(''); }
  };

  // ── admin: view toggle + filters ──
  const [view, setView] = useState<'grid' | 'table'>('table');
  const [q, setQ] = useState('');
  const [fStatus, setFStatus] = useState('all');
  const [fType, setFType] = useState('all');
  const [fDuration, setFDuration] = useState('all');
  const [fFrom, setFFrom] = useState('');
  const [fTo, setFTo] = useState('');
  const day = (v?: string) => { const d = new Date(v || ''); return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-CA'); };
  const shown = useMemo(() => {
    if (!admin) return rows.filter((leave) => fStatus === 'all' || (leave.status || 'pending').toLowerCase() === fStatus);
    const s = q.trim().toLowerCase();
    return rows.filter((l) => {
      if (s && ![l.employeeName, l.empCode, l.reason, l.type].some((x) => x && String(x).toLowerCase().includes(s))) return false;
      if (fStatus !== 'all' && (l.status || 'pending').toLowerCase() !== fStatus) return false;
      if (fType !== 'all' && l.type !== fType) return false;
      if (fDuration === 'half' && !l.halfDay) return false;
      if (fDuration === 'full' && l.halfDay) return false;
      // date range: keep leaves that overlap [fFrom, fTo]
      const from = day(l.fromDate), to = day(l.toDate) || from;
      if (fFrom && to < fFrom) return false;
      if (fTo && from > fTo) return false;
      return true;
    });
  }, [rows, admin, q, fStatus, fType, fDuration, fFrom, fTo]);
  const filtersOn = !!q || fStatus !== 'all' || fType !== 'all' || fDuration !== 'all' || !!fFrom || !!fTo;
  const clearFilters = () => { setQ(''); setFStatus('all'); setFType('all'); setFDuration('all'); setFFrom(''); setFTo(''); };
  const daysOf = (l: Leave) => {
    if (l.halfDay) return 0.5;
    const a = new Date(l.fromDate || ''), b = new Date(l.toDate || l.fromDate || '');
    return isNaN(a.getTime()) || isNaN(b.getTime()) ? 0 : Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
  };
  const sel = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm outline-none hover:border-slate-400 focus:border-slate-500 focus:ring-2 focus:ring-slate-200';

  return (
    <div className="min-w-0 space-y-3 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className={`${admin ? '' : 'hidden sm:block'} text-sm font-bold text-slate-800`}>{admin ? 'All leave applications' : 'My leaves'}</h3>
        <div className="flex flex-1 items-center justify-end gap-2 sm:flex-none">
          {admin && (
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button onClick={() => setView('grid')} title="Grid view" className={`rounded-lg p-1.5 transition-colors ${view === 'grid' ? 'bg-white text-cyan-700 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}><LayoutGrid className="h-4 w-4" /></button>
              <button onClick={() => setView('table')} title="Table view" className={`rounded-lg p-1.5 transition-colors ${view === 'table' ? 'bg-white text-cyan-700 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}><ListIcon className="h-4 w-4" /></button>
            </div>
          )}
          <button onClick={load} aria-label="Refresh leaves" title="Refresh" className="erp-refresh-icon text-slate-500"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /></button>
          {(
            <button onClick={() => setApplying(true)} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-cyan-600 sm:flex-none px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-cyan-600/25 transition-colors hover:bg-cyan-500"><Plus className="h-4 w-4" /> Apply Leave</button>
          )}
        </div>
      </div>

      {!admin && <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-white/80 bg-white/75 p-1.5 shadow-sm" role="group" aria-label="Filter leave status">
        {['all', 'pending', 'approved', 'rejected'].map((status) => <button key={status} aria-pressed={fStatus === status} onClick={() => setFStatus(status)} className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 transition-colors ${fStatus === status ? 'bg-[#243d4b] text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}><span className="text-base font-bold tabular-nums">{loading ? '?' : rows.filter((leave) => status === 'all' || (leave.status || 'pending').toLowerCase() === status).length}</span><span className="text-[10px] capitalize">{status === 'all' ? 'All requests' : status}</span></button>)}
      </div>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}

      {admin && (
        <div className="rounded-2xl border border-slate-300 bg-white p-3 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-50 text-[#2b2b2b]"><Filter className="h-4 w-4" /></span>
            <span className="text-sm font-bold text-slate-700">Filters</span>
            <div className="relative min-w-0 basis-full sm:min-w-[200px] sm:flex-1 sm:basis-auto sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search employee, code, reason…"
                className="w-full rounded-xl border border-slate-300 bg-slate-50/80 py-2 pl-9 pr-3 text-sm shadow-sm outline-none hover:border-slate-400 focus:border-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-200" />
            </div>
            <span className="ml-auto text-xs text-slate-500">{shown.length} of {rows.length}</span>
            {filtersOn && <button onClick={clearFilters} className="text-xs font-semibold text-cyan-700 hover:text-[#2b2b2b]">Clear</button>}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <CustomSelect value={fStatus} onChange={setFStatus} options={[{ value: 'all', label: 'All status' }, { value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }]} />
            <CustomSelect value={fType} onChange={setFType} options={[{ value: 'all', label: 'All types' }, ...LEAVE_TYPES.map((t) => ({ value: t, label: t }))]} />
            <CustomSelect value={fDuration} onChange={setFDuration} options={[{ value: 'all', label: 'Full & half day' }, { value: 'full', label: 'Full day' }, { value: 'half', label: 'Half day' }]} />
            <input type="date" value={fFrom} max={fTo || undefined} onChange={(e) => setFFrom(e.target.value)} title="From date" className={sel} />
            <input type="date" value={fTo} min={fFrom || undefined} onChange={(e) => setFTo(e.target.value)} title="To date" className={sel} />
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-36 animate-pulse rounded-2xl border border-slate-200/70 bg-white shadow-sm" />)}</div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white py-16 text-center shadow-sm"><Inbox className="mx-auto mb-2 h-8 w-8 text-slate-300" /><p className="text-sm text-slate-400">{rows.length === 0 ? 'No leave applications yet.' : 'No leaves match the filters.'}</p></div>
      ) : !admin ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1"><h3 className="text-xs font-semibold text-slate-600">Leave history</h3><span className="text-[10px] text-slate-400">{shown.length} requests</span></div>
          {shown.map((leave, index) => {
            const date = new Date(leave.fromDate || '');
            const validDate = !isNaN(date.getTime());
            const shortDate = (value?: string) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '?';
            return <motion.article key={leave._id || index} initial={still ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_2px_8px_rgba(15,23,42,0.035)]">
              <div className="flex items-start gap-3">
                <div className="flex w-12 shrink-0 flex-col items-center rounded-xl bg-slate-50 py-2 ring-1 ring-slate-100"><span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{validDate ? date.toLocaleDateString('en-IN', { month: 'short' }) : 'Leave'}</span><span className="text-xl font-bold leading-7 text-slate-800">{validDate ? date.getDate() : '?'}</span></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5"><h4 className="text-sm font-semibold text-slate-800">{leave.type || 'Leave'} leave</h4><StatusChip s={leave.status} /></div>
                  <p className="mt-1.5 text-xs font-medium text-slate-600">{shortDate(leave.fromDate)}{!leave.halfDay && leave.toDate?.slice(0, 10) !== leave.fromDate?.slice(0, 10) ? ` ? ${shortDate(leave.toDate)}` : ''}<span className="mx-1.5 text-slate-300">?</span>{daysOf(leave)} {daysOf(leave) === 1 ? 'day' : 'days'}</p>
                  {leave.halfDay && <p className="mt-1 text-[10px] text-violet-600">Half day ? {leave.session || 'First Half'}</p>}
                  {leave.reason && <p className="mt-2 break-words text-xs leading-5 text-slate-500">{leave.reason}</p>}
                </div>
              </div>
              {leave.changeRequest && <p className={`mt-2 rounded-lg px-2 py-1.5 text-[10px] ${leave.changeRequest.status === 'pending' ? 'bg-amber-50 text-amber-800' : leave.changeRequest.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{leave.changeRequest.action === 'edit' ? 'Edit' : 'Delete'} request {leave.changeRequest.status === 'pending' ? 'awaiting admin approval' : leave.changeRequest.status}</p>}
              <div className="mt-2 flex items-center justify-end gap-2 border-t border-slate-100 pt-2">
                <button onClick={() => setEditing(leave)} disabled={leave.changeRequest?.status === 'pending'} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-[11px] font-semibold text-slate-600 disabled:opacity-40"><Pencil className="h-3.5 w-3.5" />Edit</button>
                <button onClick={() => { setError(''); setDeleting(leave); }} disabled={leave.changeRequest?.status === 'pending'} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-100 bg-red-50 px-3 text-[11px] font-semibold text-red-600 disabled:opacity-40"><Trash2 className="h-3.5 w-3.5" />Delete</button>
              </div>
              <p className="mt-2.5 border-t border-slate-100 pt-2 text-[10px] text-slate-400"><CalendarDays className="mr-1 inline h-3 w-3" />Applied {fmtDate(leave.createdAt)}<span className="float-right">{validDate ? date.getFullYear() : ''}</span></p>
            </motion.article>;
          })}
        </div>
      ) : admin && view === 'table' ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="erp-mobile-table w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 font-semibold">Employee</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Duration</th>
                  <th className="px-4 py-3 font-semibold">Dates</th>
                  <th className="px-4 py-3 text-center font-semibold">Days</th>
                  <th className="px-4 py-3 font-semibold">Reason</th>
                  <th className="px-4 py-3 font-semibold">Applied</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((l, i) => (
                  <tr key={l._id ?? i} className="border-b border-slate-50 last:border-0 hover:bg-cyan-50/40">
                    <td data-label="Employee" className="px-4 py-3"><div className="erp-mobile-value"><div className="font-semibold text-slate-800">{l.employeeName || '—'}</div><div className="font-mono text-[11px] text-slate-400">{l.empCode}</div></div></td>
                    <td data-label="Type" className="px-4 py-3"><div className="erp-mobile-value"><span className="rounded-lg border border-cyan-200 bg-cyan-50 px-2 py-0.5 text-[11px] font-semibold text-cyan-800">{l.type}</span></div></td>
                    <td data-label="Duration" className="px-4 py-3 text-xs text-slate-600"><div className="erp-mobile-value">{l.halfDay ? <span className="font-semibold text-violet-700">Half · {l.session || 'First Half'}</span> : 'Full day'}</div></td>
                    <td data-label="Dates" className="px-4 py-3 text-xs text-slate-700"><div className="erp-mobile-value">{l.halfDay ? fmtDate(l.fromDate) : <>{fmtDate(l.fromDate)} → {fmtDate(l.toDate)}</>}</div></td>
                    <td data-label="Days" className="px-4 py-3 text-center font-semibold text-slate-800"><div className="erp-mobile-value">{daysOf(l)}</div></td>
                    <td data-label="Reason" className="max-w-[220px] px-4 py-3"><div className="erp-mobile-value"><span className="line-clamp-1 text-xs text-slate-600">{l.reason || '—'}</span></div></td>
                    <td data-label="Applied" className="px-4 py-3 text-xs text-slate-500"><div className="erp-mobile-value">{fmtDate(l.createdAt)}</div></td>
                    <td data-label="Status" className="px-4 py-3"><div className="erp-mobile-value"><StatusChip s={l.status} /></div></td>
                    <td data-label="Actions" className="px-4 py-3"><div className="erp-mobile-value">
                      {(l.status || 'pending').toLowerCase() === 'pending' ? (
                        <div className="flex justify-end gap-1.5">
                          <button onClick={() => setStatus(l._id!, 'approved')} disabled={busyId === l._id} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 disabled:opacity-60">{busyId === l._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Approve</button>
                          <button onClick={() => setStatus(l._id!, 'rejected')} disabled={busyId === l._id} className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 disabled:opacity-60"><X className="h-3 w-3" /> Reject</button>
                        </div>
                      ) : null}
                      <div className="mt-1.5">{editActions(l)}</div>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((l, i) => (
            <motion.div key={l._id ?? i} initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: Math.min(i * 0.03, 0.3), ease: EASE }}
              className="flex flex-col rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  {admin && <div className="truncate font-semibold text-slate-800">{l.employeeName || '—'} <span className="font-mono text-xs text-slate-400">{l.empCode}</span></div>}
                  <span className="inline-flex items-center gap-1 rounded-lg border border-cyan-200 bg-cyan-50 px-2 py-0.5 text-[11px] font-semibold text-cyan-800">{l.type}</span>
                  {l.halfDay && <span className="ml-1 inline-flex items-center rounded-lg border border-violet-200 bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">Half Day · {l.session || 'First Half'}</span>}
                </div>
                <StatusChip s={l.status} />
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-700"><CalendarRange className="h-4 w-4 text-slate-400" /> {l.halfDay ? fmtDate(l.fromDate) : <>{fmtDate(l.fromDate)} → {fmtDate(l.toDate)}</>}</p>
              {l.reason && <p className="mt-2 line-clamp-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{l.reason}</p>}
              {admin && (l.status || 'pending').toLowerCase() === 'pending' && (
                <div className="mt-auto flex gap-2 pt-3">
                  <button onClick={() => setStatus(l._id!, 'approved')} disabled={busyId === l._id} className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-60">{busyId === l._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Approve</button>
                  <button onClick={() => setStatus(l._id!, 'rejected')} disabled={busyId === l._id} className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-red-200 bg-white py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-60"><X className="h-3.5 w-3.5" /> Reject</button>
                </div>
              )}
              {!admin && <p className="mt-2 text-[11px] text-slate-400"><CalendarDays className="mr-1 inline h-3 w-3" />Applied {fmtDate(l.createdAt)}</p>}
              {admin && <div className="mt-3 border-t border-slate-100 pt-2">{editActions(l)}</div>}
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {editing && <ApplyModal key={editing._id} empId={empId} admin={admin} initial={editing} token={user.pushToken} onClose={() => setEditing(null)} onApplied={() => { setEditing(null); load(); }} />}
        {deleting && (
          <div onClick={() => !busyId && setDeleting(null)} className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
            <div role="dialog" aria-modal="true" aria-label={admin ? "Delete leave application" : "Request leave deletion"} onClick={(event) => event.stopPropagation()} className="w-full max-w-sm rounded-2xl border border-white/80 bg-white p-5 shadow-2xl">
              <h3 className="text-base font-semibold text-slate-900">{admin ? 'Delete leave application?' : 'Request leave deletion?'}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{fmtDate(deleting.fromDate)}. {admin ? 'This action cannot be undone.' : 'A delete request will be sent to admin. Your leave stays unchanged until approved.'}</p>
              {error && <p role="alert" className="mt-3 text-xs text-red-600">{error}</p>}
              <div className="mt-4 flex justify-end gap-2">
                <button disabled={!!busyId} onClick={() => setDeleting(null)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-50">Cancel</button>
                <button disabled={!!busyId} onClick={removeLeave} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{busyId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />} {admin ? 'Delete' : 'Send for approval'}</button>
              </div>
            </div>
          </div>
        )}
        {applying && <ApplyModal empId={empId} admin={admin} onClose={() => setApplying(false)} onApplied={() => { setApplying(false); load(); }} />}
      </AnimatePresence>
    </div>
  );
};
