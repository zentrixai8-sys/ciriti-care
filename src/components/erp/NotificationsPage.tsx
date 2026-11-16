import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, RefreshCw, Loader2, Check, X, CheckCheck, Plus, CalendarCheck, ListChecks,
  CalendarRange, Navigation, MessageSquare, Pencil, Trash2,
} from 'lucide-react';
import { erpApi, fmtDate, type Notice, type EmployeeOption } from './erpApi';

const EASE = [0.2, 0.8, 0.25, 1] as const;
const GLASS = 'rounded-[1.75rem] bg-white/70 ring-1 ring-black/[0.05] backdrop-blur-xl';

type IconC = React.ComponentType<{ className?: string }>;
const CAT: Record<string, { label: string; icon: IconC; color: string }> = {
  attendance: { label: 'Attendance', icon: CalendarCheck, color: '#2a9d8f' },
  oneTimeTask: { label: 'Task', icon: ListChecks, color: '#3b82c4' },
  leave: { label: 'Leave', icon: CalendarRange, color: '#8a6500' },
  visit: { label: 'Visit', icon: Navigation, color: '#5f8aa1' },
  enquiry: { label: 'Enquiry', icon: MessageSquare, color: '#d9548b' },
  editApproval: { label: 'Edit approval', icon: Pencil, color: '#e0952b' },
  deleteApproval: { label: 'Delete approval', icon: Trash2, color: '#dc2626' },
};
const metaOf = (c: string) => CAT[c] || { label: c, icon: Bell, color: '#64748b' };

function timeAgo(iso?: string): string {
  if (!iso) return '';
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  return fmtDate(iso);
}

const STATUS_PILL: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  dismissed: 'bg-slate-100 text-slate-500 ring-slate-200',
};

