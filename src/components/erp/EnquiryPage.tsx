import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Search, RefreshCw, Inbox, Phone, Mail, MessageCircle, Building2,
  Package, Hash, Clock, Mailbox, CalendarDays, CalendarRange, LayoutGrid, List,
  NotebookPen, X, Check, CircleDashed, Loader2, CheckCircle2, StickyNote,
} from 'lucide-react';
import { erpApi, fmtDate } from './erpApi';
import { DataTable, type Column } from './DataTable';

const EASE = [0.2, 0.8, 0.25, 1] as const;

type FollowStatus = 'new' | 'in_progress' | 'done';

interface Enquiry {
  _id?: string;
  name?: string;
  organization?: string;
  phone?: string | number;
  email?: string;
  product?: string;
  quantity?: string | number;
  message?: string;
  reference?: string;
  source?: string;
  createdAt?: string;
  followUpStatus?: FollowStatus;
  remark?: string;
  followUpUpdatedAt?: string;
}

const STATUS: Record<FollowStatus, { label: string; cls: string; dot: string; icon: React.ComponentType<{ className?: string }> }> = {
  new: { label: 'Pending', cls: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500', icon: CircleDashed },
  in_progress: { label: 'Following up', cls: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500', icon: Loader2 },
  done: { label: 'Done', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', icon: CheckCircle2 },
};
const STATUS_ORDER: FollowStatus[] = ['new', 'in_progress', 'done'];
const statusOf = (e: Enquiry): FollowStatus => (e.followUpStatus && STATUS[e.followUpStatus] ? e.followUpStatus : 'new');

const PALETTE = [
  'from-[#2b2b2b] to-black', 'from-[#2b2b2b] to-black', 'from-emerald-500 to-green-600',
  'from-[#f6d55c] to-[#ffc700]', 'from-[#f6d55c] to-[#ffc700]', 'from-blue-500 to-indigo-600',
];
const initials = (s = '') => s.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
const toneFor = (s = '') => PALETTE[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];

function timeAgo(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso).getTime();
  if (isNaN(d)) return String(iso);
  const mins = Math.round((Date.now() - d) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return fmtDate(iso);
}
const isNew = (iso?: string) => !!iso && Date.now() - new Date(iso).getTime() < 36 * 3600 * 1000;
const digits = (v: unknown) => String(v ?? '').replace(/[^\d]/g, '');

// ── status pill ──
const StatusBadge: React.FC<{ status: FollowStatus }> = ({ status }) => {
  const s = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${s.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} /> {s.label}
    </span>
  );
};

// ── stat tile (modern glassmorphism) ──
const StatTile: React.FC<{ icon: React.ComponentType<{ className?: string }>; label: string; value: number; tone: string }> = ({ icon: Icon, label, value, tone }) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={{ y: -3 }}
    transition={{ duration: 0.3 }}
    className="group relative overflow-hidden rounded-3xl border border-white/90 bg-gradient-to-br from-white/95 to-white/60 px-4 py-3 shadow-[0_4px_20px_-12px_rgba(15,23,42,0.18)] backdrop-blur-sm transition-shadow hover:shadow-[0_12px_28px_-16px_rgba(15,23,42,0.25)] sm:px-5"
  >
    <div aria-hidden="true" className={`absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-gradient-to-r ${tone} opacity-70`} />
    <div aria-hidden="true" className={`pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-gradient-to-br ${tone} opacity-[0.04]`} />
    <div className="relative flex items-start justify-between gap-2">
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 sm:text-xs">{label}</div>
        <div className="mt-1.5 break-all text-3xl font-semibold leading-none tracking-tight text-[#1f1f1f] tabular-nums sm:text-[34px]">
          {value.toLocaleString('en-IN')}
        </div>
      </div>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} ${tone.includes('f6d55c') ? 'text-amber-950' : 'text-white'} shadow-md shadow-slate-900/10 ring-1 ring-inset ring-white/20 sm:h-12 sm:w-12`}>
        <Icon className="h-5 w-5 sm:h-[22px] sm:w-[22px]" />
      </span>
    </div>
    <div className="relative mt-2 hidden border-t border-slate-900/[0.06] pt-1.5 text-[11px] leading-4 text-slate-500 sm:block">
      {label === 'Total enquiries' ? 'All enquiries received' : label === 'Needs follow-up' ? 'Awaiting follow-up' : label === 'Today' ? 'Enquiries received today' : 'Enquiries received this week'}
    </div>
  </motion.div>
);

// ── enquiry card ──
const EnquiryCard: React.FC<{ e: Enquiry; index: number; onFollowUp: (e: Enquiry) => void }> = ({ e, index, onFollowUp }) => {
  const still = useReducedMotion();
  const tone = toneFor(e.name || e.email || '');
  const phone = digits(e.phone);
  const status = statusOf(e);
  return (
    <motion.article
      initial={still ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.5), ease: EASE }}
      whileHover={still ? undefined : { y: -4 }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm transition-shadow hover:shadow-xl"
    >
      <span className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${tone}`} />

      <div className="flex items-start gap-3 p-4 pb-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${tone} text-sm font-bold text-white shadow-md`}>
          {initials(e.name)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-bold text-slate-900">{e.name || 'Unknown'}</h3>
            {isNew(e.createdAt) && <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-emerald-700">New</span>}
          </div>
          {e.organization && (
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
              <Building2 className="h-3 w-3 shrink-0" /> {e.organization}
            </p>
          )}
        </div>
        <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-slate-400">
          <Clock className="h-3 w-3" /> {timeAgo(e.createdAt)}
        </span>
      </div>

      <div className="space-y-2 px-4 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={status} />
          {e.product && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-cyan-200 bg-cyan-50 px-2 py-1 text-[11px] font-semibold text-cyan-800">
              <Package className="h-3 w-3" /> {e.product}
            </span>
          )}
          {e.quantity != null && e.quantity !== '' && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600">
              <Hash className="h-3 w-3" /> Qty {String(e.quantity)}
            </span>
          )}
        </div>
        {e.message && <p className="line-clamp-2 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">{e.message}</p>}
        {e.remark && (
          <p className="flex items-start gap-1.5 rounded-lg border border-amber-200/70 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
            <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span><span className="font-semibold">Remark: </span>{e.remark}</span>
          </p>
        )}
      </div>

      <div className="mt-auto flex items-center gap-2 border-t border-slate-100 p-3">
        <button
          onClick={() => onFollowUp(e)}
          className="mr-auto inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-cyan-700"
        >
          <NotebookPen className="h-3.5 w-3.5" /> Follow-up
        </button>
        {phone && (
          <a href={`tel:${phone}`} title="Call" className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-cyan-300 hover:bg-cyan-50 hover:text-cyan-700"><Phone className="h-3.5 w-3.5" /></a>
        )}
        {phone && (
          <a href={`https://wa.me/91${phone}`} target="_blank" rel="noreferrer" title="WhatsApp" className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"><MessageCircle className="h-3.5 w-3.5" /></a>
        )}
        {e.email && (
          <a href={`mailto:${e.email}`} title="Email" className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700"><Mail className="h-3.5 w-3.5" /></a>
        )}
      </div>
    </motion.article>
  );
};

