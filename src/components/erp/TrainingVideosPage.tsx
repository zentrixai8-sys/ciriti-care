import React, { useEffect, useId, useState } from 'react';
import { Video, Play, Plus, Search, Pencil, Trash2, Layers3, ExternalLink } from 'lucide-react';
import { youtubeVideoId } from '../../../backend/src/youtube.js';
import { erpApi, type TrainingVideo } from './erpApi';
import { CustomSelect } from './CustomSelect';
import { LoadingSkeleton, SkeletonBlock } from './LoadingSkeleton';
import { ModuleDialog, moduleField } from './ModuleDialog';

const MODULES = ['Dashboard', 'Attendance', 'My Leaves', 'One-Time Tasks', 'Customers', 'Customer Equipment', 'Website Enquiries', 'Quotations', 'Sales Orders', 'Targets', 'Billing', 'Payment Follow-up', 'Visit Plans', 'GPS Tracking', 'Expenses', 'Service Calls', 'Workshop Calls', 'Catalog', 'Parts', 'Store Management', 'Human Resources', 'Career Jobs', 'Settings'];
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-3 text-xs font-semibold disabled:opacity-50';

function VideoThumbnail({ url, compact = false }: { url: string; compact?: boolean }) {
  const id = youtubeVideoId(url);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [id]);
  return <>{id && !failed && <img src={'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />}
    <span className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10" />
    <span className={'relative flex items-center justify-center bg-red-600 text-white shadow-lg transition-transform group-hover:scale-110 ' + (compact ? 'h-8 w-10 rounded-lg' : 'h-12 w-16 rounded-2xl')}><Play className={compact ? 'h-4 w-4 fill-current' : 'h-6 w-6 fill-current'} /></span>
  </>;
}

export function TrainingVideosPage({ canManage }: { canManage: boolean }) {
  const [rows, setRows] = useState<TrainingVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [module, setModule] = useState('');
  const [revision, setRevision] = useState(0);
  const [form, setForm] = useState<TrainingVideo | null>(null);
  const [watch, setWatch] = useState<TrainingVideo | null>(null);
  const [deleting, setDeleting] = useState<TrainingVideo | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  useEffect(() => {
    let alive = true; setLoading(true); setError('');
    erpApi.trainingVideos().then(r => { if (alive) setRows(r.rows); })
      .catch(e => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [revision]);
  const modules = [...new Set([...MODULES, ...rows.map(row => row.module)])];
  const visible = rows.filter(row => (!module || row.module === module) && [row.module, row.title, row.description].join(' ').toLowerCase().includes(q.toLowerCase().trim()));
  const watchId = watch ? youtubeVideoId(watch.url) : null;
  const remove = async () => {
    if (!deleting?._id || busy) return;
    setBusy(true); setDeleteError('');
    try { await erpApi.deleteTrainingVideo(deleting._id); setDeleting(null); setRevision(v => v + 1); }
    catch (e) { setDeleteError(e instanceof Error ? e.message : 'Could not delete video.'); }
    finally { setBusy(false); }
  };
  return <section className="training-library relative isolate min-w-0 space-y-5 rounded-3xl bg-gradient-to-br from-[#f7f7ff] via-[#f1efff] to-[#f8f9ff] p-3 sm:space-y-6 sm:p-6">
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 overflow-hidden rounded-t-3xl"><div className="absolute -right-10 -top-48 h-72 w-[80%] -rotate-12 rounded-[50%] border-[30px] border-violet-200/20" /></div>
    <p className="text-xs font-medium text-slate-600 sm:text-sm">Watch, learn and get trained with videos for your work.</p>
    <div className="relative isolate flex min-h-36 items-center overflow-hidden rounded-2xl bg-[#302678] px-4 py-6 shadow-[0_10px_30px_-16px_rgba(67,56,202,0.65)] sm:px-6">
      <img src="/products/hospital_icu_background.jpg" alt="" aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 -z-10 h-full w-3/4 object-cover object-center opacity-70" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#25205e] via-[#443393]/95 to-[#6654d5]/30" />
      <img src="/products/cutouts/contec_cms8000_patient_monitor.webp" alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-8 right-5 -z-10 hidden h-48 w-48 rotate-[-5deg] object-contain drop-shadow-2xl md:block" />
      <div className="relative flex max-w-xl items-start gap-3 text-white sm:items-center sm:gap-5 md:pr-20"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/15 shadow-inner sm:h-16 sm:w-16"><Video className="h-7 w-7 text-violet-100 sm:h-9 sm:w-9" /></span><div><h2 className="text-xl font-bold tracking-tight sm:text-2xl">Training Library</h2><p className="mt-1.5 max-w-sm text-xs leading-5 text-violet-100 sm:text-sm">Watch training guides, learn processes and help your team work smarter.</p></div></div>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-5">
      {([{ label: 'Training Videos', value: rows.length, caption: 'Videos available for your team', icon: Video, green: false }, { label: 'Modules Covered', value: new Set(rows.map(row => row.module)).size, caption: 'Modules with published training', icon: Layers3, green: true }] as const).map(({label,value,caption,icon:Icon,green}) => <div key={label} className={'relative isolate flex min-w-0 items-center gap-4 overflow-hidden rounded-2xl border p-4 shadow-[0_6px_22px_-12px_rgba(66,54,140,0.3)] sm:p-5 ' + (green ? 'border-emerald-100 bg-gradient-to-br from-white to-[#edf9f6]' : 'border-violet-200/80 bg-gradient-to-br from-white to-[#eeebff]')}>
        <Icon aria-hidden="true" className={'pointer-events-none absolute -right-1 bottom-0 -z-10 h-24 w-24 -rotate-6 sm:right-6 ' + (green ? 'text-emerald-200/60' : 'text-violet-200/60')} />
        <span className={'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl sm:h-14 sm:w-14 ' + (green ? 'bg-emerald-100 text-emerald-600' : 'bg-violet-100 text-violet-600')}><Icon className="h-7 w-7" /></span><div className="min-w-0"><p className="text-xs font-bold text-slate-900">{label}</p><p className="mt-1 text-3xl font-bold leading-none tracking-tight text-slate-950">{loading ? <SkeletonBlock className="h-8 w-12" /> : value}</p><p className="mt-2 text-[11px] font-medium text-slate-600 sm:text-xs">{caption}</p></div>
      </div>)}
    </div>
    <div className="flex flex-wrap items-center gap-3 sm:gap-4">
      <div className="relative w-full min-w-0 sm:max-w-lg sm:flex-1"><Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /><input aria-label="Search training videos" placeholder="Search videos or modules..." value={q} onChange={e => setQ(e.target.value)} className="min-h-12 w-full rounded-2xl border border-violet-200 bg-white/90 py-3 pl-11 pr-4 text-base text-slate-900 shadow-[0_3px_12px_-6px_rgba(76,60,145,0.3)] outline-none placeholder:text-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-100 sm:text-sm" /></div>
      <CustomSelect className="min-w-0 flex-1 sm:w-60 sm:flex-none" triggerClassName="min-h-12 rounded-2xl border border-violet-200 bg-white/90 px-4 py-3 text-sm font-medium text-slate-800 shadow-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100" ariaLabel="Training module" value={module} onChange={setModule} options={[{ value: '', label: 'All modules' }, ...modules.map(value => ({ value, label: value }))]} />
      {canManage && <button type="button" onClick={() => setForm({ title: '', module: '', description: '', url: '' })} className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-700 px-4 text-sm font-semibold text-white shadow-[0_5px_16px_-5px_rgba(91,33,182,0.6)] transition hover:from-violet-700 hover:to-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 sm:ml-auto sm:px-6"><Plus className="h-4 w-4" />Add Video</button>}
    </div>
    {loading ? <LoadingSkeleton layout="products" rows={6} label="Loading training videos" /> : error ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}<button type="button" onClick={() => setRevision(v => v + 1)} className="ml-3 min-h-9 font-semibold underline">Retry</button></p> : <>
      <p className="text-xs font-semibold text-slate-600">{visible.length} videos · {module || 'All modules'}</p>
      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
        {visible.map(row => <article key={row._id} className="flex min-w-0 max-w-[920px] flex-col gap-0 overflow-hidden rounded-3xl border border-violet-100 bg-white/90 p-1.5 shadow-[0_6px_24px_-12px_rgba(67,56,135,0.3)] transition-shadow hover:shadow-[0_12px_30px_-12px_rgba(67,56,135,0.4)] sm:flex-row">
          <button type="button" onClick={() => setWatch(row)} aria-label={'Play ' + row.module} className="group relative flex aspect-video w-full shrink-0 items-center justify-center overflow-hidden rounded-[18px] bg-slate-900 sm:w-[43%]"><VideoThumbnail url={row.url} /></button>
          <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5"><span className="w-fit rounded-full bg-violet-100 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-violet-700">Module training</span><h3 className="mt-2 break-words text-lg font-bold tracking-tight text-slate-950 sm:text-xl">{row.module}</h3>
            <p className="mt-1.5 line-clamp-3 break-words text-xs leading-5 text-slate-600">{row.description || (row.title && row.title !== row.module ? row.title : 'Watch the ' + row.module + ' training video for your team.')}</p>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5"><button type="button" onClick={() => setWatch(row)} className={button + ' border-[#171a42] bg-[#171a42] text-white shadow-sm transition hover:bg-indigo-900'}><Play className="h-4 w-4" />Watch Video</button>
              {canManage && <div className="flex gap-2"><button type="button" onClick={() => setForm({ ...row })} aria-label={'Edit ' + row.module} className={button + ' border-violet-100 bg-white text-slate-700 hover:bg-violet-50'}><Pencil className="h-4 w-4" /></button><button type="button" onClick={() => { setDeleteError(''); setDeleting(row); }} aria-label={'Delete ' + row.module} className={button + ' border-rose-100 bg-rose-50 text-rose-600 hover:bg-rose-100'}><Trash2 className="h-4 w-4" /></button></div>}
            </div>
          </div>
        </article>)}
      </div>
      {!visible.length && <div className="rounded-3xl border border-violet-200/70 bg-white/80 p-8 text-center"><Video className="mx-auto h-9 w-9 text-slate-500" /><h3 className="mt-3 font-bold">{q || module ? 'No matching videos' : 'No training videos yet'}</h3><p className="mt-2 text-sm text-slate-600">{q || module ? 'Try another search or module.' : canManage ? 'Add a module name and YouTube URL to publish your first training video.' : 'Your administrator can add module training videos here.'}</p></div>}
    </>}
    {form && <TrainingForm initial={form} modules={modules} onClose={() => setForm(null)} onSaved={() => { setForm(null); setRevision(v => v + 1); }} />}
    {watch && <ModuleDialog title={watch.module} onClose={() => setWatch(null)}>
      {watchId ? <><iframe title={watch.module + ' training video'} src={'https://www.youtube-nocookie.com/embed/' + watchId + '?rel=0&playsinline=1'} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen className="aspect-video min-h-[200px] w-full rounded-xl border-0 bg-black" /><a href={'https://www.youtube.com/watch?v=' + watchId} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-800 underline"><ExternalLink className="h-4 w-4" />Open on YouTube</a><p className="text-xs text-slate-600">If playback is restricted, open the video on YouTube.</p></> : <p role="alert" className="text-sm text-red-800">This video needs a valid YouTube URL. Ask your administrator to update its link.</p>}
    </ModuleDialog>}
    {deleting && <ModuleDialog title="Delete training video?" busy={busy} onClose={() => setDeleting(null)}><p className="text-sm">Remove the {deleting.module} video from the library?</p>{deleteError && <p role="alert" className="mt-3 text-sm text-red-800">{deleteError}</p>}<div className="mt-5 flex justify-end gap-2"><button type="button" disabled={busy} onClick={() => setDeleting(null)} className={button}>Cancel</button><button type="button" disabled={busy} onClick={remove} className={button + ' border-red-700 bg-red-700 text-white'}>{busy ? 'Deleting...' : 'Delete'}</button></div></ModuleDialog>}
  </section>;
}

function TrainingForm({ initial, modules, onClose, onSaved }: { initial: TrainingVideo; modules: string[]; onClose: () => void; onSaved: () => void }) {
  const [module, setModule] = useState(initial.module);
  const [url, setUrl] = useState(initial.url);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const suggestions = useId();
  const formId = useId();
  const id = youtubeVideoId(url);
  const save = async (event: React.FormEvent) => {
    event.preventDefault(); if (busy) return;
    if (!module.trim() || !id) { setError('Enter a module name and a valid YouTube video URL.'); return; }
    setBusy(true); setError('');
    try { await erpApi.saveTrainingVideo({ ...initial, title: module.trim(), module: module.trim(), url: 'https://www.youtube.com/watch?v=' + id }); onSaved(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not save video.'); }
    finally { setBusy(false); }
  };
  return <ModuleDialog title={initial._id ? 'Edit training video' : 'Add training video'} busy={busy} onClose={onClose} compact footer={<div className="flex justify-end gap-2"><button type="button" disabled={busy} onClick={onClose} className={button}>Cancel</button><button type="submit" form={formId} disabled={busy} className={button + ' border-slate-900 bg-slate-900 text-white'}>{busy ? 'Saving...' : 'Save video'}</button></div>}>
    <form id={formId} onSubmit={save} className="space-y-4"><fieldset disabled={busy} className="space-y-4">
      <label className="block text-xs font-semibold">Module name *<input required maxLength={100} list={suggestions} value={module} onChange={e => setModule(e.target.value)} placeholder="e.g. Attendance" className={moduleField} /><datalist id={suggestions}>{modules.map(name => <option key={name} value={name} />)}</datalist></label>
      <label className="block text-xs font-semibold">Video URL *<input required type="url" maxLength={2000} value={url} onChange={e => setUrl(e.target.value)} placeholder="Paste video URL" className={moduleField} /></label>
      <p className="text-xs text-slate-600">Paste the video link. Its thumbnail appears automatically.</p>
      {id && <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3"><div className="relative flex aspect-video w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-900 sm:w-40"><VideoThumbnail key={id} url={url} compact /></div><div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Thumbnail preview</p><p className="mt-1 break-words text-sm font-semibold text-slate-900">{module.trim() || 'Module training'}</p><p className="mt-1 text-xs text-slate-600">Training video</p></div></div>}
    </fieldset>{error && <p role="alert" className="text-sm text-red-800">{error}</p>}</form>
  </ModuleDialog>;
}
