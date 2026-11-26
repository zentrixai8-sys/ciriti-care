import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ClipboardList, Upload, Plus, Search, Loader2, CheckCircle2, Clock, AlertTriangle, CalendarRange, Pencil, Trash2, Camera, FileText, X, Image as ImageIcon } from 'lucide-react';
import { erpApi, fmtDate, type ErpUser, type PmsTask, type PmsListResponse } from './erpApi';
import type { CallAssignee } from './callTypes';
import { DirectoryStat } from './DirectoryStat';
import { CustomSelect } from './CustomSelect';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ModuleDialog, moduleField } from './ModuleDialog';
import { CallLookup } from './CallLookup';
import { readSheet } from './xlsxExport';
import { cloudinaryConfigured, uploadToCloudinary } from '../../utils/cloudinary';

const currentMonth = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit' }).format(new Date());
const monthLabel = (m: string) => { const [y, mm] = m.split('-').map(Number); return m ? new Date(y, mm - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : ''; };
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 disabled:opacity-50';
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50';
const errMsg = (e: unknown) => e instanceof Error ? e.message : 'Something went wrong.';
const statusMeta: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Pending', cls: 'bg-slate-100 text-slate-700' },
  in_progress: { label: 'In progress', cls: 'bg-sky-100 text-sky-800' },
  done: { label: 'Done', cls: 'bg-emerald-100 text-emerald-800' },
  overdue: { label: 'Overdue', cls: 'bg-rose-100 text-rose-800' },
};

// Header names accepted from the monthly company Excel (case-insensitive, first match wins).
const COLUMN_ALIASES: Record<string, string[]> = {
  customerName: ['customer', 'customer name', 'hospital', 'hospital name', 'client', 'party'],
  equipmentName: ['equipment', 'equipment name', 'product', 'asset', 'model', 'machine'],
  serialNumber: ['serial', 'serial no', 'serial number', 's/n', 'sn', 'serialno'],
  location: ['location', 'address', 'site'],
  city: ['city', 'town'],
  contactPerson: ['contact', 'contact person', 'doctor', 'person'],
  phone: ['phone', 'mobile', 'contact number', 'number'],
  startDate: ['start', 'start date', 'from', 'from date', 'pms start'],
  endDate: ['end', 'end date', 'to', 'to date', 'due', 'due date', 'pms end'],
};
const normalizeDate = (value: string) => {
  const v = String(value || '').trim();
  if (!v) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const m = v.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/); // dd/mm/yyyy
  if (m) { const [, d, mo, y] = m; const year = y.length === 2 ? '20' + y : y; return `${year}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`; }
  const parsed = new Date(v); return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
};
function mapRow(row: Record<string, string>): Record<string, string> {
  const lower: Record<string, string> = {};
  for (const [k, v] of Object.entries(row)) lower[k.toLowerCase().trim()] = v;
  const out: Record<string, string> = {};
  for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
    const hit = aliases.find(a => lower[a] !== undefined && lower[a] !== '');
    out[field] = hit ? lower[hit] : '';
  }
  out.startDate = normalizeDate(out.startDate);
  out.endDate = normalizeDate(out.endDate);
  if (out.startDate) out.month = out.startDate.slice(0, 7);
  return out;
}