// ── follow-up modal ──
const FollowUpModal: React.FC<{
  enquiry: Enquiry;
  onClose: () => void;
  onSaved: (row: Enquiry) => void;
}> = ({ enquiry, onClose, onSaved }) => {
  const still = useReducedMotion();
  const [status, setStatus] = useState<FollowStatus>(statusOf(enquiry));
  const [remark, setRemark] = useState(enquiry.remark || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await erpApi.updateEnquiry(enquiry._id as string, { followUpStatus: status, remark });
      onSaved((res.row as Enquiry) ?? { ...enquiry, followUpStatus: status, remark });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={still ? false : { opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.3, ease: EASE }}
        onClick={(ev) => ev.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        {/* header */}
        <div className="flex items-start justify-between border-b border-slate-100 bg-gradient-to-br from-slate-50 to-white p-5">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-slate-900">Follow-up</h3>
            <p className="truncate text-sm text-slate-500">
              {enquiry.name || 'Enquiry'} {enquiry.reference ? `· ${enquiry.reference}` : ''}
            </p>
          </div>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>

        <div className="space-y-5 p-5">
          {/* status */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Status</label>
            <div className="grid grid-cols-3 gap-2">
              {STATUS_ORDER.map((key) => {
                const s = STATUS[key];
                const active = status === key;
                return (
                  <button
                    key={key}
                    onClick={() => setStatus(key)}
                    className={`flex flex-col items-center gap-1 rounded-xl border-2 px-2 py-3 text-xs font-bold transition-all ${
                      active ? `${s.cls} border-current shadow-sm` : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                    }`}
                  >
                    <s.icon className="h-4 w-4" />
                    {s.label}
                    {active && <Check className="h-3 w-3" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* remark */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Remark</label>
            <textarea
              value={remark}
              onChange={(ev) => setRemark(ev.target.value)}
              rows={4}
              placeholder="Add a note about this follow-up — call outcome, next step, quoted price, etc."
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 outline-none transition-all focus:border-cyan-400 focus:bg-white focus:ring-4 focus:ring-cyan-100"
            />
          </div>

          {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>}
        </div>

        {/* footer */}
        <div className="flex gap-3 border-t border-slate-100 p-4">
          <button onClick={onClose} className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50">Cancel</button>
          <button
            onClick={save}
            disabled={saving}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-600 py-2.5 text-sm font-bold text-white shadow-lg shadow-cyan-600/25 transition-colors hover:bg-cyan-500 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export const EnquiryPage: React.FC = () => {
  const still = useReducedMotion();
  const [rows, setRows] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'cards' | 'list'>('list');
  const [statusFilter, setStatusFilter] = useState<'all' | FollowStatus>('all');
  const [editing, setEditing] = useState<Enquiry | null>(null);

  const load = () => {
    setLoading(true);
    setError('');
    erpApi.enquiries()
      .then((r) => setRows((r.rows as Enquiry[]) || []))
      .catch(() => setError('Could not load enquiries. Is the backend running?'))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const onSaved = (row: Enquiry) => {
    setRows((prev) => prev.map((r) => (r._id === row._id ? { ...r, ...row } : r)));
    setEditing(null);
  };

  const stats = useMemo(() => {
    const now = Date.now();
    const DAY = 86400000;
    const today = rows.filter((e) => e.createdAt && new Date(e.createdAt).toDateString() === new Date().toDateString()).length;
    const week = rows.filter((e) => e.createdAt && now - new Date(e.createdAt).getTime() < 7 * DAY).length;
    const pending = rows.filter((e) => statusOf(e) !== 'done').length;
    return { total: rows.length, today, week, pending };
  }, [rows]);

  const filtered = useMemo(() => {
    let list = rows;
    if (statusFilter !== 'all') list = list.filter((e) => statusOf(e) === statusFilter);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((e) =>
        [e.name, e.organization, e.phone, e.email, e.product, e.reference, e.message, e.remark]
          .some((f) => f != null && String(f).toLowerCase().includes(q))
      );
    }
    return list;
  }, [rows, query, statusFilter]);

  // list-view columns (defined here so the follow-up button can call openEdit)
  const columns: Column[] = [
    { key: 'reference', label: 'Reference', mono: true, render: (v) => (v ? String(v) : <span className="text-slate-300">—</span>) },
    { key: 'name', label: 'Name', render: (v, r) => (
      <div>
        <div className="font-semibold text-slate-800">{String(v ?? '—')}</div>
        {!!r.organization && <div className="text-xs text-slate-500">{String(r.organization)}</div>}
      </div>
    ) },
    { key: 'phone', label: 'Phone', mono: true, render: (value) => {
      const phone = digits(value);
      return phone ? (
        <a href={`tel:${phone}`} aria-label={`Call ${String(value)}`} className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg py-1 text-slate-700 transition-colors hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-100 bg-emerald-50 text-emerald-700"><Phone className="h-3.5 w-3.5" /></span>
          {String(value)}
        </a>
      ) : <span className="text-slate-300">—</span>;
    } },
    { key: 'product', label: 'Product' },
    { key: 'followUpStatus', label: 'Status', render: (_v, r) => <StatusBadge status={statusOf(r as Enquiry)} /> },
    { key: 'remark', label: 'Remark', render: (v) => (v ? <span className="line-clamp-1 max-w-[220px] text-xs text-slate-600">{String(v)}</span> : <span className="text-slate-300">—</span>) },
    { key: 'createdAt', label: 'Received', render: (v) => fmtDate(v) },
    { key: '_id', label: '', align: 'right', render: (_v, r) => (
      <button
        onClick={() => setEditing(r as Enquiry)}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:border-cyan-300 hover:text-cyan-700"
      >
        <NotebookPen className="h-3.5 w-3.5" /> Follow-up
      </button>
    ) },
  ];

  const FILTERS: { key: 'all' | FollowStatus; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'new', label: 'Pending' },
    { key: 'in_progress', label: 'Following up' },
    { key: 'done', label: 'Done' },
  ];

  return (
    <div className="min-w-0 space-y-4 pb-6 sm:space-y-5 sm:pb-0">
      {/* Stats */}
      <motion.div initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatTile icon={Mailbox} label="Total enquiries" value={stats.total} tone="from-[#2b2b2b] to-black" />
        <StatTile icon={CircleDashed} label="Needs follow-up" value={stats.pending} tone="from-[#f6d55c] to-[#ffc700]" />
        <StatTile icon={CalendarDays} label="Today" value={stats.today} tone="from-emerald-500 to-green-600" />
        <StatTile icon={CalendarRange} label="This week" value={stats.week} tone="from-[#2b2b2b] to-black" />
      </motion.div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="relative min-w-0 basis-full sm:min-w-[200px] sm:max-w-sm sm:flex-1 sm:basis-auto">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, company, product, phone…"
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-base text-slate-900 shadow-sm outline-none transition-all focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100 sm:py-2.5 sm:text-sm"
          />
        </div>

        {/* status filter pills */}
        <div className="flex min-w-0 flex-1 items-center rounded-xl border border-slate-200 bg-white p-0.5 shadow-sm sm:flex-none sm:gap-1">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setStatusFilter(f.key)}
              className={`min-h-10 flex-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors sm:min-h-0 sm:flex-none sm:px-2.5 sm:text-xs ${statusFilter === f.key ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="hidden items-center rounded-xl border border-slate-200 bg-white p-0.5 shadow-sm sm:flex">
          <button onClick={() => setView('cards')} className={`flex h-8 w-9 items-center justify-center rounded-lg transition-colors ${view === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'}`} title="Card view"><LayoutGrid className="h-4 w-4" /></button>
          <button onClick={() => setView('list')} className={`flex h-8 w-9 items-center justify-center rounded-lg transition-colors ${view === 'list' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'}`} title="List view"><List className="h-4 w-4" /></button>
        </div>

        <button onClick={load} aria-label="Refresh enquiries" className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-cyan-300 hover:text-cyan-700 sm:h-auto sm:w-auto sm:px-3.5 sm:py-2.5">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Content */}
      <div className="flex items-center justify-between px-1 sm:hidden">
        <h2 className="text-sm font-semibold text-slate-800">Enquiries <span className="ml-1 text-slate-400">({filtered.length})</span></h2>
        <span className="text-[11px] text-slate-500">{statusFilter === 'all' ? 'All statuses' : FILTERS.find((f) => f.key === statusFilter)?.label}</span>
      </div>
      {view === 'list' && (
        <div className="hidden sm:block">
        <DataTable columns={columns} rows={filtered as Record<string, unknown>[]} loading={loading} error={error} emptyText="No website enquiries yet." onRefresh={load} />
        </div>
      )}
      <div className={view === 'list' ? 'sm:hidden' : ''}>
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-56 animate-pulse rounded-2xl border border-slate-200/70 bg-white shadow-sm" />)}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-12 text-center text-sm text-red-600">{error}</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white py-16 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100"><Inbox className="h-7 w-7 text-slate-300" /></div>
          <p className="text-sm text-slate-400">{query || statusFilter !== 'all' ? 'No enquiries match this filter.' : 'No website enquiries yet.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((e, i) => <EnquiryCard key={e._id ?? i} e={e} index={i} onFollowUp={setEditing} />)}
        </div>
      )}
      </div>

      {/* Follow-up modal */}
      <AnimatePresence>
        {editing && <FollowUpModal enquiry={editing} onClose={() => setEditing(null)} onSaved={onSaved} />}
      </AnimatePresence>
    </div>
  );
};
