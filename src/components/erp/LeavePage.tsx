import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Plus, X, Check, Loader2, CalendarDays, RefreshCw, Inbox, CalendarRange } from 'lucide-react';
import { erpApi, fmtDate, type ErpUser } from './erpApi';

const EASE = [0.2, 0.8, 0.25, 1] as const;
const LEAVE_TYPES = ['Casual', 'Sick', 'Earned', 'Unpaid', 'Other'];

interface Leave {
  _id?: string; employeeId?: string; employeeName?: string; empCode?: string;
  fromDate?: string; toDate?: string; type?: string; reason?: string; status?: string; createdAt?: string;
}

const StatusChip: React.FC<{ s?: string }> = ({ s }) => {
  const v = (s || 'pending').toLowerCase();
  const cls = v === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : v === 'rejected' ? 'bg-red-50 text-red-600 border-red-200'
      : 'bg-amber-50 text-amber-700 border-amber-200';
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold capitalize ${cls}`}><span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />{v}</span>;
};

// ── apply leave modal ──
const ApplyModal: React.FC<{ empId: string; onClose: () => void; onApplied: () => void }> = ({ empId, onClose, onApplied }) => {
  const still = useReducedMotion();
  const [type, setType] = useState('Casual');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const save = async () => {
    if (!fromDate || !toDate) { setErr('Select from and to dates.'); return; }
    if (toDate < fromDate) { setErr('To date cannot be before from date.'); return; }
    setSaving(true); setErr('');
    try { await erpApi.applyLeave({ employeeId: empId, fromDate, toDate, type, reason }); onApplied(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Failed to apply.'); }
    finally { setSaving(false); }
  };
  const fld = 'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none transition-all focus:border-cyan-400 focus:bg-white focus:ring-2 focus:ring-cyan-100';
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !saving && onClose()}
      className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <motion.div initial={still ? false : { opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.25, ease: EASE }} onClick={(e) => e.stopPropagation()} className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <h3 className="text-lg font-bold text-slate-900">Apply for leave</h3>
          <button onClick={() => !saving && onClose()} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>
        <div className="space-y-4 p-5">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Leave type</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className={fld}>{LEAVE_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">From</label><input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className={fld} /></div>
            <div><label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">To</label><input type="date" value={toDate} min={fromDate} onChange={(e) => setToDate(e.target.value)} className={fld} /></div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Reason</label>
            <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for leave…" className={fld + ' resize-none'} />
          </div>
          {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{err}</p>}
        </div>
        <div className="flex gap-3 border-t border-slate-100 p-4">
          <button onClick={() => !saving && onClose()} className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button onClick={save} disabled={saving} className="flex flex-[1.4] items-center justify-center gap-2 rounded-xl bg-cyan-600 py-2.5 text-sm font-bold text-white shadow-lg shadow-cyan-600/25 hover:bg-cyan-500 disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Apply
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

  const load = () => {
    setLoading(true);
    erpApi.leaves(admin ? undefined : empId)
      .then((r) => setRows((r.rows as Leave[]) || []))
      .finally(() => setLoading(false));
  };
  useEffect(load, [admin, empId]);

  const setStatus = async (id: string, status: string) => {
    setBusyId(id);
    try { await erpApi.updateLeave(id, status); load(); } finally { setBusyId(''); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-800">{admin ? 'All leave applications' : 'My leaves'}</h3>
        <div className="flex items-center gap-2">
          <button onClick={load} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-cyan-300 hover:text-cyan-700"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>
          {!admin && (
            <button onClick={() => setApplying(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-cyan-600/25 transition-colors hover:bg-cyan-500"><Plus className="h-4 w-4" /> Apply Leave</button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-36 animate-pulse rounded-2xl border border-slate-200/70 bg-white shadow-sm" />)}</div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white py-16 text-center shadow-sm"><Inbox className="mx-auto mb-2 h-8 w-8 text-slate-300" /><p className="text-sm text-slate-400">No leave applications yet.</p></div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((l, i) => (
            <motion.div key={l._id ?? i} initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: Math.min(i * 0.03, 0.3), ease: EASE }}
              className="flex flex-col rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  {admin && <div className="truncate font-semibold text-slate-800">{l.employeeName || '—'} <span className="font-mono text-xs text-slate-400">{l.empCode}</span></div>}
                  <span className="inline-flex items-center gap-1 rounded-lg border border-cyan-200 bg-cyan-50 px-2 py-0.5 text-[11px] font-semibold text-cyan-800">{l.type}</span>
                </div>
                <StatusChip s={l.status} />
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-700"><CalendarRange className="h-4 w-4 text-slate-400" /> {fmtDate(l.fromDate)} → {fmtDate(l.toDate)}</p>
              {l.reason && <p className="mt-2 line-clamp-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{l.reason}</p>}
              {admin && (l.status || 'pending').toLowerCase() === 'pending' && (
                <div className="mt-auto flex gap-2 pt-3">
                  <button onClick={() => setStatus(l._id!, 'approved')} disabled={busyId === l._id} className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-60">{busyId === l._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Approve</button>
                  <button onClick={() => setStatus(l._id!, 'rejected')} disabled={busyId === l._id} className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-red-200 bg-white py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-60"><X className="h-3.5 w-3.5" /> Reject</button>
                </div>
              )}
              {!admin && <p className="mt-2 text-[11px] text-slate-400"><CalendarDays className="mr-1 inline h-3 w-3" />Applied {fmtDate(l.createdAt)}</p>}
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {applying && <ApplyModal empId={empId} onClose={() => setApplying(false)} onApplied={() => { setApplying(false); load(); }} />}
      </AnimatePresence>
    </div>
  );
};