export const NotificationsPage: React.FC = () => {
  const [rows, setRows] = useState<Notice[]>([]);
  const [counts, setCounts] = useState({ pending: 0, unread: 0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending'>('all');
  const [busyId, setBusyId] = useState('');
  const [actionError, setActionError] = useState('');

  // one-time task composer
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [composeOpen, setComposeOpen] = useState(false);
  const [taskEmp, setTaskEmp] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskNote, setTaskNote] = useState('');
  const [posting, setPosting] = useState(false);

  const load = () => {
    setLoading(true);
    erpApi.notices()
      .then((r) => { setRows(r.rows || []); setCounts(r.counts || { pending: 0, unread: 0 }); })
      .catch(() => { /* ignore */ })
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); erpApi.employees().then((r) => setEmployees(r.rows || [])).catch(() => {}); }, []);

  const shown = useMemo(() => filter === 'pending' ? rows.filter((n) => n.status === 'pending') : rows, [rows, filter]);

  const act = async (n: Notice, status: string) => {
    setBusyId(n._id); setActionError('');
    try { await erpApi.updateNotice(n._id, status); load(); }
    catch (error) { setActionError(error instanceof Error ? error.message : 'Could not review request.'); }
    finally { setBusyId(''); }
  };
  const markAll = async () => { await erpApi.markAllNotices().catch(() => {}); load(); };

  const postTask = async () => {
    if (!taskTitle.trim()) return;
    setPosting(true);
    try {
      const who = employees.find((e) => e._id === taskEmp)?.name;
      await erpApi.createNotice({
        category: 'oneTimeTask',
        title: who ? `Task for ${who}: ${taskTitle.trim()}` : `Task: ${taskTitle.trim()}`,
        body: taskNote.trim(), entity: who || 'task', requiresApproval: false,
      });
      setTaskTitle(''); setTaskNote(''); setTaskEmp(''); setComposeOpen(false);
      load();
    } catch { /* ignore */ } finally { setPosting(false); }
  };

  return (
    <div className="space-y-5">
      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3a3a3a] to-[#1f1f1f] text-[#f6d55c] shadow-md ring-1 ring-white/10">
            <Bell className="h-5 w-5" />
            {counts.unread > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{counts.unread}</span>}
          </span>
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-[#1f1f1f]">Notifications</h2>
            <p className="text-xs text-slate-500">{counts.pending} pending approval{counts.pending === 1 ? '' : 's'} · {counts.unread} unread</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setComposeOpen((v) => !v)} className="inline-flex items-center gap-1.5 rounded-full bg-[#2b2b2b] px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-black"><Plus className="h-4 w-4" /> New task</button>
          <button onClick={markAll} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-600 shadow-sm ring-1 ring-black/5 transition hover:text-[#2b2b2b]"><CheckCheck className="h-4 w-4" /> Mark read</button>
          <button onClick={load} aria-label="Refresh" title="Refresh" className="erp-refresh-icon text-slate-500"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /></button>
        </div>
      </div>

      {/* one-time task composer */}
      <AnimatePresence>
        {composeOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className={`${GLASS} grid grid-cols-1 gap-3 p-4 sm:grid-cols-4`}>
              <select value={taskEmp} onChange={(e) => setTaskEmp(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#2b2b2b]">
                <option value="">Everyone</option>
                {employees.map((e) => <option key={e._id} value={e._id}>{e.name}</option>)}
              </select>
              <input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Task title" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#2b2b2b] sm:col-span-2" />
              <button onClick={postTask} disabled={posting || !taskTitle.trim()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2b2b2b] px-4 py-2.5 text-sm font-bold text-white shadow transition hover:bg-black disabled:opacity-50">{posting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Assign</button>
              <input value={taskNote} onChange={(e) => setTaskNote(e.target.value)} placeholder="Note (optional)" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#2b2b2b] sm:col-span-4" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* filter */}
      <div className="flex items-center gap-2">
        {(['all', 'pending'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${filter === f ? 'bg-[#2b2b2b] text-white' : 'bg-white text-slate-600 ring-1 ring-black/5 hover:text-[#2b2b2b]'}`}>
            {f === 'pending' ? `Pending (${counts.pending})` : 'All'}
          </button>
        ))}
      </div>

      {actionError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{actionError}</p>}
      {/* feed */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : shown.length === 0 ? (
        <div className={`${GLASS} flex flex-col items-center justify-center gap-2 py-16 text-center`}>
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f6d55c]/25 text-[#8a6500]"><Bell className="h-6 w-6" /></span>
          <p className="text-base font-semibold text-slate-800">{filter === 'pending' ? 'No pending approvals' : 'No notifications yet'}</p>
          <p className="max-w-sm text-sm text-slate-500">Attendance, tasks and edit/delete approvals will show up here.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <AnimatePresence>
            {shown.map((n) => {
              const m = metaOf(n.category);
              const Icon = m.icon;
              const isPending = n.status === 'pending';
              const unread = n.status === 'unread';
              return (
                <motion.div key={n._id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.3, ease: EASE }}
                  className={`${GLASS} flex items-start gap-3 p-4 ${unread || isPending ? '' : 'opacity-75'}`}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm" style={{ backgroundColor: m.color }}><Icon className="h-4.5 w-4.5" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{m.label}</span>
                      {n.status !== 'unread' && n.status !== 'read' && <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ${STATUS_PILL[n.status] || ''}`}>{n.status}</span>}
                      <span className="ml-auto shrink-0 text-[11px] text-slate-400">{timeAgo(n.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-800">{n.title}</p>
                    {n.body && <p className="mt-0.5 whitespace-pre-line break-words text-xs leading-5 text-slate-500">{n.body}</p>}

                    <div className="mt-2.5 flex items-center gap-2">
                      {isPending ? (
                        <>
                          <button onClick={() => act(n, 'approved')} disabled={busyId === n._id} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"><Check className="h-3.5 w-3.5" /> Approve</button>
                          <button onClick={() => act(n, 'rejected')} disabled={busyId === n._id} className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-rose-600 ring-1 ring-rose-200 transition hover:bg-rose-50 disabled:opacity-50"><X className="h-3.5 w-3.5" /> Reject</button>
                        </>
                      ) : (unread && (
                        <button onClick={() => act(n, 'read')} disabled={busyId === n._id} className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:text-[#2b2b2b] disabled:opacity-50"><Check className="h-3.5 w-3.5" /> Mark read</button>
                      ))}
                      {busyId === n._id && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
