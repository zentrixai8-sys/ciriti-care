import { SearchableSelect } from './CustomSelect';
import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Search, Inbox, LayoutGrid, List, MapPin, Phone, Mail, CalendarDays,
  Download, Eye, X, UsersRound, ShieldCheck, Sparkles, Pencil, Trash2, Briefcase, Loader2, Check, UserPlus,
  Clock, IndianRupee, CalendarX,
} from 'lucide-react';
import { erpApi, fmtDate, notifyActivity, type EmployeeLinkedCounts } from './erpApi';
import { DataTable, StatusPill, type Column } from './DataTable';
import { CustomSelect } from './CustomSelect';

const DepartmentSelect: React.FC<{ value: string; onChange: (value: string) => void; className: string }> = ({ value, onChange, className }) => {
  const [names, setNames] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => { let active = true; setFailed(false); erpApi.userDepartments().then((r) => { if (active) setNames(r.rows.map((row) => row.name)); }).catch(() => { if (active) setFailed(true); }); return () => { active = false; }; }, [retry]);
  return <><SearchableSelect aria-label="Department" className={className} value={value} onChange={(e) => onChange(e)}><option value="">Select department</option>{[...new Set([...names, ...(value ? [value] : [])])].map((name) => <option key={name} value={name}>{name}</option>)}</SearchableSelect>{failed && <button type="button" onClick={() => setRetry((v) => v + 1)} className="mt-1 text-xs text-red-600">Could not load departments. Retry</button>}</>;
};

const EASE = [0.2, 0.8, 0.25, 1] as const;

interface Employee {
  _id?: string;
  name?: string;
  empCode?: string;
  email?: string;
  phone?: string;
  status?: string;
  locationName?: string;
  permissions?: string[];
  profilePicture?: string;
  designation?: string;
  department?: string;
  shiftStart?: string;
  shiftEnd?: string;
  weekOff?: string;
  salary?: string | number;
  createdAt?: string;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const fmtSalary = (v: unknown) => {
  const n = Number(v);
  return v === '' || v == null || !isFinite(n) ? '—' : `₹${n.toLocaleString('en-IN')}`;
};

const PALETTE = [
  'from-[#2b2b2b] to-black', 'from-[#2b2b2b] to-black', 'from-emerald-500 to-green-600',
  'from-[#f6d55c] to-[#ffc700]', 'from-[#f6d55c] to-[#ffc700]', 'from-blue-500 to-indigo-600',
];
const initials = (s = '') => s.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
const toneFor = (s = '') => PALETTE[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];
const shortLoc = (s = '') => (s ? s.split(',')[0].trim() : '');

// ── avatar ──
const Avatar: React.FC<{ e: Employee; size: string; text?: string }> = ({ e, size, text = 'text-sm' }) =>
  e.profilePicture ? (
    <img loading="lazy" decoding="async" src={e.profilePicture} alt={e.name} className={`${size} rounded-full object-cover`} />
  ) : (
    <span className={`${size} ${text} flex items-center justify-center rounded-full bg-gradient-to-br ${toneFor(e.name || e.empCode || '')} font-bold text-white`}>
      {initials(e.name)}
    </span>
  );

function exportCsv(rows: Employee[]) {
  const headers = ['Name', 'Employee ID', 'Email', 'Phone', 'Location', 'Status', 'Joined', 'Access'];
  const esc = (s: unknown) => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.join(',')];
  rows.forEach((e) => lines.push([e.name, e.empCode, e.email, e.phone, e.locationName, e.status, fmtDate(e.createdAt), (e.permissions || []).join('; ')].map(esc).join(',')));
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'employees.csv'; a.click();
  URL.revokeObjectURL(url);
}

