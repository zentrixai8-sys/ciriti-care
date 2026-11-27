import React, { useEffect, useRef, useState } from 'react';
import { CalendarClock, CheckCircle2, ChevronLeft, ChevronRight, Clock3, History, Loader2, Phone, Plus, Search, ShieldCheck, ShieldX } from 'lucide-react';
import { DirectoryStat } from './DirectoryStat';
import { CustomSelect } from './CustomSelect';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ModuleDialog, moduleField } from './ModuleDialog';
import { erpApi } from './erpApi';
import { calculateAmcPreview } from './orderWorkflowUtils';
import type { AmcHistory, AmcList, AmcOutcome, AmcRecord, AmcTab } from './amcTypes';

const todayInIndia = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const dayAfter = (date: string) => new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10);
const dateLabel = (date?: string) => date ? new Date(date.slice(0, 10) + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Not recorded';
const timeLabel = (date?: string) => date ? new Date(date).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
const outcomeLabels: Record<string, string> = { contacted: 'Contacted', callback: 'Callback scheduled', no_answer: 'No answer', not_interested: 'Not interested', other: 'Other', renewed: 'Renewed' };
const button = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50';
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-amber-300 hover:bg-slate-800 disabled:opacity-50';
const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong. Please try again.';
type Modal = { kind: 'activity' | 'renew' | 'history'; row: AmcRecord };

function ExpiryBadge({ row, today }: { row: AmcRecord; today: string }) {
  const days = row.endDate ? Math.round((Date.parse(row.endDate) - Date.parse(today)) / 86400000) : 0;
  const label = row.status === 'expired' ? `Expired · ${Math.abs(days)}d ago` : row.status === 'near_expiry' ? days === 0 ? 'Expires today' : `Expires in ${days}d` : row.status === 'active' ? 'Active AMC' : 'Dates missing';
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-bold ${row.status === 'expired' ? 'border-rose-200 bg-rose-50 text-rose-800' : row.status === 'near_expiry' ? 'border-amber-300 bg-amber-50 text-amber-900' : row.status === 'active' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-300 bg-slate-100 text-slate-700'}`}>{label}</span>;
}

const CONTRACT_TYPES = ['AMC', 'CMC', 'Value CMC', 'Warranty', 'Extended Warranty'];

export function AmcManagementPage() {
  const [tab, setTab] = useState<AmcTab>('expired');
  const [query, setQuery] = useState('');
  const [contractType, setContractType] = useState('ALL');
  const [due, setDue] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AmcList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [revision, setRevision] = useState(0);
  const [modal, setModal] = useState<Modal | null>(null);
  const [creating, setCreating] = useState(false);
  const request = useRef(0);
  useEffect(() => {
    const id = ++request.current;
    setLoading(true); setError('');
    const timer = window.setTimeout(() => {
      erpApi.amcRecords({ tab, q: query, due: String(due), contractType, page: String(page) })
        .then(result => { if (id !== request.current) return; setData(result); if (page > 1 && !result.rows.length) setPage(Math.max(1, Math.ceil(result.total / result.limit))); })
        .catch(error => { if (id === request.current) setError(errorMessage(error)); })
        .finally(() => { if (id === request.current) setLoading(false); });
    }, query.trim() ? 300 : 0);
    return () => { window.clearTimeout(timer); ++request.current; };
  }, [tab, query, due, contractType, page, revision]);
  const today = data?.today || todayInIndia();
  const changeTab = (next: AmcTab) => { setTab(next); setPage(1); setSuccess(''); };
  const open = (kind: Modal['kind'], row: AmcRecord) => { setSuccess(''); setModal({ kind, row }); };
  const reload = () => { setModal(null); setRevision(value => value + 1); };
  const saved = (kind: Modal['kind']) => { reload(); setSuccess(kind === 'renew' ? 'AMC renewed. Customer Equipment dates have also been updated.' : 'Call result and follow-up saved to the activity history.'); };
  const actions = (row: AmcRecord) => {
    const phone = String(row.contactNumber || '').replace(/[^\d+]/g, '');
    const canCall = phone.replace(/\D/g, '').length >= 7;
    return <div className="flex flex-wrap gap-2">
      {canCall ? <a className={button} href={`tel:${phone}`} onClick={() => open('activity', row)} aria-label={`Call ${row.hospitalName || 'customer'}`}><Phone className="h-3.5 w-3.5" />Call</a> : <button className={button} onClick={() => open('activity', row)}><Phone className="h-3.5 w-3.5" />Add phone</button>}
      <button className={button} onClick={() => open('activity', row)}><CalendarClock className="h-3.5 w-3.5" />Follow-up</button>
      <button className={button + ' !border-emerald-300 !bg-emerald-50 !text-emerald-900'} onClick={() => open('renew', row)}><ShieldCheck className="h-3.5 w-3.5" />Renew</button>
      <button className={button} onClick={() => open('history', row)} aria-label={`History for ${row.equipmentName || 'equipment'}`}><History className="h-3.5 w-3.5" />History</button>
    </div>;
  };
  const followUp = (row: AmcRecord) => <div className="space-y-1 text-xs"><p className="font-semibold text-slate-800">{outcomeLabels[row.amcStage || ''] || 'Not contacted'}</p>{row.amcFollowUpOn ? <p className={`inline-flex items-center gap-1.5 font-semibold ${row.amcFollowUpOn <= today ? 'text-amber-900' : 'text-slate-700'}`}><CalendarClock className="h-3.5 w-3.5 shrink-0" />{dateLabel(row.amcFollowUpOn)}{row.amcFollowUpOn <= today ? ' · Due' : ''}</p> : <p className="text-slate-600">No callback scheduled</p>}</div>;
  return <section className="min-w-0 space-y-5">
    <div className="flex items-center gap-3"><span className="rounded-xl border border-slate-200 bg-white p-2.5"><ShieldCheck className="h-6 w-6 text-slate-800" /></span><div><h2 className="text-lg font-bold text-slate-950">AMC directory</h2><p className="mt-0.5 text-xs font-medium text-slate-700">Manage renewals and keep every client conversation together.</p></div></div>
    <div className="grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
      <button className="min-w-0 text-left" onClick={() => { changeTab('expired'); setDue(false); }} aria-label="Show expired AMC"><DirectoryStat loading={loading} label="Expired AMC" value={error ? '—' : String(data?.summary.expired ?? 0)} icon={ShieldX} tone="from-rose-500 to-rose-700" description="Contracts needing renewal" /></button>
      <button className="min-w-0 text-left" onClick={() => { changeTab('near_expiry'); setDue(false); }} aria-label="Show AMC expiring within 30 days"><DirectoryStat loading={loading} label="Near expiry" value={error ? '—' : String(data?.summary.near_expiry ?? 0)} icon={Clock3} tone="from-amber-500 to-orange-600" description="Expiring within the next 30 days" /></button>
      <button className="min-w-0 text-left" onClick={() => { changeTab('all'); setDue(false); }} aria-label="Show all AMC"><DirectoryStat loading={loading} label="All AMC" value={error ? '—' : String(data?.summary.all ?? 0)} icon={ShieldCheck} description="All equipment with an AMC contract" /></button>
      <button className="min-w-0 text-left" onClick={() => { changeTab('all'); setDue(true); }} aria-label="Show callbacks due today or overdue"><DirectoryStat loading={loading} label="Callbacks due" value={error ? '—' : String(data?.summary.due ?? 0)} icon={CalendarClock} tone="from-emerald-500 to-green-700" description="Callbacks scheduled for today or earlier" /></button>
    </div>
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative min-w-0 basis-full sm:max-w-lg sm:flex-1"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" /><input aria-label="Search AMC records" placeholder="Search customer, product, S/N or phone..." maxLength={250} value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} className="min-h-12 w-full rounded-xl border border-slate-400 bg-white pl-10 pr-3 text-base text-slate-950 shadow-sm outline-none placeholder:text-slate-600 focus:border-amber-600 focus:ring-2 focus:ring-amber-100 sm:text-sm" /></div>
      <CustomSelect className="w-full sm:w-52" ariaLabel="Contract type" value={contractType} onChange={value => { setContractType(value); setPage(1); }} options={[{ value: 'ALL', label: 'All Contract Types' }, ...CONTRACT_TYPES.map(type => ({ value: type, label: type }))]} />
      <div className="inline-flex max-w-full gap-1 rounded-xl border border-slate-300 bg-white p-1 shadow-sm" role="group" aria-label="AMC expiry filter">{([['expired', 'Expired'], ['near_expiry', 'Near expiry'], ['all', 'All AMC']] as const).map(([key, label]) => <button key={key} aria-pressed={tab === key} onClick={() => changeTab(key)} className={`min-h-10 rounded-lg px-3 text-xs font-semibold sm:text-sm ${tab === key ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>{label}</button>)}</div>
      <button className={primary + ' sm:ml-auto'} onClick={() => { setSuccess(''); setCreating(true); }}><Plus className="h-4 w-4" />New AMC</button>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800"><input type="checkbox" checked={due} onChange={event => { setDue(event.target.checked); setPage(1); }} className="h-4 w-4 accent-slate-900" />Callbacks due only</label>
    </div>
    {success && <p role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-900"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />{success}</p>}
    {error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}<button className="ml-3 font-bold underline" onClick={() => setRevision(value => value + 1)}>Retry</button></p> : loading ? <LoadingSkeleton layout="list" rows={5} label="Loading AMC records" /> : !data?.rows.length ? <div className="rounded-3xl border border-slate-300 bg-white px-5 py-14 text-center"><ShieldCheck className="mx-auto mb-3 h-10 w-10 text-emerald-700" /><h3 className="text-base font-bold text-slate-950">{tab === 'expired' && !query && !due ? 'No expired AMC contracts' : 'No matching AMC records'}</h3><p className="mx-auto mt-2 max-w-md text-sm text-slate-700">{tab === 'expired' ? 'Check Near expiry or All AMC to see other contracts.' : 'AMC products from Customer Equipment, including completed installations, appear here. Try changing your filters.'}</p></div> : <>
      <p className="text-xs font-semibold text-slate-700">{data.total.toLocaleString('en-IN')} AMC records{due ? ' · Callbacks due' : ''}</p>
      <div className="grid min-w-0 gap-3 sm:hidden">{data.rows.map(row => <article key={row._id} className="min-w-0 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">AMC contract</span><ExpiryBadge row={row} today={today} /></div>
        <h3 className="mt-3 break-words text-base font-bold text-slate-950">{row.hospitalName || 'Customer not recorded'}</h3><p className="mt-1 break-words text-sm font-semibold text-slate-700">{row.equipmentName || 'Equipment'}</p>
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"><p className="break-all font-semibold text-slate-900">S/N: {row.serialNumber || 'Not recorded'}</p><p className="mt-1 text-slate-700">{dateLabel(row.startDate)} — {dateLabel(row.endDate)}</p></div>
        <div className="my-3 grid min-w-0 grid-cols-2 gap-3"><div className="min-w-0 text-xs"><p className="break-words font-semibold text-slate-800">{row.contactPerson || 'Contact person not recorded'}</p><p className="mt-1 break-all text-slate-700">{row.contactNumber || 'Add contact number'}</p></div>{followUp(row)}</div><div className="border-t border-slate-200 pt-3">{actions(row)}</div>
      </article>)}</div>
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-300 bg-white shadow-sm sm:block"><table className="w-full min-w-[1000px] text-left text-sm"><thead className="border-b border-slate-300 bg-slate-100 text-xs font-bold uppercase text-slate-800"><tr>{['Customer / contact', 'Product / S/N', 'AMC validity', 'Follow-up stage', 'Actions'].map(label => <th key={label} className="px-4 py-3.5">{label}</th>)}</tr></thead><tbody>{data.rows.map(row => <tr key={row._id} className="border-b border-slate-200 last:border-0 even:bg-slate-50/70">
        <td className="max-w-[240px] px-4 py-4"><p className="break-words font-bold text-slate-950">{row.hospitalName || 'Customer not recorded'}</p><p className="mt-1 text-xs text-slate-700">{row.contactPerson}</p><p className="mt-1 text-xs font-semibold text-slate-700">{row.contactNumber || 'No contact number'}</p></td>
        <td className="max-w-[220px] px-4 py-4"><p className="break-words font-semibold text-slate-900">{row.equipmentName || 'Equipment'}</p><p className="mt-1 break-all text-xs text-slate-700">S/N: {row.serialNumber || 'Not recorded'}</p>{row.brand && <p className="mt-1 text-xs text-slate-700">{row.brand}</p>}</td>
        <td className="px-4 py-4"><div className="flex flex-wrap items-center gap-1.5"><ExpiryBadge row={row} today={today} />{row.contractType && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">{row.contractType}</span>}</div><p className="mt-2 whitespace-nowrap text-xs font-medium text-slate-700">{dateLabel(row.startDate)}</p><p className="mt-1 whitespace-nowrap text-xs font-bold text-slate-900">Ends {dateLabel(row.endDate)}</p></td>
        <td className="px-4 py-4">{followUp(row)}</td><td className="max-w-[300px] px-4 py-4">{actions(row)}</td>
      </tr>)}</tbody></table></div>
      <div className="flex items-center justify-between gap-3 text-xs font-semibold text-slate-700"><p>Page {page} of {Math.max(1, Math.ceil(data.total / data.limit))}</p><div className="flex gap-2"><button className={button} disabled={page === 1} onClick={() => setPage(value => value - 1)} aria-label="Previous AMC page"><ChevronLeft className="h-4 w-4" />Previous</button><button className={button} disabled={page * data.limit >= data.total} onClick={() => setPage(value => value + 1)} aria-label="Next AMC page">Next<ChevronRight className="h-4 w-4" /></button></div></div>
    </>}
    {creating && <AmcCreateDialog today={today} onClose={() => setCreating(false)} onSaved={() => { setCreating(false); changeTab('all'); setDue(false); setQuery(''); setRevision(value => value + 1); setSuccess('New AMC entry added.'); }} />}
    {modal?.kind === 'history' && <AmcHistoryDialog row={modal.row} onClose={() => setModal(null)} />}
    {modal && modal.kind !== 'history' && <AmcEditDialog kind={modal.kind} row={modal.row} today={today} onClose={() => setModal(null)} onSaved={() => saved(modal.kind)} onReload={reload} />}
  </section>;
}

function AmcCreateDialog({ today, onClose, onSaved }: { today: string; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ hospitalName: '', contactPerson: '', contactNumber: '', equipmentName: '', brand: '', serialNumber: '' });
  const [startDate, setStartDate] = useState(today);
  const [years, setYears] = useState('1');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const preview = calculateAmcPreview(startDate, Number(years));
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => setForm(value => ({ ...value, [key]: event.target.value }));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); if (saving) return;
    setSaving(true); setError('');
    try { await erpApi.createAmc({ ...form, startDate, years: Number(years) }); onSaved(); }
    catch (error) { setError(errorMessage(error)); }
    finally { setSaving(false); }
  };
  return <ModuleDialog compact title="New AMC entry" busy={saving} onClose={onClose} footer={<div className="flex justify-end gap-2"><button type="button" disabled={saving} className={button} onClick={onClose}>Cancel</button><button type="submit" form="amc-create-form" className={primary} disabled={saving}>{saving && <Loader2 className="h-4 w-4 animate-spin" />}Save AMC</button></div>}>
    <form id="amc-create-form" onSubmit={submit} className="space-y-4">
      <label className="block text-sm font-semibold text-slate-800">Customer / hospital *<input required maxLength={250} value={form.hospitalName} onChange={set('hospitalName')} className={moduleField} /></label>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-800">Contact person<input maxLength={250} value={form.contactPerson} onChange={set('contactPerson')} className={moduleField} /></label>
        <label className="text-sm font-semibold text-slate-800">Contact number<input type="tel" maxLength={40} autoComplete="tel" value={form.contactNumber} onChange={set('contactNumber')} className={moduleField} /></label>
        <label className="text-sm font-semibold text-slate-800">Product / equipment *<input required maxLength={250} value={form.equipmentName} onChange={set('equipmentName')} className={moduleField} /></label>
        <label className="text-sm font-semibold text-slate-800">Brand / make<input maxLength={250} value={form.brand} onChange={set('brand')} className={moduleField} /></label>
      </div>
      <label className="block text-sm font-semibold text-slate-800">Serial number *<input required maxLength={250} value={form.serialNumber} onChange={set('serialNumber')} className={moduleField} /></label>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><label className="text-sm font-semibold text-slate-800">AMC start date *<input type="date" required min="1900-01-01" max="9994-12-31" value={startDate} onChange={event => setStartDate(event.target.value)} className={moduleField} /></label><div><p className="mb-1 text-sm font-semibold text-slate-800">AMC duration *</p><CustomSelect ariaLabel="AMC duration" value={years} onChange={setYears} options={[1, 2, 3, 4, 5].map(year => ({ value: String(year), label: `${year} ${year === 1 ? 'year' : 'years'}` }))} /></div></div>
      <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-4"><p className="text-xs font-bold uppercase tracking-wide text-emerald-900">Calculated end date</p><p className="mt-1 text-xl font-bold text-slate-950">{preview ? dateLabel(preview.endDate) : 'Select a start date'}</p></div>
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{error}</div>}
    </form>
  </ModuleDialog>;
}

function RecordSummary({ row }: { row: AmcRecord }) {
  return <div className="rounded-xl border border-slate-300 bg-slate-50 p-3"><p className="break-words text-sm font-bold text-slate-950">{row.hospitalName || 'Customer'}</p><p className="mt-1 break-words text-xs font-semibold text-slate-700">{row.equipmentName} · S/N: {row.serialNumber || 'Not recorded'}</p></div>;
}

function AmcEditDialog({ kind, row, today, onClose, onSaved, onReload }: { kind: 'activity' | 'renew'; row: AmcRecord; today: string; onClose: () => void; onSaved: () => void; onReload: () => void }) {
  const [outcome, setOutcome] = useState<AmcOutcome>('contacted');
  const [phone, setPhone] = useState(row.contactNumber || '');
  const [notes, setNotes] = useState('');
  const [followUpOn, setFollowUpOn] = useState(row.amcFollowUpOn && row.amcFollowUpOn >= today ? row.amcFollowUpOn : '');
  const minimumStart = row.endDate ? dayAfter(row.endDate) : '';
  const [startDate, setStartDate] = useState(minimumStart > today ? minimumStart : today);
  const [years, setYears] = useState('1');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());
  const preview = calculateAmcPreview(startDate, Number(years));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); if (saving) return;
    setSaving(true); setError('');
    try {
      const base = { requestId, revision: row.amcRevision, notes };
      if (kind === 'renew') await erpApi.renewAmc(row._id, { ...base, startDate, years: Number(years) });
      else await erpApi.saveAmcActivity(row._id, { ...base, outcome, contactNumber: phone, followUpOn });
      onSaved();
    } catch (error) { setError(errorMessage(error)); }
    finally { setSaving(false); }
  };
  return <ModuleDialog compact title={kind === 'renew' ? 'Renew AMC' : 'Client call & follow-up'} busy={saving} onClose={onClose} footer={<div className="flex justify-end gap-2"><button type="button" disabled={saving} className={button} onClick={onClose}>Cancel</button><button type="submit" form="amc-edit-form" className={primary} disabled={saving}>{saving && <Loader2 className="h-4 w-4 animate-spin" />}{kind === 'renew' ? 'Confirm renewal' : 'Save follow-up'}</button></div>}>
    <form id="amc-edit-form" onSubmit={submit} className="space-y-4"><RecordSummary row={row} />
      {kind === 'renew' ? <>
        <p className="text-xs font-medium text-slate-700">Current AMC: {dateLabel(row.startDate)} — {dateLabel(row.endDate)}. The previous period stays in history.</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><label className="text-sm font-semibold text-slate-800">Renewal start date *<input type="date" required min={minimumStart || undefined} max="9994-12-31" value={startDate} onChange={event => setStartDate(event.target.value)} className={moduleField} /></label><div><p className="mb-1 text-sm font-semibold text-slate-800">AMC duration *</p><CustomSelect ariaLabel="AMC duration" value={years} onChange={setYears} options={[1, 2, 3, 4, 5].map(year => ({ value: String(year), label: `${year} ${year === 1 ? 'year' : 'years'}` }))} /></div></div>
        <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-4"><p className="text-xs font-bold uppercase tracking-wide text-emerald-900">Calculated end date</p><p className="mt-1 text-xl font-bold text-slate-950">{preview ? dateLabel(preview.endDate) : 'Select a start date'}</p><p className="mt-1 text-xs font-medium text-emerald-900">{preview ? `${preview.months} months · ${preview.totalDays} days, including the start date` : 'Duration is calculated automatically.'}</p></div>
      </> : <>
        <label className="block text-sm font-semibold text-slate-800">Contact number<input type="tel" maxLength={40} autoComplete="tel" value={phone} onChange={event => setPhone(event.target.value)} className={moduleField} placeholder="Customer phone number" /></label>
        <div><p className="mb-1 text-sm font-semibold text-slate-800">Call result *</p><CustomSelect ariaLabel="Call result" value={outcome} onChange={value => { setOutcome(value as AmcOutcome); if (value === 'not_interested') setFollowUpOn(''); }} options={Object.entries(outcomeLabels).filter(([key]) => key !== 'renewed').map(([value, label]) => ({ value, label }))} /></div>
        {outcome !== 'not_interested' && <label className="block text-sm font-semibold text-slate-800">Next callback date {outcome === 'callback' ? '*' : '(optional)'}<input type="date" min={today} required={outcome === 'callback'} value={followUpOn} onChange={event => setFollowUpOn(event.target.value)} className={moduleField} /><span className="mt-2 flex flex-wrap gap-2">{[1, 2].map(days => <button type="button" key={days} className={button} onClick={() => { setOutcome('callback'); setFollowUpOn(new Date(Date.parse(today) + days * 86400000).toISOString().slice(0, 10)); }}>In {days} {days === 1 ? 'day' : 'days'}</button>)}</span></label>}
      </>}
      <label className="block text-sm font-semibold text-slate-800">{kind === 'renew' ? 'Renewal notes (optional)' : 'Discussion / call notes *'}<textarea rows={4} required={kind === 'activity'} maxLength={4000} value={notes} onChange={event => setNotes(event.target.value)} className={moduleField} placeholder={kind === 'renew' ? 'Renewal agreement or additional details...' : 'What was discussed? What should happen next?'} /></label>
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{error}<button type="button" className="mt-2 block font-bold underline" onClick={onReload}>Close and reload record</button></div>}
    </form>
  </ModuleDialog>;
}

function AmcHistoryDialog({ row, onClose }: { row: AmcRecord; onClose: () => void }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AmcHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true; setLoading(true); setError('');
    erpApi.amcHistory(row._id, page).then(result => { if (active) setData(result); }).catch(error => { if (active) setError(errorMessage(error)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [row._id, page, retry]);
  return <ModuleDialog title="AMC activity history" onClose={onClose}><div className="space-y-4"><RecordSummary row={row} />
    {error ? <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-900">{error}<button className="ml-2 font-bold underline" onClick={() => setRetry(value => value + 1)}>Retry</button></p> : loading ? <LoadingSkeleton layout="list" rows={3} label="Loading AMC history" /> : data && <>
      <div className="rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs text-slate-700"><p className="font-bold text-slate-900">Original recorded contract</p><p className="mt-1">{dateLabel(data.initialContract.startDate)} — {dateLabel(data.initialContract.endDate)}</p></div>
      {!data.events.length && <p className="py-8 text-center text-sm text-slate-700">No calls or renewals have been recorded yet.</p>}
      <ol className="space-y-3">{data.events.map(event => <li key={event.requestId} className="relative rounded-2xl border border-slate-300 bg-white p-4 shadow-sm"><div className="flex items-start gap-3"><span className={`rounded-xl p-2 ${event.type === 'renew' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>{event.type === 'renew' ? <ShieldCheck className="h-4 w-4" /> : <Phone className="h-4 w-4" />}</span><div className="min-w-0 flex-1"><h3 className="text-sm font-bold text-slate-950">{event.type === 'renew' ? `AMC renewed · ${event.years} ${event.years === 1 ? 'year' : 'years'}` : outcomeLabels[event.outcome || ''] || 'Call recorded'}</h3><p className="mt-1 text-xs font-medium text-slate-600">{timeLabel(event.at)} · {event.actorName}</p></div></div>
        {event.type === 'renew' && <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-950"><p>Previous: {dateLabel(event.previousStartDate)} — {dateLabel(event.previousEndDate)}</p><p className="mt-1 font-bold">Renewed: {dateLabel(event.startDate)} — {dateLabel(event.endDate)}</p></div>}
        {event.notes && <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">{event.notes}</p>}
        {event.contactNumber && <p className="mt-2 text-xs font-medium text-slate-700">Contact: {event.contactNumber}</p>}
        {event.followUpOn && <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-900"><CalendarClock className="h-3.5 w-3.5" />Next callback: {dateLabel(event.followUpOn)}</p>}
      </li>)}</ol>
      {data.total > 20 && <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700"><button className={button} disabled={page === 1} onClick={() => setPage(value => value - 1)}>Previous</button><span>Page {page} of {Math.ceil(data.total / 20)}</span><button className={button} disabled={page * 20 >= data.total} onClick={() => setPage(value => value + 1)}>Next</button></div>}
    </>}
  </div></ModuleDialog>;
}
