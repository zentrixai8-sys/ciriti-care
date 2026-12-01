import { TableSkeleton } from './LoadingSkeleton';
import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Building2, Search, Plus, Eye, Pencil, Trash2, X, Loader2, Check, Inbox,
  MapPin, Phone, Mail, Users, CircleCheck, CircleSlash, Download, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { erpApi, fmtDate, notifyActivity, type Customer } from './erpApi';
import { CustomerDetailView } from './CustomerDetailView';
import { CustomSelect } from './CustomSelect';
import { exportSheets } from './xlsxExport';

const EASE = [0.2, 0.8, 0.25, 1] as const;

const lbl = 'mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500';
const fld = 'w-full rounded-xl bg-white/60 px-3 py-2.5 text-sm text-slate-700 ring-1 ring-white/80 backdrop-blur-sm outline-none transition-all placeholder:text-slate-400 focus:bg-white/80 focus:ring-2 focus:ring-[#2b2b2b]';

// This collection is years old and its text fields are inconsistently typed —
// roughly two-thirds of the rows store `mobile` and `pincode` as numbers. Every
// record is normalised the moment it arrives so nothing downstream has to guess,
// and a stray number can never crash a string method again.
const toText = (v: unknown): string => (v == null ? '' : String(v)).trim();

const normalizeCustomer = (c: Customer): Customer => ({
  ...c,
  name: toText(c.name),
  city: toText(c.city),
  state: toText(c.state),
  district: toText(c.district),
  address: toText(c.address),
  pincode: toText(c.pincode),
  mobile: toText(c.mobile),
  email: toText(c.email),
  gstin: toText(c.gstin),
  contactPerson: toText(c.contactPerson),
  status: toText(c.status),
});

const telHref = (mobile?: string) => toText(mobile).replace(/[^\d+]/g, '');

const initials = (name?: string) =>
  (toText(name) || '?').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

const StatTile: React.FC<{ label: string; value: string; icon: React.ComponentType<{ className?: string }>; tone: string; description: string }> = ({ label, value, icon: Icon, tone, description }) => (
  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -3 }} transition={{ duration: 0.3 }} className="customer-stat group relative overflow-hidden rounded-3xl border border-slate-300 bg-gradient-to-br from-white to-slate-100 px-4 py-3 shadow-[0_4px_20px_-12px_rgba(15,23,42,0.18)] sm:px-5">
    <div aria-hidden="true" className={`absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-gradient-to-r ${tone} opacity-70`} />
    <div aria-hidden="true" className={`pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-gradient-to-br ${tone} opacity-[0.04]`} />
    <div className="relative flex items-start justify-between gap-2"><div className="min-w-0 flex-1"><p className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-700 sm:text-xs">{label}</p><p className="mt-1.5 break-all text-3xl font-semibold leading-none tracking-tight text-slate-950 tabular-nums sm:text-[34px]">{value}</p></div><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-md ring-1 ring-inset ring-white/20 sm:h-12 sm:w-12`}><Icon className="h-5 w-5" /></span></div>
    <p className="relative mt-2 hidden border-t border-slate-300 pt-1.5 text-xs font-medium leading-4 text-slate-700 sm:block">{description}</p>
  </motion.div>
);

