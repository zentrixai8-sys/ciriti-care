import { TrainingVideosPage } from './TrainingVideosPage';
import { UploadedFilesPage } from './UploadedFilesPage';
import { DeliveryPage } from './DeliveryPage';
import { OrthopaedicImplantPage } from './OrthopaedicImplantPage';
import { ContractCollectionPage } from './ContractCollectionPage';
import { TermsManagementPage } from './TermsManagementPage';
import { StoreManagementPage } from './StoreManagementPage';
import { PmsPage } from './PmsPage';
import { ReportsPage } from './ReportsPage';
import { CallsPage } from './CallsPage';
import { SalesTargetOverview } from './OverviewTargets';
import { playNotificationSound } from './notificationSound';
import { SearchableSelect } from './CustomSelect';
import { ExpensesPage } from './ExpensesPage';
import { SalesOrdersPage } from './SalesOrdersPage';
import { ProductMasterPage } from './ProductMasterPage';
import { usePullToRefresh } from './usePullToRefresh';
import { DashboardToday, DashboardCatalog } from './DashboardHighlights';
import { DEFAULT_PAGE_ACCESS, PAGE_ACCESS_OPTIONS } from './pageAccess';
import { CustomerEquipmentPage } from './CustomerEquipmentPage';
import { AmcManagementPage } from './AmcManagementPage';
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  BarChart3, Video, Warehouse, LayoutDashboard, MessageSquare, FileText, ShoppingCart, Truck, Package,
  LogOut, Menu, X, Users, ChevronRight, Sparkles, Camera, Loader2,
  CalendarCheck, CalendarRange, Navigation, MapPin, MapPinned, Bell, BellRing, CheckCheck, CircleUser,
  ArrowUpRight, Check, CheckCircle2, Layers, Receipt, Wallet, UsersRound, Building2, Plus, ShieldCheck, Target, Settings, ListChecks, Trash2, ClipboardList, PhoneCall, FolderOpen,
} from 'lucide-react';
import { lockScroll } from '../../utils/smoothScroll';
import { uploadToCloudinary } from '../../utils/cloudinary';
import { BrandLogo } from '../BrandLogo';
import { erpApi, setErpSession, clearPendingErpReads, waitForErpRefresh, updateAccountPhoto, fmtDate, fmtMoney, get, type ErpUser, type DashboardResponse, type EmployeeOption } from './erpApi';
import { DataTable, StatusPill, type Column } from './DataTable';
import { EnquiryPage } from './EnquiryPage';
import { QuotationPage } from './QuotationPage';
import { CatalogPage } from './CatalogPage';
import { BillingPage } from './BillingPage';
import { PaymentFollowUpPage } from './PaymentFollowUpPage';
import { EmployeePage } from './EmployeePage';
import { CustomerPage } from './CustomerPage';
import PartsPage from './PartsPage';
import { HrPage, type HrTab } from './HrPage';
import { MarkAttendanceCard } from './MarkAttendanceCard';
import { EmployeeHomePage } from './EmployeeHomePage';
import { AttendancePage } from './AttendancePage';
import { LeavePage } from './LeavePage';
import { SalesPage } from './SalesPage';
import { GpsTrackingPage } from './GpsTrackingPage';
import { TargetsPage } from './TargetsPage';
import { SettingsPage, SETTINGS_SECTIONS, type SettingsSection } from './SettingsPage';
import { NotificationsPage } from './NotificationsPage';
import { TasksPage } from './TasksPage';
import { useChartStyle, usePaletteColors, useApplyFont, useApplyTheme, applyUiSettings, type ChartStyle } from './chartPrefs';
import { MyProfilePage } from './MyProfilePage';
import { PushNotifications, disablePush, usePushSetup, type PushSetup } from './PushNotifications';
import { BillToMadePage } from './BillToMadePage';

type PageKey = 'reports' | 'master' | 'amc' | 'training' | 'files' | 'delivery' | 'orthopaedic-implant' | 'collection-calls' | 'store' | 'service-calls' | 'workshop-calls' | 'pms' | 'expenses' | 'mark-attendance' | 'equipment' | 'dashboard' | 'tasks' | 'enquiry' | 'quotation' | 'billing' | 'bill-to-made' | 'payments' | 'employees' | 'customers' | 'catalog' | 'parts' | 'hr' | 'attendance' | 'leaves' | 'po' | 'so' | 'product' | 'followup' | 'interested-leads' | 'gps' | 'targets' | 'notices' | 'terms' | 'settings' | 'profile';

function ComingSoonPage({ title, icon: Icon }: { title: string; icon: React.ComponentType<{ className?: string }> }) {
  const reduced = useReducedMotion();
  return <motion.section initial={reduced ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="relative isolate flex min-h-[55dvh] flex-col items-center justify-center overflow-hidden rounded-3xl border border-slate-300 bg-white/90 px-5 py-12 text-center shadow-sm sm:min-h-[60vh]">
    <motion.div aria-hidden="true" className="pointer-events-none absolute -z-10 h-64 w-64 rounded-full bg-amber-200/25 blur-3xl" animate={reduced ? undefined : { x: [-60, 60, -60], y: [20, -30, 20], scale: [1, 1.2, 1] }} transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }} />
    <motion.span className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-900 text-amber-300 shadow-lg" animate={reduced ? undefined : { y: [0, -10, 0], rotate: [0, -3, 3, 0] }} transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}><Icon className="h-10 w-10" /></motion.span>
    <motion.p initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15, duration: 0.6 }} className="text-sm font-bold uppercase tracking-widest text-slate-600">{title}</motion.p>
    <motion.h2 initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.7 }} className="relative mt-4 overflow-hidden text-4xl font-black tracking-tight text-slate-950 sm:text-6xl lg:text-7xl">COMING SOON
      {!reduced && <motion.span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent" initial={{ x: '-120%' }} animate={{ x: ['-120%', '120%', '120%'] }} transition={{ duration: 5, repeat: Infinity, times: [0, 0.45, 1], ease: 'easeInOut' }} />}
    </motion.h2>
    <div aria-hidden="true" className="relative mt-6 h-1.5 w-24 overflow-hidden rounded-full bg-amber-100"><motion.div className="absolute inset-y-0 left-0 w-12 rounded-full bg-amber-400" animate={reduced ? undefined : { x: [0, 48, 0] }} transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }} /></div>
  </motion.section>;
}

const EASE = [0.2, 0.8, 0.25, 1] as const;

type IconC = React.ComponentType<{ className?: string }>;
type NavItem = { key: PageKey; label: string; icon: IconC; children?: readonly { key: HrTab | SettingsSection; label: string; icon: IconC }[] };
type NavSection = { title?: string; items: NavItem[] };

const ADMIN_NAV: NavSection[] = [
  { items: [{ key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
  { items: [{ key: 'tasks', label: 'One-Time Tasks', icon: ListChecks }, { key: 'expenses', label: 'Expenses', icon: Wallet }] },
  { items: [
      {
        key: 'hr',
        label: 'HR',
        icon: Users,
        children: [
          { key: 'directory', label: 'Employee Directory', icon: Users },
          { key: 'jobs', label: 'Career Jobs', icon: FileText },
          { key: 'attendance', label: 'Attendance', icon: CalendarCheck },
          { key: 'leaves', label: 'Leaves', icon: CalendarRange },
          { key: 'salary', label: 'Salary Slips', icon: Wallet },
        ],
      },
  ] },
  { items: [{ key: 'interested-leads', label: 'Interested Leads', icon: CheckCircle2 }] },
  {
    title: 'Sales',
    items: [
      { key: 'followup', label: 'Sales Follow-up', icon: Navigation },
      { key: 'enquiry', label: 'Enquiry', icon: MessageSquare },
      { key: 'quotation', label: 'Quotation', icon: FileText },
      { key: 'so', label: 'Sales Orders', icon: Truck },
      { key: 'billing', label: 'Billing', icon: Receipt },
      { key: 'bill-to-made', label: 'Bill to Made', icon: Receipt },
      { key: 'payments', label: 'Payment Follow-up', icon: Wallet },
      { key: 'customers', label: 'Customers', icon: Building2 },
      { key: 'equipment', label: 'Customer Equipment', icon: Package },
      { key: 'targets', label: 'Targets', icon: Target },
      { key: 'gps', label: 'GPS Tracking', icon: MapPin },
    ],
  },
  { items: [{ key: 'orthopaedic-implant', label: 'Orthopaedic Implant', icon: ClipboardList }] },
  { items: [{ key: 'collection-calls', label: 'Contract Collection Call', icon: PhoneCall }] },
  {
    title: 'Support',
    items: [
      { key: 'service-calls', label: 'Service Calls', icon: Bell },
      { key: 'workshop-calls', label: 'Workshop Calls', icon: Package },
      { key: 'pms', label: 'PMS', icon: ClipboardList },
      { key: 'amc', label: 'AMC Management', icon: ShieldCheck },
    ],
  },
  {
    title: 'Inventory',
    items: [
      { key: 'catalog', label: 'Catalog', icon: Package },
      { key: 'master', label: 'Product Master', icon: Layers },
      { key: 'parts', label: 'Parts', icon: Layers },
      { key: 'store', label: 'Store Management', icon: Warehouse },
    ],
  },
  {
    title: 'System',
    items: [
      { key: 'reports', label: 'Reports', icon: BarChart3 },
      { key: 'training', label: 'Training Videos', icon: Video },
      { key: 'settings', label: 'Settings', icon: Settings, children: SETTINGS_SECTIONS },
    ],
  },
];

const EMPLOYEE_NAV: NavSection[] = [
  {
    title: 'My work',
    items: [
      { key: 'tasks', label: 'My Tasks', icon: ListChecks },
      { key: 'attendance', label: 'Attendance', icon: CalendarCheck },
      { key: 'targets', label: 'My Targets', icon: Target },
      { key: 'followup', label: 'Sales Follow-up', icon: Navigation },
      { key: 'interested-leads', label: 'Interested Leads', icon: CheckCircle2 },
      { key: 'gps', label: 'GPS Tracking', icon: MapPin },
    ],
  },
  { title: 'Time off', items: [{ key: 'leaves', label: 'My Leaves', icon: CalendarRange }] },
];

// Primary shortcuts for the mobile floating tab bar.
const MOBILE_PRIMARY: { admin: PageKey[]; employee: PageKey[] } = {
  admin: ['dashboard', 'attendance', 'expenses', 'quotation'],
  employee: ['dashboard', 'attendance', 'expenses', 'quotation'],
};

const PAGE_TITLE: Record<PageKey, string> = {
  reports: 'Reports',
  master: 'Product Master',
  amc: 'AMC Management',
  training: 'Training Videos', files: 'Uploaded Files', delivery: 'Delivery', 'orthopaedic-implant': 'Orthopaedic Implant', 'collection-calls': 'Contract Collection Call', store: 'Store Management',
  expenses: 'Expenses',
  dashboard: 'Dashboard',
  tasks: 'One-Time Tasks',
  enquiry: 'Website Enquiries',
  quotation: 'Quotations',
  billing: 'Billing',
  'bill-to-made': 'Bill to Made',
  payments: 'Payment Follow-up',
  employees: 'Employees',
  customers: 'Customers',
  equipment: 'Customer Equipment',
  catalog: 'Product Catalog',
  parts: 'Product Parts',
  hr: 'Human Resources',
  attendance: 'Attendance',
  'mark-attendance': 'Mark Attendance',
  leaves: 'My Leaves',
  po: 'Purchase Orders',
  so: 'Sales Orders',
  product: 'Products',
  followup: 'Sales Follow-up',
  'interested-leads': 'Interested Leads',
  gps: 'GPS Tracking',
  targets: 'Sales Targets',
  notices: 'Notifications',
  'service-calls': 'Service Calls',
  'workshop-calls': 'Workshop Calls',
  pms: 'Preventive Maintenance (PMS)',
  terms: 'Terms Management',
  settings: 'Settings',
  profile: 'My Profile',
};

const PAGE_SUBTITLE: Partial<Record<PageKey, string>> = {
  reports: 'Monthly travel, expenses, sales, performance and target achievement.',
  master: 'Product specifications, purchase costs and quotation sale rates.',
  amc: 'Track contract expiry, client calls, renewals and follow-ups.',
  pms: 'Monthly preventive maintenance: import, assign, visit and close with proof.',
  terms: 'Manage reusable Terms & Conditions for quotations, invoices, shipping, warranty and policies.',
  dashboard: 'Overview of everything happening across Criti Care.',
  tasks: 'Assign doctor visits and track completion with remarks.',
  enquiry: 'Live enquiries submitted through the website.',
  catalog: 'Manage product inventory with images and details.',
  billing: 'Tax invoices, payments and outstanding balances.',
  payments: 'Pending amounts, payment history and collection reminders.',
  employees: 'Staff directory — add, edit and remove team members.',
  customers: 'Hospital and customer directory with full contact details.',
  parts: 'Manage spare parts and components with pricing.',
  so: 'Sales orders and their fulfilment status.',
  followup: 'Morning / evening customer follow-ups, GPS-tracked.',
  gps: 'Real-time GPS pings & Excel upload, mapped by route.',
  targets: 'Set daily, weekly, monthly or yearly targets — tracked live from orders.',
  notices: 'Attendance, tasks and edit / delete approvals in one feed.',
  settings: 'Personalise your dashboard — chart style and more.',
  hr: 'Employees, attendance and leaves.',
  attendance: 'Your calendar, summary and attendance history.',
  'mark-attendance': 'Check in and check out with your location.',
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
// Theme: warm cream→yellow canvas, frosted white cards, charcoal (#2b2b2b) + yellow (#f6d55c) accents.
const GLASS = 'rounded-[2rem] bg-white/55 ring-1 ring-white/70 backdrop-blur-xl';

const STAT_CARDS: {
  key: keyof DashboardResponse['counts'];
  label: string;
  short: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'enquiries', label: 'Website Enquiries', short: 'Enq', icon: MessageSquare },
  { key: 'quotations', label: 'Quotations', short: 'Quo', icon: FileText },
  { key: 'salesOrders', label: 'Sales Orders', short: 'SO', icon: Truck },
  { key: 'purchaseOrders', label: 'Purchase Orders', short: 'PO', icon: ShoppingCart },
  { key: 'products', label: 'Products', short: 'Prod', icon: Package },
  { key: 'customers', label: 'Customers', short: 'Cust', icon: Users },
];

const pctOf = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

// Oversized thin number with a small icon + caption
const BigStat: React.FC<{ value: number | null; label: string; icon: React.ComponentType<{ className?: string }> }> = ({ value, label, icon: Icon }) => {
  const display = useCountUp(value ?? 0, value != null);
  return (
    <div className="flex items-end gap-2">
      <span className="mb-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/70 text-slate-600">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div>
        <p className="text-5xl font-extralight leading-none tracking-tight text-[#1f1f1f] xl:text-6xl">
          {value == null ? '—' : display.toLocaleString('en-IN')}
        </p>
        <p className="mt-1 text-xs text-slate-600">{label}</p>
      </div>
    </div>
  );
};

// Proportional pill bar (dark / yellow / hatched / outline), widths follow each record type's share
const HATCH = { backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,0.95) 0 6px, rgba(255,255,255,0.35) 6px 11px)' };
const MIX_STYLES = ['bg-[#2b2b2b] text-white', 'bg-[#f6d55c] text-[#2b2b2b]', 'text-slate-600', 'text-slate-700 ring-1 ring-slate-500/50'];

const MixBar: React.FC<{ items: { label: string; value: number }[] }> = ({ items }) => {
  const total = items.reduce((s, i) => s + i.value, 0);
  return (
    <div className="flex w-full gap-1.5">
      {items.map((it, i) => {
        const share = pctOf(it.value, total);
        return (
          <div key={it.label} className="min-w-[84px]" style={{ flexGrow: Math.max(share, 8), flexBasis: 0 }}>
            <p className="mb-2 truncate px-1 text-sm text-slate-700">{it.label}</p>
            <motion.div
              initial={{ scaleX: 0.6, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.6, ease: EASE, delay: 0.02 * i }}
              style={{ originX: 0, ...(i === 2 ? HATCH : {}) }}
              className={`flex h-11 items-center rounded-full px-4 text-xs ${MIX_STYLES[i % MIX_STYLES.length]}`}
            >
              {share}%
            </motion.div>
          </div>
        );
      })}
    </div>
  );
};

// Round "↗" button used in card corners
const CornerLink: React.FC<{ onClick: () => void; label: string }> = ({ onClick, label }) => (
  <button onClick={onClick} title={label} aria-label={label}
    className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm transition-colors hover:bg-[#2b2b2b] hover:text-white">
    <ArrowUpRight className="h-4 w-4" />
  </button>
);

// Thin vertical bar chart of all record counts; tallest bar is highlighted yellow with a value tag
const RecordsChart: React.FC<{ counts: DashboardResponse['counts'] | undefined }> = ({ counts }) => {
  const values = STAT_CARDS.map((c) => (counts ? counts[c.key] : 0) ?? 0);
  const max = Math.max(...values, 1);
  const top = values.indexOf(Math.max(...values));
  return (
    <div className="mt-4 flex h-40 items-end justify-between px-1">
      {STAT_CARDS.map((c, i) => {
        const v = values[i];
        const hl = counts != null && i === top && v > 0;
        return (
          <div key={c.key} className="flex h-full flex-col items-center justify-end gap-2" title={`${c.label}: ${v}`}>
            {hl && <span className="whitespace-nowrap rounded-full bg-[#f6d55c] px-2 py-0.5 text-[10px] text-[#2b2b2b]">{v.toLocaleString('en-IN')}</span>}
            <motion.span
              initial={{ height: 0 }}
              animate={{ height: `${Math.max(8, Math.round((v / max) * 72))}%` }}
              transition={{ duration: 0.7, ease: EASE, delay: 0.01 * i }}
              className={`w-2 rounded-full ${hl ? 'bg-[#f6d55c]' : 'bg-[#2b2b2b]'}`}
            />
            <span className={`h-1.5 w-1.5 rounded-full ${hl ? 'bg-[#f6d55c]' : 'bg-[#2b2b2b]'}`} />
            <span className="text-[10px] text-slate-500">{c.short}</span>
          </div>
        );
      })}
    </div>
  );
};

// ── Dashboard analytics widgets ──
const CHART_COLORS = ['#2b2b2b', '#f6d55c', '#8a8a8a', '#ffc700', '#bfb8a8', '#5a5a5a'];

const compactINR = (n: number) => {
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(1)}Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(1)}L`;
  if (n >= 1e3) return `₹${(n / 1e3).toFixed(1)}K`;
  return `₹${Math.round(n)}`;
};

const EmptyChart: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2 text-slate-400">
    <Layers className="h-7 w-7" />
    <p className="text-xs">{label}</p>
  </div>
);

// 7-day bar chart for Dashboard cards (Orthopaedic Implant & Service Calls)
const DashboardBarChart: React.FC<{
  rows: { date: string; count: number; value?: number }[];
  mode: 'last7' | 'recent';
  color: string;
}> = ({ rows, mode, color }) => {
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <div>
      <div className="flex h-32 items-end gap-2.5 border-b border-slate-200/80 px-2 pb-1">
        {rows.map((r) => {
          const pct = r.count > 0 ? Math.max(12, Math.round((r.count / max) * 100)) : 4;
          return (
            <div key={r.date} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[10px] font-bold tabular-nums text-slate-700">
                {r.count > 0 ? r.count : ''}
              </span>
              <div
                title={`${r.date}: ${r.count}`}
                className={`w-full max-w-[34px] rounded-t-lg transition-all duration-300 ${r.count > 0 ? color : 'bg-slate-200/70'}`}
                style={{ height: `${pct}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between">
        {rows.map((r) => (
          <span key={r.date} className="flex-1 text-center text-[10px] text-slate-500">
            {new Date(`${r.date}T00:00:00`).toLocaleDateString('en-IN', mode === 'recent' ? { day: 'numeric', month: 'short' } : { weekday: 'short' })}
          </span>
        ))}
      </div>
    </div>
  );
};