// ── detail modal ──
const EmployeeModal: React.FC<{ e: Employee; onClose: () => void }> = ({ e, onClose }) => {
  const still = useReducedMotion();
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <motion.div
        initial={still ? false : { opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.25, ease: EASE }} onClick={(ev) => ev.stopPropagation()}
        className="erp-form-theme w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        {/* header with avatar + identity */}
        <div className="erp-form-header relative flex flex-col items-center bg-gradient-to-br from-[#2b2b2b] to-black px-5 pb-6 pt-5 text-center">
          <div aria-hidden className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex w-full items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-white/60">Employee</span>
            <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/20 hover:text-white"><X className="h-5 w-5" /></button>
          </div>
          <div className="mt-2 rounded-full p-1 ring-4 ring-white/30">
            <Avatar e={e} size="h-24 w-24" text="text-3xl" />
          </div>
          <h3 className="mt-3 text-xl font-bold text-white">{e.name}</h3>
          {(e.designation || e.department) && (
            <p className="mt-0.5 text-sm font-medium text-white/60">{[e.designation, e.department].filter(Boolean).join(' · ')}</p>
          )}
          <div className="mt-2.5 flex items-center gap-2">
            <span className="rounded-md bg-white/20 px-2 py-0.5 font-mono text-xs font-bold text-white">{e.empCode || '—'}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold capitalize text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> {e.status || 'active'}
            </span>
          </div>
        </div>

        {/* body: details */}
        <div className="space-y-4 p-5">
          <dl className="space-y-2.5 text-sm">
            {e.email && <div className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><Mail className="h-4 w-4" /></span><span className="truncate text-slate-700">{e.email}</span></div>}
            {e.phone && <div className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><Phone className="h-4 w-4" /></span><span className="text-slate-700">{e.phone}</span></div>}
            {e.locationName && <div className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><MapPin className="h-4 w-4" /></span><span className="text-slate-700">{e.locationName}</span></div>}
            {(e.shiftStart || e.shiftEnd) && <div className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><Clock className="h-4 w-4" /></span><span className="text-slate-700">Shift {e.shiftStart || '—'} – {e.shiftEnd || '—'}</span></div>}
            {e.weekOff && <div className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><CalendarX className="h-4 w-4" /></span><span className="text-slate-700">Week off: {e.weekOff}</span></div>}
            {e.salary !== '' && e.salary != null && <div className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><IndianRupee className="h-4 w-4" /></span><span className="font-semibold text-slate-800">{fmtSalary(e.salary)} <span className="text-xs font-normal text-slate-400">/ month</span></span></div>}
            <div className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><CalendarDays className="h-4 w-4" /></span><span className="text-slate-700">Joined {fmtDate(e.createdAt)}</span></div>
          </dl>
          {!!e.permissions?.length && (
            <div className="border-t border-slate-100 pt-4">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500"><ShieldCheck className="h-3.5 w-3.5" /> Access</p>
              <div className="flex flex-wrap gap-1.5">
                {e.permissions.map((p) => <span key={p} className="rounded-lg border border-[#f6d55c] bg-[#f6d55c]/20 px-2 py-1 text-[11px] font-semibold capitalize text-[#2b2b2b]">{p}</span>)}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

// ── employee card ──
const EmployeeCard: React.FC<{ e: Employee; index: number; onView: (e: Employee) => void }> = ({ e, index, onView }) => {
  const still = useReducedMotion();
  return (
    <motion.article
      initial={still ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.5), ease: EASE }}
      whileHover={still ? undefined : { y: -4 }}
      onClick={() => onView(e)}
      className="group flex cursor-pointer flex-col items-center rounded-2xl border border-slate-200/70 bg-white p-5 text-center shadow-sm transition-shadow hover:shadow-xl"
    >
      <div className="relative">
        <Avatar e={e} size="h-16 w-16" text="text-lg" />
        <span className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full border-2 border-white bg-emerald-500" />
      </div>
      <h3 className="mt-3 truncate font-bold text-slate-900">{e.name}</h3>
      {e.designation && <p className="truncate text-xs font-medium text-[#2b2b2b]">{e.designation}</p>}
      <span className="mt-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600">{e.empCode || '—'}</span>
      {e.locationName && <p className="mt-2 flex items-center gap-1 truncate text-xs text-slate-500"><MapPin className="h-3 w-3 shrink-0" /> {shortLoc(e.locationName)}</p>}
      {e.phone && <p className="mt-0.5 font-mono text-xs text-slate-400">{e.phone}</p>}
    </motion.article>
  );
};

// ── edit modal (designation / department) ──
const EmployeeEditModal: React.FC<{ e: Employee; onClose: () => void; onSaved: (row: Employee) => void }> = ({ e, onClose, onSaved }) => {
  const still = useReducedMotion();
  const [form, setForm] = useState({
    name: e.name || '',
    email: e.email || '',
    phone: String(e.phone || ''),
    designation: e.designation || '',
    department: e.department || '',
    locationName: e.locationName || '',
    status: e.status || 'active',
    shiftStart: e.shiftStart || '',
    shiftEnd: e.shiftEnd || '',
    weekOff: e.weekOff || '',
    salary: e.salary != null ? String(e.salary) : '',
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: keyof typeof form, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const save = async () => {
    if (!form.name.trim()) { setErr('Name is required.'); return; }
    setSaving(true); setErr('');
    try {
      const res = await erpApi.updateEmployee(e._id as string, {
        name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(),
        designation: form.designation.trim(), department: form.department.trim(),
        locationName: form.locationName.trim(), status: form.status.trim(),
        shiftStart: form.shiftStart.trim(), shiftEnd: form.shiftEnd.trim(),
        weekOff: form.weekOff.trim(), salary: form.salary.trim(),
      });
      notifyActivity('edit', 'employee', form.name.trim());
      onSaved((res.row as Employee) ?? { ...e, ...form });
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Could not save.');
    } finally { setSaving(false); }
  };

  const fld = 'min-w-0 max-w-full w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition-all focus:ring-2 focus:ring-[#2b2b2b] focus:bg-white focus:ring-2 focus:ring-[#2b2b2b]/20';
  const lbl = 'mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500';
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !saving && onClose()}
      className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <motion.div initial={still ? false : { opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.25, ease: EASE }} onClick={(ev) => ev.stopPropagation()}
        className="erp-form-theme flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="erp-form-header flex shrink-0 items-center justify-between border-b border-slate-100 p-5">
          <div className="flex items-center gap-3">
            <Avatar e={e} size="h-10 w-10" text="text-sm" />
            <div><h3 className="text-sm font-bold text-slate-900">Edit employee</h3><p className="font-mono text-xs text-slate-500">{e.empCode}</p></div>
          </div>
          <button onClick={() => !saving && onClose()} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>
        <div data-lenis-prevent className="min-h-0 min-w-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto p-5">
          <div>
            <label className={lbl}>Full name *</label>
            <input value={form.name} onChange={(ev) => set('name', ev.target.value)} placeholder="Employee name" className={fld} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>div]:min-w-0">
            <div>
              <label className={lbl}>Email</label>
              <input value={form.email} onChange={(ev) => set('email', ev.target.value)} placeholder="email@company.com" className={fld} />
            </div>
            <div>
              <label className={lbl}>Phone</label>
              <input value={form.phone} onChange={(ev) => set('phone', ev.target.value)} placeholder="Mobile number" className={fld} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>div]:min-w-0">
            <div>
              <label className={lbl}>Designation</label>
              <input value={form.designation} onChange={(ev) => set('designation', ev.target.value)} placeholder="e.g. Sales Coordinator" className={fld} />
            </div>
            <div>
              <label className={lbl}>Department</label>
              <DepartmentSelect value={form.department} onChange={(value) => set('department', value)} className={fld} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>div]:min-w-0">
            <div>
              <label className={lbl}>Location</label>
              <input value={form.locationName} onChange={(ev) => set('locationName', ev.target.value)} placeholder="City / office" className={fld} />
            </div>
            <div>
              <label className={lbl}>Status</label>
              <SearchableSelect aria-label="Status" value={form.status} onChange={(ev) => set('status', ev)} className={fld}><option value="active">Active</option><option value="inactive">Inactive</option></SearchableSelect>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 [&>div]:min-w-0">
            <div>
              <label className={lbl}>Shift start</label>
              <input type="time" value={form.shiftStart} onChange={(ev) => set('shiftStart', ev.target.value)} className={fld} />
            </div>
            <div>
              <label className={lbl}>Shift end</label>
              <input type="time" value={form.shiftEnd} onChange={(ev) => set('shiftEnd', ev.target.value)} className={fld} />
            </div>
            <div className="col-span-1">
              <label className={lbl}>Week off</label>
              <SearchableSelect aria-label="Week off" value={form.weekOff} onChange={(ev) => set('weekOff', ev)} className={fld}><option value="">None</option>{WEEKDAYS.map((day) => <option key={day} value={day}>{day}</option>)}</SearchableSelect>
            </div>
          </div>
          <div>
            <label className={lbl}>Salary (₹ / month)</label>
            <input type="number" min="0" value={form.salary} onChange={(ev) => set('salary', ev.target.value)} placeholder="e.g. 25000" className={fld} />
          </div>
          {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{err}</p>}
        </div>
        <div className="flex shrink-0 gap-3 border-t border-slate-100 p-4">
          <button onClick={() => !saving && onClose()} className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button onClick={save} disabled={saving} className="erp-form-primary flex flex-[1.4] items-center justify-center gap-2 rounded-xl bg-[#2b2b2b] py-2.5 text-sm font-bold text-white shadow-lg shadow-black/20 hover:bg-black disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Save changes
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// ── add employee modal ──
// Two-step delete: the first attempt reports what the employee is still linked
// to (attendance, leaves, visits…), and only a second, explicit confirm forces it.
const RemoveEmployeeModal: React.FC<{ e: Employee; onClose: () => void; onRemoved: (id: string) => void }> = ({ e, onClose, onRemoved }) => {
  const still = useReducedMotion();
  const [linked, setLinked] = useState<EmployeeLinkedCounts | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const run = async (force: boolean) => {
    setErr('');
    setBusy(true);
    try {
      const res = await erpApi.deleteEmployee(e._id as string, force);
      if (res.ok) { notifyActivity('delete', 'employee', e.name || e.empCode || ''); return onRemoved(e._id as string); }
      if (res.linked) setLinked(res.linked);
      else setErr(res.error || 'Could not remove this employee');
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Could not remove this employee');
    } finally {
      setBusy(false);
    }
  };

  const LINK_LABELS: (readonly [keyof EmployeeLinkedCounts & string, string])[] = [
    ['attendance', 'Attendance records'],
    ['leaves', 'Leave requests'],
    ['visits', 'Field visits'],
    ['followUps', 'Follow-ups'],
    ['quotations', 'Quotations'],
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <motion.div
        initial={still ? false : { opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: 0.97 }}
        transition={{ duration: 0.25, ease: EASE }} onClick={(ev) => ev.stopPropagation()}
        className="erp-form-theme w-full max-w-md overflow-hidden rounded-3xl bg-[#faf8f3] shadow-2xl">

        <div className="erp-form-header flex items-start gap-3 bg-gradient-to-br from-[#2b2b2b] to-black px-6 py-5 text-white">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-500/90 shadow-lg">
            <Trash2 className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold leading-tight">Remove employee</h2>
            <p className="mt-0.5 truncate text-xs text-white/60">{e.name}{e.empCode ? ` · ${e.empCode}` : ''}</p>
          </div>
          <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-xl text-white/70 transition-colors hover:bg-white/15 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {!linked ? (
            <p className="text-sm text-slate-600">
              This permanently deletes <span className="font-semibold text-slate-900">{e.name}</span> from the employee directory. This cannot be undone.
            </p>
          ) : (
            <>
              <p className="text-sm text-slate-600">
                <span className="font-semibold text-slate-900">{e.name}</span> still has linked records. Deleting now leaves these orphaned:
              </p>
              <ul className="space-y-1.5 rounded-xl bg-white/60 p-3 ring-1 ring-white/80">
                {LINK_LABELS.filter(([k]) => linked[k] > 0).map(([k, label]) => (
                  <li key={k} className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">{label}</span>
                    <span className="font-bold text-slate-900">{linked[k]}</span>
                  </li>
                ))}
              </ul>
              <p className="rounded-xl bg-[#f6d55c]/25 px-3 py-2 text-xs text-[#2b2b2b]">
                Setting the employee to <span className="font-bold">inactive</span> instead keeps their history intact.
              </p>
            </>
          )}
          {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{err}</p>}
        </div>

        <div className="flex justify-end gap-3 border-t border-white/80 bg-white/40 px-6 py-4 backdrop-blur-sm">
          <button onClick={onClose} disabled={busy}
            className="rounded-xl bg-white/60 px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-white/80 transition-all hover:bg-white disabled:opacity-50">
            Cancel
          </button>
          <button onClick={() => run(!!linked)} disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-rose-600/25 transition-all hover:bg-rose-700 disabled:opacity-50">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            {linked ? 'Delete anyway' : 'Delete'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

const AddEmployeeModal: React.FC<{ onClose: () => void; onCreated: (row: Employee) => void }> = ({ onClose, onCreated }) => {
  const still = useReducedMotion();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', designation: '', department: '', shiftStart: '', shiftEnd: '', weekOff: '', salary: '' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: keyof typeof form, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const save = async () => {
    if (saving) return;
    if (!form.name.trim()) { setErr('Name is required.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { setErr('Enter a valid email.'); return; }
    if (form.password.trim().length < 4) { setErr('Password must be at least 4 characters.'); return; }
    setSaving(true); setErr('');
    try {
      const res = await erpApi.createEmployee({
        name: form.name.trim(), email: form.email.trim(), password: form.password.trim(), phone: form.phone.trim(),
        designation: form.designation.trim(), department: form.department.trim(),
        shiftStart: form.shiftStart.trim(), shiftEnd: form.shiftEnd.trim(), weekOff: form.weekOff.trim(), salary: form.salary.trim(),
      });
      if (res.row) onCreated(res.row as Employee);
    } catch (ex) {
      setErr(ex instanceof TypeError && /fetch|network|load failed/i.test(ex.message)
        ? 'Server connection was interrupted. Your details are still here. Check the employee list before trying again, in case the save completed.'
        : ex instanceof Error ? ex.message : 'Could not add employee.');
    } finally { setSaving(false); }
  };

  const fld = 'min-w-0 max-w-full w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition-all focus:ring-2 focus:ring-[#2b2b2b] focus:bg-white focus:ring-2 focus:ring-[#2b2b2b]/20';
  const lbl = 'mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500';
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !saving && onClose()}
      className="fixed inset-0 z-[85] flex items-start justify-center bg-slate-900/50 px-4 pb-4 pt-10 backdrop-blur-sm sm:pt-16">
      <motion.div initial={still ? false : { opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.25, ease: EASE }} onClick={(ev) => ev.stopPropagation()}
        className="erp-form-theme flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="erp-form-header flex shrink-0 items-center justify-between border-b border-slate-100 bg-gradient-to-br from-[#faf8f3] to-white p-5">
          <div><h3 className="text-lg font-bold text-slate-900">Add employee</h3><p className="text-sm text-slate-500">Employee code is assigned automatically.</p></div>
          <button onClick={() => !saving && onClose()} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>
        <div data-lenis-prevent className="min-h-0 min-w-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto p-5">
          <div>
            <label className={lbl}>Full name *</label>
            <input value={form.name} onChange={(ev) => set('name', ev.target.value)} placeholder="Employee name" className={fld} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>div]:min-w-0">
            <div><label className={lbl}>Email *</label><input value={form.email} onChange={(ev) => set('email', ev.target.value)} placeholder="email@company.com" className={fld} /></div>
            <div><label className={lbl}>Password * <span className="normal-case text-slate-400">(for login)</span></label><input value={form.password} onChange={(ev) => set('password', ev.target.value)} placeholder="Min 4 characters" className={fld} /></div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>div]:min-w-0">
            <div><label className={lbl}>Phone</label><input value={form.phone} onChange={(ev) => set('phone', ev.target.value)} placeholder="Mobile number" className={fld} /></div>
            <div><label className={lbl}>Designation</label><input value={form.designation} onChange={(ev) => set('designation', ev.target.value)} placeholder="e.g. Sales Coordinator" className={fld} /></div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>div]:min-w-0">
            <div><label className={lbl}>Department</label><DepartmentSelect value={form.department} onChange={(value) => set('department', value)} className={fld} /></div>
            <div><label className={lbl}>Salary (₹ / month)</label><input type="number" min="0" value={form.salary} onChange={(ev) => set('salary', ev.target.value)} placeholder="e.g. 25000" className={fld} /></div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 [&>div]:min-w-0">
            <div><label className={lbl}>Shift start</label><input type="time" value={form.shiftStart} onChange={(ev) => set('shiftStart', ev.target.value)} className={fld} /></div>
            <div><label className={lbl}>Shift end</label><input type="time" value={form.shiftEnd} onChange={(ev) => set('shiftEnd', ev.target.value)} className={fld} /></div>
            <div className="col-span-1"><label className={lbl}>Week off</label><SearchableSelect aria-label="Week off" value={form.weekOff} onChange={(ev) => set('weekOff', ev)} className={fld}><option value="">None</option>{WEEKDAYS.map((day) => <option key={day} value={day}>{day}</option>)}</SearchableSelect></div>
          </div>
          {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{err}</p>}
        </div>
        <div className="flex shrink-0 gap-3 border-t border-slate-100 p-4">
          <button onClick={() => !saving && onClose()} className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button onClick={save} disabled={saving} className="erp-form-primary flex flex-[1.4] items-center justify-center gap-2 rounded-xl bg-[#2b2b2b] py-2.5 text-sm font-bold text-white shadow-lg shadow-black/20 hover:bg-black disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} Add employee
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export const EmployeePage: React.FC = () => {
  const still = useReducedMotion();
  const [rows, setRows] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [locFilter, setLocFilter] = useState('all');
  const [view, setView] = useState<'table' | 'cards'>('table');
  const [viewing, setViewing] = useState<Employee | null>(null);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Employee | null>(null);

  const onSaved = (row: Employee) => {
    setRows((prev) => prev.map((r) => (r._id === row._id ? { ...r, ...row } : r)));
    setEditing(null);
  };
  const onCreated = (row: Employee) => {
    setRows((prev) => [row, ...prev]);
    setAdding(false);
  };

  const load = () => {
    setLoading(true);
    setError('');
    erpApi.team()
      .then((r) => setRows((r.rows as Employee[]) || []))
      .catch(() => setError('Could not load employees. Is the backend running?'))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const locations = useMemo(() => Array.from(new Set(rows.map((e) => shortLoc(e.locationName || '')).filter(Boolean))).sort(), [rows]);

  const filtered = useMemo(() => {
    let list = rows;
    if (locFilter !== 'all') list = list.filter((e) => shortLoc(e.locationName || '') === locFilter);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((e) => [e.name, e.empCode, e.email, e.phone, e.locationName].some((f) => f != null && String(f).toLowerCase().includes(q)));
    }
    return list;
  }, [rows, query, locFilter]);

  const columns: Column[] = [
    { key: 'name', label: 'Profile & Name', render: (_v, r) => {
      const e = r as Employee;
      return (
        <div className="flex items-center gap-3">
          <Avatar e={e} size="h-9 w-9" text="text-xs" />
          <div className="min-w-0">
            <div className="truncate font-semibold text-slate-800">{e.name}</div>
            {!!e.email && <div className="truncate text-xs text-slate-500">{e.email}</div>}
          </div>
        </div>
      );
    } },
    { key: 'empCode', label: 'Employee ID', render: (v) => <span className="rounded-md bg-[#f6d55c]/20 px-2 py-0.5 font-mono text-xs font-semibold text-[#2b2b2b]">{String(v || '—')}</span> },
    { key: 'designation', label: 'Designation & Dept', render: (v, r) => {
      const e = r as Employee;
      if (!e.designation && !e.department) return <span className="text-slate-300">—</span>;
      return (
        <div>
          <div className="flex items-center gap-1 font-medium text-slate-800"><Briefcase className="h-3 w-3 text-slate-400" />{e.designation || '—'}</div>
          {!!e.department && <div className="text-xs text-slate-500">{e.department}</div>}
        </div>
      );
    } },
    { key: 'permissions', label: 'Access', render: (v) => {
      const p = (v as string[]) || [];
      if (!p.length) return <span className="text-slate-300">—</span>;
      return (
        <div className="flex flex-wrap gap-1">
          {p.slice(0, 2).map((x) => <span key={x} className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-slate-600">{x}</span>)}
          {p.length > 2 && <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">+{p.length - 2}</span>}
        </div>
      );
    } },
    { key: 'locationName', label: 'Location', render: (v) => (v ? <span className="inline-flex items-center gap-1 text-slate-600"><MapPin className="h-3 w-3 text-slate-400" />{shortLoc(String(v))}</span> : <span className="text-slate-300">—</span>) },
    { key: 'createdAt', label: 'Joined', render: (v) => fmtDate(v) },
    { key: 'phone', label: 'Phone', mono: true },
    { key: 'status', label: 'Status', render: (v) => <StatusPill value={v} /> },
    { key: '_id', label: 'Action', align: 'right', render: (_v, r) => (
      <div className="flex items-center justify-end gap-1.5">
        <button onClick={() => setViewing(r as Employee)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:border-[#2b2b2b] hover:text-[#2b2b2b]"><Eye className="h-3.5 w-3.5" /> View</button>
        <button onClick={() => setEditing(r as Employee)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#2b2b2b] transition-colors hover:border-[#2b2b2b] hover:bg-[#f6d55c]/20"><Pencil className="h-3.5 w-3.5" /> Edit</button>
        <button onClick={() => setRemoving(r as Employee)} title="Remove employee" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-rose-600 transition-colors hover:border-rose-300 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <motion.div initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}
        className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm sm:p-5">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#2b2b2b] to-black text-white shadow-lg shadow-black/20"><UsersRound className="h-5 w-5" /></span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">Employee Directory</h2>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">{rows.length} Personnel</span>
          </div>
          <p className="text-xs text-slate-500">Manage all active personnel records.</p>
        </div>
        <div className="ml-auto flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="flex items-center rounded-xl border border-slate-200 bg-white p-0.5 shadow-sm">
            <button onClick={() => setView('table')} className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${view === 'table' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'}`}><List className="h-3.5 w-3.5" /> Table</button>
            <button onClick={() => setView('cards')} className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${view === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'}`}><LayoutGrid className="h-3.5 w-3.5" /> Cards</button>
          </div>

          <button onClick={() => exportCsv(filtered)} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm transition-colors hover:border-emerald-300 hover:text-emerald-700"><Download className="h-3.5 w-3.5" /> Export</button>
          <button onClick={() => setAdding(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2b2b2b] px-3 py-2 text-xs font-bold text-white shadow-lg shadow-black/20 transition-colors hover:bg-black"><UserPlus className="h-3.5 w-3.5" /> Add Employee</button>
        </div>
      </motion.div>

      {/* Team stories */}
      {rows.length > 0 && (
        <motion.div initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.05, ease: EASE }}
          className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#2b2b2b]" />
            <h3 className="text-sm font-bold text-slate-800">Team &amp; Quick Profiles</h3>
            <span className="rounded-full bg-[#f6d55c] px-2 py-0.5 text-[10px] font-bold text-[#2b2b2b]">{rows.length}</span>
            <span className="ml-auto text-[11px] text-slate-400">Click a profile to view details</span>
          </div>
          <div data-lenis-prevent className="flex gap-4 overflow-x-auto pb-2">
            {rows.map((e) => (
              <button key={e._id} onClick={() => setViewing(e)} className="group flex w-16 shrink-0 flex-col items-center gap-1.5">
                <span className="rounded-full bg-gradient-to-tr from-[#f6d55c] to-[#ffc700] p-[2px] transition-transform group-hover:scale-105">
                  <span className="block rounded-full bg-white p-[2px]"><Avatar e={e} size="h-12 w-12" text="text-sm" /></span>
                </span>
                <span className="w-full truncate text-center text-[11px] font-semibold text-slate-700">{(e.name || '').split(' ')[0]}</span>
                <span className="-mt-1 w-full truncate text-center text-[9px] text-slate-400">{e.empCode}</span>
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 basis-full sm:min-w-[200px] sm:flex-1 sm:basis-auto sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, ID, email, phone…"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 shadow-sm outline-none transition-all focus:ring-2 focus:ring-[#2b2b2b]" />
        </div>
        <CustomSelect value={locFilter} onChange={setLocFilter}
          options={[{ value: 'all', label: 'All locations' }, ...locations.map((l) => ({ value: l, label: l }))]}
          className="min-w-0 flex-1 sm:w-44 sm:flex-none sm:shrink-0" />
        <span className="ml-auto text-xs text-slate-500">Showing <span className="font-semibold text-slate-700">{filtered.length}</span> of {rows.length}</span>
      </div>

      {/* Content */}
      {view === 'table' ? (
        <DataTable columns={columns} rows={filtered as Record<string, unknown>[]} loading={loading} error={error} emptyText="No employees found." hideToolbar />
      ) : loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 [&>div]:min-w-0 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => <div key={i} className="h-44 animate-pulse rounded-2xl border border-slate-200/70 bg-white shadow-sm" />)}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-12 text-center text-sm text-red-600">{error}</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white py-16 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100"><Inbox className="h-7 w-7 text-slate-300" /></div>
          <p className="text-sm text-slate-400">No employees match this filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 [&>div]:min-w-0 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((e, i) => <EmployeeCard key={e._id ?? i} e={e} index={i} onView={setViewing} />)}
        </div>
      )}

      <AnimatePresence>
        {viewing && <EmployeeModal e={viewing} onClose={() => setViewing(null)} />}
      </AnimatePresence>
      <AnimatePresence>
        {editing && <EmployeeEditModal e={editing} onClose={() => setEditing(null)} onSaved={onSaved} />}
      </AnimatePresence>
      <AnimatePresence>
        {adding && <AddEmployeeModal onClose={() => setAdding(false)} onCreated={onCreated} />}
        {removing && (
          <RemoveEmployeeModal
            e={removing}
            onClose={() => setRemoving(null)}
            onRemoved={(id) => { setRows((prev) => prev.filter((r) => r._id !== id)); setRemoving(null); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
