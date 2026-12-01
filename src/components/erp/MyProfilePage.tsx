import { LoadingSkeleton } from './LoadingSkeleton';
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Camera, Loader2, Lock, Mail, Phone, BadgeCheck, Briefcase, Building2, MapPin, Clock,
  CalendarOff, CalendarDays, Wallet, ShieldCheck, UserCog, Maximize2, X, User, CircleCheckBig,
  CalendarCheck, Navigation, CalendarRange, Hourglass, Users, Radio, Pencil,
} from 'lucide-react';
import { erpApi, fmtDate, fmtMoney, type ErpUser } from './erpApi';
import { QuotationSignatureField } from './QuotationSignatureField';
import type { QuotationSignatureInput } from '../../utils/quotationSignature';

const EASE = [0.2, 0.8, 0.25, 1] as const;

interface EmployeeRecord {
  _id?: string; name?: string; empCode?: string; email?: string; phone?: string; status?: string;
  locationName?: string; designation?: string; department?: string; shiftStart?: string; shiftEnd?: string;
  weekOff?: string; salary?: string | number; createdAt?: string | null;
}
type Row = Record<string, unknown>;
type IconT = React.ComponentType<{ className?: string }>;

// "09:30" → "09:30 am"
const time12 = (t?: string) => {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  if (isNaN(h)) return t;
  return `${String(((h + 11) % 12) + 1).padStart(2, '0')}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};
const localDay = (v: unknown) => { const d = new Date(v as string); return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-CA'); };
const leaveDays = (l: Row) => {
  if (l.halfDay) return 0.5;
  const a = new Date(l.fromDate as string), b = new Date((l.toDate || l.fromDate) as string);
  return isNaN(a.getTime()) || isNaN(b.getTime()) ? 0 : Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
};

interface Stat { label: string; value: React.ReactNode; hint: string; icon: IconT; tone: string; valueTone?: string }

const StatTile: React.FC<Stat & { i: number }> = ({ label, value, hint, icon: Icon, tone, valueTone = 'text-slate-900', i }) => {
  const still = useReducedMotion();
  return (
    <motion.div initial={still ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.05 * i, ease: EASE }}
      className="group rounded-2xl border border-white/80 bg-white/80 p-3 sm:border-0 sm:bg-white/60 sm:p-5 ring-1 ring-white/80 backdrop-blur-sm transition-all hover:bg-white/70 hover:ring-[#f6d55c]/50">
      <div className="relative flex items-start justify-between gap-2 sm:gap-3">
        <div className="min-w-0 flex-1">
          <span className="block min-h-7 pr-8 text-[9px] font-semibold uppercase leading-3.5 tracking-wide text-slate-500 sm:min-h-0 sm:pr-0 sm:text-xs sm:text-slate-600">{label}</span>
          <div className={`mt-1 break-words text-2xl font-semibold leading-tight tracking-tight tabular-nums sm:mt-1.5 sm:truncate sm:text-4xl sm:font-light ${valueTone === 'text-slate-900' ? 'text-[#1f1f1f]' : valueTone}`}>{value}</div>
          <div className="mt-1 text-[10px] leading-4 text-slate-500 sm:text-xs">{hint}</div>
        </div>
        <span className="absolute right-0 top-0 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 sm:static sm:h-14 sm:w-14 sm:rounded-full sm:bg-gradient-to-br sm:from-[#2b2b2b] sm:to-black sm:text-white sm:shadow-lg sm:shadow-slate-900/10">
          <Icon className="h-3.5 w-3.5 sm:h-6 sm:w-6" />
        </span>
      </div>
    </motion.div>
  );
};

const DetailRow: React.FC<{ icon: IconT; label: string; value: React.ReactNode; tone?: string }> = ({ icon: Icon, label, value, tone = 'text-cyan-600' }) => (
  <div className="flex items-center justify-between gap-2 border-b border-slate-100 py-2.5 sm:gap-4 sm:py-3.5 last:border-0">
    <span className="flex shrink-0 items-center gap-2 text-xs sm:gap-2.5 sm:text-sm text-slate-500"><Icon className={`h-4 w-4 shrink-0 ${tone}`} /> {label}</span>
    <span className="min-w-0 break-words text-right text-xs sm:truncate sm:text-sm font-semibold text-slate-900">{value || <span className="font-normal text-slate-300">Not set</span>}</span>
  </div>
);

/**
 * My Profile — every user can change their own profile photo here. All other details
 * (name, phone, designation, shift, salary…) are read-only and managed by an admin from
 * HR → Employee Directory. Stat tiles are computed from live attendance / visit / leave data.
 */
export const MyProfilePage: React.FC<{
  user: ErpUser;
  isEmployee: boolean;
  avatar: React.ReactNode;
  uploading: boolean;
  uploadErr: string;
  onChangePhoto: () => void;
  onGoHr?: () => void;
}> = ({ user, isEmployee, uploading, uploadErr, onChangePhoto, onGoHr }) => {
  const still = useReducedMotion();
  const [emp, setEmp] = useState<EmployeeRecord | null>(null);
  const [team, setTeam] = useState<EmployeeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Stat[] | null>(null);
  const [viewing, setViewing] = useState(false);
  const [sigUrl, setSigUrl] = useState('');
  const [sigInput, setSigInput] = useState<QuotationSignatureInput | null>(null);
  const [sigSaving, setSigSaving] = useState(false);
  const [sigMsg, setSigMsg] = useState('');

  useEffect(() => {
    erpApi.mySignature().then((r) => setSigUrl(r.signatureUrl || '')).catch(() => {});
  }, [user.id]);

  const handleSaveSignature = async (nextSig: QuotationSignatureInput | null) => {
    setSigSaving(true); setSigMsg('');
    try {
      const res = await erpApi.saveMySignature(nextSig);
      setSigUrl(res.signatureUrl || '');
      setSigInput(null);
      setSigMsg(res.signatureUrl ? 'Signature saved! It will automatically appear in your Quotations & Reports.' : 'Signature removed.');
    } catch (e) {
      setSigMsg(e instanceof Error ? e.message : 'Could not save signature.');
    } finally {
      setSigSaving(false);
    }
  };

  useEffect(() => {
    const today = new Date().toLocaleDateString('en-CA');
    const now = new Date();
    const thisYear = String(now.getFullYear());
    erpApi.team()
      .then((r) => {
        const rows = (r.rows || []) as EmployeeRecord[];
        setTeam(rows);
        setEmp(isEmployee ? rows.find((e) => String(e._id) === user.id) || null : null);
      })
      .catch(() => setEmp(null))
      .finally(() => setLoading(false));

    if (isEmployee) {
      Promise.all([
        erpApi.attendance({ month: now.getMonth() + 1, year: now.getFullYear(), employeeId: user.id }).catch(() => null),
        erpApi.visits(today, user.id).catch(() => null),
        erpApi.leaves(user.id).catch(() => null),
      ]).then(([att, vis, lv]) => {
        const presentDays = new Set((att?.rows || [])
          .filter((r: Row) => !['absent', 'leave'].includes(String(r.status || '').toLowerCase()))
          .map((r: Row) => localDay(r.date || r.inDateTime)).filter(Boolean)).size;
        const plans = (vis?.rows || []).filter((v: Row) => v.customerName);
        const done = plans.filter((v: Row) => v.status === 'completed').length;
        const leaves = (lv?.rows || []) as Row[];
        const taken = leaves.filter((l) => String(l.status).toLowerCase() === 'approved' && localDay(l.fromDate).startsWith(thisYear))
          .reduce((s, l) => s + leaveDays(l), 0);
        const pending = leaves.filter((l) => String(l.status || 'pending').toLowerCase() === 'pending').length;
        setStats([
          { label: 'Present This Month', value: `${presentDays} Days`, hint: now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }), icon: CalendarCheck, tone: 'text-emerald-500' },
          { label: "Today's Visits", value: `${done} / ${plans.length}`, hint: 'Completed / planned', icon: Navigation, tone: 'text-sky-500', valueTone: 'text-sky-700' },
          { label: 'Leaves Taken', value: `${taken} ${taken === 1 ? 'Day' : 'Days'}`, hint: `Approved in ${thisYear}`, icon: CalendarRange, tone: 'text-violet-500' },
          { label: 'Pending Requests', value: pending, hint: 'Leave awaiting approval', icon: Hourglass, tone: 'text-amber-500', valueTone: pending ? 'text-amber-600' : 'text-slate-900' },
        ]);
      });
    } else {
      Promise.all([
        erpApi.team().catch(() => null),
        erpApi.visits(today).catch(() => null),
        erpApi.leaves().catch(() => null),
      ]).then(([tm, vis, lv]) => {
        const staff = tm?.rows || [];
        const active = staff.filter((e: Row) => !e.status || String(e.status).toLowerCase() === 'active').length;
        const plans = (vis?.rows || []).filter((v: Row) => v.customerName);
        const live = plans.filter((v: Row) => v.status === 'started' || v.status === 'arrived').length;
        const done = plans.filter((v: Row) => v.status === 'completed').length;
        const pending = ((lv?.rows || []) as Row[]).filter((l) => String(l.status || 'pending').toLowerCase() === 'pending').length;
        setStats([
          { label: 'Team Members', value: staff.length, hint: `${active} active employees`, icon: Users, tone: 'text-cyan-500' },
          { label: "Today's Visits", value: `${done} / ${plans.length}`, hint: 'Completed / planned', icon: CircleCheckBig, tone: 'text-sky-500', valueTone: 'text-sky-700' },
          { label: 'Live Meetings', value: live, hint: 'Checked in right now', icon: Radio, tone: 'text-red-500', valueTone: live ? 'text-red-600' : 'text-slate-900' },
          { label: 'Leave Requests', value: pending, hint: 'Awaiting your approval', icon: Hourglass, tone: 'text-amber-500', valueTone: pending ? 'text-amber-600' : 'text-slate-900' },
        ]);
      });
    }
  }, [isEmployee, user.id]);

  const active = !emp?.status || String(emp.status).toLowerCase() === 'active';
  const name = emp?.name || user.name || user.email;
  const shift = emp?.shiftStart || emp?.shiftEnd ? `${time12(emp?.shiftStart) || '—'} – ${time12(emp?.shiftEnd) || '—'}` : '';
  const initials = (name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const phone = emp?.phone || (user.phone ? String(user.phone) : '');

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* ───────── Hero ───────── */}
      <motion.div initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}
        className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-200/50 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 -left-16 h-64 w-64 rounded-full bg-slate-100/70 blur-3xl" />

        <div className="relative flex flex-col items-center gap-2 sm:gap-3 sm:gap-6 sm:flex-row sm:items-start">
          {/* photo */}
          <div className="flex shrink-0 flex-col items-center gap-2 sm:gap-3">
            <div className="relative h-20 w-20 sm:h-36 sm:w-36 overflow-hidden rounded-2xl sm:rounded-[28px] bg-gradient-to-br from-sky-100 to-indigo-100 shadow-lg ring-2 sm:ring-4 ring-sky-200/80">
              {user.profilePicture
                ? <img src={user.profilePicture} alt={name} className="h-full w-full object-cover" />
                : <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-cyan-500 to-sky-600 text-4xl font-black text-white">{initials}</span>}
              {uploading && <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-white"><Loader2 className="h-7 w-7 animate-spin" /></span>}
            </div>
            <div className="flex gap-2">
              {user.profilePicture && (
                <button onClick={() => setViewing(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs sm:px-3.5 sm:py-2 sm:text-sm font-semibold text-slate-700 transition-colors hover:bg-white">
                  <Maximize2 className="h-4 w-4" /> View
                </button>
              )}
              <button onClick={onChangePhoto} disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-700 to-indigo-900 px-3 py-1.5 text-xs sm:px-3.5 sm:py-2 sm:text-sm font-bold text-white shadow-lg shadow-indigo-900/20 transition-opacity hover:opacity-90 disabled:opacity-60">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />} {user.profilePicture ? 'Change' : 'Upload'}
              </button>
            </div>
          </div>

          {/* identity */}
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] sm:px-3 sm:py-1 sm:text-xs font-semibold text-sky-700">
                <ShieldCheck className="h-3.5 w-3.5" /> {isEmployee ? 'Employee Account' : 'Admin Account'}
              </span>
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] sm:px-3 sm:py-1 sm:text-xs font-semibold ${active ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-600'}`}>
                <span className={`h-2 w-2 rounded-full ${active ? 'bg-emerald-500' : 'bg-red-500'}`} /> {active ? 'Active' : String(emp?.status)}
              </span>
              {emp?.empCode && <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-xs font-bold text-slate-700">{emp.empCode}</span>}
            </div>
            <h2 className="mt-2 sm:mt-3 flex items-center justify-center gap-2 text-2xl font-bold sm:font-black tracking-tight text-slate-900 sm:justify-start sm:text-4xl">
              <span className="truncate">{name}</span> <BadgeCheck className="h-5 w-5 sm:h-7 sm:w-7 shrink-0 text-sky-500" />
            </h2>
            <p className="mt-0.5 sm:mt-1 text-sm sm:text-lg font-semibold text-sky-600">{emp?.designation || (isEmployee ? 'Employee' : <span className="capitalize">{user.role}</span>)}</p>
            {emp?.department && <p className="text-sm text-slate-500">{emp.department}</p>}

            <div className="mt-2 grid gap-1.5 border-t border-slate-100 pt-2 text-xs sm:mt-4 sm:gap-2 sm:pt-4 sm:text-sm text-slate-600 sm:grid-cols-2">
              <span className="flex min-w-0 items-center justify-center gap-2 sm:justify-start"><Mail className="h-4 w-4 shrink-0 text-sky-500" /> <span className="truncate">{user.email}</span></span>
              {phone && <span className="flex items-center justify-center gap-2 sm:justify-start"><Phone className="h-4 w-4 shrink-0 text-emerald-500" /> {phone}</span>}
              {emp?.locationName && <span className="flex items-center justify-center gap-2 sm:justify-start"><MapPin className="h-4 w-4 shrink-0 text-rose-500" /> {emp.locationName}</span>}
            </div>
          </div>
        </div>
        {uploadErr && <p className="relative mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{uploadErr}</p>}
      </motion.div>

      {/* ───────── Stats ───────── */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats
          ? stats.map((s, i) => <StatTile key={s.label} {...s} i={i} />)
          : Array.from({ length: 4 }).map((_, i) => <div key={i} className="erp-skeleton h-[118px] rounded-2xl border border-slate-200/70" />)}
      </div>

      {/* ───────── Details ───────── */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900">My Profile Details</h3>
          <p className="flex items-center gap-1 text-xs text-slate-500"><Lock className="h-3 w-3" /> {isEmployee ? 'Managed by admin — contact HR to update these.' : 'Employee details are edited from HR → Employee Directory.'}</p>
        </div>
        {!isEmployee && onGoHr && (
          <button onClick={onGoHr} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-700 to-indigo-900 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-900/20 transition-opacity hover:opacity-90">
            <Pencil className="h-4 w-4" /> Edit Details
          </button>
        )}
      </div>

      {loading ? <LoadingSkeleton layout="details" rows={2} label="Loading profile" /> : (
        <div className="grid gap-4 md:grid-cols-2">
          <motion.div initial={still ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }}
            className="rounded-3xl border border-slate-200/70 bg-white px-5 py-4 shadow-sm sm:px-7 sm:py-5">
            <h4 className="flex items-center gap-2.5 border-b border-slate-100 pb-3 text-base font-bold text-slate-900"><User className="h-5 w-5 text-sky-500" /> Personal &amp; Contact Details</h4>
            <DetailRow icon={User} label="Full Name" value={name} />
            <DetailRow icon={Mail} label="Email" value={user.email} />
            <DetailRow icon={Phone} label="Primary Mobile" value={phone} />
            {isEmployee && <DetailRow icon={BadgeCheck} label="Employee Code" value={emp?.empCode} />}
            <DetailRow icon={ShieldCheck} label="Account Type" value={<span className="capitalize">{user.role}</span>} />
          </motion.div>

          <motion.div initial={still ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.05, ease: EASE }}
            className="rounded-3xl border border-slate-200/70 bg-white px-5 py-4 shadow-sm sm:px-7 sm:py-5">
            <h4 className="flex items-center gap-2.5 border-b border-slate-100 pb-3 text-base font-bold text-slate-900"><Briefcase className="h-5 w-5 text-indigo-500" /> Employment &amp; Work</h4>
            {isEmployee ? (
              <>
                <DetailRow icon={Building2} label="Department" value={emp?.department} tone="text-indigo-500" />
                <DetailRow icon={Briefcase} label="Designation" value={emp?.designation} tone="text-indigo-500" />
                <DetailRow icon={MapPin} label="Location" value={emp?.locationName} tone="text-rose-500" />
                <DetailRow icon={Clock} label="Shift" value={shift} tone="text-amber-500" />
                <DetailRow icon={CalendarOff} label="Week Off" value={emp?.weekOff} tone="text-amber-500" />
                <DetailRow icon={CalendarDays} label="Date of Joining" value={emp?.createdAt ? fmtDate(emp.createdAt) : ''} tone="text-emerald-500" />
                <DetailRow icon={Wallet} label="Salary (per month)" value={emp?.salary !== '' && emp?.salary != null ? fmtMoney(emp.salary) : ''} tone="text-emerald-500" />
              </>
            ) : (
              <>
                <DetailRow icon={UserCog} label="Access" value="Full admin access" tone="text-indigo-500" />
                <DetailRow icon={Users} label="Team Size" value={`${team.length} employees`} tone="text-indigo-500" />
                <DetailRow icon={Building2} label="Departments" value={[...new Set(team.map((e) => e.department).filter(Boolean))].length || ''} tone="text-indigo-500" />
                <DetailRow icon={CalendarCheck} label="Approves" value="Leaves & attendance" tone="text-emerald-500" />
              </>
            )}
            {isEmployee && !emp && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">Your employee record could not be loaded. Ask HR to check your account.</p>
            )}
          </motion.div>
        </div>
      )}

      {/* photo viewer */}
      <motion.div initial={still ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.1, ease: EASE }}
        className="rounded-3xl border border-slate-200/70 bg-white px-5 py-4 shadow-sm sm:px-7 sm:py-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h4 className="text-base font-bold text-slate-900">My Digital Signature</h4>
            <p className="text-xs text-slate-500">Upload or draw your signature once — it automatically attaches to your Quotations and PDF Reports.</p>
          </div>
          {sigInput && (
            <button type="button" disabled={sigSaving} onClick={() => void handleSaveSignature(sigInput)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-black disabled:opacity-50">
              {sigSaving ? 'Saving...' : 'Save Signature'}
            </button>
          )}
          {!sigInput && sigUrl && (
            <button type="button" disabled={sigSaving} onClick={() => void handleSaveSignature(null)}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50">
              Remove Saved Signature
            </button>
          )}
        </div>
        <QuotationSignatureField value={sigInput} savedImage={sigUrl || undefined} onChange={setSigInput} signerName={name} disabled={sigSaving} />
        {sigMsg && <p className="text-xs font-semibold text-emerald-700">{sigMsg}</p>}
      </motion.div>
      <AnimatePresence>
        {viewing && user.profilePicture && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setViewing(false)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/80 p-4 backdrop-blur-sm">
            <button onClick={() => setViewing(false)} className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"><X className="h-5 w-5" /></button>
            <motion.img initial={still ? false : { scale: 0.95 }} animate={{ scale: 1 }} src={user.profilePicture} alt={name}
              onClick={(e) => e.stopPropagation()} className="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-2xl" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