const Modal: React.FC<{ title: string; subtitle?: string; onClose: () => void; wide?: boolean; footer?: React.ReactNode; children: React.ReactNode }> =
  ({ title, subtitle, onClose, wide, footer, children }) => {
    const still = useReducedMotion();
    return createPortal(
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
        className="erp-shell fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
        <motion.div
          initial={still ? false : { opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: 0.97 }}
          transition={{ duration: 0.25, ease: EASE }} onClick={(e) => e.stopPropagation()}
          className={`erp-form-theme flex max-h-[92vh] w-full ${wide ? 'max-w-2xl' : 'max-w-md'} flex-col overflow-hidden rounded-3xl bg-[#faf8f3] shadow-2xl`}>
          <div className="erp-form-header relative shrink-0 overflow-hidden bg-gradient-to-br from-[#2b2b2b] to-black px-6 py-5 text-white">
            <div className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[#f6d55c]/20 blur-3xl" />
            <div className="relative flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f6d55c] to-[#ffc700] text-[#2b2b2b] shadow-lg">
                <Building2 className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-lg font-bold leading-tight">{title}</h2>
                {subtitle && <p className="mt-0.5 truncate text-xs text-white/60">{subtitle}</p>}
              </div>
              <button onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white/70 transition-colors hover:bg-white/15 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          <div data-lenis-prevent className="erp-slim-scroll min-h-0 flex-1 space-y-4 overflow-y-auto p-6">{children}</div>
          {footer && <div className="flex shrink-0 justify-end gap-3 border-t border-white/80 bg-white/40 px-6 py-4 backdrop-blur-sm">{footer}</div>}
        </motion.div>
      </motion.div>,
      document.body,
    );
  };

// ── add / edit ──
const CustomerFormModal: React.FC<{ initial?: Customer | null; onClose: () => void; onSaved: () => void }> = ({ initial, onClose, onSaved }) => {
  const [form, setForm] = useState({
    name: toText(initial?.name),
    contactPerson: toText(initial?.contactPerson),
    mobile: toText(initial?.mobile),
    email: toText(initial?.email),
    address: toText(initial?.address),
    city: toText(initial?.city),
    district: toText(initial?.district),
    state: toText(initial?.state) || 'Chhattisgarh',
    pincode: toText(initial?.pincode),
    gstin: toText(initial?.gstin),
    status: toText(initial?.status) || 'active',
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const set = (k: keyof typeof form, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const save = async () => {
    setErr('');
    if (!toText(form.name)) return setErr('Customer name is required');
    setSaving(true);
    try {
      if (initial) { await erpApi.updateCustomer(initial._id, form); notifyActivity('edit', 'customer', toText(form.name)); }
      else await erpApi.createCustomer(form);
      onSaved();
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : `Failed to ${initial ? 'update' : 'add'} customer`);
    } finally {
      setSaving(false);
    }
  };

  const field = (k: keyof typeof form, label: string, placeholder = '') => (
    <div key={k}>
      <label className={lbl}>{label}</label>
      <input value={form[k]} onChange={(e) => set(k, e.target.value)} placeholder={placeholder} className={fld} />
    </div>
  );

  return (
    <Modal
      title={initial ? 'Edit customer' : 'Add customer'} wide onClose={onClose}
      subtitle={initial?.name}
      footer={
        <>
          <button onClick={onClose} disabled={saving}
            className="rounded-xl bg-white/60 px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-white/80 transition-all hover:bg-white disabled:opacity-50">Cancel</button>
          <button onClick={save} disabled={saving}
            className="erp-form-primary inline-flex items-center gap-2 rounded-xl bg-[#2b2b2b] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-black/20 transition-all hover:bg-black disabled:opacity-50">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {saving ? 'Saving…' : initial ? 'Update' : 'Add customer'}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={lbl}>Hospital / customer name <span className="text-rose-500">*</span></label>
          <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Ekta Hospital" className={fld} />
        </div>
        {field('contactPerson', 'Contact person')}
        {field('mobile', 'Mobile')}
        {field('email', 'Email')}
        {field('gstin', 'GSTIN')}
        <div className="sm:col-span-2">{field('address', 'Address')}</div>
        {field('city', 'City')}
        {field('district', 'District')}
        {field('state', 'State')}
        {field('pincode', 'Pincode')}
        <div>
          <label className={lbl}>Status</label>
          <CustomSelect value={form.status} onChange={(v) => set('status', v)}
            options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} />
        </div>
      </div>
      {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{err}</p>}
    </Modal>
  );
};

// ── detail ──
const CustomerDetailModal: React.FC<{ c: Customer; onClose: () => void }> = ({ c, onClose }) => (
  <Modal title={c.name} subtitle={[c.city, c.state].filter(Boolean).join(', ')} onClose={onClose} wide>
    <div className="flex items-center gap-4">
      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2b2b2b] to-black text-xl font-bold text-[#f6d55c] shadow-lg">
        {initials(c.name)}
      </span>
      <div className="min-w-0">
        <p className="truncate text-base font-bold text-slate-900">{c.name}</p>
        {c.contactPerson && <p className="truncate text-sm text-slate-500">{c.contactPerson}</p>}
        <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${c.status === 'inactive' ? 'bg-slate-200 text-slate-600' : 'bg-emerald-100 text-emerald-700'}`}>
          {c.status || 'active'}
        </span>
      </div>
    </div>
    <div className="space-y-2">
      {([
        [Phone, 'Mobile', c.mobile, c.mobile ? `tel:${telHref(c.mobile)}` : ''],
        [Mail, 'Email', c.email, c.email ? `mailto:${c.email}` : ''],
        [MapPin, 'Address', [c.address, c.city, c.district, c.state, c.pincode].map(toText).filter(Boolean).join(', '), ''],
        [Building2, 'GSTIN', c.gstin, ''],
      ] as const).filter(([, , v]) => v).map(([Icon, label, value, href]) => {
        const Body = href ? 'a' : 'span';
        return (
          <div key={label} className="flex items-start gap-3 rounded-xl bg-white/60 px-3 py-2.5 ring-1 ring-white/80">
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</span>
              <Body
                {...(href ? { href } : {})}
                className={`block break-words text-sm text-slate-800 ${href ? 'underline-offset-2 transition-colors hover:text-[#2b2b2b] hover:underline' : ''}`}
              >
                {value}
              </Body>
            </span>
          </div>
        );
      })}
    </div>
    {c.createdAt && <p className="text-xs text-slate-400">Added {fmtDate(c.createdAt)}</p>}
  </Modal>
);

// ── delete (two-step, same guard pattern as employees) ──
const RemoveCustomerModal: React.FC<{ c: Customer; onClose: () => void; onRemoved: (id: string) => void }> = ({ c, onClose, onRemoved }) => {
  const [linked, setLinked] = useState<{ quotations: number; billings: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const run = async (force: boolean) => {
    setErr('');
    setBusy(true);
    try {
      const res = await erpApi.deleteCustomer(c._id, force);
      if (res.ok) { notifyActivity('delete', 'customer', c.name || ''); return onRemoved(c._id); }
      if (res.linked) setLinked(res.linked);
      else setErr(res.error || 'Could not remove this customer');
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Could not remove this customer');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Remove customer" subtitle={c.name} onClose={onClose}
      footer={
        <>
          <button onClick={onClose} disabled={busy}
            className="rounded-xl bg-white/60 px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-white/80 hover:bg-white disabled:opacity-50">Cancel</button>
          <button onClick={() => run(!!linked)} disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-rose-600/25 hover:bg-rose-700 disabled:opacity-50">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            {linked ? 'Delete anyway' : 'Delete'}
          </button>
        </>
      }
    >
      {!linked ? (
        <p className="text-sm text-slate-600">
          This permanently deletes <span className="font-semibold text-slate-900">{c.name}</span>. This cannot be undone.
        </p>
      ) : (
        <>
          <p className="text-sm text-slate-600">
            <span className="font-semibold text-slate-900">{c.name}</span> is still referenced by:
          </p>
          <ul className="space-y-1.5 rounded-xl bg-white/60 p-3 ring-1 ring-white/80">
            {[['Quotations', linked.quotations], ['Invoices', linked.billings]].filter(([, n]) => (n as number) > 0).map(([label, n]) => (
              <li key={label as string} className="flex items-center justify-between text-sm">
                <span className="text-slate-600">{label}</span><span className="font-bold text-slate-900">{n}</span>
              </li>
            ))}
          </ul>
          <p className="rounded-xl bg-[#f6d55c]/25 px-3 py-2 text-xs text-[#2b2b2b]">
            Marking the customer <span className="font-bold">inactive</span> instead keeps those documents linked.
          </p>
        </>
      )}
      {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{err}</p>}
    </Modal>
  );
};

export const CustomerPage: React.FC = () => {
  const [rows, setRows] = useState<Customer[]>([]);
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0 });
  const [cities, setCities] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('all');
  const [status, setStatus] = useState('all');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const [viewing, setViewing] = useState<Customer | null>(null);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Customer | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    erpApi.customersList({ q: query.trim(), city, status, page, limit: 50 })
      .then((r) => {
        setRows((r.rows || []).map(normalizeCustomer));
        setStats(r.stats);
        setCities(r.cities || []);
        setPages(r.pages || 1);
      })
      .catch(() => setError('Could not load customers. Is the backend running?'))
      .finally(() => setLoading(false));
  }, [query, city, status, page]);

  useEffect(() => {
    const t = setTimeout(load, query.trim() ? 250 : 0);
    return () => clearTimeout(t);
  }, [load]);

  // Any filter change invalidates the current page number.
  useEffect(() => { setPage(1); }, [query, city, status]);

  const exportExcel = async () => {
    if (exporting) return;
    setExporting(true); setExportError('');
    try {
      const result = await erpApi.exportCustomers({ q: query.trim(), city, status });
      const header = ['Name', 'Contact person', 'Mobile', 'Email', 'Address', 'City', 'District', 'State', 'Pincode', 'GSTIN', 'Status'];
      const body = result.rows.map(normalizeCustomer).map(customer => [customer.name, customer.contactPerson, customer.mobile, customer.email, customer.address, customer.city, customer.district, customer.state, customer.pincode, customer.gstin, customer.status].map(toText));
      const stamp = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      await exportSheets(`customers-${stamp}.xlsx`, [{ name: 'Customers', rows: [header, ...body] }]);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Could not download the customer Excel file. Please try again.');
    } finally { setExporting(false); }
  };

  if (viewing) {
    return (
      <>
        <CustomerDetailView
          customer={viewing}
          onBack={() => setViewing(null)}
          onEdit={(c) => setEditing(c)}
        />
        <AnimatePresence>
          {editing && <CustomerFormModal initial={editing} onClose={() => setEditing(null)} onSaved={() => { load(); setViewing(null); }} />}
        </AnimatePresence>
      </>
    );
  }

  return (
    <div className="customer-directory min-w-0 space-y-3 pb-24 sm:space-y-5 sm:pb-0">
      <div className="customer-directory-header flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="shrink-0 rounded-lg bg-white/60 p-2 ring-1 ring-white/80"><Building2 className="h-6 w-6 text-[#2b2b2b]" /></div>
          <div className="min-w-0">
            <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">Customer directory</h1>
            <p className="mt-1 text-xs font-medium text-slate-600">{stats.total.toLocaleString('en-IN')} records in the directory</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <button type="button" onClick={exportExcel} disabled={exporting || loading || !!error} aria-label="Download customers as Excel" aria-busy={exporting} title="Download all matching customers as Excel (.xlsx)"
            className="rounded-full bg-white/60 p-2.5 text-slate-600 ring-1 ring-white/80 transition-colors hover:text-[#2b2b2b] disabled:opacity-50">
            {exporting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}
          </button>

          <button onClick={() => setAdding(true)}
            className="flex shrink-0 items-center gap-2 rounded-full bg-[#2b2b2b] px-4 py-2.5 font-medium text-white transition hover:bg-black sm:px-5">
            <Plus className="h-5 w-5 shrink-0" /><span className="whitespace-nowrap sm:hidden">Add customer</span><span className="hidden whitespace-nowrap sm:inline">Add Customer</span>
          </button>
        </div>
      </div>

      <div className="customer-directory-stats grid grid-cols-3 gap-2 sm:gap-4">
        <StatTile label="Total customers" value={stats.total.toLocaleString('en-IN')} icon={Users} tone="from-[#2b2b2b] to-black" description="All customers in your directory" />
        <StatTile label="Active" value={stats.active.toLocaleString('en-IN')} icon={CircleCheck} tone="from-emerald-500 to-green-600" description="Currently active customers" />
        <StatTile label="Inactive" value={stats.inactive.toLocaleString('en-IN')} icon={CircleSlash} tone="from-slate-600 to-slate-800" description="Customers marked inactive" />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 basis-full sm:min-w-[200px] sm:flex-1 sm:basis-auto sm:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, city, mobile or email…"
            className="min-h-11 w-full rounded-xl border border-slate-400 bg-white py-2.5 pl-10 pr-3 text-sm font-medium text-slate-900 shadow-sm placeholder:text-slate-600 outline-none transition-all focus:border-amber-600 focus:ring-2 focus:ring-amber-100" />
        </div>
        <CustomSelect value={city} onChange={setCity} className="min-w-0 flex-1 sm:w-44 sm:flex-none sm:shrink-0"
          options={[{ value: 'all', label: 'All cities' }, ...cities.map((c) => ({ value: c, label: c }))]} />
        <div role="group" aria-label="Customer status filter" className="flex min-h-11 items-center gap-1 rounded-xl border border-slate-300 bg-white p-1 shadow-sm">{[{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }].map(option => <button type="button" key={option.value} aria-pressed={status === option.value} onClick={() => setStatus(option.value)} className={`min-h-8 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-amber-500 ${status === option.value ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>{option.label}</button>)}</div>
      </div>

      {error && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-8 text-center text-sm text-red-600">{error}</div>}
      {exportError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{exportError}</p>}
      {exporting && <p role="status" className="text-xs font-medium text-slate-600">Preparing Excel download...</p>}

      {!error && (
        <div className="overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="erp-mobile-table w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-slate-300 bg-slate-100">
                  {['Customer', 'Contact', 'City', 'District', 'Pincode', 'Status', ''].map((h, i) => (
                    <th key={h || i} className="px-4 py-3 text-left text-xs font-bold text-slate-800">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? <TableSkeleton columns={7} /> : rows.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-14 text-center text-slate-600">
                    <Inbox className="mx-auto mb-2 h-7 w-7" />
                    <p className="text-sm">No customers match your filters</p>
                  </td></tr>
                ) : rows.map((c) => (
                  <motion.tr key={c._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="border-b border-slate-200 bg-white transition even:bg-slate-50/70 hover:bg-amber-50">
                    <td data-label="Customer" className="px-4 py-3"><div className="erp-mobile-value">
                      <button onClick={() => setViewing(c)} title="View details"
                        className="group flex w-full items-center gap-3 text-left">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2b2b2b] to-black text-[11px] font-bold text-[#f6d55c] transition-transform group-hover:scale-105">
                          {initials(c.name)}
                        </span>
                        <span className="min-w-0">
                          <span className="block max-w-[260px] truncate font-semibold text-slate-950 underline-offset-2 group-hover:text-[#2b2b2b] group-hover:underline" title={c.name}>
                            {c.name}
                          </span>
                          {c.contactPerson && <span className="block truncate text-xs font-medium text-slate-700">{c.contactPerson}</span>}
                        </span>
                      </button>
                    </div></td>
                    <td data-label="Contact" className="px-4 py-3"><div className="erp-mobile-value">
                      {c.mobile && (
                        <a href={`tel:${telHref(c.mobile)}`} title={`Call ${c.mobile}`}
                          className="flex items-center gap-1 font-medium text-slate-800 underline-offset-2 transition-colors hover:text-[#2b2b2b] hover:underline">
                          <Phone className="h-3 w-3 text-slate-600" />{c.mobile}
                        </a>
                      )}
                      {c.email && (
                        <a href={`mailto:${c.email}`} title={`Email ${c.email}`}
                          className="block max-w-[180px] truncate text-xs font-medium text-slate-700 underline-offset-2 transition-colors hover:text-[#2b2b2b] hover:underline">
                          {c.email}
                        </a>
                      )}
                      {!c.mobile && !c.email && <span className="text-slate-600">—</span>}
                    </div></td>
                    <td data-label="City" className="px-4 py-3 font-medium text-slate-800"><div className="erp-mobile-value">{c.city || <span className="text-slate-600">—</span>}</div></td>
                    <td data-label="District" className="px-4 py-3 font-medium text-slate-800"><div className="erp-mobile-value">{c.district || <span className="text-slate-600">—</span>}</div></td>
                    <td data-label="Pincode" className="px-4 py-3 font-mono text-sm font-medium text-slate-800"><div className="erp-mobile-value">{c.pincode || <span className="text-slate-600">—</span>}</div></td>
                    <td data-label="Status" className="px-4 py-3"><div className="erp-mobile-value">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${c.status === 'inactive' ? 'border border-slate-400 bg-slate-200 text-slate-800' : 'border border-emerald-400 bg-emerald-100 text-emerald-900'}`}>
                        {c.status || 'active'}
                      </span>
                    </div></td>
                    <td data-label="Actions" className="px-4 py-3"><div className="erp-mobile-value">
                      <div className="flex items-center justify-end gap-1.5">
                        <button onClick={() => setViewing(c)} title="View"
                          className="rounded-lg border border-slate-400 bg-slate-100 p-2 text-slate-800 transition-colors hover:text-[#2b2b2b]"><Eye className="h-4 w-4" /></button>
                        <button onClick={() => setEditing(c)} title="Edit"
                          className="rounded-lg border border-slate-400 bg-slate-100 p-2 text-slate-800 transition-colors hover:text-[#2b2b2b]"><Pencil className="h-4 w-4" /></button>
                        <button onClick={() => setRemoving(c)} title="Remove"
                          className="rounded-lg border border-rose-300 bg-rose-50 p-2 text-rose-700 transition-colors hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div></td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>

          {pages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
              <span className="text-xs text-slate-600">Page {page} of {pages}</span>
              <div className="flex items-center gap-2">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || loading}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/70 px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-white/80 transition-colors hover:text-[#2b2b2b] disabled:opacity-40">
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page >= pages || loading}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/70 px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-white/80 transition-colors hover:text-[#2b2b2b] disabled:opacity-40">
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <AnimatePresence>
        {adding && <CustomerFormModal onClose={() => setAdding(false)} onSaved={load} />}
        {editing && <CustomerFormModal initial={editing} onClose={() => setEditing(null)} onSaved={load} />}
        {removing && (
          <RemoveCustomerModal c={removing} onClose={() => setRemoving(null)}
            onRemoved={(id) => { setRows((prev) => prev.filter((r) => r._id !== id)); setRemoving(null); }} />
        )}
      </AnimatePresence>
    </div>
  );
};
