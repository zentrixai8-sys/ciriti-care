import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  LayoutDashboard, MessageSquare, FileText, ShoppingCart, Truck, Package,
  LogOut, Menu, X, Users, ChevronRight, ArrowUpRight, Sparkles, Camera, Loader2,
  CalendarCheck, CalendarRange, Navigation, MapPin, Bell, BellRing, CheckCheck, CircleUser,
} from 'lucide-react';
import { lockScroll } from '../../utils/smoothScroll';
import { uploadToCloudinary } from '../../utils/cloudinary';
import { erpApi, updateAccountPhoto, fmtDate, fmtMoney, get, type ErpUser, type DashboardResponse } from './erpApi';
import { DataTable, StatusPill, type Column } from './DataTable';
import { EnquiryPage } from './EnquiryPage';
import { QuotationPage } from './QuotationPage';
import { CatalogPage } from './CatalogPage';
import PartsPage from './PartsPage';
import { HrPage } from './HrPage';
import { AttendancePage } from './AttendancePage';
import { LeavePage } from './LeavePage';
import { SalesPage } from './SalesPage';
import { GpsTrackingPage } from './GpsTrackingPage';
import { MyProfilePage } from './MyProfilePage';

type PageKey = 'dashboard' | 'enquiry' | 'quotation' | 'catalog' | 'parts' | 'hr' | 'attendance' | 'leaves' | 'po' | 'so' | 'product' | 'followup' | 'gps' | 'profile';

const EASE = [0.2, 0.8, 0.25, 1] as const;

type NavItem = { key: PageKey; label: string; icon: React.ComponentType<{ className?: string }> };

const ADMIN_NAV: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'enquiry', label: 'Enquiry', icon: MessageSquare },
  { key: 'quotation', label: 'Quotation', icon: FileText },
  { key: 'catalog', label: 'Catalog', icon: Package },
  { key: 'parts', label: 'Parts', icon: Package },
  { key: 'so', label: 'Sales Orders', icon: Truck },
  { key: 'followup', label: 'Sales Follow-up', icon: Navigation },
  { key: 'gps', label: 'GPS Tracking', icon: MapPin },
  { key: 'hr', label: 'HR', icon: Users },
  { key: 'profile', label: 'My Profile', icon: CircleUser },
];

const EMPLOYEE_NAV: NavItem[] = [
  { key: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { key: 'followup', label: 'Sales Follow-up', icon: Navigation },
  { key: 'gps', label: 'GPS Tracking', icon: MapPin },
  { key: 'leaves', label: 'My Leaves', icon: CalendarRange },
  { key: 'profile', label: 'My Profile', icon: CircleUser },
];

const PAGE_TITLE: Record<PageKey, string> = {
  dashboard: 'Dashboard',
  enquiry: 'Website Enquiries',
  quotation: 'Quotations',
  catalog: 'Product Catalog',
  parts: 'Product Parts',
  hr: 'Human Resources',
  attendance: 'My Attendance',
  leaves: 'My Leaves',
  po: 'Purchase Orders',
  so: 'Sales Orders',
  product: 'Products',
  followup: 'Sales Follow-up',
  gps: 'GPS Tracking',
  profile: 'My Profile',
};

const PAGE_SUBTITLE: Partial<Record<PageKey, string>> = {
  dashboard: 'Overview of everything happening across Criti Care.',
  enquiry: 'Live enquiries submitted through the website.',
  catalog: 'Manage product inventory with images and details.',
  parts: 'Manage spare parts and components with pricing.',
  so: 'Sales orders and their fulfilment status.',
  followup: 'Morning / evening customer follow-ups, GPS-tracked.',
  gps: 'Real-time GPS pings & Excel upload, mapped by route.',
  hr: 'Employees, attendance and leaves.',
  attendance: 'Check in and check out, and see your history.',
  leaves: 'Apply for leave and track your requests.',
  profile: 'Your photo and account details.',
};

// ── count-up animation for the stat numbers ──
function useCountUp(target: number, run: boolean, duration = 900) {
  const still = useReducedMotion();
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (still) { setVal(target); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run, duration, still]);
  return val;
}