export function PmsPage({ user }: { user: ErpUser }) {
  const admin = ['admin', 'superadmin'].includes(user.role);
  const [month, setMonth] = useState(currentMonth);
  const [status, setStatus] = useState('');
  const [engineerId, setEngineerId] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PmsListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [revision, setRevision] = useState(0);
  const [engineers, setEngineers] = useState<CallAssignee[]>([]);
  const [modal, setModal] = useState<{ kind: 'edit' | 'complete' | 'import'; task?: PmsTask } | null>(null);
  const request = useRef(0);

  useEffect(() => {
    const id = ++request.current;
    setLoading(true); setError('');
    const timer = window.setTimeout(() => {
      erpApi.pmsTasks({ month, status, engineerId, q, page: String(page) })
        .then(result => { if (id === request.current) { setData(result); if (page > 1 && !result.rows.length) setPage(1); } })
        .catch(e => { if (id === request.current) setError(errMsg(e)); })
        .finally(() => { if (id === request.current) setLoading(false); });
    }, q.trim() ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [month, status, engineerId, q, page, revision]);

  useEffect(() => { if (admin) erpApi.pmsEngineers('').then(r => setEngineers(r.rows || [])).catch(() => {}); }, [admin]);

  const reload = (msg = '') => { setModal(null); setSuccess(msg); setRevision(v => v + 1); };
  const remove = async (task: PmsTask) => {
    if (!task._id || !window.confirm(`Delete PMS task for ${task.customerName}?`)) return;
    try { await erpApi.deletePmsTask(task._id); reload('PMS task deleted.'); }
    catch (e) { setError(errMsg(e)); }
  };
  const summary = data?.summary;
  const stat = (key: string) => loading || error ? '—' : String(summary?.[key as keyof typeof summary] ?? 0);

  return <section className="min-w-0 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3"><span className="rounded-xl border border-slate-200 bg-white p-2.5"><ClipboardList className="h-6 w-6 text-slate-800" /></span><div><h2 className="text-lg font-bold text-slate-950">Preventive Maintenance (PMS)</h2><p className="mt-0.5 text-xs font-medium text-slate-700">{admin ? 'Import the monthly list, assign engineers and track completion with proof.' : 'Your PMS visits for the month. Add photos and mark each one done.'}</p></div></div>
      {admin && <div className="flex flex-wrap gap-2"><button type="button" className={button} onClick={() => setModal({ kind: 'import' })}><Upload className="h-4 w-4" />Import Excel</button><button type="button" className={primary} onClick={() => setModal({ kind: 'edit', task: { customerName: '', equipmentName: '', month } })}><Plus className="h-4 w-4" />Add task</button></div>}
    </div>

    <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-5">
      <button className="min-w-0 text-left" onClick={() => { setStatus(''); setPage(1); }}><DirectoryStat loading={loading} label="Total tasks" value={stat('total')} icon={ClipboardList} description={monthLabel(month) || 'All months'} /></button>
      <button className="min-w-0 text-left" onClick={() => { setStatus('pending'); setPage(1); }}><DirectoryStat loading={loading} label="Pending" value={stat('pending')} icon={Clock} tone="from-slate-600 to-slate-800" description="Not started" /></button>
      <button className="min-w-0 text-left" onClick={() => { setStatus('in_progress'); setPage(1); }}><DirectoryStat loading={loading} label="In progress" value={stat('in_progress')} icon={CalendarRange} tone="from-sky-500 to-blue-700" description="Visit underway" /></button>
      <button className="min-w-0 text-left" onClick={() => { setStatus('overdue'); setPage(1); }}><DirectoryStat loading={loading} label="Overdue" value={stat('overdue')} icon={AlertTriangle} tone="from-rose-500 to-rose-700" description="Past end date" /></button>
      <button className="min-w-0 text-left" onClick={() => { setStatus('done'); setPage(1); }}><DirectoryStat loading={loading} label="Done" value={stat('done')} icon={CheckCircle2} tone="from-emerald-500 to-green-700" description="Completed with proof" /></button>
    </div>

    <div className="flex flex-wrap items-center gap-3">
      <div className="relative min-w-0 basis-full sm:max-w-sm sm:flex-1"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" /><input aria-label="Search PMS tasks" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} placeholder="Search customer, equipment, S/N, location..." maxLength={100} className="min-h-11 w-full rounded-xl border border-slate-400 bg-white py-2 pl-10 pr-3 text-base text-slate-950 outline-none focus:border-amber-600 sm:text-sm" /></div>
      <input type="month" aria-label="PMS month" value={month} min="1900-01" max="9998-12" onChange={e => { setMonth(e.target.value); setPage(1); }} className="min-h-11 rounded-xl border border-slate-400 bg-white px-3 text-sm font-medium text-slate-900 outline-none focus:border-amber-600" />
      <CustomSelect ariaLabel="PMS status" className="w-full sm:w-44" value={status} onChange={v => { setStatus(v); setPage(1); }} options={[{ value: '', label: 'All statuses' }, { value: 'pending', label: 'Pending' }, { value: 'in_progress', label: 'In progress' }, { value: 'overdue', label: 'Overdue' }, { value: 'done', label: 'Done' }]} />
      {admin && <CustomSelect ariaLabel="PMS engineer" className="w-full sm:w-52" value={engineerId} onChange={v => { setEngineerId(v); setPage(1); }} options={[{ value: '', label: 'All engineers' }, ...engineers.map(e => ({ value: e._id, label: e.name + (e.empCode ? ` · ${e.empCode}` : '') }))]} />}
    </div>

    {success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-900">{success}</p>}
    {error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}<button className="ml-3 font-bold underline" onClick={() => setRevision(v => v + 1)}>Retry</button></p>
      : loading ? <LoadingSkeleton layout="list" rows={5} label="Loading PMS tasks" />
      : !data?.rows.length ? <div className="rounded-2xl border border-slate-300 bg-white p-10 text-center"><ClipboardList className="mx-auto h-9 w-9 text-slate-500" /><h3 className="mt-3 text-base font-bold text-slate-950">No PMS tasks</h3><p className="mt-2 text-sm text-slate-700">{admin ? 'Import the monthly PMS Excel or add a task to begin.' : 'No PMS visits assigned to you for this filter.'}</p></div>
      : <>
        <div className="overflow-x-auto rounded-2xl border border-slate-300 bg-white shadow-sm"><table className="w-full min-w-[1000px] text-left text-sm"><thead className="border-b border-slate-300 bg-slate-100 text-xs font-bold text-slate-900"><tr>{['Customer', 'Equipment / S/N', 'Location', 'PMS window', 'Engineer', 'Status', 'Proof', 'Action'].map(h => <th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{data.rows.map(task => {
          const meta = statusMeta[task.status || 'pending'] || statusMeta.pending;
          const canComplete = admin || (task.assignedToId && task.status !== 'done');
          return <tr key={task._id} className="border-b border-slate-200 last:border-0 even:bg-slate-50/70">
            <td className="max-w-[200px] p-3"><p className="break-words font-semibold text-slate-950">{task.customerName}</p>{task.contactPerson && <p className="mt-1 text-xs text-slate-600">{task.contactPerson} {task.phone}</p>}</td>
            <td className="max-w-[200px] p-3"><p className="break-words text-slate-900">{task.equipmentName}</p>{task.serialNumber && <p className="mt-1 break-all text-xs text-slate-600">S/N: {task.serialNumber}</p>}</td>
            <td className="max-w-[160px] p-3 text-xs text-slate-700"><p className="break-words">{task.location || '—'}</p>{task.city && <p className="mt-0.5 text-slate-500">{task.city}</p>}</td>
            <td className="whitespace-nowrap p-3 text-xs text-slate-700">{task.startDate ? fmtDate(task.startDate) : '—'}<span className="mx-1">→</span>{task.endDate ? fmtDate(task.endDate) : '—'}</td>
            <td className="max-w-[150px] p-3 text-xs"><p className={task.assignedTo ? 'font-semibold text-slate-800' : 'font-semibold text-amber-800'}>{task.assignedTo || 'Unassigned'}</p></td>
            <td className="p-3"><span className={'inline-flex rounded-full px-2 py-1 text-[10px] font-bold ' + meta.cls}>{meta.label}</span></td>
            <td className="p-3"><div className="flex items-center gap-2 text-xs text-slate-600">{(task.postPhotos?.length || 0) > 0 ? <span className="inline-flex items-center gap-1 font-semibold text-emerald-800"><Camera className="h-3.5 w-3.5" />{task.postPhotos!.length}</span> : <span className="text-slate-400">—</span>}{task.companyReportUrl && <a href={task.companyReportUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-blue-800 underline"><FileText className="h-3.5 w-3.5" />Report</a>}</div></td>
            <td className="p-3"><div className="flex flex-wrap gap-1.5">
              {canComplete && <button type="button" onClick={() => setModal({ kind: 'complete', task })} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"><Camera className="h-3.5 w-3.5" />{task.status === 'done' ? 'Proof' : 'Complete'}</button>}
              {admin && <><button type="button" onClick={() => setModal({ kind: 'edit', task })} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-300 px-2.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"><Pencil className="h-3.5 w-3.5" />Edit</button><button type="button" onClick={() => remove(task)} aria-label="Delete task" className="inline-flex min-h-9 items-center rounded-lg border border-rose-200 px-2 text-rose-700 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button></>}
            </div></td>
          </tr>;
        })}</tbody></table></div>
        <div className="flex items-center justify-between gap-3 text-xs font-semibold text-slate-700"><p>{data.total.toLocaleString('en-IN')} tasks · Page {page} of {Math.max(1, Math.ceil(data.total / data.limit))}</p><div className="flex gap-2"><button className={button} disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button><button className={button} disabled={page * data.limit >= data.total} onClick={() => setPage(p => p + 1)}>Next</button></div></div>
      </>}

    {modal?.kind === 'edit' && <PmsForm task={modal.task!} onClose={() => setModal(null)} onSaved={() => reload(modal.task?._id ? 'PMS task updated.' : 'PMS task added.')} />}
    {modal?.kind === 'complete' && <PmsCompleteDialog task={modal.task!} readOnly={modal.task?.status === 'done' && !admin} onClose={() => setModal(null)} onSaved={() => reload('PMS proof saved.')} />}
    {modal?.kind === 'import' && <PmsImportDialog onClose={() => setModal(null)} onDone={msg => reload(msg)} />}
  </section>;
}

function PmsForm({ task, onClose, onSaved }: { task: PmsTask; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<PmsTask>({ ...task });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key: keyof PmsTask, value: string) => setForm(o => ({ ...o, [key]: value }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return;
    setBusy(true); setError('');
    try { await erpApi.savePmsTask(form); onSaved(); }
    catch (err) { setError(errMsg(err)); }
    finally { setBusy(false); }
  };
  return <ModuleDialog compact title={task._id ? 'Edit PMS task' : 'Add PMS task'} busy={busy} onClose={onClose} footer={<div className="flex justify-end gap-2"><button type="button" className={button} onClick={onClose} disabled={busy}>Cancel</button><button type="submit" form="pms-form" className={primary} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Save</button></div>}>
    <form id="pms-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <label className="text-xs font-semibold text-slate-800 sm:col-span-2">Customer / hospital *<input required maxLength={250} value={form.customerName} onChange={e => set('customerName', e.target.value)} className={moduleField} /></label>
      <label className="text-xs font-semibold text-slate-800">Equipment *<input required maxLength={250} value={form.equipmentName} onChange={e => set('equipmentName', e.target.value)} className={moduleField} /></label>
      <label className="text-xs font-semibold text-slate-800">Serial number<input maxLength={160} value={form.serialNumber || ''} onChange={e => set('serialNumber', e.target.value)} className={moduleField} /></label>
      <label className="text-xs font-semibold text-slate-800">Location<input maxLength={250} value={form.location || ''} onChange={e => set('location', e.target.value)} className={moduleField} /></label>
      <label className="text-xs font-semibold text-slate-800">City<input maxLength={120} value={form.city || ''} onChange={e => set('city', e.target.value)} className={moduleField} /></label>
      <label className="text-xs font-semibold text-slate-800">Contact person<input maxLength={160} value={form.contactPerson || ''} onChange={e => set('contactPerson', e.target.value)} className={moduleField} /></label>
      <label className="text-xs font-semibold text-slate-800">Phone<input type="tel" maxLength={30} value={form.phone || ''} onChange={e => set('phone', e.target.value)} className={moduleField} /></label>
      <label className="text-xs font-semibold text-slate-800">PMS start date<input type="date" value={form.startDate || ''} onChange={e => set('startDate', e.target.value)} className={moduleField} /></label>
      <label className="text-xs font-semibold text-slate-800">PMS end date<input type="date" value={form.endDate || ''} onChange={e => set('endDate', e.target.value)} className={moduleField} /></label>
      <div className="sm:col-span-2"><CallLookup<CallAssignee> label="Assign engineer" value={form.assignedTo || ''} onChange={v => setForm(o => ({ ...o, assignedTo: v, assignedToId: null }))} onSelect={p => setForm(o => ({ ...o, assignedTo: p.name, assignedToId: p._id }))} load={q => erpApi.pmsEngineers(q)} disabled={busy} placeholder="Search engineer / employee" emptyText="No matching engineers." optionLabel={p => p.name} renderOption={p => <><span className="block text-sm font-semibold text-slate-900">{p.name}</span><span className="mt-0.5 block text-xs text-slate-600">{[p.empCode, p.department].filter(Boolean).join(' · ')}</span></>} />{form.assignedTo && <button type="button" className="mt-1 text-[11px] font-semibold text-slate-600 underline" onClick={() => setForm(o => ({ ...o, assignedTo: '', assignedToId: null }))}>Clear</button>}</div>
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900 sm:col-span-2">{error}</p>}
    </form>
  </ModuleDialog>;
}

function PhotoUploader({ label, value, onChange, accept = 'image/*' }: { label: string; value: string[]; onChange: (urls: string[]) => void; accept?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    if (!cloudinaryConfigured()) { setError('Uploads unavailable. Ask your admin to configure Cloudinary.'); return; }
    setBusy(true); setError('');
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files).slice(0, 8)) {
        if (file.size > 10 * 1024 * 1024) { setError('Each photo must be under 10 MB.'); continue; }
        const result = await uploadToCloudinary(file, { folder: 'criticare/pms' });
        const url = result.url.includes('/image/upload/') ? result.url.replace('/image/upload/', '/image/upload/f_auto,q_auto,c_limit,w_1280/') : result.url;
        uploaded.push(url);
      }
      onChange([...value, ...uploaded].slice(0, 12));
    } catch (e) { setError(errMsg(e)); }
    finally { setBusy(false); }
  };
  return <div>
    <div className="mb-1.5 flex items-center justify-between"><p className="text-xs font-semibold text-slate-800">{label}</p><label className={button + ' cursor-pointer !min-h-9 !px-3 !text-xs'}>{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}Add<input type="file" accept={accept} multiple className="sr-only" disabled={busy} onChange={e => { onFiles(e.target.files); e.target.value = ''; }} /></label></div>
    {value.length > 0 ? <div className="flex flex-wrap gap-2">{value.map((url, i) => <div key={url} className="relative"><a href={url} target="_blank" rel="noreferrer"><img src={url} alt={`${label} ${i + 1}`} className="h-16 w-16 rounded-lg border border-slate-300 object-cover" /></a><button type="button" aria-label="Remove photo" onClick={() => onChange(value.filter(u => u !== url))} className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-white"><X className="h-3 w-3" /></button></div>)}</div> : <p className="flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs text-slate-500"><ImageIcon className="h-3.5 w-3.5" />No photos yet</p>}
    {error && <p role="alert" className="mt-1 text-xs text-rose-700">{error}</p>}
  </div>;
}

function PmsCompleteDialog({ task, readOnly, onClose, onSaved }: { task: PmsTask; readOnly: boolean; onClose: () => void; onSaved: () => void }) {
  const [pre, setPre] = useState<string[]>(task.prePhotos || []);
  const [post, setPost] = useState<string[]>(task.postPhotos || []);
  const [report, setReport] = useState(task.companyReportUrl || '');
  const [notes, setNotes] = useState(task.notes || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (markDone: boolean) => {
    if (busy) return;
    if (markDone && !post.length) { setError('Add at least one post-service photo to mark PMS done.'); return; }
    setBusy(true); setError('');
    try { await erpApi.completePmsTask(task._id!, { status: markDone ? 'done' : 'in_progress', notes, prePhotos: pre, postPhotos: post, companyReportUrl: report }); onSaved(); }
    catch (e) { setError(errMsg(e)); }
    finally { setBusy(false); }
  };
  return <ModuleDialog compact title={readOnly ? 'PMS proof' : 'Complete PMS'} busy={busy} onClose={onClose} footer={readOnly ? <div className="flex justify-end"><button className={button} onClick={onClose}>Close</button></div> : <div className="flex flex-wrap justify-end gap-2"><button type="button" className={button} onClick={onClose} disabled={busy}>Cancel</button><button type="button" className={button + ' !border-sky-300 !bg-sky-50 !text-sky-800'} onClick={() => save(false)} disabled={busy}>Save progress</button><button type="button" className={primary + ' !bg-emerald-600'} onClick={() => save(true)} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Mark done</button></div>}>
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-300 bg-slate-50 p-3"><p className="text-sm font-bold text-slate-950">{task.customerName}</p><p className="mt-0.5 text-xs text-slate-700">{task.equipmentName}{task.serialNumber ? ` · S/N: ${task.serialNumber}` : ''}</p><p className="mt-0.5 text-xs text-slate-600">{task.location}{task.city ? `, ${task.city}` : ''}</p></div>
      {readOnly ? <>
        <PhotoView label="Pre-service photos" urls={pre} />
        <PhotoView label="Post-service photos" urls={post} />
        {report && <a href={report} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-800 underline"><FileText className="h-4 w-4" />Company report</a>}
        {notes && <div><p className="text-xs font-semibold text-slate-800">Notes</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{notes}</p></div>}
      </> : <>
        <PhotoUploader label="Pre-service photos (optional)" value={pre} onChange={setPre} />
        <PhotoUploader label="Post-service photos *" value={post} onChange={setPost} />
        <PhotoUploader label="Company report (PDF / image, optional)" value={report ? [report] : []} onChange={urls => setReport(urls[urls.length - 1] || '')} accept="image/*,application/pdf" />
        <label className="block text-xs font-semibold text-slate-800">Notes<textarea rows={3} maxLength={4000} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Service summary, readings, parts replaced..." className={moduleField} /></label>
      </>}
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}
    </div>
  </ModuleDialog>;
}

function PhotoView({ label, urls }: { label: string; urls: string[] }) {
  if (!urls.length) return null;
  return <div><p className="mb-1.5 text-xs font-semibold text-slate-800">{label}</p><div className="flex flex-wrap gap-2">{urls.map((u, i) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt={`${label} ${i + 1}`} className="h-16 w-16 rounded-lg border border-slate-300 object-cover" /></a>)}</div></div>;
}

function PmsImportDialog({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => void }) {
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [fileName, setFileName] = useState('');
  const [parsing, setParsing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pick = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setParsing(true); setError(''); setFileName(file.name);
    try {
      const raw = await readSheet(file);
      const mapped = raw.map(mapRow).filter(r => r.customerName && r.equipmentName);
      if (!mapped.length) { setError('No rows with a customer and equipment were found. Check the column headers.'); setRows([]); }
      else setRows(mapped);
    } catch (e) { setError(errMsg(e)); setRows([]); }
    finally { setParsing(false); }
  }, []);
  const doImport = async () => {
    if (busy || !rows.length) return;
    setBusy(true); setError('');
    try { const r = await erpApi.importPmsTasks(rows); onDone(`Imported ${r.imported} task${r.imported === 1 ? '' : 's'}${r.skipped ? `, skipped ${r.skipped}` : ''}.`); }
    catch (e) { setError(errMsg(e)); }
    finally { setBusy(false); }
  };
  return <ModuleDialog compact title="Import monthly PMS Excel" busy={busy} onClose={onClose} footer={<div className="flex justify-end gap-2"><button type="button" className={button} onClick={onClose} disabled={busy}>Cancel</button><button type="button" className={primary} onClick={doImport} disabled={busy || !rows.length}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Import {rows.length || ''}</button></div>}>
    <div className="space-y-3">
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-slate-800">Upload the company's monthly PMS sheet (.xlsx or .csv). The first row should be headers like <strong>Customer, Equipment, Serial, Location, Start date, End date</strong>. Re-importing the same sheet will not create duplicates.</p>
      <label className={button + ' w-full cursor-pointer'}>{parsing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{fileName || 'Choose Excel / CSV file'}<input type="file" accept=".xlsx,.xls,.csv" className="sr-only" onChange={e => { pick(e.target.files?.[0]); e.target.value = ''; }} /></label>
      {rows.length > 0 && <div className="rounded-xl border border-slate-300"><p className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800">{rows.length} tasks ready · preview</p><div className="max-h-56 overflow-auto"><table className="w-full text-left text-[11px]"><thead className="bg-slate-50 text-slate-600"><tr>{['Customer', 'Equipment', 'S/N', 'Window'].map(h => <th key={h} className="px-2 py-1.5 font-semibold">{h}</th>)}</tr></thead><tbody>{rows.slice(0, 50).map((r, i) => <tr key={i} className="border-t border-slate-100"><td className="px-2 py-1.5">{r.customerName}</td><td className="px-2 py-1.5">{r.equipmentName}</td><td className="px-2 py-1.5">{r.serialNumber || '—'}</td><td className="whitespace-nowrap px-2 py-1.5">{r.startDate || '?'} → {r.endDate || '?'}</td></tr>)}</tbody></table></div>{rows.length > 50 && <p className="px-3 py-1.5 text-[11px] text-slate-500">+{rows.length - 50} more</p>}</div>}
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}
    </div>
  </ModuleDialog>;
}
