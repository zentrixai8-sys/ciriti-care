import React, { useEffect, useId, useState } from 'react';
import { Video, Play, Plus, Search, Pencil, Trash2, BookOpen, ExternalLink } from 'lucide-react';
import { youtubeVideoId } from '../../../backend/src/youtube.js';
import { erpApi, type TrainingVideo } from './erpApi';
import { CustomSelect } from './CustomSelect';
import { DirectoryStat } from './DirectoryStat';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ModuleDialog, moduleField } from './ModuleDialog';

const MODULES = ['Dashboard', 'Attendance', 'My Leaves', 'One-Time Tasks', 'Customers', 'Customer Equipment', 'Website Enquiries', 'Quotations', 'Sales Orders', 'Targets', 'Billing', 'Payment Follow-up', 'Visit Plans', 'GPS Tracking', 'Expenses', 'Service Calls', 'Workshop Calls', 'Catalog', 'Parts', 'Store Management', 'Human Resources', 'Career Jobs', 'Settings'];
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-3 text-xs font-semibold disabled:opacity-50';

function VideoThumbnail({ url, compact = false }: { url: string; compact?: boolean }) {
  const id = youtubeVideoId(url);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [id]);
  return <>{id && !failed && <img src={'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />}
    <span className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10" />
    <span className={'relative flex items-center justify-center bg-red-600 text-white shadow-lg transition-transform group-hover:scale-110 ' + (compact ? 'h-8 w-10 rounded-lg' : 'h-14 w-14 rounded-2xl')}><Play className={compact ? 'h-4 w-4 fill-current' : 'h-6 w-6 fill-current'} /></span>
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
  return <section className="min-w-0 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3"><Video className="h-10 w-10 rounded-lg bg-white p-2 text-slate-900 ring-1 ring-slate-300" /><div><h2 className="text-lg font-bold text-slate-950">Training library</h2><p className="mt-1 text-xs font-medium text-slate-600">Watch module guides and learn at your own pace.</p></div></div>
      {canManage && <button type="button" onClick={() => setForm({ title: '', module: '', description: '', url: '' })} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-slate-900 px-4 text-sm font-semibold text-white"><Plus className="h-4 w-4" />Add video</button>}
    </div>
    <div className="grid grid-cols-2 gap-3">
      <DirectoryStat loading={loading} label="Training videos" value={String(rows.length)} icon={Video} description="Videos available for your team" />
      <DirectoryStat loading={loading} label="Modules covered" value={String(new Set(rows.map(row => row.module)).size)} icon={BookOpen} tone="from-emerald-500 to-green-600" description="Modules with published training" />
    </div>
    <div className="flex flex-wrap gap-3"><div className="relative w-full sm:max-w-md"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" /><input aria-label="Search training videos" placeholder="Search videos or modules..." value={q} onChange={e => setQ(e.target.value)} className={moduleField + ' !mt-0 !pl-9'} /></div><CustomSelect className="w-full sm:w-60" ariaLabel="Training module" value={module} onChange={setModule} options={[{ value: '', label: 'All modules' }, ...modules.map(value => ({ value, label: value }))]} /></div>
    {loading ? <LoadingSkeleton layout="products" rows={6} label="Loading training videos" /> : error ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}<button type="button" onClick={() => setRevision(v => v + 1)} className="ml-3 min-h-9 font-semibold underline">Retry</button></p> : <>
      <p className="text-xs font-semibold text-slate-600">{visible.length} videos · {module || 'All modules'}</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map(row => <article key={row._id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-sm">
          <button type="button" onClick={() => setWatch(row)} aria-label={'Play ' + row.module} className="group relative flex aspect-video w-full items-center justify-center overflow-hidden bg-slate-900"><VideoThumbnail url={row.url} /></button>
          <div className="flex flex-1 flex-col p-4"><p className="text-[10px] font-bold uppercase tracking-wide text-amber-800">Module training</p><h3 className="mt-1 break-words text-base font-bold text-slate-950">{row.module}</h3>
            {row.title && row.title !== row.module && <p className="mt-1 break-words text-sm text-slate-600">{row.title}</p>}
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4"><button type="button" onClick={() => setWatch(row)} className={button + ' border-slate-900 bg-slate-900 text-white'}><Play className="h-4 w-4" />Watch video</button>
              {canManage && <div className="flex gap-2"><button type="button" onClick={() => setForm({ ...row })} aria-label={'Edit ' + row.module} className={button}><Pencil className="h-4 w-4" /></button><button type="button" onClick={() => { setDeleteError(''); setDeleting(row); }} aria-label={'Delete ' + row.module} className={button + ' border-red-300 bg-red-50 text-red-700'}><Trash2 className="h-4 w-4" /></button></div>}
            </div>
          </div>
        </article>)}
      </div>
      {!visible.length && <div className="rounded-2xl border border-slate-300 bg-white p-8 text-center"><Video className="mx-auto h-9 w-9 text-slate-500" /><h3 className="mt-3 font-bold">{q || module ? 'No matching videos' : 'No training videos yet'}</h3><p className="mt-2 text-sm text-slate-600">{q || module ? 'Try another search or module.' : canManage ? 'Add a module name and YouTube URL to publish your first training video.' : 'Your administrator can add module training videos here.'}</p></div>}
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
      <label className="block text-xs font-semibold">YouTube URL *<input required type="url" maxLength={2000} value={url} onChange={e => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." className={moduleField} /></label>
      <p className="text-xs text-slate-600">Paste a YouTube video, share or Shorts link. Its thumbnail appears automatically.</p>
      {id && <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3"><div className="relative flex aspect-video w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-900 sm:w-40"><VideoThumbnail key={id} url={url} compact /></div><div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Thumbnail preview</p><p className="mt-1 break-words text-sm font-semibold text-slate-900">{module.trim() || 'Module training'}</p><p className="mt-1 text-xs text-slate-600">YouTube video</p></div></div>}
    </fieldset>{error && <p role="alert" className="text-sm text-red-800">{error}</p>}</form>
  </ModuleDialog>;
}