// 7-day quotation value as a filled area chart
const RevenueTrend: React.FC<{
  rows: { date: string; revenue: number; count: number }[];
  /** 'recent' days are not consecutive, so they need a full date rather than a weekday. */
  mode: 'last7' | 'recent';
}> = ({ rows, mode }) => {
  const max = Math.max(...rows.map((r) => r.revenue), 1);
  const W = 300;
  const H = 90;
  const pts = rows.map((r, i) => {
    const x = rows.length === 1 ? W / 2 : (i / (rows.length - 1)) * W;
    const y = H - 4 - (r.revenue / max) * (H - 12);
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${W},${H} L0,${H} Z`;

  return (
    <div>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-32 w-full overflow-visible">
          <defs>
            <linearGradient id="erp-rev-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f6d55c" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#f6d55c" stopOpacity="0" />
            </linearGradient>
          </defs>
          <motion.path
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, ease: EASE }}
            d={area} fill="url(#erp-rev-fill)"
          />
          <motion.path
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: EASE }}
            d={line} fill="none" stroke="#2b2b2b" strokeWidth={2}
            strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
          />
          {pts.map(([x, y], i) => (
            <circle key={rows[i].date} cx={x} cy={y} r={3} fill="#2b2b2b" stroke="#fff" strokeWidth={1.5}
              vectorEffect="non-scaling-stroke">
              <title>{`${rows[i].date} · ${compactINR(rows[i].revenue)} · ${rows[i].count} quotation(s)`}</title>
            </circle>
          ))}
        </svg>
      </div>
      <div className="mt-2 flex justify-between">
        {rows.map((r) => (
          <span key={r.date} className="flex-1 text-center text-[10px] text-slate-500">
            {new Date(`${r.date}T00:00:00`).toLocaleDateString('en-IN',
              mode === 'recent' ? { day: 'numeric', month: 'short' } : { weekday: 'short' })}
          </span>
        ))}
      </div>
    </div>
  );
};

// Donut breakdown of quotation value by product
const ProductMixDonut: React.FC<{ rows: { name: string; value: number }[] }> = ({ rows }) => {
  const total = rows.reduce((s, r) => s + r.value, 0);
  const R = 62;
  const RI = 49;
  const polar = (r: number, deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [70 + r * Math.cos(a), 70 + r * Math.sin(a)] as const;
  };

  let cursor = 0;
  const slices = rows.map((row, i) => {
    const start = cursor;
    const end = start + (row.value / total) * 360;
    cursor = end;
    const [x1, y1] = polar(R, end);
    const [x2, y2] = polar(R, start);
    const [x3, y3] = polar(RI, start);
    const [x4, y4] = polar(RI, end);
    const large = end - start <= 180 ? 0 : 1;
    return {
      ...row,
      color: CHART_COLORS[i % CHART_COLORS.length],
      pct: Math.round((row.value / total) * 100),
      d: `M${x1},${y1} A${R},${R} 0 ${large} 0 ${x2},${y2} L${x3},${y3} A${RI},${RI} 0 ${large} 1 ${x4},${y4} Z`,
    };
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 rounded-3xl bg-white/50 p-5">
      <div className="relative shrink-0">
        <svg viewBox="0 0 140 140" className="h-[176px] w-[176px]" role="img" aria-label="Product share of total quotation value">
          {/* A single category spans a full turn, where an arc path collapses — draw a ring instead. */}
          {slices.length === 1 ? (
            <circle cx={70} cy={70} r={(R + RI) / 2} fill="none" stroke={slices[0].color} strokeWidth={R - RI} />
          ) : (
            slices.map((s) => (
              <motion.path key={s.name} d={s.d} fill={s.color}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, ease: EASE }}>
                <title>{`${s.name}: ${compactINR(s.value)} (${s.pct}%)`}</title>
              </motion.path>
            ))
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-light leading-none text-[#1f1f1f]">{slices.length}</span>
          <span className="mt-1 text-[11px] text-slate-500">product groups</span>
        </div>
      </div>
      <div className="text-center sm:text-left">
        <p className="text-[11px] font-medium uppercase tracking-widest text-slate-500">Total quoted value</p>
        <p className="mt-2 text-4xl font-light tracking-tight text-[#1f1f1f]" title={new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(total)}>{compactINR(total)}</p>
        <p className="mt-2 text-xs text-slate-500">Across all product groups</p>
      </div>
      </div>
      <ul className="min-w-0 space-y-4">
        {slices.map((s) => (
          <li key={s.name}>
            <div className="flex items-start gap-2.5">
              <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
              <span className="min-w-0 flex-1 break-words text-xs font-medium leading-5 text-slate-700">{s.name}</span>
              <span className="shrink-0 text-xs font-semibold tabular-nums leading-5 text-slate-900">{s.pct}%</span>
            </div>
            <div className="ml-5 mt-1.5 flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-900/5">
                <div className="h-full rounded-full" style={{ width: `${(s.value / total) * 100}%`, background: s.color }} />
              </div>
              <span className="w-16 shrink-0 text-right text-[11px] tabular-nums text-slate-500">{compactINR(s.value)}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

// Ranked best sellers by quotation value
const TopProducts: React.FC<{ rows: { name: string; qty: number; revenue: number; deals: number }[] }> = ({ rows }) => {
  const max = Math.max(...rows.map((r) => r.revenue), 1);
  return (
    <ol className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.name}>
          <div className="flex items-center gap-3">
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
              i === 0 ? 'bg-[#f6d55c] text-[#2b2b2b]' : 'bg-white/70 text-slate-500'
            }`}>
              {i + 1}
            </span>
            <span className="min-w-0 flex-1 truncate text-sm text-slate-800" title={r.name}>{r.name}</span>
            <span className="shrink-0 text-sm font-semibold text-[#1f1f1f]">{compactINR(r.revenue)}</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2 pl-9">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/70">
              <motion.div
                initial={{ width: 0 }} animate={{ width: `${(r.revenue / max) * 100}%` }}
                transition={{ duration: 0.7, ease: EASE, delay: 0.05 * i }}
                className={`h-full rounded-full ${i === 0 ? 'bg-[#f6d55c]' : 'bg-[#2b2b2b]'}`}
              />
            </div>
            <span className="shrink-0 text-[10px] text-slate-500">{r.qty} units · {r.deals} deals</span>
          </div>
        </li>
      ))}
    </ol>
  );
};