// ── generic data hook for list pages ──
function useList(fetcher: () => Promise<{ rows: Record<string, unknown>[] }>) {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    fetcher()
      .then((r) => setRows(r.rows || []))
      .catch(() => setError('Could not load data. Is the backend running?'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { load(); }, [load]);
  return { rows, loading, error, reload: load };
}

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

// ───────────────────────── Dashboard ─────────────────────────
const STAT_CARDS: {
  key: keyof DashboardResponse['counts'];
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
  glow: string;
}[] = [
  { key: 'enquiries', label: 'Website Enquiries', icon: MessageSquare, tone: 'from-cyan-500 to-sky-600', glow: 'shadow-cyan-500/25' },
  { key: 'quotations', label: 'Quotations', icon: FileText, tone: 'from-violet-500 to-purple-600', glow: 'shadow-violet-500/25' },
  { key: 'salesOrders', label: 'Sales Orders', icon: Truck, tone: 'from-emerald-500 to-green-600', glow: 'shadow-emerald-500/25' },
  { key: 'purchaseOrders', label: 'Purchase Orders', icon: ShoppingCart, tone: 'from-amber-500 to-orange-600', glow: 'shadow-amber-500/25' },
  { key: 'products', label: 'Products', icon: Package, tone: 'from-rose-500 to-pink-600', glow: 'shadow-rose-500/25' },
  { key: 'customers', label: 'Customers', icon: Users, tone: 'from-slate-600 to-slate-800', glow: 'shadow-slate-500/25' },
];

const StatCard: React.FC<{
  label: string;
  value: number | null;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
  glow: string;
}> = ({ label, value, icon: Icon, tone, glow }) => {
  const display = useCountUp(value ?? 0, value != null);
  return (
    <motion.div
      variants={item}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25, ease: EASE }}
      className="group relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm transition-shadow hover:shadow-xl"
    >
      {/* subtle gradient wash on hover */}
      <div className={`pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br ${tone} opacity-[0.07] blur-2xl transition-opacity group-hover:opacity-20`} />
      <div className="flex items-start justify-between">
        <span className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${tone} text-white shadow-lg ${glow}`}>
          <Icon className="h-5 w-5" />
        </span>
        <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-slate-500" />
      </div>
      <p className="mt-4 text-3xl font-black tracking-tight text-slate-900">
        {value == null ? <span className="text-slate-300">—</span> : display.toLocaleString('en-IN')}
      </p>
      <p className="mt-0.5 text-xs font-semibold text-slate-500">{label}</p>
    </motion.div>
  );
};

// ── Notifications (topbar bell) ──
// Built from live data: admins see pending leave requests, live meetings and new website
// enquiries; employees see their own leave decisions. "Read" state is a per-browser convenience.
interface Notice { id: string; title: string; sub: string; at: number; page: PageKey; tone: string; icon: React.ComponentType<{ className?: string }> }

const ago = (t: number) => {
  const m = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
};
const tsOf = (v: unknown) => { const n = new Date(v as string).getTime(); return isNaN(n) ? 0 : n; };
const leaveDates = (l: Record<string, unknown>) =>
  l.halfDay ? `${fmtDate(l.fromDate)} · ${String(l.session || 'First Half')}` : `${fmtDate(l.fromDate)} → ${fmtDate(l.toDate)}`;

const NotificationBell: React.FC<{ isEmployee: boolean; userId: string; onGo: (p: PageKey) => void }> = ({ isEmployee, userId, onGo }) => {
  const [items, setItems] = useState<Notice[]>([]);
  const [open, setOpen] = useState(false);
  const seenKey = `erp-notif-seen-${userId || 'me'}`;
  const [seen, setSeen] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(seenKey) || '[]'); } catch { return []; }
  });
  const boxRef = useRef<HTMLDivElement>(null);

  const saveSeen = (ids: string[]) => {
    setSeen(ids);
    try { localStorage.setItem(seenKey, JSON.stringify(ids.slice(-300))); } catch { /* ignore */ }
  };

  useEffect(() => {
    const load = async () => {
      const out: Notice[] = [];
      if (isEmployee) {
        const r = await erpApi.leaves(userId || undefined).catch(() => null);
        for (const l of r?.rows || []) {
          const st = String(l.status || 'pending').toLowerCase();
          if (st === 'pending') continue;
          out.push({
            id: `leave-${l._id}-${st}`, page: 'leaves', at: tsOf(l.updatedAt || l.createdAt),
            title: `Your leave was ${st}`, sub: `${String(l.type || 'Leave')} · ${leaveDates(l)}`,
            tone: st === 'approved' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600', icon: CalendarRange,
          });
        }
      } else {
        const [lv, vs, en] = await Promise.all([
          erpApi.leaves().catch(() => null),
          erpApi.visits(new Date().toLocaleDateString('en-CA')).catch(() => null),
          erpApi.enquiries().catch(() => null),
        ]);
        for (const l of lv?.rows || []) {
          if (String(l.status || 'pending').toLowerCase() !== 'pending') continue;
          out.push({
            id: `leave-${l._id}`, page: 'hr', at: tsOf(l.createdAt),
            title: `Leave request · ${String(l.employeeName || 'Employee')}`, sub: `${String(l.type || 'Leave')} · ${leaveDates(l)}`,
            tone: 'bg-amber-50 text-amber-600', icon: CalendarRange,
          });
        }
        for (const v of vs?.rows || []) {
          if (v.status !== 'started' && v.status !== 'arrived') continue;
          out.push({
            id: `live-${v._id}`, page: 'followup', at: tsOf(v.departDateTime),
            title: `${String(v.employeeName || v.salesPersonName || 'Sales person')} is in a meeting`, sub: String(v.customerName || ''),
            tone: 'bg-red-50 text-red-600', icon: Navigation,
          });
        }
        for (const e of (en?.rows || []).slice(0, 50)) {
          if (e.followUpStatus && e.followUpStatus !== 'new') continue;
          out.push({
            id: `enq-${e._id}`, page: 'enquiry', at: tsOf(e.createdAt),
            title: `New enquiry · ${String(e.name || 'Website visitor')}`, sub: String(e.product || e.phone || ''),
            tone: 'bg-cyan-50 text-cyan-600', icon: MessageSquare,
          });
        }
      }
      setItems(out.sort((a, b) => b.at - a.at).slice(0, 30));
    };
    load();
    const t = window.setInterval(load, 60000);
    return () => window.clearInterval(t);
  }, [isEmployee, userId]);

  // close on outside click / Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const unread = items.filter((n) => !seen.includes(n.id)).length;

  return (
    <div ref={boxRef} className="relative">
      <button onClick={() => setOpen((o) => !o)} title="Notifications"
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${open ? 'border-cyan-200 bg-cyan-50 text-cyan-700' : 'border-slate-200 bg-white text-slate-600 hover:border-cyan-200 hover:text-cyan-700'}`}>
        {unread > 0 ? <BellRing className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-red-600 px-1 text-[10px] font-bold text-white shadow ring-2 ring-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.18 }}
            className="absolute right-0 top-12 z-30 w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-900/10">
            <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white px-4 py-3">
              <div>
                <div className="text-sm font-bold text-slate-900">Notifications</div>
                <div className="text-[11px] text-slate-500">{unread ? `${unread} unread` : 'You are all caught up'}</div>
              </div>
              {unread > 0 && (
                <button onClick={() => saveSeen([...new Set([...seen, ...items.map((n) => n.id)])])}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-cyan-700 hover:bg-cyan-50">
                  <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                </button>
              )}
            </div>
            <div className="max-h-[420px] overflow-y-auto">
              {items.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <Bell className="mx-auto mb-2 h-7 w-7 text-slate-300" />
                  <p className="text-sm text-slate-400">No notifications yet.</p>
                </div>
              ) : items.map((n) => {
                const isNew = !seen.includes(n.id);
                const Icon = n.icon;
                return (
                  <button key={n.id} onClick={() => { if (isNew) saveSeen([...seen, n.id]); setOpen(false); onGo(n.page); }}
                    className={`flex w-full items-start gap-3 border-b border-slate-50 px-4 py-3 text-left transition-colors last:border-0 hover:bg-slate-50 ${isNew ? 'bg-cyan-50/30' : ''}`}>
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${n.tone}`}><Icon className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-sm ${isNew ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>{n.title}</span>
                      {n.sub && <span className="block truncate text-xs text-slate-500">{n.sub}</span>}
                      <span className="mt-0.5 block text-[10px] text-slate-400">{n.at ? ago(n.at) : ''}</span>
                    </span>
                    {isNew && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-cyan-500" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ── Live meetings: today's visits that are checked in but not yet checked out ──
const LiveMeetings: React.FC<{ onGo: (p: PageKey) => void }> = ({ onGo }) => {
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const load = () => {
      erpApi.visits(new Date().toLocaleDateString('en-CA'))
        .then((r) => setRows((r.rows || []).filter((v) => v.status === 'started' || v.status === 'arrived')))
        .catch(() => setRows((p) => p ?? []));
      setNow(Date.now());
    };
    load();
    const t = window.setInterval(load, 30000);
    return () => window.clearInterval(t);
  }, []);

  const since = (v: unknown) => {
    const d = new Date(v as string);
    return isNaN(d.getTime()) ? '—' : d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };
  const elapsed = (v: unknown) => {
    const m = Math.max(0, Math.round((now - new Date(v as string).getTime()) / 60000));
    return isNaN(m) ? '' : m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
  };
  const initials = (s: string) => s.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

  return (
    <motion.div variants={item}>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
          </span>
          Live meetings
          {rows && rows.length > 0 && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-600 ring-1 ring-red-200">{rows.length}</span>}
        </h3>
        <button onClick={() => onGo('followup')} className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 transition-colors hover:text-cyan-600">
          View all <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {rows === null ? (
        <div className="h-20 animate-pulse rounded-2xl border border-slate-200/70 bg-white shadow-sm" />
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white px-4 py-6 text-center text-sm text-slate-400 shadow-sm">
          No one is in a live meeting right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((v) => {
            const name = String(v.employeeName || v.salesPersonName || 'Unknown');
            return (
              <button key={String(v._id)} onClick={() => onGo('followup')}
                className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white p-3 text-left shadow-sm transition-shadow hover:shadow-md">
                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-sky-600 text-xs font-bold text-white">
                  {initials(name)}
                  <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-red-500" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-slate-900">{name}</div>
                  <div className="flex items-center gap-1 truncate text-xs text-slate-500">
                    <MapPin className="h-3 w-3 shrink-0 text-rose-500" />
                    <span className="truncate">{String(v.customerName || '—')}{v.address ? ` · ${String(v.address)}` : ''}</span>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-black text-red-600">{elapsed(v.departDateTime)}</div>
                  <div className="text-[10px] text-slate-400">since {since(v.departDateTime)}</div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};

const DashboardPage: React.FC<{ user: ErpUser; onGo: (p: PageKey) => void }> = ({ user, onGo }) => {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    erpApi.dashboard().then(setData).catch(() => setError('Could not load dashboard. Is the backend running?'));
  }, []);

  const counts = data?.counts;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = (user.name || user.email).split(' ')[0];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Hero greeting */}
      <motion.div
        variants={item}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a1324] via-[#0d1b33] to-[#102347] p-6 text-white shadow-xl sm:p-8"
      >
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-cyan-500/20 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" /> Criti Care ERP
          </span>
          <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
            {greeting}, {firstName} 👋
          </h2>
          <p className="mt-1.5 max-w-lg text-sm text-slate-300">
            Here&rsquo;s what&rsquo;s happening today — {fmtDate(new Date().toISOString())}.
          </p>
          <button
            onClick={() => onGo('enquiry')}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-white/20"
          >
            <MessageSquare className="h-4 w-4" /> View website enquiries <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </motion.div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {STAT_CARDS.map((c) => (
          <StatCard key={c.key} label={c.label} value={counts ? counts[c.key] : null} icon={c.icon} tone={c.tone} glow={c.glow} />
        ))}
      </div>

      <LiveMeetings onGo={onGo} />

      {error && (
        <motion.p variants={item} className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </motion.p>
      )}

      {/* Recent enquiries */}
      <motion.div variants={item}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800">Recent website enquiries</h3>
          <button onClick={() => onGo('enquiry')} className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 transition-colors hover:text-cyan-600">
            View all <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <DataTable columns={ENQUIRY_COLUMNS} rows={data?.recentEnquiries ?? []} loading={!data && !error} emptyText="No enquiries have come in yet." />
      </motion.div>
    </motion.div>
  );
};

// ───────────────────────── Column configs ─────────────────────────
const ENQUIRY_COLUMNS: Column[] = [
  { key: 'reference', label: 'Reference', mono: true, render: (v) => (v ? String(v) : <span className="text-slate-300">—</span>) },
  { key: 'name', label: 'Name', render: (v, r) => (
    <div>
      <div className="font-semibold text-slate-800">{String(v ?? '—')}</div>
      {!!r.organization && <div className="text-xs text-slate-500">{String(r.organization)}</div>}
    </div>
  ) },
  { key: 'phone', label: 'Phone', mono: true },
  { key: 'email', label: 'Email' },
  { key: 'product', label: 'Product Interested' },
  { key: 'quantity', label: 'Qty', align: 'center' },
  { key: 'createdAt', label: 'Received', render: (v) => fmtDate(v) },
];

const QUOTATION_COLUMNS: Column[] = [
  { key: 'quotationNo', label: 'Quotation No', mono: true },
  { key: 'customer.customerName', label: 'Customer', render: (v, r) => (
    <div>
      <div className="font-semibold text-slate-800">{String(v ?? '—')}</div>
      {!!get(r, 'customer.city') && <div className="text-xs text-slate-500">{String(get(r, 'customer.city'))}</div>}
    </div>
  ) },
  { key: 'taxSummary.grandTotal', label: 'Amount', align: 'right', render: (v) => fmtMoney(v) },
  { key: 'quotationDate', label: 'Date', render: (v) => fmtDate(v) },
  { key: 'status', label: 'Status', render: (v) => <StatusPill value={v} /> },
];

const SO_COLUMNS: Column[] = [
  { key: 'orderNumber', label: 'Order No', mono: true },
  { key: 'shippingAddress.name', label: 'Customer', render: (v, r) => (
    <div>
      <div className="font-semibold text-slate-800">{String(v ?? '—')}</div>
      {!!get(r, 'shippingAddress.city') && <div className="text-xs text-slate-500">{String(get(r, 'shippingAddress.city'))}</div>}
    </div>
  ) },
  { key: 'totalPrice', label: 'Amount', align: 'right', render: (v) => fmtMoney(v) },
  { key: 'paymentMethod', label: 'Payment', render: (v) => (v ? <span className="capitalize">{String(v)}</span> : <span className="text-slate-300">—</span>) },
  { key: 'orderDate', label: 'Date', render: (v) => fmtDate(v) },
  { key: 'status', label: 'Status', render: (v) => <StatusPill value={v} /> },
];

const PRODUCT_COLUMNS: Column[] = [
  { key: 'productCode', label: 'Code', mono: true },
  { key: 'productName', label: 'Product', render: (v, r) => (
    <div>
      <div className="font-semibold text-slate-800">{String(v ?? '—')}</div>
      {!!r.companyName && <div className="text-xs text-slate-500">{String(r.companyName)}</div>}
    </div>
  ) },
  { key: 'unitPrice', label: 'Unit Price', align: 'right', render: (v) => fmtMoney(v) },
  { key: 'gstRate', label: 'GST%', align: 'center', render: (v) => (v != null ? `${v}%` : '—') },
  { key: 'totalPrice', label: 'Total Price', align: 'right', render: (v) => fmtMoney(v) },
  { key: 'stock', label: 'Stock', align: 'center' },
  { key: 'status', label: 'Status', render: (v, r) => <StatusPill value={v ?? (r.isActive ? 'active' : 'inactive')} /> },
];

// ───────────────────────── List page wrapper ─────────────────────────
const ListPage: React.FC<{
  fetcher: () => Promise<{ rows: Record<string, unknown>[] }>;
  columns: Column[];
  emptyText?: string;
  note?: string;
}> = ({ fetcher, columns, emptyText, note }) => {
  const { rows, loading, error, reload } = useList(fetcher);
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="space-y-3">
      {note && <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">{note}</p>}
      <DataTable columns={columns} rows={rows} loading={loading} error={error} emptyText={emptyText} onRefresh={reload} />
    </motion.div>
  );
};

// ───────────────────────── Shell ─────────────────────────
interface ErpAppProps {
  user: ErpUser;
  onLogout: () => void;
}

export const ErpApp: React.FC<ErpAppProps> = ({ user, onLogout }) => {
  const still = useReducedMotion();
  const isEmployee = user.role === 'employee';
  const nav = isEmployee ? EMPLOYEE_NAV : ADMIN_NAV;
  const [page, setPage] = useState<PageKey>(isEmployee ? 'attendance' : 'dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // Live copy of the account so a new profile photo reflects immediately.
  const [profile, setProfile] = useState<ErpUser>(user);
  const [profileOpen, setProfileOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const go = (p: PageKey) => { setPage(p); setMobileOpen(false); };
  const initials = (profile.name || profile.email || '?').trim().slice(0, 1).toUpperCase();

  // Avatar: uploaded photo if present, else gradient initials.
  const Avatar = ({ sizes, text = 'text-sm', ring = '' }: { sizes: string; text?: string; ring?: string }) =>
    profile.profilePicture ? (
      // Whole image fits inside the circle (logos aren't cropped); a blurred copy fills the gaps.
      <span className={`${sizes} ${ring} relative block shrink-0 overflow-hidden rounded-full bg-slate-900`}>
        <img src={profile.profilePicture} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-125 object-cover opacity-70 blur-md" />
        <img src={profile.profilePicture} alt={profile.name || 'Profile'} className="relative h-full w-full object-contain p-[10%]" />
      </span>
    ) : (
      <span className={`${sizes} ${text} ${ring} flex items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-sky-600 font-bold text-white`}>
        {initials}
      </span>
    );

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadErr('');
    setUploading(true);
    try {
      const { url } = await uploadToCloudinary(file, { folder: 'criticare/profiles' });
      const res = await updateAccountPhoto(profile.email, url);
      const updated = { ...profile, ...(res.user || {}), profilePicture: res.user?.profilePicture || url };
      setProfile(updated);
      try { localStorage.setItem('criticare.user', JSON.stringify(updated)); } catch { /* ignore */ }
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : 'Upload failed. Try again.');
    } finally {
      setUploading(false);
    }
  };

  // The ERP is a full-screen fixed overlay with its own scroll area. Freeze the page
  // behind it using the app's shared scroll lock (Lenis/html — never body, which would
  // strand the page). The ERP's own scroll containers opt out of Lenis via
  // `data-lenis-prevent` so the mouse wheel scrolls them natively.
  useEffect(() => lockScroll(), []);

  const renderSidebar = (mini: boolean) =>
    mini ? (
      // Collapsed light rail
      <div className="relative flex h-full w-full flex-col items-center border-r border-slate-200 bg-white">
        {/* expand (hamburger) */}
        <div className="flex h-16 w-full items-center justify-center">
          <button
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>

        {/* nav */}
        <nav className="flex flex-1 flex-col items-center gap-2 overflow-visible py-2">
          {nav.map(({ key, label, icon: Icon }) => {
            const active = page === key;
            return (
              <button
                key={key}
                onClick={() => go(key)}
                title={label}
                className={`group relative flex h-11 w-11 items-center justify-center rounded-2xl transition-colors ${active ? '' : 'hover:bg-slate-100'}`}
              >
                {active && (
                  <motion.span
                    layoutId={still ? undefined : 'erp-rail-active'}
                    className="absolute inset-0 rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 shadow-lg shadow-cyan-500/30"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <Icon className={`relative z-10 h-5 w-5 ${active ? 'text-white' : 'text-slate-400 group-hover:text-slate-700'}`} />
                <span className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 lg:block">
                  {label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* footer: avatar + logout */}
        <div className="flex flex-col items-center gap-2 border-t border-slate-100 py-3">
          <button onClick={() => setProfileOpen(true)} title={profile.name || profile.email} className="rounded-full">
            <Avatar sizes="h-10 w-10" ring="shadow ring-2 ring-white" />
          </button>
          <button
            onClick={onLogout}
            title="Log out"
            className="group relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
          >
            <LogOut className="h-5 w-5" />
            <span className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 lg:block">
              Log out
            </span>
          </button>
        </div>
      </div>
    ) : (
    <div className="relative flex h-full w-full flex-col bg-gradient-to-b from-[#0c1736] via-[#0a1324] to-[#070e1f] text-slate-300">
      {/* ambient glows (contained so nav tooltips can still overflow) */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute bottom-24 -right-10 h-40 w-40 rounded-full bg-sky-500/10 blur-3xl" />
      </div>

      {/* header / brand */}
      <div className={`relative flex h-16 items-center border-b border-white/10 ${mini ? 'justify-center px-2' : 'gap-2.5 px-5'}`}>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-sky-600 text-sm font-black text-white shadow-lg shadow-cyan-500/30">
          Cc
        </span>
        {!mini && (
          <div className="leading-tight">
            <div className="text-sm font-bold text-white">Criti Care</div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">ERP Portal</div>
          </div>
        )}
        <button onClick={() => setMobileOpen(false)} className="ml-auto text-slate-400 lg:hidden">
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* nav */}
      <nav className={`relative flex-1 space-y-1 p-3 ${mini ? 'overflow-visible' : 'overflow-y-auto'}`}>
        {!mini && <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">Menu</p>}
        {nav.map(({ key, label, icon: Icon }) => {
          const active = page === key;
          return (
            <button
              key={key}
              onClick={() => go(key)}
              title={mini ? label : undefined}
              className={`group relative flex w-full items-center rounded-xl text-sm font-medium transition-colors ${
                mini ? 'justify-center px-0 py-3' : 'gap-3 px-3 py-2.5'
              } ${active ? 'text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
            >
              {active && (
                <motion.span
                  layoutId={still ? undefined : 'erp-nav-active'}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-cyan-500/25 to-sky-500/5 ring-1 ring-cyan-400/40"
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                />
              )}
              {active && <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-cyan-400" />}
              <Icon className="relative z-10 h-5 w-5 shrink-0" />
              {!mini && <span className="relative z-10">{label}</span>}
              {/* tooltip when collapsed */}
              {mini && (
                <span className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white opacity-0 shadow-lg ring-1 ring-white/10 transition-opacity group-hover:opacity-100 lg:block">
                  {label}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* footer: user + logout */}
      <div className="relative border-t border-white/10 p-3">
        {mini ? (
          <span className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-sky-600 text-xs font-bold text-white" title={user.name || user.email}>
            {initials}
          </span>
        ) : (
          <button onClick={() => setProfileOpen(true)} className="mb-2 flex w-full items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5 text-left ring-1 ring-white/5 transition-colors hover:bg-white/10">
            <span className="shrink-0"><Avatar sizes="h-8 w-8" text="text-xs" /></span>
            <div className="min-w-0 leading-tight">
              <div className="truncate text-xs font-semibold text-white">{profile.name || profile.email}</div>
              <div className="truncate text-[10px] capitalize text-slate-400">{profile.role}</div>
            </div>
          </button>
        )}
        <button
          onClick={onLogout}
          title={mini ? 'Log out' : undefined}
          className={`group flex w-full items-center rounded-xl text-sm font-medium text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-300 ${
            mini ? 'justify-center px-0 py-2.5' : 'gap-3 px-3 py-2.5'
          }`}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {!mini && 'Log out'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[60] flex bg-slate-100 text-slate-900">
      {/* Desktop sidebar (collapsible) */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 256 }}
        initial={false}
        transition={still ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 34 }}
        className="relative hidden shrink-0 lg:block"
      >
        {renderSidebar(collapsed)}
        {/* collapse toggle (expand is the hamburger inside the collapsed rail) */}
        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            aria-label="Collapse sidebar"
            className="absolute -right-3 top-[70px] z-40 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-md transition-colors hover:text-cyan-700"
          >
            <ChevronRight className="h-3.5 w-3.5 rotate-180" />
          </button>
        )}
      </motion.aside>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-20 bg-black/50 lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              className="fixed inset-y-0 left-0 z-30 w-64 lg:hidden"
            >
              {renderSidebar(false)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-slate-200/70 bg-white/75 px-4 backdrop-blur-xl sm:h-[72px] sm:px-6">
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent" />
          <button onClick={() => setMobileOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 lg:hidden">
            <Menu className="h-5 w-5" />
          </button>
          {(() => {
            const PageIcon = nav.find((n) => n.key === page)?.icon || LayoutDashboard;
            return (
              <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-lg shadow-cyan-500/25 sm:flex">
                <PageIcon className="h-5 w-5" />
              </span>
            );
          })()}
          <div className="min-w-0">
            <h1 className="truncate text-lg font-black tracking-tight text-slate-900 sm:text-xl">{PAGE_TITLE[page]}</h1>
            {PAGE_SUBTITLE[page] && <p className="hidden truncate text-xs text-slate-500 sm:block">{PAGE_SUBTITLE[page]}</p>}
          </div>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 md:inline-flex">
              <CalendarCheck className="h-4 w-4 text-cyan-600" />
              {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
            <NotificationBell isEmployee={isEmployee} userId={profile.id || ''} onGo={go} />
            <span aria-hidden className="hidden h-8 w-px bg-slate-200 sm:block" />
            <button
              onClick={() => setProfileOpen(true)}
              title="Profile photo"
              className="flex items-center gap-2.5 rounded-full border border-transparent p-0.5 transition-colors hover:border-cyan-200 hover:bg-cyan-50/50 sm:border-slate-200 sm:bg-white sm:py-1 sm:pl-1 sm:pr-3.5"
            >
              <Avatar sizes="h-9 w-9" ring="shadow-lg shadow-cyan-500/25" />
              <span className="hidden text-left sm:block">
                <span className="block max-w-[140px] truncate text-sm font-bold leading-tight text-slate-800">{profile.name || profile.email}</span>
                <span className="flex items-center gap-1 text-[11px] capitalize text-slate-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {profile.role}
                </span>
              </span>
            </button>
          </div>
        </header>

        {/* Content */}
        <main data-lenis-prevent className="relative min-h-0 flex-1 overflow-y-auto bg-gradient-to-b from-slate-50 to-slate-100 p-4 sm:p-6">
          {/* soft background accents */}
          <div aria-hidden className="pointer-events-none fixed right-0 top-16 -z-0 h-72 w-72 rounded-full bg-cyan-400/5 blur-3xl" />
          <div className="relative z-[1]">
            <AnimatePresence mode="wait">
              <motion.div
                key={page}
                initial={still ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {page === 'dashboard' && <DashboardPage user={user} onGo={go} />}
                {page === 'enquiry' && <EnquiryPage />}
                {page === 'quotation' && <QuotationPage user={profile} />}
                {page === 'catalog' && <CatalogPage />}
                {page === 'parts' && <PartsPage />}
                {page === 'hr' && <HrPage user={profile} />}
                {page === 'attendance' && <AttendancePage user={profile} admin={false} />}
                {page === 'followup' && <SalesPage user={profile} admin={!isEmployee} />}
                {page === 'gps' && <GpsTrackingPage user={profile} />}
                {page === 'profile' && (
                  <MyProfilePage user={profile} isEmployee={isEmployee} avatar={<Avatar sizes="h-28 w-28" text="text-4xl" ring="ring-4 ring-white/15" />}
                    uploading={uploading} uploadErr={uploadErr} onChangePhoto={() => fileRef.current?.click()} onGoHr={isEmployee ? undefined : () => go('hr')} />
                )}
                {page === 'leaves' && <LeavePage user={profile} admin={false} />}
                {page === 'po' && (
                  <ListPage
                    fetcher={erpApi.purchaseOrders}
                    columns={[
                      { key: 'poNumber', label: 'PO No', mono: true },
                      { key: 'supplier', label: 'Supplier' },
                      { key: 'totalPrice', label: 'Amount', align: 'right', render: (v) => fmtMoney(v) },
                      { key: 'createdAt', label: 'Date', render: (v) => fmtDate(v) },
                      { key: 'status', label: 'Status', render: (v) => <StatusPill value={v} /> },
                    ]}
                    emptyText="No purchase orders found."
                    note="No purchase-order collection is configured yet. Tell us which collection holds your POs and this page will list them."
                  />
                )}
                {page === 'so' && <ListPage fetcher={erpApi.salesOrders} columns={SO_COLUMNS} emptyText="No sales orders found." />}
                {page === 'product' && <ListPage fetcher={erpApi.products} columns={PRODUCT_COLUMNS} emptyText="No products found." />}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* hidden file input for profile photo */}
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />

      {/* Profile photo modal */}
      <AnimatePresence>
        {profileOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => !uploading && setProfileOpen(false)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={still ? false : { opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.98 }}
              transition={{ duration: 0.25, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <h3 className="text-lg font-bold text-slate-900">Profile photo</h3>
                <button onClick={() => !uploading && setProfileOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
              </div>
              <div className="flex flex-col items-center gap-4 p-6">
                <div className="relative">
                  {profile.profilePicture ? (
                    <Avatar sizes="h-28 w-28" ring="ring-4 ring-slate-100" />
                  ) : (
                    <span className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-sky-600 text-4xl font-bold text-white ring-4 ring-slate-100">{initials}</span>
                  )}
                  {uploading && (
                    <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-white">
                      <Loader2 className="h-7 w-7 animate-spin" />
                    </span>
                  )}
                </div>
                <div className="text-center">
                  <div className="font-semibold text-slate-900">{profile.name || profile.email}</div>
                  <div className="text-xs capitalize text-slate-500">{profile.role}</div>
                </div>
                {uploadErr && <p className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-center text-xs text-red-600">{uploadErr}</p>}
                <button
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-cyan-600/25 transition-colors hover:bg-cyan-500 disabled:opacity-60"
                >
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                  {uploading ? 'Uploading…' : profile.profilePicture ? 'Change photo' : 'Upload photo'}
                </button>
                <p className="text-center text-[11px] text-slate-400">JPG, PNG or GIF. Stored securely on Cloudinary.</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
