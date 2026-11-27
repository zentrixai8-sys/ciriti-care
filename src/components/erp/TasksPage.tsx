import { LoadingSkeleton } from './LoadingSkeleton';
import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, LayoutGrid, Table2, ListChecks, Plus, X, Loader2, Trash2, CheckCircle2, Clock, Stethoscope,
  Building2, MapPin, CalendarDays, User, NotebookPen,
} from 'lucide-react';
import { erpApi, fmtDate, type ErpUser, type EmployeeOption, type Task, type NewTask } from './erpApi';
import { CustomSelect } from './CustomSelect';
import { PaginationBar } from './PaginationBar';

const EASE = [0.2, 0.8, 0.25, 1] as const;
const GLASS = 'rounded-2xl border border-slate-200 bg-white shadow-sm';
const lbl = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500';
const fld = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#2b2b2b]';
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export const TasksPage: React.FC<{ user?: ErpUser; admin?: boolean }> = ({ user, admin = true }) => {
  const [rows, setRows] = useState<Task[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [view, setView] = useState<'cards' | 'table'>(() =>
    window.matchMedia('(max-width: 639px)').matches ? 'cards' : 'table'
  );
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 25;
  useEffect(() => { setPage(1); }, [filter, employeeFilter, search]);

  // assign modal (admin)
  const [assignOpen, setAssignOpen] = useState(false);
  const [form, setForm] = useState({ assignedToId: '', doctorName: '', hospital: '', city: '', purpose: '', dueDate: '' });
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState('');

  // complete modal
  const [completing, setCompleting] = useState<Task | null>(null);
  const [remark, setRemark] = useState('');
  const [requirement, setRequirement] = useState('');
  const [completeSaving, setCompleteSaving] = useState(false);

  const load = () => {
    setLoading(true); setError('');
    (admin ? erpApi.tasks() : erpApi.tasks(user?.id))
      .then((r) => setRows(r.rows || []))
      .catch(() => setError('Could not load tasks.'))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [admin, user?.id]);
  useEffect(() => { if (admin) erpApi.employees().then((r) => setEmployees(r.rows || [])).catch(() => {}); }, [admin]);

  const employeeOptions = useMemo(() => {
    const names = new Map(employees.map((e) => [e._id, e.name]));
    for (const task of rows) {
      if (task.assignedToId && !names.has(task.assignedToId)) names.set(task.assignedToId, task.assignedToName || 'Employee');
    }
    return [{ value: '', label: 'All employees' }, ...Array.from(names, ([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label))];
  }, [employees, rows]);
  const shown = useMemo(() => rows.filter((t) =>
    (filter === 'all' || t.status === filter) && (!admin || !employeeFilter || t.assignedToId === employeeFilter) && [t.doctorName, t.hospital, t.city, t.assignedToName, t.purpose, t.remark, t.requirement].some(value => (value || '').toLowerCase().includes(search.trim().toLowerCase()))
  ), [rows, filter, employeeFilter, admin, search]);
  const stats = useMemo(() => ({
    total: rows.length,
    pending: rows.filter((t) => t.status === 'pending').length,
    completed: rows.filter((t) => t.status === 'completed').length,
  }), [rows]);

  const openAssign = () => { setForm({ assignedToId: '', doctorName: '', hospital: '', city: '', purpose: '', dueDate: '' }); setFormErr(''); setAssignOpen(true); };
  const submitAssign = async () => {
    if (!form.doctorName.trim()) { setFormErr('Enter the doctor / person to meet.'); return; }
    if (!form.assignedToId) { setFormErr('Select an employee to assign.'); return; }
    setSaving(true); setFormErr('');
    try {
      const assignedToName = employees.find((e) => e._id === form.assignedToId)?.name || '';
      const payload: NewTask = { ...form, assignedToName, assignedByName: user?.name || 'Admin', dueDate: form.dueDate || undefined };
      await erpApi.createTask(payload);
      setAssignOpen(false); load();
    } catch (e) { setFormErr(e instanceof Error ? e.message : 'Could not assign task.'); }
    finally { setSaving(false); }
  };

  const openComplete = (t: Task) => { setCompleting(t); setRemark(t.remark || ''); setRequirement(t.requirement || ''); };
  const submitComplete = async () => {
    if (!completing) return;
    setCompleteSaving(true);
    try { await erpApi.updateTask(completing._id, { status: 'completed', remark, requirement }); setCompleting(null); load(); }
    catch { setError('Could not complete task.'); }
    finally { setCompleteSaving(false); }
  };
  const removeTask = async (t: Task) => {
    if (!window.confirm(`Delete task to meet ${t.doctorName}?`)) return;
    setBusyId(t._id);
    try { await erpApi.deleteTask(t._id); load(); } catch { setError('Could not delete.'); } finally { setBusyId(''); }
  };

  const set = (k: keyof typeof form, v: string) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#272b29] px-5 py-5 text-white shadow-sm sm:px-6">
        <div className="flex items-center gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f6d55c] text-[#272b29]"><ListChecks className="h-5 w-5" /></span><div><h2 className="text-lg font-bold tracking-tight">{admin ? 'Task workspace' : 'My tasks'}</h2><p className="mt-1 text-xs leading-5 text-slate-200">{admin ? 'Plan visits, assign your team and track every follow-through.' : 'Your assigned visits and completion updates in one place.'}</p></div></div>
        {admin && <button type="button" onClick={openAssign} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#f6d55c] px-4 text-sm font-bold text-[#272b29] transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><Plus className="h-4 w-4" />Assign task</button>}
      </div>

      {/* stats */}
      {rows.length > 0 && (
        <div role="group" aria-label="Task status filter" className="grid grid-cols-3 gap-2 sm:gap-3">
          {[
            { status: 'all' as const, label: 'Total', value: stats.total, icon: ListChecks, tone: 'bg-slate-100 text-slate-600' },
            { status: 'pending' as const, label: 'Pending', value: stats.pending, icon: Clock, tone: 'bg-amber-100 text-amber-700' },
            { status: 'completed' as const, label: 'Completed', value: stats.completed, icon: CheckCircle2, tone: 'bg-emerald-100 text-emerald-700' },
          ].map(({ status, label, value, icon: Icon, tone }) => (
            <button type="button" key={label} onClick={() => setFilter(status)} aria-pressed={filter === status} className={`relative flex flex-col items-center gap-2 rounded-2xl border px-3 py-4 text-center shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:flex-row sm:gap-4 sm:px-5 sm:text-left ${filter === status ? 'border-[#b79b38] bg-[#fff9df] ring-1 ring-[#b79b38]' : 'border-slate-200 bg-white hover:border-slate-400'}`}>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}><Icon className="h-4 w-4" /></span>
              <div><p className="text-xl font-bold tabular-nums text-[#1f1f1f]">{value}</p><p className="text-xs font-medium text-slate-600">{label}</p></div>
            </button>
          ))}
        </div>
      )}

      {error && <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
        <div className="min-w-0 flex-[2] basis-full sm:basis-60"><label htmlFor="task-search" className="mb-1.5 block text-[11px] font-bold text-slate-600">SEARCH TASKS</label><div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /><input id="task-search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Doctor, hospital, employee..." className="min-h-11 w-full rounded-xl border border-slate-400 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-100" /></div></div>
        {admin && <div className="min-w-[180px] flex-1"><p className="mb-1.5 text-[11px] font-bold text-slate-600">EMPLOYEE</p><CustomSelect ariaLabel="Filter tasks by employee" value={employeeFilter} onChange={setEmployeeFilter} options={employeeOptions} placeholder="All employees" /></div>}
        <div role="group" aria-label="Task view" className="flex min-h-11 gap-1 rounded-xl bg-slate-100 p-1">
          {([{ key: 'table', label: 'Table', icon: Table2 }, { key: 'cards', label: 'Cards', icon: LayoutGrid }] as const).map(({ key, label, icon: Icon }) => <button type="button" key={key} aria-pressed={view === key} onClick={() => setView(key)} className={`inline-flex items-center gap-2 rounded-lg px-3 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-amber-500 ${view === key ? 'bg-[#272b29] text-[#f6d55c] shadow-sm' : 'text-slate-700 hover:bg-slate-200'}`}><Icon className="h-4 w-4" />{label}</button>)}
        </div>
        {(filter !== 'all' || employeeFilter || search) && <button type="button" onClick={() => { setFilter('all'); setEmployeeFilter(''); setSearch(''); }} className="min-h-11 px-2 text-xs font-semibold text-slate-600 hover:text-slate-900">Clear filters</button>}
      </div>
      <div className="flex items-center justify-between px-1"><h3 className="text-sm font-bold text-slate-900">{filter === 'pending' ? 'Pending tasks' : filter === 'completed' ? 'Completed tasks' : 'All tasks'}</h3><span className="text-xs font-medium text-slate-600">{loading ? 'Loading...' : shown.length + ' of ' + rows.length + ' tasks'}</span></div>
      {/* list */}
      {loading ? <LoadingSkeleton layout={view === 'table' ? 'list' : 'cards'} rows={4} label="Loading tasks" /> : shown.length === 0 ? (
        <div className={`${GLASS} flex flex-col items-center justify-center gap-3 px-5 py-10 text-center sm:py-16`}>
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f6d55c]/25 text-[#8a6500]"><ListChecks className="h-6 w-6" /></span>
          <p className="text-base font-semibold text-slate-800">{rows.length > 0 ? 'No matching tasks' : admin ? 'No tasks yet' : 'No tasks assigned'}</p>
          <p className="max-w-sm text-sm leading-6 text-slate-500">{rows.length > 0 ? 'Change the status or employee filter to see other tasks.' : admin ? 'Assign a task — pick an employee and the doctor they should meet.' : 'Tasks your manager assigns will appear here.'}</p>
          {admin && rows.length === 0 && <button onClick={openAssign} className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#2b2b2b] px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-black"><Plus className="h-4 w-4" /> Assign your first task</button>}
        </div>
      ) : view === 'table' ? (
        <div role="region" aria-label="Tasks table" tabIndex={0} className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm focus-visible:outline-2 focus-visible:outline-amber-500">
          <table className="erp-mobile-table erp-responsive-records w-full min-w-[1000px] text-left text-sm">
            <caption className="sr-only">One-Time Tasks matching the selected filters</caption>
            <thead className="border-b border-slate-200 bg-[#f1f4f2] text-[11px] uppercase tracking-wide text-slate-600"><tr>{['Doctor / person', 'Hospital / city', admin ? 'Employee' : 'Assigned by', 'Assign date', 'Due date', 'Purpose', 'Status', 'Completion details', 'Actions'].map((label) => <th key={label} scope="col" className="px-4 py-3 font-bold">{label}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-200">{shown.slice((page - 1) * pageSize, page * pageSize).map((t) => {
              const done = t.status === 'completed';
              return <tr key={t._id} className="align-middle transition-colors even:bg-slate-50/50 hover:bg-amber-50/60">
                <th scope="row" data-label="Doctor / person" className="min-w-[150px] max-w-[220px] break-words px-4 py-4 font-semibold text-slate-900"><div className="flex items-center gap-2.5"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-800"><Stethoscope className="h-4 w-4" /></span><span>{t.doctorName}</span></div></th>
                <td data-label="Hospital / city" className="max-w-[220px] break-words px-4 py-4 text-slate-700">{t.hospital || '—'}{t.city && <p className="mt-1 text-xs text-slate-600">{t.city}</p>}</td>
                <td data-label="Employee / assigned by" className="px-4 py-4 text-slate-700">{(admin ? t.assignedToName : t.assignedByName) || '—'}</td>
                <td data-label="Assign date" className="whitespace-nowrap px-4 py-4 text-slate-700">{t.createdAt ? fmtDate(t.createdAt) : '—'}</td>
                <td data-label="Due date" className="whitespace-nowrap px-4 py-4 text-slate-700">{t.dueDate ? fmtDate(t.dueDate) : '—'}</td>
                <td data-label="Purpose" className="min-w-[140px] max-w-[240px] whitespace-pre-wrap break-words px-4 py-4 text-xs leading-5 text-slate-700">{t.purpose || '—'}</td>
                <td data-label="Status" className="px-4 py-4"><span className={`inline-flex whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-bold uppercase ${done ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>{t.status}</span></td>
                <td data-label="Completion details" className="min-w-[180px] max-w-[280px] break-words px-4 py-4 text-xs leading-5 text-slate-700">{done ? <>{t.remark && <p><strong>Remark:</strong> {t.remark}</p>}{t.requirement && <p><strong>Requirement:</strong> {t.requirement}</p>}{t.completedAt && <p className="mt-1 text-slate-600">Completed {fmtDate(t.completedAt)}</p>}{!t.remark && !t.requirement && !t.completedAt && '—'}</> : '—'}</td>
                <td data-label="Actions" className="px-4 py-3"><div className="flex flex-wrap gap-2">{!done && <button type="button" onClick={() => openComplete(t)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#176c55] px-3 text-xs font-semibold text-white hover:bg-emerald-900"><CheckCircle2 className="h-3.5 w-3.5" />Complete</button>}{admin && <button type="button" onClick={() => removeTask(t)} disabled={busyId === t._id} aria-label={`Delete task for ${t.doctorName}`} title="Delete task" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50">{busyId === t._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}</button>}{done && !admin && <span className="text-xs text-slate-600">Completed</span>}</div></td>
              </tr>;
            })}</tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AnimatePresence>
            {shown.slice((page - 1) * pageSize, page * pageSize).map((t) => {
              const done = t.status === 'completed';
              return (
                <motion.div key={t._id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.35, ease: EASE }}
                  className={`${GLASS} flex flex-col gap-3 p-4`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2a9d8f] to-[#136e69] text-white shadow-sm"><Stethoscope className="h-4.5 w-4.5" /></span>
                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold text-slate-800">Meet {t.doctorName}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                          {t.hospital && <span className="inline-flex items-center gap-1"><Building2 className="h-3 w-3" />{t.hospital}</span>}
                          {t.city && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{t.city}</span>}
                        </p>
                      </div>
                    </div>
                    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${done ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                      {done ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}{t.status}
                    </span>
                  </div>

                  {t.purpose && <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{t.purpose}</p>}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                    {admin && t.assignedToName && <span className="inline-flex items-center gap-1"><User className="h-3 w-3" /> {t.assignedToName}</span>}
                    {!admin && t.assignedByName && <span className="inline-flex items-center gap-1"><User className="h-3 w-3" /> by {t.assignedByName}</span>}
                    <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" /> Assigned {t.createdAt ? fmtDate(t.createdAt) : '—'}</span>
                    {t.dueDate && <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" /> Due {fmtDate(t.dueDate)}</span>}
                  </div>

                  {done && (t.remark || t.requirement) && (
                    <div className="space-y-1.5 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-xs">
                      {t.remark && <p><span className="font-semibold text-emerald-800">Remark:</span> <span className="text-slate-600">{t.remark}</span></p>}
                      {t.requirement && <p><span className="font-semibold text-emerald-800">Requirement:</span> <span className="text-slate-600">{t.requirement}</span></p>}
                      {t.completedAt && <p className="text-[10px] text-slate-400">Completed {fmtDate(t.completedAt)}</p>}
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    {!done && <button onClick={() => openComplete(t)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"><NotebookPen className="h-3.5 w-3.5" /> Complete</button>}
                    {admin && <button onClick={() => removeTask(t)} disabled={busyId === t._id} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-500 ring-1 ring-slate-200 transition hover:text-rose-600 disabled:opacity-50">{busyId === t._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />} Delete</button>}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {!loading && shown.length > 0 && (
        <PaginationBar page={page} total={shown.length} pageSize={pageSize} onPage={setPage} />
      )}

      {/* Assign modal */}
      <AnimatePresence>
        {assignOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm" onClick={() => !saving && setAssignOpen(false)}>
            <motion.div initial={{ y: 30, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }}
              onClick={(e) => e.stopPropagation()} className="erp-form-theme max-h-[88vh] w-full max-w-md overflow-y-auto rounded-[1.75rem] bg-white p-6 shadow-2xl">
              <div className="erp-form-header flex items-center justify-between"><h3 className="text-lg font-semibold text-[#1f1f1f]">Assign task</h3><button onClick={() => !saving && setAssignOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button></div>

              <label className={`${lbl} mt-5`}>Assign to</label>
              <CustomSelect value={form.assignedToId} onChange={(v) => set('assignedToId', v)} placeholder="Select employee"
                options={employees.map((e) => ({ value: e._id, label: e.empCode ? `${e.name} · ${e.empCode}` : e.name }))} />

              <label className={`${lbl} mt-4`}>Doctor / person to meet *</label>
              <input value={form.doctorName} onChange={(e) => set('doctorName', e.target.value)} placeholder="e.g. Dr. Rajesh Sharma" className={fld} autoFocus />

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div><label className={lbl}>Hospital / clinic</label><input value={form.hospital} onChange={(e) => set('hospital', e.target.value)} placeholder="e.g. Apollo" className={fld} /></div>
                <div><label className={lbl}>City</label><input value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="e.g. Raipur" className={fld} /></div>
              </div>

              <label className={`${lbl} mt-4`}>Purpose / notes</label>
              <textarea value={form.purpose} onChange={(e) => set('purpose', e.target.value)} rows={2} placeholder="What's this visit about?" className={`${fld} resize-none`} />

              <label className={`${lbl} mt-4`}>Due date <span className="font-normal normal-case text-slate-400">(optional)</span></label>
              <input type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} className={fld} />

              {formErr && <p className="mt-3 text-sm text-red-600">{formErr}</p>}
              <button onClick={submitAssign} disabled={saving} className="erp-form-primary mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#2b2b2b] py-3 text-sm font-semibold text-white shadow-md transition hover:bg-black disabled:opacity-60">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Assign task</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Complete modal */}
      <AnimatePresence>
        {completing && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => !completeSaving && setCompleting(null)}>
            <motion.div initial={{ y: 30, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }}
              onClick={(e) => e.stopPropagation()} className="erp-form-theme w-full max-w-md rounded-t-[1.75rem] bg-white p-6 shadow-2xl sm:rounded-[1.75rem]">
              <div className="erp-form-header flex items-center justify-between"><h3 className="text-lg font-semibold text-[#1f1f1f]">Complete task</h3><button onClick={() => !completeSaving && setCompleting(null)} className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button></div>
              <p className="mt-1 text-sm text-slate-500">Meeting <span className="font-semibold text-slate-700">{completing.doctorName}</span>{completing.hospital ? ` · ${completing.hospital}` : ''}</p>

              <label className={`${lbl} mt-5`}>Remark *</label>
              <textarea value={remark} onChange={(e) => setRemark(e.target.value)} rows={3} placeholder="How did the meeting go?" className={`${fld} resize-none`} autoFocus />

              <label className={`${lbl} mt-4`}>Requirement / pending</label>
              <textarea value={requirement} onChange={(e) => setRequirement(e.target.value)} rows={3} placeholder="Anything needed or still pending?" className={`${fld} resize-none`} />

              <button onClick={submitComplete} disabled={completeSaving || !remark.trim()} className="erp-form-primary mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-emerald-700 disabled:opacity-60">{completeSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Mark completed</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TasksPage;