// Yellow progress arc with tick marks on the unfilled part
const ConversionRing: React.FC<{ pct: number; count: number; label: string }> = ({ pct, count, label }) => {
  const p = Math.max(0, Math.min(100, pct));
  const r = 62;
  const c = 2 * Math.PI * r;
  const ticks = 60;
  return (
    <div className="relative mx-auto h-48 w-48">
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
        {Array.from({ length: ticks }, (_, i) => {
          if (i / ticks < p / 100) return null;
          const a = (i / ticks) * 2 * Math.PI;
          return (
            <line key={i}
              x1={100 + Math.cos(a) * 74} y1={100 + Math.sin(a) * 74}
              x2={100 + Math.cos(a) * 80} y2={100 + Math.sin(a) * 80}
              stroke="#3a3a3a" strokeWidth="1.2" strokeLinecap="round" opacity={0.55}
            />
          );
        })}
        <motion.circle
          cx="100" cy="100" r={r} fill="none" stroke="#f6d55c" strokeWidth="16" strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (p / 100) * c }}
          transition={{ duration: 1, ease: EASE }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-extralight tracking-tight text-[#1f1f1f]">{count.toLocaleString('en-IN')}</span>
        <span className="text-[11px] text-slate-500">{label}</span>
      </div>
    </div>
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

const NotificationBell: React.FC<{ isEmployee: boolean; userId: string; pageScope?: string; pushSetup: PushSetup; onGo: (p: PageKey, tab?: HrTab) => void }> = ({ isEmployee, userId, pageScope, pushSetup, onGo }) => {
  const [items, setItems] = useState<Notice[]>([]);
  const [open, setOpen] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressOrigin = useRef({ x: 0, y: 0 });
  const suppressClick = useRef<string | null>(null);
  const cancelPress = () => { if (pressTimer.current) clearTimeout(pressTimer.current); pressTimer.current = null; };
  const toggleSelection = (id: string) => { setDeleteError(''); setSelected((previous) => previous.includes(id) ? previous.filter((value) => value !== id) : [...previous, id]); };
  useEffect(() => { if (!open) { cancelPress(); setSelected([]); setDeleteError(''); } return cancelPress; }, [open]);
  const deleteSelected = async () => {
    if (!selected.length || deleting) return;
    setDeleting(true); setDeleteError('');
    const ids = [...selected];
    try { await erpApi.dismissNotifications(ids); setDismissed((previous) => [...new Set([...previous, ...ids])]); setSelected([]); }
    catch (error) { setDeleteError(error instanceof Error ? error.message : 'Could not delete notifications.'); }
    finally { setDeleting(false); }
  };
  const seenKey = `erp-notif-seen-${userId || 'me'}`;
  const [seen, setSeen] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(seenKey) || '[]'); } catch { return []; }
  });
  const boxRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const refreshNotices = useRef<() => void>(() => {});

  const saveSeen = (ids: string[]) => {
    setSeen(ids);
    try { localStorage.setItem(seenKey, JSON.stringify(ids.slice(-300))); } catch { /* ignore */ }
  };

  useEffect(() => {
    let knownIds: Set<string> | null = null;
    let lastLoad = 0;
    let inFlight = false;
    let disposed = false;
    const load = async () => {
      if (document.hidden || inFlight || Date.now() - lastLoad < 15000) return;
      inFlight = true;
      lastLoad = Date.now();
      const feed = await erpApi.notificationSummary(isEmployee ? userId : undefined).catch(() => null);
      inFlight = false;
      if (disposed || !feed) return;
      setDismissed((previous) => [...new Set([...previous, ...(feed.dismissedIds || [])])]);
      const out: Notice[] = [];
      if (isEmployee) {
        for (const decision of feed.leaveDecisions || []) {
          out.push({ id: decision._id, page: 'leaves', at: tsOf(decision.createdAt), title: decision.title, sub: decision.body,
            tone: decision.decision === 'approved' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600', icon: CalendarRange });
        }
        for (const sr of feed.serviceResults || []) {
          out.push({ id: `svc-${sr._id}`, page: sr.page === 'workshop-calls' ? 'workshop-calls' : 'service-calls', at: tsOf(sr.createdAt), title: sr.title, sub: sr.body,
            tone: /approved|assigned/i.test(sr.title) ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600', icon: Bell });
        }
        for (const task of feed.tasks || []) {
          out.push({
            id: `task-${task._id}`, page: 'tasks', at: tsOf(task.createdAt),
            title: `New task: meet ${String(task.doctorName || '')}`,
            sub: [task.hospital, task.purpose].filter(Boolean).join(' · '),
            tone: 'bg-amber-50 text-amber-600', icon: ListChecks,
          });
        }
        const r = { rows: feed.leaves };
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
        for (const sr of feed.serviceRequests || []) {
          out.push({ id: `svcreq-${sr._id}`, page: 'service-calls', at: tsOf(sr.requestedAt || sr.createdAt),
            title: `Service self-assign · ${sr.requestedAssigneeName || 'Employee'}`, sub: [sr.customerName, sr.equipmentName].filter(Boolean).join(' · ') || 'Needs your approval',
            tone: 'bg-violet-50 text-violet-600', icon: Bell });
        }
        const lv = { rows: feed.leaves }, vs = { rows: feed.visits }, en = { rows: feed.enquiries };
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
      for (const expense of feed.expenses || []) {
        out.push({ id: `expense-${expense._id}-${expense.status}`, page: 'expenses', at: tsOf(expense.updatedAt || expense.createdAt),
          title: isEmployee ? `Your expense was ${String(expense.status || '').toLowerCase()}` : 'Expense awaiting review',
          sub: `${fmtMoney(expense.grandTotal)} - ${fmtDate(expense.date)}${expense.reviewNote ? ' - ' + String(expense.reviewNote) : ''}`,
          tone: 'bg-amber-50 text-amber-700', icon: Wallet });
      }
      for (const notice of feed.notices || []) {
        out.push({ id: 'notice-' + notice._id, page: 'notices', at: tsOf(notice.createdAt),
          title: notice.title, sub: notice.body || '', tone: 'bg-amber-50 text-amber-700', icon: Bell });
      }
      const allowed = pageScope === undefined ? null : new Set(pageScope.split(','));
      const visible = allowed ? out.filter(notice => allowed.has(notice.page)) : out;
      const newItems = knownIds ? visible.filter(notice => !knownIds!.has(notice.id) && !(feed.dismissedIds || []).includes(notice.id)) : [];
      if (newItems.length) void playNotificationSound(false, newItems.map(notice => notice.id));
      if (!knownIds) knownIds = new Set();
      visible.forEach(notice => knownIds!.add(notice.id));
      setItems(visible.sort((a, b) => b.at - a.at).slice(0, 30));
    };
    const onPush = () => { lastLoad = 0; void load(); };
    window.addEventListener('criticare:push-received', onPush);
    refreshNotices.current = () => { void load(); };
    load();
    const t = window.setInterval(load, 30000);
    document.addEventListener('visibilitychange', load);
    return () => { disposed = true; window.clearInterval(t); window.removeEventListener('criticare:push-received', onPush); document.removeEventListener('visibilitychange', load); };
  }, [isEmployee, userId, pageScope]);

  // close on outside click / Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node) && !panelRef.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (selected.length) setSelected([]); else setOpen(false); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open, selected.length]);

  const activeItems = items.filter((n) => !dismissed.includes(n.id));
  const unread = activeItems.filter((n) => !seen.includes(n.id)).length;
  const visibleItems = unreadOnly ? activeItems.filter((n) => !seen.includes(n.id)) : activeItems;

  return (
    <div ref={boxRef} className="relative">
      <button onClick={() => { if (!open) refreshNotices.current(); setOpen((o) => !o); }} title="Notifications" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={open}
        className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[15px] border transition-all duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${open ? 'border-teal-800 bg-gradient-to-br from-teal-700 to-slate-800 text-white shadow-md shadow-teal-900/15' : 'border-white bg-white/90 text-slate-600 shadow-[0_3px_10px_rgba(15,23,42,0.06),inset_0_1px_0_white] hover:border-teal-100 hover:text-[#75601f]'}`}>
        {unread > 0 ? <BellRing className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-red-600 px-1 text-[10px] font-bold text-white shadow ring-2 ring-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {createPortal(<AnimatePresence>
        {open && (
          <motion.div ref={panelRef} role="dialog" aria-label="Notifications" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[100] flex flex-col overflow-hidden bg-[#f5f3eb] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] lg:inset-auto lg:right-8 lg:top-24 lg:w-[400px] lg:rounded-3xl lg:border lg:border-slate-200/80 lg:shadow-2xl">
            <div className="relative shrink-0 overflow-hidden border-b border-amber-900/5 bg-gradient-to-br from-[#f7f4e8] via-[#fffdf5] to-[#f8edba] px-5 pb-4 pt-5">
              <div aria-hidden className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full border-[20px] border-amber-500/10" />
              <div className="relative flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3b3b35] to-[#232323] text-[#f6d55c] shadow-md shadow-black/10"><Bell className="h-5 w-5" /></span><div><h2 className="text-xl font-bold tracking-tight text-slate-900">Notifications</h2><p className="mt-0.5 text-[11px] text-slate-500">{unread ? `${unread} new updates for you` : 'You are all caught up'}</p></div></div>
                <button onClick={() => setOpen(false)} aria-label="Close notifications" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white bg-white/80 text-slate-500 shadow-sm transition-colors hover:text-[#75601f]"><X className="h-4 w-4" /></button>
              </div>
              <div className="relative mt-5 flex items-center justify-between gap-2">
                <div role="group" aria-label="Filter notifications" className="inline-flex rounded-full border border-slate-200/70 bg-white/70 p-1">
                  <button onClick={() => setUnreadOnly(false)} aria-pressed={!unreadOnly} className={`min-h-8 rounded-full px-4 text-[11px] font-semibold transition-colors ${!unreadOnly ? 'bg-[#2b2b2b] text-[#f6d55c] shadow-sm' : 'text-slate-500'}`}>All</button>
                  <button onClick={() => setUnreadOnly(true)} aria-pressed={unreadOnly} className={`min-h-8 rounded-full px-3 text-[11px] font-semibold transition-colors ${unreadOnly ? 'bg-[#2b2b2b] text-[#f6d55c] shadow-sm' : 'text-slate-500'}`}>Unread <span className="ml-1 opacity-70">{unread}</span></button>
                </div>
                <button disabled={!unread} onClick={() => saveSeen([...new Set([...seen, ...items.map((n) => n.id)])])} className="inline-flex min-h-10 items-center gap-1 rounded-lg px-1 text-[10px] font-semibold text-[#75601f] disabled:opacity-40"><CheckCheck className="h-3.5 w-3.5" />Mark all read</button>
              </div>
            </div>
            {selected.length > 0 && <div className="flex shrink-0 items-center gap-2 border-b border-amber-200 bg-amber-50 px-3 py-2">
              <button disabled={deleting} onClick={() => setSelected([])} aria-label="Cancel selection" className="flex h-9 w-9 items-center justify-center text-slate-500"><X className="h-4 w-4" /></button>
              <span aria-live="polite" className="text-xs font-semibold text-slate-800">{selected.length} selected</span>
              <button disabled={deleting} onClick={() => setSelected(visibleItems.map((item) => item.id))} className="ml-auto min-h-9 text-[11px] font-semibold text-[#75601f]">Select all</button>
              <button disabled={deleting} onClick={deleteSelected} aria-label="Delete selected notifications" className="flex min-h-9 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-red-600 disabled:opacity-40">{deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}Delete</button>
            </div>}
            {deleteError && <p role="alert" className="shrink-0 bg-red-50 px-4 py-2 text-xs text-red-700">{deleteError}</p>}
            <div data-lenis-prevent className="erp-slim-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain p-3 lg:max-h-[420px]">
              {visibleItems.length === 0 ? (
                <div className="mx-auto flex max-w-xs flex-col items-center px-4 py-16 text-center">
                  <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-white text-[#8a6b18] shadow-sm ring-1 ring-slate-100"><CheckCheck className="h-7 w-7" /></span>
                  <p className="text-sm font-semibold text-slate-700">{unreadOnly ? 'All caught up' : 'No notifications yet'}</p>
                  <p className="mt-2 text-xs text-slate-500">{unreadOnly ? 'You have read all your updates.' : 'Your leave decisions and work updates will appear here.'}</p>
                </div>
              ) : visibleItems.map((n) => {
                const isNew = !seen.includes(n.id);
                const Icon = n.icon;
                return (
                  <button key={n.id} disabled={deleting} aria-pressed={selected.length ? selected.includes(n.id) : undefined}
                    onPointerDown={(event) => {
                      if (!event.isPrimary || event.button !== 0 || deleting) return;
                      cancelPress(); suppressClick.current = null;
                      pressOrigin.current = { x: event.clientX, y: event.clientY };
                      if (selected.length) return;
                      pressTimer.current = setTimeout(() => { suppressClick.current = n.id; setSelected([n.id]); }, 500);
                    }}
                    onPointerMove={(event) => { if (Math.hypot(event.clientX - pressOrigin.current.x, event.clientY - pressOrigin.current.y) > 10) cancelPress(); }}
                    onPointerUp={cancelPress} onPointerCancel={cancelPress} onPointerLeave={cancelPress}
                    onContextMenu={(event) => { event.preventDefault(); cancelPress(); suppressClick.current = n.id; setSelected((previous) => previous.includes(n.id) ? previous : [...previous, n.id]); }}
                    onClick={() => {
                      if (suppressClick.current === n.id) { suppressClick.current = null; return; }
                      if (selected.length) { toggleSelection(n.id); return; }
                      if (isNew) saveSeen([...seen, n.id]); setOpen(false); onGo(n.page, n.page === 'hr' ? 'leaves' : undefined);
                    }}
                    className={`relative flex w-full select-none touch-pan-y items-start gap-3 rounded-2xl border p-3 text-left shadow-[0_2px_8px_rgba(15,23,42,0.025)] transition-colors hover:border-amber-200 ${selected.includes(n.id) ? 'border-amber-400 bg-[#fff6d8] ring-1 ring-amber-300' : isNew ? 'border-[#eadba8] bg-[#fffdf5]' : 'border-slate-200/70 bg-white/70'}`}>
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f7efd1] text-[#80651d]`}><Icon className="h-4.5 w-4.5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className={`block break-words text-[12px] leading-5 ${isNew ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>{n.title}</span>
                      {n.sub && <span className="mt-1 block break-words text-[11px] leading-[1.6] text-slate-500">{n.sub}</span>}
                      <span className={`mt-2 block text-[10px] ${isNew ? 'font-medium text-[#8a6b18]' : 'text-slate-400'}`}>{n.at ? ago(n.at) : ''}</span>
                    </span>
                    {selected.length > 0 ? <span className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${selected.includes(n.id) ? 'border-[#2b2b2b] bg-[#2b2b2b] text-[#f6d55c]' : 'border-slate-300 bg-white'}`}>{selected.includes(n.id) && <Check className="h-3 w-3" />}</span> : isNew && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d3a522] ring-4 ring-amber-50" />}
                  </button>
                );
              })}
            </div>
            <details className="shrink-0 border-t border-slate-200/80 bg-white px-4 py-2.5"><summary className="cursor-pointer py-1 text-[10px] font-medium text-slate-400">Notification settings</summary><div className="max-h-[28dvh] overflow-y-auto"><PushNotifications setup={pushSetup} /></div></details>
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </div>
  );
};

// ── Live meetings: today's visits that are checked in but not yet checked out ──
const LiveMeetings: React.FC<{ onGo: (p: PageKey) => void }> = ({ onGo }) => {
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [now, setNow] = useState(Date.now());
  const liveBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let lastLoad = 0;
    let inFlight = false;
    let disposed = false;
    const load = () => {
      if (document.hidden || !liveBox.current?.getClientRects().length || inFlight || Date.now() - lastLoad < 15000) return;
      lastLoad = Date.now(); inFlight = true;
      erpApi.liveMeetings()
        .then((r) => { if (!disposed) setRows(r.rows || []); })
        .catch(() => { if (!disposed) setRows((p) => p ?? []); })
        .finally(() => { inFlight = false; });
      setNow(Date.now());
    };
    load();
    const t = window.setInterval(load, 60000);
    document.addEventListener('visibilitychange', load);
    window.addEventListener('resize', load);
    return () => { disposed = true; window.clearInterval(t); document.removeEventListener('visibilitychange', load); window.removeEventListener('resize', load); };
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
    <motion.div ref={liveBox} variants={item}>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
          </span>
          Live meetings
          {rows && rows.length > 0 && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-600 ring-1 ring-red-200">{rows.length}</span>}
        </h3>
        <button onClick={() => onGo('followup')} className="inline-flex items-center gap-1 text-xs text-slate-500 transition-colors hover:text-slate-900">
          View all <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {rows === null ? (
        <div className="h-20 animate-pulse rounded-2xl bg-white/60" />
      ) : rows.length === 0 ? (
        <div className="rounded-2xl bg-white/60 px-4 py-6 text-center text-sm text-slate-500">
          No one is in a live meeting right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((v) => {
            const name = String(v.employeeName || v.salesPersonName || 'Unknown');
            const address = String(v.arriveAddress || v.departAddress || v.address || v.city || '').trim();
            // Prefer the check-in (arrive) GPS point, then the start point, then the typed address.
            const coords = (lat: unknown, lon: unknown) => lat !== '' && lon !== '' && lat != null && lon != null && isFinite(Number(lat)) && isFinite(Number(lon)) ? `${lat},${lon}` : '';
            const point = coords(v.arriveLatitude, v.arriveLongitude) || coords(v.departLatitude, v.departLongitude);
            const mapUrl = point ? `https://www.google.com/maps?q=${point}`
              : String(v.arriveMapLink || v.departMapLink || '').startsWith('https://') ? String(v.arriveMapLink || v.departMapLink)
              : address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : '';
            return (
              <div key={String(v._id)} className="flex flex-col gap-2.5 rounded-2xl bg-white/75 p-3 ring-1 ring-white/80 transition-colors hover:bg-white">
                <button type="button" onClick={() => onGo('followup')} className="flex items-center gap-3 text-left">
                  <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2b2b2b] text-xs font-medium text-white">
                    {initials(name)}
                    <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-red-500" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold leading-4 text-slate-900" title={name}>{name}</div>
                    <div className="truncate text-[10px] leading-4 text-slate-500" title={String(v.customerName || '')}>{String(v.customerName || 'Company visit')}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-black text-red-600">{elapsed(v.departDateTime)}</div>
                    <div className="text-[10px] text-slate-400">since {since(v.departDateTime)}</div>
                  </div>
                </button>
                <div className="flex items-center gap-2 border-t border-dashed border-slate-200 pt-2.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 self-start text-rose-500" />
                  <span className="line-clamp-2 min-w-0 flex-1 text-[11px] leading-4 text-slate-600" title={address}>{address || 'Address unavailable'}</span>
                  {mapUrl && (
                    <a href={mapUrl} target="_blank" rel="noopener noreferrer" title="Open location in Google Maps" aria-label={`Open ${name}'s location in Google Maps`}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#2b2b2b] px-3 text-[11px] font-semibold text-white transition-colors hover:bg-black">
                      <MapPinned className="h-3.5 w-3.5" /> Map
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};

const ADMIN_SHORTCUTS: { key: PageKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'quotation', label: 'Quotations', icon: FileText },
  { key: 'catalog', label: 'Product Catalog', icon: Package },
  { key: 'parts', label: 'Product Parts', icon: Layers },
  { key: 'so', label: 'Sales Orders', icon: Truck },
  { key: 'hr', label: 'Human Resources', icon: Users },
];

const DASHBOARD_MACHINES = [
  { name: 'BRIOVENT R2', image: '/products/cutouts/briovent_r2_icu_ventilator_real.webp' },
  { name: 'CVENT-1200T', image: '/products/cutouts/cardiolabs_cvent1200t_ventilator_real.webp' },
  { name: 'L108', image: '/products/cutouts/l108_turbine_icu_ventilator_real.webp' },
];

// ── Dashboard donut grid (placeholder/demo data, theme-matched + animated) ──
// Premium dark KPI tiles — a single brand-yellow gradient ring glowing on charcoal.

// Glossy 3D exploded-pie palette (teal · deep-teal · steel · slate): [light, mid, dark].
const PIE_SEGS = [
  ['#6fd0c2', '#2a9d8f', '#157a6e'],
  ['#3f918c', '#136e69', '#0a4542'],
  ['#8bb0c2', '#5f8aa1', '#3f6478'],
  ['#c7ced5', '#9aa3ad', '#727b85'],
];

// Tilted (elliptical) 3D pie — viewed at an angle like a real pie chart, with
// extruded side walls visible at the front. RX/RY give the perspective squash.
const RX = 32, RY = 20, DEPTH = 8;
const ellipsePt = (cx: number, cy: number, a: number) => ({ x: cx + RX * Math.cos(a), y: cy + RY * Math.sin(a) });
const topWedge = (cx: number, cy: number, a0: number, a1: number) => {
  const p0 = ellipsePt(cx, cy, a0), p1 = ellipsePt(cx, cy, a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${cx.toFixed(2)} ${cy.toFixed(2)} L${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A${RX} ${RY} 0 ${large} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} Z`;
};
const outerWall = (cx: number, cy: number, a0: number, a1: number) => {
  const p0 = ellipsePt(cx, cy, a0), p1 = ellipsePt(cx, cy, a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A${RX} ${RY} 0 ${large} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} L${p1.x.toFixed(2)} ${(p1.y + DEPTH).toFixed(2)} A${RX} ${RY} 0 ${large} 0 ${p0.x.toFixed(2)} ${(p0.y + DEPTH).toFixed(2)} Z`;
};
const radialWall = (cx: number, cy: number, a: number) => {
  const p = ellipsePt(cx, cy, a);
  return `M${cx.toFixed(2)} ${cy.toFixed(2)} L${p.x.toFixed(2)} ${p.y.toFixed(2)} L${p.x.toFixed(2)} ${(p.y + DEPTH).toFixed(2)} L${cx.toFixed(2)} ${(cy + DEPTH).toFixed(2)} Z`;
};

const Pie3D: React.FC<{ segments: number[]; palette?: string[][] }> = ({ segments, palette = PIE_SEGS }) => {
  const reduceMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const total = segments.reduce((s, v) => s + v, 0) || 1;
  const cx = 50, cy = 32, explode = 3;
  let ang = -Math.PI / 2; // start at 12 o'clock
  const slices = segments.map((v, i) => {
    const frac = v / total;
    const a0 = ang, a1 = ang + frac * Math.PI * 2;
    ang = a1;
    const mid = (a0 + a1) / 2;
    return { i, a0, a1, mid, ecx: cx + Math.cos(mid) * explode, ecy: cy + Math.sin(mid) * explode * 0.6 };
  });
  // Draw side walls back-to-front (lowest bisector first) so the front rim wins.
  const byDepth = [...slices].sort((a, b) => Math.sin(a.mid) - Math.sin(b.mid));
  const nonZero = segments.filter((v) => v > 0).length;
  const soleIdx = Math.max(0, segments.findIndex((v) => v > 0));
  const defs = (
    <defs>
      {palette.map((c, i) => (
        <linearGradient key={i} id={`pf-${uid}-${i}`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor={c[0]} />
          <stop offset="55%" stopColor={c[1]} />
          <stop offset="100%" stopColor={c[2]} />
        </linearGradient>
      ))}
    </defs>
  );
  // A single 100% slice would be a degenerate full-circle arc — draw a solid 3D disc.
  if (nonZero <= 1) {
    return (
      <motion.svg viewBox="0 0 100 72" className="mx-auto h-[120px] w-full"
        initial={reduceMotion ? false : { scale: 0.84, opacity: 0, rotate: -8 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ duration: 0.6, ease: EASE }} style={{ transformOrigin: '50% 50%' }}>
        {defs}
        <ellipse cx="50" cy="63" rx="33" ry="6" fill="rgba(0,0,0,0.13)" />
        <path d={`M${cx - RX} ${cy} A${RX} ${RY} 0 0 1 ${cx + RX} ${cy} L${cx + RX} ${cy + DEPTH} A${RX} ${RY} 0 0 0 ${cx - RX} ${cy + DEPTH} Z`} fill={palette[soleIdx][2]} />
        <ellipse cx={cx} cy={cy} rx={RX} ry={RY} fill={`url(#pf-${uid}-${soleIdx})`} stroke="rgba(255,255,255,0.55)" strokeWidth="0.5" />
      </motion.svg>
    );
  }
  return (
    <motion.svg viewBox="0 0 100 72" className="mx-auto h-[120px] w-full"
      initial={reduceMotion ? false : { scale: 0.84, opacity: 0, rotate: -8 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ duration: 0.6, ease: EASE }}
      style={{ transformOrigin: '50% 50%' }}>
      {defs}
      {/* soft ground shadow */}
      <ellipse cx="50" cy="63" rx="33" ry="6" fill="rgba(0,0,0,0.13)" />
      {/* extruded 3D side walls */}
      {byDepth.map((s) => (
        <g key={`w${s.i}`}>
          <path d={radialWall(s.ecx, s.ecy, s.a0)} fill={palette[s.i][2]} />
          <path d={radialWall(s.ecx, s.ecy, s.a1)} fill={palette[s.i][2]} />
          <path d={outerWall(s.ecx, s.ecy, s.a0, s.a1)} fill={palette[s.i][2]} />
        </g>
      ))}
      {/* glossy top faces */}
      {slices.map((s) => (
        <path key={`t${s.i}`} d={topWedge(s.ecx, s.ecy, s.a0, s.a1)}
          fill={`url(#pf-${uid}-${s.i})`} stroke="rgba(255,255,255,0.55)" strokeWidth="0.5" strokeLinejoin="round" />
      ))}
    </motion.svg>
  );
};

// Flat ring donut (the "normal" style) — rate shown in the centre.
const FlatDonut: React.FC<{ segments: number[]; palette?: string[][] }> = ({ segments, palette = PIE_SEGS }) => {
  const reduceMotion = useReducedMotion();
  const total = segments.reduce((s, v) => s + v, 0) || 1;
  const hero = segments.reduce((sum, value) => sum + value, 0);
  const r = 15.9155, gap = 0.016;
  let start = 0;
  return (
    <div className="relative mx-auto h-[116px] w-[116px]">
      <svg viewBox="0 0 42 42" className="h-[116px] w-[116px] -rotate-90">
        <circle cx="21" cy="21" r={r} fill="transparent" stroke="#eef1f3" strokeWidth="5" />
        {segments.map((v, i) => {
          const frac = v / total;
          const len = Math.max(frac - gap, 0.001);
          const off = start;
          start += frac;
          return (
            <motion.circle key={i} cx="21" cy="21" r={r} fill="transparent" stroke={palette[i % 4][1]} strokeWidth="5" strokeLinecap="round"
              initial={reduceMotion ? { pathLength: len, pathOffset: off } : { pathLength: 0, pathOffset: off }}
              animate={{ pathLength: len, pathOffset: off }} transition={{ duration: 0.8, ease: EASE, delay: 0.12 + i * 0.08 }} />
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[22px] font-bold tabular-nums text-slate-800">{hero.toLocaleString('en-IN')}</span>
        <span className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-slate-400">total</span>
      </div>
    </div>
  );
};

// Flat 2D pie (filled wedges, white separators).
const FlatPie: React.FC<{ segments: number[]; palette?: string[][] }> = ({ segments, palette = PIE_SEGS }) => {
  const reduceMotion = useReducedMotion();
  const total = segments.reduce((s, v) => s + v, 0) || 1;
  const cx = 50, cy = 50, r = 42;
  const nonZero = segments.filter((v) => v > 0).length;
  const soleIdx = Math.max(0, segments.findIndex((v) => v > 0));
  const wedge = (a0: number, a1: number) => {
    const p0 = { x: cx + r * Math.cos(a0), y: cy + r * Math.sin(a0) };
    const p1 = { x: cx + r * Math.cos(a1), y: cy + r * Math.sin(a1) };
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M${cx} ${cy} L${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A${r} ${r} 0 ${large} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} Z`;
  };
  let ang = -Math.PI / 2;
  const slices = segments.map((v, i) => { const frac = v / total; const a0 = ang, a1 = ang + frac * Math.PI * 2; ang = a1; return { i, a0, a1 }; });
  return (
    <motion.svg viewBox="0 0 100 100" className="mx-auto h-[116px] w-[116px]"
      initial={reduceMotion ? false : { scale: 0.85, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ duration: 0.5, ease: EASE }} style={{ transformOrigin: '50% 50%' }}>
      {nonZero <= 1
        ? <circle cx={cx} cy={cy} r={r} fill={palette[soleIdx][1]} />
        : slices.map((s) => <path key={s.i} d={wedge(s.a0, s.a1)} fill={palette[s.i % 4][1]} stroke="#fff" strokeWidth="1.3" strokeLinejoin="round" />)}
    </motion.svg>
  );
};

// Renders the active chart style for a tile.
const TileChart: React.FC<{ segments: number[]; style: ChartStyle; palette: string[][] }> = ({ segments, style, palette }) =>
  style === 'donut' ? <FlatDonut segments={segments} palette={palette} />
    : style === 'pie' ? <FlatPie segments={segments} palette={palette} />
      : <Pie3D segments={segments} palette={palette} />;

type DonutTile = { label: string; parts: string[]; icon: React.ComponentType<{ className?: string }>; dataKey?: string; page?: PageKey; tab?: HrTab };
const DASHBOARD_DONUTS: DonutTile[] = [
  { label: 'Attendance',     icon: CalendarCheck, page: 'hr', tab: 'attendance', dataKey: 'attendance',  parts: ['Present', 'Leave', 'Half-day', 'Absent'] },
  { label: 'Sales',          icon: ShoppingCart, page: 'so', dataKey: 'sales',       parts: ['Won', 'Pipeline', 'Lost', 'Pending'] },
  { label: 'Sale Order',     icon: FileText, page: 'so', dataKey: 'salesOrders', parts: ['Fulfilled', 'Processing', 'Hold', 'Cancelled'] },
  { label: 'Delivery', page: 'orthopaedic-implant', dataKey: 'delivery', icon: Truck,         parts: ['Completed', 'Dispatched', 'Requested', 'In Progress'] },
  { label: 'Service Calls', page: 'service-calls', dataKey: 'serviceCalls', icon: Bell,          parts: ['Resolved', 'Open', 'Escalated', 'Pending'] },
  { label: 'Workshop Calls', page: 'workshop-calls', dataKey: 'workshopCalls', icon: Package,       parts: ['Completed', 'Active', 'Waiting', 'Hold'] },
  { label: 'Amc Status', page: 'amc', dataKey: 'amcStatus', icon: ShieldCheck,   parts: ['Active', 'Due', 'Expired'] },
  { label: 'Bill to Made',   icon: Receipt, page: 'bill-to-made', dataKey: 'billToMade',     parts: ['Pending Bill', 'Bill Made', 'Completed'] },
];

const DashboardDonutGrid: React.FC<{ onGo: (page: PageKey, tab?: HrTab) => void }> = ({ onGo }) => {
  const chartStyle = useChartStyle();
  const palette = usePaletteColors();
  const [live, setLive] = useState<Record<string, { parts: string[]; segments: number[] }>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true); setLoadError(false);
    erpApi.kpiBreakdowns().then(r => { if (active) setLive(r.breakdowns || {}); })
      .catch(() => { if (active) setLoadError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry]);
  if (loading) return <div role="status" aria-label="Loading dashboard cards" aria-busy="true" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <span className="sr-only">Loading dashboard cards...</span>
    {DASHBOARD_DONUTS.map(tile => <div key={tile.label} aria-hidden="true" className="flex min-w-0 flex-col rounded-[1.6rem] bg-gradient-to-b from-white to-[#f3f6f6] p-4 shadow-[0_10px_28px_-14px_rgba(15,78,74,0.35)] ring-1 ring-black/[0.045]">
      <div className="flex items-center gap-2"><div className="erp-skeleton h-8 w-8 shrink-0 rounded-xl" /><div className="erp-skeleton h-3 w-24 rounded" /><div className="erp-skeleton ml-auto h-5 w-8 rounded-full" /></div>
      <div className="mt-1 flex min-h-[116px] items-center justify-center"><div className="erp-skeleton h-24 w-28 rounded-[50%]" /></div>
      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">{tile.parts.map(part => <div key={part} className="flex h-[15px] items-center gap-1.5"><div className="erp-skeleton h-2 w-2 rounded" /><div className="erp-skeleton h-2 flex-1 rounded" /><div className="erp-skeleton ml-2 h-2 w-4 rounded" /></div>)}</div>
    </div>)}
  </div>;
  return (
  <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
    {loadError && <p role="alert" className="col-span-full flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">Dashboard charts could not load.<button type="button" onClick={() => setRetry(v => v + 1)} className="min-h-10 rounded-lg border border-red-300 bg-white px-3 font-semibold">Retry</button></p>}
    {DASHBOARD_DONUTS.map((tile) => {
      const { label, icon: Icon, dataKey } = tile;
      // Display counts only when the backend supplies a breakdown.
      const real = dataKey ? live[dataKey] : undefined;
      const isLive = !!real;
      const segments = real?.segments ?? tile.parts.map(() => 0);
      const parts = isLive ? real!.parts : tile.parts;
      const total = segments.reduce((s, v) => s + v, 0);
      return (
        <motion.div
          key={label}
          variants={item}
          whileHover={{ y: -6 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="group relative flex flex-col overflow-hidden rounded-[1.6rem] bg-gradient-to-b from-white to-[#f3f6f6] p-4 shadow-[0_10px_28px_-14px_rgba(15,78,74,0.35)] ring-1 ring-black/[0.045] transition-all duration-300 hover:shadow-[0_24px_48px_-18px_rgba(15,78,74,0.45)] hover:ring-[#2a9d8f]/45"
        >
          {tile.page && <button type="button" onClick={() => onGo(tile.page!, tile.tab)} aria-label={`Open ${label}`} title={`Open ${label}`} className="absolute inset-0 z-10 cursor-pointer rounded-[1.6rem] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-amber-600" />}
          {/* top sheen */}
          <div aria-hidden className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />
          {/* soft accent glow on hover */}
          <div aria-hidden className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-[#2a9d8f]/0 blur-2xl transition-colors duration-300 group-hover:bg-[#2a9d8f]/25" />
          <div className="relative flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[0.7rem] bg-gradient-to-br from-[#2a9d8f] to-[#136e69] text-white shadow-md ring-1 ring-white/20 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
              <Icon className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1 truncate text-[13px] font-semibold tracking-tight text-slate-700 transition-colors group-hover:text-[#0f4c4a]">{label}</span>
            {isLive && <span className="relative flex h-1.5 w-1.5 shrink-0" title="Live data"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" /></span>}
            <span title="Total records" className="inline-flex shrink-0 rounded-full bg-[#2a9d8f]/15 px-2 py-0.5 text-[10px] font-bold tabular-nums text-[#157a6e] ring-1 ring-[#2a9d8f]/30">{isLive ? total.toLocaleString('en-IN') : '—'}</span>
          </div>
          <div className="relative mt-1">
            <div className="flex min-h-[116px] items-center justify-center">{isLive ? <TileChart segments={segments} style={chartStyle} palette={palette} /> : <p className="text-xs text-slate-400">{loadError ? 'Could not load chart' : 'No data to display'}</p>}</div>
          </div>
          {/* per-segment legend with record counts */}
          <div className="relative mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
            {parts.map((pLabel, i) => (
              <div key={pLabel} className="flex items-center gap-1.5 text-[10px]">
                <span className="h-2 w-2 shrink-0 rounded-[3px] shadow-sm" style={{ backgroundColor: palette[i % 4][1] }} />
                <span className="min-w-0 flex-1 truncate text-slate-500">{pLabel}</span>
                <span className="shrink-0 font-bold tabular-nums text-slate-800">{isLive ? (segments[i] ?? 0).toLocaleString('en-IN') : '—'}</span>
              </div>
            ))}
          </div>
        </motion.div>
      );
    })}
  </motion.div>
  );
};

const DashboardPage: React.FC<{ user: ErpUser; onGo: (p: PageKey, tab?: HrTab) => void }> = ({ user, onGo }) => {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    erpApi.dashboard().then(setData).catch(() => setError('Could not load dashboard. Is the backend running?'));
  }, []);

  const counts = data?.counts;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = (user.name || user.email).split(' ')[0];

  const enq = counts?.enquiries ?? 0;
  const quo = counts?.quotations ?? 0;
  const so = counts?.salesOrders ?? 0;
  const po = counts?.purchaseOrders ?? 0;
  const orderRate = pctOf(so, enq);

  // Follow-up status of the latest enquiries (what the API returns: the 5 most recent)
  const recent = data?.recentEnquiries ?? [];
  const topProducts = data?.topProducts ?? [];
  const productMix = data?.productMix ?? [];
  const revenueWeek = data?.revenueWeek ?? [];
  const weekRevenue = revenueWeek.reduce((s, r) => s + r.revenue, 0);
  const weekDeals = revenueWeek.reduce((s, r) => s + r.count, 0);
  const statusOf = (e: Record<string, unknown>) => String(e.followUpStatus || 'new');
  const doneCount = recent.filter((e) => statusOf(e) === 'done').length;
  const progCount = recent.filter((e) => statusOf(e) === 'in_progress').length;
  const newCount = recent.length - doneCount - progCount;

  // Current week strip (Mon–Sat) for the activity card
  const today = new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const week = Array.from({ length: 6 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return d; });
  const monthName = (offset: number) => new Date(today.getFullYear(), today.getMonth() + offset, 1).toLocaleDateString('en-IN', { month: 'long' });

  const initial = (user.name || user.email || '?').trim().slice(0, 1).toUpperCase();

  return (
    <>
      {/* ───────── Mobile-only dashboard ───────── */}
      <div className="lg:hidden">
        <p className="text-sm text-slate-500">{greeting},</p>
        <h2 className="text-3xl font-light tracking-tight text-[#1f1f1f]">{firstName}</h2>
      </div>
      <div className="space-y-5 lg:hidden">
        <DashboardToday activity={counts ? `${enq} enquiries in the system` : 'Loading activity...'} actionLabel="View website enquiries" onOpen={() => onGo('enquiry')} />

        {/* Overview strip */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE, delay: 0.05 }}
          className={`${GLASS} p-4`}
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Overview</h3>
            <span className="text-[11px] font-semibold text-slate-600">All time</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { label: 'Enquiries', value: counts?.enquiries, icon: MessageSquare },
              { label: 'Quotations', value: counts?.quotations, icon: FileText },
              { label: 'Orders', value: counts?.salesOrders, icon: Truck },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="rounded-2xl border border-slate-300 bg-slate-100 px-2 py-3 shadow-sm">
                <Icon className="mx-auto h-4 w-4 text-slate-900" strokeWidth={2.25} />
                <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-950">{value ?? '—'}</p>
                <p className="mt-0.5 text-[11px] font-semibold text-slate-700">{label}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Quick access */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE, delay: 0.1 }}>
          <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-semibold text-slate-900">Your workspace</h3><span className="text-[10px] text-slate-500">Quick tools</span></div>
          <div className="grid grid-cols-4 gap-3">
            {[
              { key: 'enquiry' as PageKey, label: 'Enquiry', icon: MessageSquare },
              { key: 'quotation' as PageKey, label: 'Quotation', icon: FileText },
              { key: 'catalog' as PageKey, label: 'Catalog', icon: Package },
              { key: 'gps' as PageKey, label: 'GPS', icon: MapPin },
              { key: 'attendance' as PageKey, label: 'Attendance', icon: CalendarCheck },
              { key: 'customers' as PageKey, label: 'Customers', icon: Building2 },
              { key: 'billing' as PageKey, label: 'Billing', icon: Receipt },
              { key: 'followup' as PageKey, label: 'Visit plans', icon: Navigation },
            ].map(({ key, label, icon: Icon }, i) => (
              <button key={key} onClick={() => onGo(key)} className="flex flex-col items-center gap-1.5">
                <span className={`flex h-12 w-full items-center justify-center rounded-2xl border shadow-sm ${i % 3 === 0 ? 'border-amber-200/60 bg-[#fff1da] text-amber-800' : i % 3 === 1 ? 'border-emerald-100 bg-emerald-50 text-emerald-700' : 'border-slate-200/60 bg-white/80 text-slate-600'}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-[11px] text-slate-600">{label}</span>
              </button>
            ))}
          </div>
        </motion.div>

        <LiveMeetings onGo={onGo} />

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Keep work moving</h3>
            <button onClick={() => onGo('followup')} className="inline-flex items-center gap-1 text-[11px] text-slate-500">Visit plans <ChevronRight className="h-3 w-3" /></button>
          </div>
          <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
            {[
              { key: 'quotation' as PageKey, title: 'Quotes & proposals', sub: 'Prepare your next quotation', icon: FileText, value: counts?.quotations, tone: 'from-[#293c37] to-[#476457]' },
              { key: 'customers' as PageKey, title: 'Customer directory', sub: 'Stay close to your customers', icon: Users, value: counts?.customers, tone: 'from-[#3e3548] to-[#685672]' },
              { key: 'so' as PageKey, title: 'Sales orders', sub: 'Review your order pipeline', icon: Truck, value: counts?.salesOrders, tone: 'from-[#443a2d] to-[#756046]' },
            ].map(({ key, title, sub, icon: Icon, value, tone }) => (
              <button key={key} onClick={() => onGo(key)} className={`relative w-[72%] max-w-[250px] shrink-0 snap-start overflow-hidden rounded-2xl bg-gradient-to-br ${tone} p-4 text-left text-white`}>
                <div className="flex items-center justify-between"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10"><Icon className="h-4 w-4" /></span><span className="text-xl font-semibold tabular-nums">{value?.toLocaleString('en-IN') ?? '—'}</span></div>
                <h4 className="mt-3 text-sm font-semibold">{title}</h4>
                <div className="mt-1 flex items-center justify-between gap-2"><p className="text-[10px] text-white/65">{sub}</p><ArrowUpRight className="h-3.5 w-3.5 shrink-0" /></div>
              </button>
            ))}
          </div>
        </section>

        <DashboardCatalog onOpen={() => onGo('catalog')} />

        <section className="overflow-hidden rounded-2xl border border-white/90 bg-white/75">
          <div className="flex items-center justify-between border-b border-slate-100 px-3 py-3"><h3 className="text-sm font-semibold text-slate-900">Recent enquiries</h3><button onClick={() => onGo('enquiry')} className="text-[11px] text-slate-500">View all</button></div>
          {!data ? <p className="px-3 py-4 text-xs text-slate-500">{error ? 'Enquiries unavailable' : 'Loading enquiries…'}</p> : data.recentEnquiries.length === 0 ? <p className="px-3 py-4 text-xs text-slate-500">New enquiries will appear here.</p> : data.recentEnquiries.slice(0, 3).map((enquiry, index) => (
            <button key={String(enquiry._id || index)} onClick={() => onGo('enquiry')} className="flex w-full items-center gap-2.5 border-b border-slate-100 px-3 py-3 text-left last:border-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#fff1da] text-amber-800"><MessageSquare className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-800">{String(enquiry.name || 'Website visitor')}</span><span className="mt-0.5 block truncate text-[10px] text-slate-500">{String(enquiry.product || enquiry.organization || 'Website enquiry')}</span></span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            </button>
          ))}
        </section>

        <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-2xl border border-white/80 bg-white/50 py-3">
          {[{ icon: ShieldCheck, label: 'Account', page: 'profile' as PageKey }, { icon: MapPin, label: 'GPS tracking', page: 'gps' as PageKey }, { icon: Wallet, label: 'Payments', page: 'payments' as PageKey }].map(({ icon: Icon, label, page: target }) => <button key={label} onClick={() => onGo(target)} className="flex flex-col items-center gap-1.5 text-[9px] font-medium text-slate-500"><Icon className="h-4 w-4 text-slate-600" />{label}</button>)}
        </div>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
        )}
      </div>

      {/* ───────── Desktop / tablet dashboard (greeting lives in the topbar) ───────── */}
      <motion.div variants={container} initial="hidden" animate="show" className="hidden space-y-6 lg:block">
        {/* Donut overview grid */}
        <motion.div variants={item}>
          <DashboardDonutGrid onGo={onGo} />
        </motion.div>
        {error && (
          <motion.p variants={item} className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</motion.p>
        )}

        <motion.div variants={item} className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-4">
          {/* Profile card */}
          <div className="relative min-h-[300px] overflow-hidden rounded-[2rem] bg-[#2b2b2b]">
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#3a3a3a] to-[#1f1f1f] pb-16">
              <span className="flex h-28 w-28 items-center justify-center rounded-full bg-[#f6d55c] text-5xl font-light text-[#2b2b2b]">{initial}</span>
            </div>
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 to-transparent" />
            <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-xl font-light text-white">{user.name || user.email}</p>
                <p className="text-xs capitalize text-white/70">{user.role}</p>
              </div>
              <button onClick={() => onGo('profile')}
                className="shrink-0 rounded-full border border-white/60 px-4 py-2 text-sm text-white backdrop-blur transition-colors hover:bg-white/15">
                Profile
              </button>
            </div>
          </div>

          {/* Records chart */}
          <div className={`${GLASS} p-6`}>
            <div className="flex items-start justify-between">
              <h3 className="text-2xl font-light text-[#1f1f1f]">Records</h3>
              <CornerLink onClick={() => onGo('enquiry')} label="Open enquiries" />
            </div>
            <div className="mt-1 flex items-end gap-3">
              <span className="text-5xl font-extralight leading-none text-[#1f1f1f]">
                {counts ? STAT_CARDS.reduce((s, c) => s + (counts[c.key] ?? 0), 0).toLocaleString('en-IN') : '—'}
              </span>
              <span className="pb-1 text-xs leading-tight text-slate-500">records<br />in the system</span>
            </div>
            <RecordsChart counts={counts} />
          </div>

          {/* Conversion ring */}
          <div className={`${GLASS} flex flex-col p-6`}>
            <div className="flex items-start justify-between">
              <h3 className="text-2xl font-light text-[#1f1f1f]">Conversion</h3>
              <CornerLink onClick={() => onGo('so')} label="Open sales orders" />
            </div>
            <div className="flex-1 py-2">
              <ConversionRing count={so} pct={orderRate} label="sales orders" />
            </div>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white px-3 py-1.5 text-xs text-slate-600 shadow-sm">Quotations · {quo.toLocaleString('en-IN')}</span>
              <button onClick={() => onGo('quotation')} title="Open quotations"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2b2b2b] text-white transition-colors hover:bg-black">
                <FileText className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Follow-up (tall) */}
          <div className={`${GLASS} flex flex-col p-5 xl:row-span-2`}>
            <div className="flex items-start justify-between px-1">
              <h3 className="text-2xl font-light text-[#1f1f1f]">Follow-up</h3>
              <span className="text-4xl font-extralight leading-none text-[#1f1f1f]">{doneCount.toLocaleString('en-IN')}</span>
            </div>
            <div className="mt-4 flex gap-1 px-1">
              {[
                { label: 'New', n: newCount, cls: 'bg-[#f6d55c] text-[#2b2b2b]' },
                { label: 'In progress', n: progCount, cls: 'bg-[#2b2b2b] text-white' },
                { label: 'Done', n: doneCount, cls: 'bg-slate-500 text-white' },
              ].map((s) => (
                <div key={s.label} className="min-w-[44px]" style={{ flexGrow: Math.max(s.n, 0.6), flexBasis: 0 }}>
                  <p className="mb-1.5 border-l border-slate-400/60 pl-1.5 text-[10px] text-slate-600">{s.n.toLocaleString('en-IN')}</p>
                  <div className={`flex h-11 items-center rounded-2xl px-3 text-xs ${s.cls}`}>{s.label === 'New' ? s.label : ''}</div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-1 flex-col rounded-[1.75rem] bg-[#2b2b2b] p-5 text-white">
              <div className="flex items-start justify-between">
                <h4 className="text-lg font-light">Latest Enquiries</h4>
                <span className="text-3xl font-extralight leading-none">{doneCount}/{recent.length}</span>
              </div>
              <div className="mt-4 flex-1 space-y-3.5">
                {!data && !error && Array.from({ length: 4 }, (_, i) => <div key={i} className="h-10 animate-pulse rounded-xl bg-white/5" />)}
                {data && recent.length === 0 && <p className="py-6 text-center text-sm text-white/40">No enquiries yet.</p>}
                {recent.map((e) => {
                  const done = statusOf(e) === 'done';
                  return (
                    <button key={String(e._id)} onClick={() => onGo('enquiry')} className="flex w-full items-center gap-3 text-left">
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${done ? 'bg-white/10 text-white/50' : 'bg-white text-[#2b2b2b]'}`}>
                        <MessageSquare className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-sm ${done ? 'text-white/40 line-through' : 'text-white'}`}>{String(e.name || 'Website visitor')}</span>
                        <span className="block truncate text-[11px] text-white/40">{String(e.product || e.phone || '—')} · {fmtDate(e.createdAt)}</span>
                      </span>
                      {done ? (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#f6d55c] text-[#2b2b2b]"><Check className="h-3 w-3" /></span>
                      ) : (
                        <span className={`h-4 w-4 shrink-0 rounded-full ${statusOf(e) === 'in_progress' ? 'bg-[#f6d55c]/40' : 'bg-white/15'}`} />
                      )}
                    </button>
                  );
                })}
              </div>
              <button onClick={() => onGo('enquiry')} className="mt-4 inline-flex items-center gap-1 self-start text-xs text-white/60 transition-colors hover:text-white">
                View all enquiries <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Shortcuts */}
          <div className={`${GLASS} p-6`}>
            <h3 className="mb-2 text-lg font-light text-[#1f1f1f]">Shortcuts</h3>
            {ADMIN_SHORTCUTS.map(({ key, label, icon: Icon }) => (
              <button key={key} onClick={() => onGo(key)}
                className="group flex w-full items-center gap-3 border-b border-dashed border-slate-400/40 py-3.5 text-left last:border-0">
                <Icon className="h-4 w-4 text-slate-500 transition-colors group-hover:text-[#2b2b2b]" />
                <span className="flex-1 text-[15px] text-slate-800">{label}</span>
                <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#2b2b2b]" />
              </button>
            ))}
          </div>

          {/* Week + live meetings */}
          <div className={`${GLASS} p-6 lg:col-span-2`}>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white px-3 py-1 text-xs text-slate-600 shadow-sm">{monthName(-1)}</span>
              <span className="text-lg font-light text-[#1f1f1f]">{today.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</span>
              <span className="rounded-full bg-white px-3 py-1 text-xs text-slate-600 shadow-sm">{monthName(1)}</span>
            </div>
            <div className="mt-4 grid grid-cols-6 border-b border-dashed border-slate-400/40 pb-4">
              {week.map((d) => {
                const isToday = d.toDateString() === today.toDateString();
                return (
                  <div key={d.toISOString()} className="text-center">
                    <p className={`text-sm ${isToday ? 'text-[#1f1f1f]' : 'text-slate-400'}`}>{d.toLocaleDateString('en-IN', { weekday: 'short' })}</p>
                    <p className={`mx-auto mt-1 flex h-8 w-8 items-center justify-center rounded-full text-sm ${isToday ? 'bg-[#2b2b2b] text-white' : 'text-slate-400'}`}>{d.getDate()}</p>
                  </div>
                );
              })}
            </div>
            <div className="mt-4">
              <LiveMeetings onGo={onGo} />
            </div>
          </div>
        </motion.div>

        {/* ───────── Analytics ───────── */}
        <motion.div variants={item} className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Revenue trend — last 7 days */}
          <div className={`${GLASS} p-6 lg:col-span-2`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-2xl font-light text-[#1f1f1f]">Revenue</h3>
                <p className="text-xs text-slate-500">
                  Quotation value · {data?.revenueWindow === 'recent' ? 'last 7 active days' : 'last 7 days'}
                </p>
              </div>
              <div className="flex items-center gap-5">
                <div className="text-right">
                  {!data && !error ? <div role="status" aria-label="Loading revenue totals" className="space-y-2"><div aria-hidden="true" className="erp-skeleton ml-auto h-8 w-24 rounded-lg" /><div aria-hidden="true" className="erp-skeleton ml-auto h-3 w-20 rounded" /></div> : <><p className="text-3xl font-extralight leading-none text-[#1f1f1f]">{data ? compactINR(weekRevenue) : '?'}</p><p className="mt-1 text-[11px] text-slate-500">{data ? weekDeals + (weekDeals === 1 ? ' quotation' : ' quotations') : 'Could not load totals'}</p></>}
                </div>
                <CornerLink onClick={() => onGo('quotation')} label="Open quotations" />
              </div>
            </div>
            <div className="mt-5">
              {!data && !error ? (
                <div role="status" aria-label="Loading revenue chart" aria-busy="true" className="space-y-3"><div aria-hidden="true" className="flex h-32 items-end gap-3 rounded-2xl border-b border-slate-200 px-3">{[35,60,45,80,55,95,70].map((height,i) => <div key={i} className="erp-skeleton flex-1 rounded-t-lg" style={{height:height+'%'}} />)}</div><div aria-hidden="true" className="flex justify-between gap-3 px-3">{Array.from({length:7},(_,i) => <div key={i} className="erp-skeleton h-2 w-8 rounded" />)}</div></div>
              ) : error && !data ? <EmptyChart label="Revenue could not load" /> : revenueWeek.length === 0 ? (
                <EmptyChart label="No quotations in the last 7 days" />
              ) : (
                <RevenueTrend rows={revenueWeek} mode={data?.revenueWindow ?? 'last7'} />
              )}
            </div>
          </div>

          {/* Top selling products */}
          <div className={`${GLASS} p-6`}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-2xl font-light text-[#1f1f1f]">Top products</h3>
                <p className="text-xs text-slate-500">By quotation value</p>
              </div>
              <CornerLink onClick={() => onGo('catalog')} label="Open catalog" />
            </div>
            <div className="mt-5">
              {!data && !error ? (
                <div role="status" aria-label="Loading top products" aria-busy="true" className="space-y-4">{Array.from({length:5},(_,i) => <div key={i} aria-hidden="true" className="flex items-center gap-3"><div className="erp-skeleton h-9 w-9 shrink-0 rounded-xl" /><div className="min-w-0 flex-1 space-y-2"><div className="erp-skeleton h-3 rounded" style={{width:(85-i*10)+'%'}} /><div className="erp-skeleton h-2 w-1/3 rounded" /></div><div className="erp-skeleton h-3 w-12 rounded" /></div>)}</div>
              ) : error && !data ? <EmptyChart label="Top products could not load" /> : topProducts.length === 0 ? (
                <EmptyChart label="No products quoted yet" />
              ) : (
                <TopProducts rows={topProducts} />
              )}
            </div>
          </div>

          {/* Product mix */}
          <div className={`${GLASS} p-6`}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-2xl font-light text-[#1f1f1f]">Product mix</h3>
                <p className="text-xs text-slate-500">Share of quotation value</p>
              </div>
              <CornerLink onClick={() => onGo('quotation')} label="Open quotations" />
            </div>
            <div className="mt-5">
              {!data && !error ? (
                <div role="status" aria-label="Loading product mix" aria-busy="true" className="flex min-h-[140px] flex-wrap items-center justify-center gap-6"><div aria-hidden="true" className="erp-skeleton relative h-32 w-32 shrink-0 rounded-full"><div className="absolute inset-5 z-10 rounded-full bg-[#faf9f3]" /></div><div aria-hidden="true" className="w-32 space-y-4">{Array.from({length:4},(_,i) => <div key={i} className="flex gap-2"><div className="erp-skeleton h-3 w-3 shrink-0 rounded" /><div className="erp-skeleton h-3 flex-1 rounded" /></div>)}</div></div>
              ) : error && !data ? <EmptyChart label="Product mix could not load" /> : productMix.length === 0 ? (
                <EmptyChart label="Nothing quoted yet" />
              ) : (
                <ProductMixDonut rows={productMix} />
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Orthopaedic Implant Bar Chart */}
        <div className={`${GLASS} p-6`}>
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-2xl font-light text-[#1f1f1f]">Orthopaedic Implant</h3>
              <p className="text-xs text-slate-500">
                {data?.implantWindow === 'recent' ? 'Cases · recent 7 active days' : 'Cases · last 7 days'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-2xl font-light tabular-nums text-[#1f1f1f]">
                  {data?.implantTotal ?? 0}
                </div>
                <div className="text-[11px] text-slate-500">
                  {compactINR(data?.implantValue ?? 0)} billed
                </div>
              </div>
              <CornerLink onClick={() => onGo('orthopaedic-implant')} label="Open Orthopaedic Implant" />
            </div>
          </div>
          <div className="mt-5">
            {!data && !error ? (
              <div className="flex h-32 items-end gap-3 px-2">{[40, 65, 30, 80, 50, 70, 45].map((h, i) => <div key={i} className="erp-skeleton flex-1 rounded-t-lg" style={{ height: `${h}%` }} />)}</div>
            ) : !(data?.implantWeek?.length) ? (
              <EmptyChart label="No orthopaedic implant cases yet" />
            ) : (
              <DashboardBarChart rows={data.implantWeek} mode={data.implantWindow ?? 'last7'} color="bg-teal-600 group-hover:bg-teal-700" />
            )}
          </div>
        </div>

        {/* Service Calls Bar Chart */}
        <div className={`${GLASS} p-6`}>
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-2xl font-light text-[#1f1f1f]">Service Calls</h3>
              <p className="text-xs text-slate-500">
                {data?.serviceCallWindow === 'recent' ? 'Calls · recent 7 active days' : 'Calls · last 7 days'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-2xl font-light tabular-nums text-[#1f1f1f]">
                  {data?.serviceCallTotal ?? 0}
                </div>
                <div className="text-[11px] text-slate-500">
                  total service calls
                </div>
              </div>
              <CornerLink onClick={() => onGo('service-calls')} label="Open Service Calls" />
            </div>
          </div>
          <div className="mt-5">
            {!data && !error ? (
              <div className="flex h-32 items-end gap-3 px-2">{[55, 35, 75, 45, 90, 60, 40].map((h, i) => <div key={i} className="erp-skeleton flex-1 rounded-t-lg" style={{ height: `${h}%` }} />)}</div>
            ) : !(data?.serviceCallWeek?.length) ? (
              <EmptyChart label="No service calls logged yet" />
            ) : (
              <DashboardBarChart rows={data.serviceCallWeek} mode={data.serviceCallWindow ?? 'last7'} color="bg-indigo-600 group-hover:bg-indigo-700" />
            )}
          </div>
        </div>
      </div>
      <div className="mt-5"><SalesTargetOverview onOpen={() => onGo('targets')} /></div>
    </>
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

// Employees list, fetched once and shared across all order rows.
let employeesCache: Promise<EmployeeOption[]> | null = null;
function useEmployeesOnce(): EmployeeOption[] {
  const [emps, setEmps] = useState<EmployeeOption[]>([]);
  useEffect(() => {
    if (!employeesCache) employeesCache = erpApi.employees().then((r) => r.rows || []).catch(() => []);
    let alive = true;
    employeesCache.then((rows) => { if (alive) setEmps(rows); });
    return () => { alive = false; };
  }, []);
  return emps;
}

// Inline "assign salesperson" dropdown for a sales order — drives per-employee targets.
const SalesPersonCell: React.FC<{ row: Record<string, unknown> }> = ({ row }) => {
  const employees = useEmployeesOnce();
  const id = String(row._id || '');
  const [val, setVal] = useState<string>(String(row.salesPersonId || ''));
  const [saving, setSaving] = useState(false);
  const onChange = async (employeeId: string) => {
    const prev = val;
    setVal(employeeId); setSaving(true);
    try {
      const name = employees.find((em) => em._id === employeeId)?.name;
      await erpApi.assignOrderSalesperson(id, employeeId || null, name);
    } catch {
      setVal(prev);
    } finally { setSaving(false); }
  };
  return (
    <div className="flex items-center gap-1.5">
      <SearchableSelect value={val} onChange={onChange} disabled={saving}
        className={`max-w-[150px] rounded-lg border px-2 py-1 text-xs outline-none focus:border-[#2b2b2b] ${val ? 'border-sky-200 bg-sky-50 text-sky-800' : 'border-slate-200 bg-white text-slate-400'}`}>
        <option value="">Unassigned</option>
        {val && !employees.some((e) => e._id === val) && <option value={val}>{String(row.salesPersonName || row.createdByName || 'Assigned salesperson')}</option>}
        {employees.map((e) => <option key={e._id} value={e._id}>{e.name}</option>)}
      </SearchableSelect>
      {saving && <Loader2 className="h-3 w-3 animate-spin text-slate-400" />}
    </div>
  );
};

const SO_COLUMNS: Column[] = [
  { key: 'orderNumber', label: 'Order No', mono: true },
  { key: 'shippingAddress.name', label: 'Customer', render: (v, r) => (
    <div>
      <div className="font-semibold text-slate-800">{String(v ?? '—')}</div>
      {!!get(r, 'shippingAddress.city') && <div className="text-xs text-slate-500">{String(get(r, 'shippingAddress.city'))}</div>}
    </div>
  ) },
  { key: 'totalPrice', label: 'Amount', align: 'right', render: (v) => fmtMoney(v) },
  { key: 'salesPersonId', label: 'Salesperson', render: (_v, r) => <SalesPersonCell row={r} /> },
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

export const ErpApp: React.FC<ErpAppProps> = ({ user, onLogout: finishLogout }) => {
  setErpSession(user.pushToken);
  useApplyFont();
  useApplyTheme();
  // Global appearance is stored in the DB — sync it on load (local cache applies instantly first).
  useEffect(() => { erpApi.uiSettings().then((r) => applyUiSettings(r.ui)).catch(() => {}); }, []);
  const pushSetup = usePushSetup(user.pushToken);
  const logoutPending = useRef(false);
  const onLogout = async () => {
    if (logoutPending.current || !window.confirm('Log out of the ERP?')) return;
    logoutPending.current = true;
    try { await disablePush(user.pushToken); } finally { finishLogout(); }
  };
  const still = useReducedMotion();
  const isEmployee = ['employee', 'user', 'sales'].includes(user.role);
  const departmentPages: Record<string, PageKey[]> = {
    hr: ['hr', 'expenses', 'training'],
    sales: ['equipment', 'tasks', 'enquiry', 'customers', 'quotation', 'so', 'delivery', 'orthopaedic-implant', 'collection-calls', 'targets', 'followup', 'interested-leads', 'gps'],
    accounts: ['billing', 'bill-to-made', 'payments', 'expenses', 'orthopaedic-implant', 'collection-calls', 'training'],
    inventory: ['catalog', 'parts', 'store', 'workshop-calls', 'delivery', 'orthopaedic-implant', 'training'],
  };
  const allowedPages: PageKey[] | undefined = isEmployee ? ['dashboard', ...(user.pageAccess ?? DEFAULT_PAGE_ACCESS).filter((key) => !['dashboard', 'catalog', 'expenses', 'service-calls', 'workshop-calls', 'reports'].includes(key)), 'catalog', 'expenses', 'training', 'service-calls', 'workshop-calls', 'reports'].filter((key) => PAGE_ACCESS_OPTIONS.some((option) => option.key === key)).flatMap((key) => key === 'attendance' ? ['mark-attendance', 'attendance'] : key === 'followup' ? ['followup', 'interested-leads'] : [key]) as PageKey[] : departmentPages[user.role];
  const navSections: NavSection[] = isEmployee ? [
    { title: 'My work', items: [
      { key: 'dashboard', label: 'Home', icon: LayoutDashboard },
      { key: 'mark-attendance', label: 'Mark Attendance', icon: CalendarCheck },
      { key: 'attendance', label: 'Attendance', icon: CalendarRange },
      { key: 'leaves', label: 'My Leaves', icon: CalendarRange },
    ].filter((item) => allowedPages?.includes(item.key as PageKey)) as NavItem[] },
    ...ADMIN_NAV.map((section) => ({
      ...section,
      items: section.items.filter((item) => !['dashboard', 'attendance', 'leaves'].includes(item.key) && allowedPages?.includes(item.key as PageKey)),
    })),
  ].filter((section) => section.items.length) : allowedPages
    ? ADMIN_NAV.map((section) => ({ ...section, title: user.role === 'accounts' && section.title === 'Sales' ? 'Accounts' : section.title, items: section.items.filter((item) => item.key !== 'interested-leads' && allowedPages.includes(item.key)) })).filter((section) => section.items.length)
    : ADMIN_NAV.map(section => ({ ...section, items: section.items.filter(item => item.key !== 'interested-leads' && (item.key !== 'master' || ['admin', 'superadmin'].includes(user.role))) })).filter((section) => section.items.length);
  const nav = navSections.flatMap((s) => s.items);
  const quickActionPriority = ['followup', 'quotation', 'so', 'equipment', 'tasks'];
  const quickActions = [...nav.filter((item) => !['dashboard', 'mark-attendance', 'attendance', 'leaves'].includes(item.key)), { key: 'profile' as PageKey, label: 'My Profile', icon: CircleUser }]
    .sort((a, b) => {
      const rank = (key: string) => { const index = quickActionPriority.indexOf(key); return index < 0 ? quickActionPriority.length : index; };
      return rank(a.key) - rank(b.key);
    });
  const mobilePrimary: PageKey[] = isEmployee
    ? MOBILE_PRIMARY.employee.filter((key) => allowedPages?.includes(key))
    : allowedPages
      ? [...new Set([...allowedPages.filter((key) => key !== 'followup').slice(0, 4), ...allowedPages.filter((key) => key === 'expenses' || key === 'quotation')])]
      : MOBILE_PRIMARY.admin;
  const entryPage = new URLSearchParams(window.location.search).get('erpPage');
  const [page, setPage] = useState<PageKey>(allowedPages ? (allowedPages.includes(entryPage as PageKey) ? entryPage as PageKey : allowedPages[0] || 'profile') : entryPage && Object.prototype.hasOwnProperty.call(PAGE_TITLE, entryPage) ? entryPage as PageKey : isEmployee ? 'attendance' : 'dashboard');
  const pageScrollRef = useRef<HTMLElement>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const refreshPage = useCallback(async () => {
    clearPendingErpReads();
    setRefreshVersion((version) => version + 1);
    await waitForErpRefresh();
  }, []);
  const [newVisitRequested, setNewVisitRequested] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [hrTab, setHrTab] = useState<HrTab>(new URLSearchParams(window.location.search).get('hrTab') === 'leaves' ? 'leaves' : 'directory');
  const pullRefresh = usePullToRefresh(pageScrollRef, refreshPage, `${page}-${hrTab}`);
  useLayoutEffect(() => {
    pageScrollRef.current?.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [page, hrTab]);
  const [openGroup, setOpenGroup] = useState<PageKey | null>(page === 'hr' || page === 'settings' ? page : null);
  const [settingsSection, setSettingsSection] = useState<SettingsSection>('dashboard');
  const [salesOpen, setSalesOpen] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState<PageKey | 'sales'>(page);

  // Live copy of the account so a new profile photo reflects immediately.
  const [profile, setProfile] = useState<ErpUser>(user);
  const [profileOpen, setProfileOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const homePage: PageKey = allowedPages ? (allowedPages.includes('dashboard') ? 'dashboard' : allowedPages[0] || 'profile') : isEmployee ? 'attendance' : 'dashboard';
  const [exitToast, setExitToast] = useState(false);
  const pageRef = useRef<PageKey>(page);
  pageRef.current = page;
  const mobileOpenRef = useRef(mobileOpen);
  mobileOpenRef.current = mobileOpen;
  const profileOpenRef = useRef(profileOpen);
  profileOpenRef.current = profileOpen;
  const lastBackAtRef = useRef(0);
  const exitToastTimerRef = useRef<number | null>(null);

  const go = (p: PageKey, tab?: HrTab) => {
    if (allowedPages && p !== 'profile' && !allowedPages.includes(p)) return;
    pageScrollRef.current?.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    setPage(p);
    if (tab) setHrTab(tab);
    const inSales = navSections.some((section) => section.title === 'Sales' && section.items.some((entry) => entry.key === p));
    setSelectedMenu(inSales ? 'sales' : p);
    setSalesOpen(inSales);
    setOpenGroup(nav.some((n) => n.key === p && n.children) ? p : null);
    setMobileOpen(false);
    setProfileOpen(false);
    // Landing on a grouped page (HR) from anywhere should reveal its sub-items.
    if (nav.some((n) => n.key === p && n.children)) setOpenGroup(p);
    if (p !== pageRef.current) {
      lastBackAtRef.current = 0;
      setExitToast(false);
    }
  };

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onSwMessage = (event: MessageEvent) => {
      const msg = event.data;
      if (!msg || msg.type !== 'criticare:notification-navigate' || !msg.page) return;
      const target = msg.page as PageKey;
      const canOpen = allowedPages
        ? allowedPages.includes(target)
        : Object.prototype.hasOwnProperty.call(PAGE_TITLE, target);
      if (!canOpen) return;
      if (msg.url) {
        try { window.history.replaceState({ ...window.history.state, erpPage: target }, '', msg.url); } catch { /* ignore */ }
      }
      go(target, target === 'hr' ? ((msg.tab as HrTab | undefined) || 'leaves') : undefined);
      setRefreshVersion((v) => v + 1);
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
  }, [allowedPages]);

  useEffect(() => {
    if (!window.history.state?.erpGuard) {
      window.history.replaceState({ ...window.history.state, erpBase: true }, '');
      window.history.pushState({ erpGuard: true }, '');
    }
    let exiting = false;
    const onPopState = () => {
      if (exiting) {
        if (window.history.state?.erpGuard || window.history.state?.erpBase) window.history.back();
        return;
      }
      if (mobileOpenRef.current || profileOpenRef.current) {
        lastBackAtRef.current = 0;
        setExitToast(false);
        setMobileOpen(false);
        setProfileOpen(false);
        window.history.pushState({ erpGuard: true, erpPage: pageRef.current }, '');
        return;
      }
      if (pageRef.current !== homePage) {
        lastBackAtRef.current = 0;
        setExitToast(false);
        go(homePage);
        window.history.pushState({ erpGuard: true }, '');
        return;
      }
      const now = Date.now();
      if (now - lastBackAtRef.current <= 2000) {
        setExitToast(false);
        exiting = true;
        if (window.history.length <= 2) window.location.assign('/');
        else window.history.back();
        return;
      }
      lastBackAtRef.current = now;
      setExitToast(true);
      if (exitToastTimerRef.current) window.clearTimeout(exitToastTimerRef.current);
      exitToastTimerRef.current = window.setTimeout(() => setExitToast(false), 2000);
      window.history.pushState({ erpGuard: true, erpPage: homePage }, '');
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      if (exitToastTimerRef.current) window.clearTimeout(exitToastTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [homePage]);
  const initials = (profile.name || profile.email || '?').trim().slice(0, 1).toUpperCase();
  const isHome = page === 'dashboard';
  const firstName = (profile.name || profile.email || '').split(' ')[0];

  // Avatar: uploaded photo if present, else charcoal gradient initials.
  const Avatar = ({ sizes, text = 'text-sm', ring = 'ring-2 ring-white' }: { sizes: string; text?: string; ring?: string }) =>
    profile.profilePicture ? (
      // Whole image fits inside the circle (logos aren't cropped); a blurred copy fills the gaps.
      <span className={`${sizes} ${ring} relative block shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-[#2b2b2b] to-black shadow-lg`}>
        <img src={profile.profilePicture} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-lg" />
        <img src={profile.profilePicture} alt={profile.name || 'Profile'} className="relative h-full w-full object-contain p-[8%]" />
      </span>
    ) : (
      <span className={`${sizes} ${text} ${ring} flex items-center justify-center rounded-full bg-gradient-to-br from-[#f6d55c] to-[#ffc700] font-semibold text-[#2b2b2b] shadow-lg`}>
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
      // Collapsed rail
      <div className="relative flex h-full w-full flex-col items-center bg-transparent">
        {/* expand (hamburger) */}
        <div className="flex h-20 w-full items-center justify-center">
          <button
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-white/60"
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
                className={`group relative flex h-11 w-11 items-center justify-center rounded-full transition-colors ${active ? '' : 'hover:bg-white/60'}`}
              >
                {active && (
                  <motion.span
                    layoutId={still ? undefined : 'erp-rail-active'}
                    className="absolute inset-0 rounded-full bg-[#2b2b2b]"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <Icon className={`relative z-10 h-5 w-5 ${active ? 'text-white' : 'text-slate-700'}`} />
                <span className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-lg bg-[#2b2b2b] px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 lg:block">
                  {label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* footer: avatar + logout */}
        <div className="flex flex-col items-center gap-3 py-4">
          <button onClick={() => go('profile')} title={profile.name || profile.email} className="relative rounded-full hover:ring-2 hover:ring-[#f6d55c] transition-all">
            <Avatar sizes="h-10 w-10" />
            <span className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-white" />
          </button>
          <button
            onClick={onLogout}
            title="Log out"
            className="group relative flex h-10 w-10 items-center justify-center rounded-full bg-[#2b2b2b] text-white transition-colors hover:bg-red-500"
          >
            <LogOut className="h-4 w-4" />
            <span className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-lg bg-[#2b2b2b] px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 lg:block">
              Log out
            </span>
          </button>
        </div>
      </div>
    ) : (
    // Full sidebar — flat white panel, soft-purple active pill (modern SaaS, not a dark ERP rail)
    <div className="relative flex h-full w-full flex-col bg-transparent text-slate-700">
      {/* header / brand */}
      <div className="flex h-20 items-center gap-2.5 px-6">
        <BrandLogo variant="light" eager className="h-12 w-auto" />
        <button onClick={() => setMobileOpen(false)} className="ml-auto text-slate-400 lg:hidden">
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* nav */}
      <nav data-lenis-prevent className="erp-slim-scroll relative flex-1 overflow-y-auto px-4 py-2">
        {navSections.map((section, si) => (
          <div key={section.title ?? `s${si}`} className={si ? 'mt-5' : ''}>
            {section.title === 'Sales' ? (
              <button
                onClick={() => { setSalesOpen((value) => !value); setOpenGroup(null); setSelectedMenu('sales'); }}
                aria-expanded={salesOpen}
                aria-controls="erp-sales-menu"
                className={`flex w-full items-center gap-3 rounded-full px-4 py-3 text-[15px] font-medium transition-colors ${selectedMenu === 'sales' ? 'bg-[#2b2b2b] text-white' : 'text-slate-700 hover:bg-white/60'}`}
              >
                <ShoppingCart className="h-[18px] w-[18px] shrink-0" />
                <span>Sales</span>
                <ChevronRight className={`ml-auto h-4 w-4 transition-transform ${salesOpen ? 'rotate-90' : ''}`} />
              </button>
            ) : section.title && (
              <p className="mb-1.5 px-4 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{section.title}</p>
            )}
            <div id={section.title === 'Sales' ? 'erp-sales-menu' : undefined} className={section.title === 'Sales' ? `${salesOpen ? 'mt-2 space-y-1 border-l border-slate-300/70 ml-6 pl-2' : 'hidden'}` : 'space-y-1.5'}>
              {section.items.map(({ key, label, icon: Icon, children }) => {
                const active = page === key;
                const expanded = children ? openGroup === key : false;
                const isSubmenu = section.title === 'Sales';
                const highlighted = isSubmenu ? active : selectedMenu === key;
                return (
                  <div key={key}>
                    <button
                      onClick={() => { if (children) { setOpenGroup(expanded ? null : key); setSalesOpen(false); setSelectedMenu(key); } else { go(key); } }}
                      aria-expanded={children ? expanded : undefined}
                      className={`group relative flex w-full items-center gap-3 rounded-full px-4 py-3 text-[15px] transition-colors ${
                        highlighted ? (isSubmenu ? 'font-semibold text-[#2b2b2b]' : 'text-white') : 'text-slate-700 hover:bg-white/60'
                      }`}
                    >
                      {highlighted && (
                        <motion.span
                          layoutId={still || !active ? undefined : 'erp-nav-active'}
                          className={`absolute inset-0 rounded-full ${isSubmenu ? 'bg-[#ffe2c2]' : 'bg-[#2b2b2b]'}`}
                          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                        />
                      )}
                      <Icon className="relative z-10 h-[18px] w-[18px] shrink-0" />
                      <span className="relative z-10 truncate">{label}</span>
                      {children ? (
                        <ChevronRight className={`relative z-10 ml-auto h-4 w-4 transition-transform ${expanded ? 'rotate-90' : ''}`} />
                      ) : (
                        active && <ChevronRight className="relative z-10 ml-auto h-4 w-4" />
                      )}
                    </button>

                    <AnimatePresence initial={false}>
                      {children && expanded && (
                        <motion.div
                          initial={still ? false : { height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: EASE }}
                          className="overflow-hidden"
                        >
                          <div className="ml-6 mt-1.5 space-y-1 border-l border-slate-300/70 pl-3">
                            {children.filter((c) => key !== 'settings' || c.key !== 'users' || ['admin', 'superadmin'].includes(profile.role)).map((c) => {
                              const subActive = page === key && (key === 'settings' ? settingsSection === c.key : hrTab === c.key);
                              return (
                                <button
                                  key={c.key}
                                  onClick={() => { if (key === 'settings') setSettingsSection(c.key as SettingsSection); else setHrTab(c.key as HrTab); go(key); }}
                                  className={`flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-left text-[13px] transition-colors ${
                                    subActive ? 'bg-[#ffe2c2] font-semibold text-[#2b2b2b]' : 'text-slate-600 hover:bg-white/60'
                                  }`}
                                >
                                  <c.icon className="h-4 w-4 shrink-0" />
                                  <span className="truncate">{c.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* footer: user + logout */}
      <div className="shrink-0 px-5 pb-28 pt-3 lg:pb-6">
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 rounded-full bg-[#2b2b2b] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-500"
        >
          <LogOut className="h-4 w-4" /> Log out
        </button>
        <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[10px] font-medium tracking-wide text-slate-400">
          <span>Criti Care ERP</span>
          <span aria-hidden="true">·</span>
          <span>v1.0.0</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="erp-shell fixed inset-0 z-[60] bg-[#a7acb6] text-slate-900">
      <div className="flex h-full w-full overflow-hidden bg-gradient-to-br from-[#ededed] via-[#f4f1e6] to-[#f8e8a6]">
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
            className="absolute -right-3 top-7 z-40 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-md transition-colors hover:text-[#2b2b2b]"
          >
            <ChevronRight className="h-3.5 w-3.5 rotate-180" />
          </button>
        )}
      </motion.aside>

      {/* Main */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Topbar — on the desktop dashboard it carries the greeting, like the reference */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 bg-transparent px-4 sm:px-6 lg:h-24 lg:px-7">
          <button onClick={() => setMobileOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 lg:hidden">
            <Menu className="h-5 w-5" />
          </button>
          {(() => {
            const PageIcon = nav.find((n) => n.key === page)?.icon || LayoutDashboard;
            return (
              <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2b2b2b] text-white sm:flex lg:hidden">
                <PageIcon className="h-5 w-5" />
              </span>
            );
          })()}
          <div className="min-w-0">
            <h1 className="truncate text-lg font-extrabold tracking-tight text-[#1f1f1f] sm:text-2xl lg:text-[2.5rem] lg:leading-tight">
              <span className={isHome ? 'lg:hidden' : ''}>{PAGE_TITLE[page]}</span>
              {isHome && <span className="hidden lg:inline">Welcome back, {firstName}!</span>}
            </h1>
            {isHome ? (
              <p className="hidden truncate text-xs text-slate-400 lg:block">
                Here&rsquo;s what&rsquo;s happening today — {fmtDate(new Date().toISOString())}.
              </p>
            ) : (
              PAGE_SUBTITLE[page] && <p className="hidden truncate text-xs text-slate-400 sm:block">{PAGE_SUBTITLE[page]}</p>
            )}
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2.5 sm:gap-3">
            <span className="hidden items-center gap-1.5 rounded-full bg-white/60 px-4 py-2.5 text-xs text-slate-600 xl:inline-flex">
              <CalendarCheck className="h-4 w-4 text-slate-500" />
              {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
            <NotificationBell isEmployee={isEmployee} userId={profile.id || ''} pageScope={!isEmployee ? allowedPages?.join(',') : undefined} pushSetup={pushSetup} onGo={(target, tab) => {
              const destination = new URL('/login', window.location.origin);
              destination.searchParams.set('erpPage', target);
              if (target === 'hr' && tab) destination.searchParams.set('hrTab', tab);
              destination.searchParams.set('_notification', Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
              window.location.assign(destination.href);
            }} />
            <button
              onClick={() => go('profile')}
              title="My Profile"
              aria-label="Open my profile"
              className="rounded-full bg-gradient-to-br from-amber-100 via-white to-amber-300 p-[3px] shadow-[0_3px_12px_rgba(120,85,20,0.12)] transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              <Avatar sizes="h-9 w-9" ring="ring-1 ring-white" />
            </button>
          </div>
        </header>
        <PushNotifications setup={pushSetup} compact />

        {/* Content */}
        <main ref={pageScrollRef} data-lenis-prevent className="erp-page-scroll relative min-h-0 flex-1 overflow-y-auto overscroll-y-contain [overflow-anchor:none] bg-transparent p-4 pb-28 sm:p-6 sm:pb-28 lg:px-7 lg:pb-7 lg:pt-1">
          <div role="status" aria-live="polite" className="flex items-center justify-center gap-2 overflow-hidden text-[10px] font-medium text-slate-500 lg:hidden" style={{ height: pullRefresh.refreshing ? 44 : pullRefresh.distance, transition: pullRefresh.distance ? 'none' : 'height 180ms ease' }}>
            {(pullRefresh.distance > 0 || pullRefresh.refreshing) && <><span>{pullRefresh.refreshing ? 'Refreshing...' : pullRefresh.ready ? 'Release to refresh' : 'Pull to refresh'}</span></>}
          </div>
          {/* No z-index here: it would open a stacking context that traps page
              modals below the sticky topbar (z-20), stealing their clicks. */}
          <div className="relative">
              <div
                key={`${page}-${refreshVersion}`}
                className="erp-page-body" data-page={page}
              >
                {page === 'dashboard' && (isEmployee ? <EmployeeHomePage user={profile} onGo={go} allowedPages={allowedPages || []} quickActions={quickActions} /> : <DashboardPage user={profile} onGo={go} />)}
                {page === 'enquiry' && <EnquiryPage />}
                {page === 'quotation' && <QuotationPage user={profile} />}
                {page === 'billing' && <BillingPage />}
                {page === 'bill-to-made' && <BillToMadePage />}
                {page === 'payments' && <PaymentFollowUpPage />}
                {page === 'employees' && <EmployeePage />}
                {page === 'customers' && <CustomerPage />}
                {page === 'catalog' && <CatalogPage />}
                {page === 'training' && <TrainingVideosPage canManage={['admin', 'superadmin'].includes(user.role)} />}
                {page === 'files' && <UploadedFilesPage />}
                {page === 'reports' && <ReportsPage user={profile} />}
                {page === 'store' && <StoreManagementPage user={profile} />}
                {page === 'parts' && <PartsPage />}
                {page === 'hr' && <HrPage user={profile} tab={hrTab} onTabChange={setHrTab} />}
                {page === 'mark-attendance' && <div className="mx-auto w-full max-w-md"><MarkAttendanceCard user={profile} /></div>}
                {page === 'attendance' && <AttendancePage user={profile} admin={false} />}
                {page === 'master' && ['admin', 'superadmin'].includes(profile.role) && <ProductMasterPage />}
                {page === 'service-calls' && <CallsPage kind="service" user={profile} />}
                {page === 'workshop-calls' && <CallsPage kind="workshop" user={profile} onBilling={() => go('billing')} />}
                {page === 'pms' && <PmsPage user={profile} />}
                {page === 'equipment' && <CustomerEquipmentPage />}
                {page === 'amc' && <AmcManagementPage />}
                {page === 'expenses' && <ExpensesPage user={profile} admin={!isEmployee} />}
                {page === 'followup' && <SalesPage user={profile} admin={!isEmployee} initialTab="summary" openNewPlan={newVisitRequested} onNewPlanOpened={() => setNewVisitRequested(false)} />}
                {page === 'interested-leads' && <SalesPage user={profile} admin={!isEmployee} initialTab="interested" />}
                {page === 'gps' && <GpsTrackingPage user={profile} />}
                {page === 'targets' && <TargetsPage user={profile} admin={!isEmployee} />}
                {page === 'tasks' && <TasksPage user={profile} admin={!isEmployee} />}
                {page === 'notices' && <NotificationsPage />}
                {page === 'settings' && <SettingsPage canManageUsers={['admin', 'superadmin'].includes(profile.role)} activeSection={settingsSection} onSectionChange={setSettingsSection} hideNavigation />}
                {page === 'profile' && (
                  <MyProfilePage user={profile} isEmployee={isEmployee} avatar={<Avatar sizes="h-28 w-28" text="text-4xl" ring="ring-4 ring-white/15" />}
                    uploading={uploading} uploadErr={uploadErr} onChangePhoto={() => fileRef.current?.click()} onGoHr={isEmployee || (allowedPages && !allowedPages.includes('hr')) ? undefined : () => go('hr')} />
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
                {page === 'so' && <SalesOrdersPage columns={SO_COLUMNS} employee={isEmployee} canCreate={isEmployee || ['admin', 'superadmin'].includes(profile.role)} canApprove={['admin', 'superadmin'].includes(profile.role)} userName={profile.name || ''} />}
                {page === 'delivery' && <DeliveryPage employee={isEmployee} canApprove={['admin', 'superadmin'].includes(profile.role)} userName={profile.name || ''} />}
                {page === 'orthopaedic-implant' && <OrthopaedicImplantPage userName={profile.name || ''} canDelete={['admin', 'superadmin'].includes(profile.role)} />}
                {page === 'collection-calls' && <ContractCollectionPage userName={profile.name || ''} canDelete={['admin', 'superadmin'].includes(profile.role)} />}
                {page === 'terms' && <TermsManagementPage canEdit={['admin', 'superadmin'].includes(profile.role)} />}
                {page === 'product' && <ListPage fetcher={erpApi.products} columns={PRODUCT_COLUMNS} emptyText="No products found." />}
              </div>

          </div>
        </main>

        {/* Thin credit strip — desktop only; the mobile bottom nav occupies this space */}
        <footer className="hidden shrink-0 items-center justify-center gap-1.5 border-t border-white/60 bg-white/30 px-7 py-2 backdrop-blur-sm lg:flex">
          <span className="text-[11px] tracking-wide text-slate-500">Powered by</span>
          <a
            href="https://zentrixs.in"
            target="_blank"
            rel="noreferrer noopener"
            className="group relative text-[11px] font-bold uppercase tracking-[0.18em] text-[#2b2b2b] transition-colors hover:text-black"
          >
            Zentrixs
            <span className="absolute -bottom-0.5 left-0 h-[1.5px] w-0 rounded-full bg-[#f6d55c] transition-all duration-300 group-hover:w-full" />
          </a>
          <span className="mx-1 text-slate-300" aria-hidden="true">|</span>
          <span className="text-[11px] font-medium tracking-wider text-slate-400">v1.0.0</span>
        </footer>
      </div>
      </div>

      {/* Unmount the drawer/backdrop immediately so an exiting layer cannot intercept taps. */}
      {mobileOpen && <div className="fixed inset-0 z-40 lg:hidden">
        <button type="button" aria-label="Close navigation menu" onClick={() => setMobileOpen(false)} className="absolute inset-0 h-full w-full bg-black/50" />
        <aside aria-label="Mobile sidebar" className="absolute inset-y-0 left-0 w-64 bg-gradient-to-b from-[#efefef] to-[#f7e9b0]">
          {renderSidebar(false)}
        </aside>
      </div>}

      {/* Mobile floating bottom nav (health-app style tab bar) */}
      <nav aria-label="Main navigation" className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-lg items-center justify-between gap-1 rounded-[26px] border border-white/10 bg-[#232b31]/95 p-2 shadow-[0_12px_36px_rgba(15,23,42,0.28)] backdrop-blur-xl lg:hidden">
        {mobilePrimary.map((key, index) => {
          const navItem = key === 'mark-attendance'
            ? { key, label: 'Mark', icon: CalendarCheck }
            : nav.find((n) => n.key === key) ?? (key === 'attendance' ? { key, label: 'Attendance', icon: CalendarCheck } : undefined);
          if (!navItem) return null;
          const Icon = navItem.icon;
          const active = page === key;
          return (
            <React.Fragment key={key}>
              {index === Math.min(2, mobilePrimary.length - 1) && (!allowedPages || allowedPages.includes('followup')) && (
                <button
                  onClick={() => { setNewVisitRequested(true); go('followup'); }}
                  aria-label="New Visit Plan"
                  title="New Visit Plan"
                  className="mx-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-[18px] bg-gradient-to-br from-amber-300 to-orange-400 text-[#283039] shadow-lg shadow-orange-500/20 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                >
                  <Plus className="h-6 w-6" />
                </button>
              )}
            <button
              key={key}
              onClick={() => go(key)}
              aria-current={active ? 'page' : undefined}
              aria-label={key === 'mark-attendance' ? 'Mark Attendance' : key === 'dashboard' ? 'Home' : navItem.label}
              className="relative flex min-h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-[18px] py-2 text-[9px] font-medium min-[360px]:text-[10px] transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-amber-300"
            >
              {active && (
                <motion.span
                  layoutId={still ? undefined : 'erp-mobile-nav-active'}
                  className="absolute inset-0 rounded-[18px] bg-[#f6d55c] shadow-sm"
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                />
              )}
              <Icon className={`relative z-10 h-5 w-5 ${active ? 'text-[#2b2b2b]' : 'text-slate-300'}`} />
              <span className={`relative z-10 w-full truncate text-center leading-tight ${active ? 'text-[#2b2b2b]' : 'text-slate-300'}`}>{key === 'dashboard' ? 'Home' : key === 'leaves' ? 'Leaves' : navItem.label}</span>
            </button>
            </React.Fragment>
          );
        })}
      </nav>

      {/* hidden file input for profile photo */}
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />

      <AnimatePresence>
        {exitToast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 bottom-24 z-[200] flex justify-center px-4 lg:bottom-8"
          >
            <span className="rounded-full bg-slate-900/95 px-4 py-2 text-xs font-semibold text-white shadow-xl ring-1 ring-white/15 backdrop-blur-md">
              Press back again to exit
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Profile photo modal */}
      <AnimatePresence>
        {profileOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.1 }}
            onClick={() => !uploading && setProfileOpen(false)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={still ? false : { opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.98 }}
              transition={{ duration: 0.25, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
              className="erp-form-theme w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              <div className="erp-form-header flex items-center justify-between border-b border-slate-100 p-5">
                <h3 className="text-lg font-bold text-slate-900">Profile photo</h3>
                <button onClick={() => !uploading && setProfileOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
              </div>
              <div className="flex flex-col items-center gap-4 p-6">
                <div className="relative">
                  {profile.profilePicture ? (
                    <Avatar sizes="h-28 w-28" ring="ring-4 ring-slate-100" />
                  ) : (
                    <span className="flex h-28 w-28 items-center justify-center rounded-full bg-[#f6d55c] text-4xl font-light text-[#2b2b2b] ring-4 ring-slate-100">{initials}</span>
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
                  className="inline-flex items-center gap-2 rounded-full bg-[#2b2b2b] px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-colors hover:bg-black disabled:opacity-60"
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
