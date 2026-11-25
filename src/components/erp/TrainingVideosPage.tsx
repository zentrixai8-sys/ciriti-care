import React, { useEffect, useId, useState } from 'react';
import {
  Video,
  Play,
  Plus,
  Search,
  Pencil,
  Trash2,
  Layers3,
  ExternalLink,
  ArrowRight,
  Sparkles,
  X,
  FileText,
  Upload,
  Loader2,
} from 'lucide-react';
import { youtubeVideoId } from '../../../backend/src/youtube.js';
import { cloudinaryConfigured, uploadToCloudinary } from '../../utils/cloudinary';
import { erpApi, type TrainingVideo } from './erpApi';
import { CustomSelect } from './CustomSelect';
import { SkeletonBlock } from './LoadingSkeleton';
import { ModuleDialog, moduleField } from './ModuleDialog';

const MODULES = [
  'Dashboard', 'Attendance', 'My Leaves', 'One-Time Tasks', 'Customers',
  'Customer Equipment', 'Website Enquiries', 'Quotations', 'Sales Orders',
  'Targets', 'Billing', 'Payment Follow-up', 'Visit Plans', 'GPS Tracking',
  'Expenses', 'Service Calls', 'Workshop Calls', 'Catalog', 'Parts',
  'Store Management', 'Human Resources', 'Career Jobs', 'Settings'
];

const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-3 text-xs font-semibold disabled:opacity-50';

function VideoThumbnail({ url, compact = false }: { url: string; compact?: boolean }) {
  const id = youtubeVideoId(url);
  const [imgTier, setImgTier] = useState<0 | 1 | 2>(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setImgTier(0);
    setFailed(false);
  }, [id]);

  const imgSrc = id && !failed ? (
    imgTier === 0
      ? `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`
      : imgTier === 1
      ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
      : `https://i.ytimg.com/vi/${id}/mqdefault.jpg`
  ) : null;

  const handleImgError = () => {
    if (imgTier === 0) setImgTier(1);
    else if (imgTier === 1) setImgTier(2);
    else setFailed(true);
  };

  return (
    <>
      {imgSrc && (
        <>
          {/* Ambient blurred backdrop to eliminate harsh black letterbox borders */}
          <img
            src={imgSrc}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-50 blur-xl brightness-75 transition-opacity duration-300 group-hover:opacity-75"
          />
          <img
            src={imgSrc}
            alt=""
            loading="lazy"
            decoding="async"
            onError={handleImgError}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 motion-reduce:transition-none group-hover:scale-105"
          />
        </>
      )}

      {/* Cinematic gradient overlays */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-black/30"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-violet-950/15 mix-blend-multiply transition-colors duration-300 group-hover:bg-violet-950/30"
      />

      {/* Center glowing play button */}
      <span
        aria-hidden="true"
        className={
          'relative flex items-center justify-center rounded-full border border-white/40 bg-white/20 shadow-[0_8px_30px_rgba(0,0,0,0.35)] backdrop-blur-md transition-all duration-300 motion-reduce:transition-none group-hover:scale-110 group-hover:bg-white/30 group-hover:shadow-[0_0_30px_rgba(139,92,246,0.65)] ' +
          (compact ? 'h-10 w-10' : 'h-14 w-14 sm:h-16 sm:w-16')
        }
      >
        <span
          className={
            'flex items-center justify-center rounded-full bg-gradient-to-tr from-violet-600 via-indigo-600 to-purple-600 text-white shadow-inner transition-transform group-hover:from-violet-500 group-hover:to-indigo-500 ' +
            (compact ? 'h-8 w-8' : 'h-10 w-10 sm:h-11 sm:w-11')
          }
        >
          <Play className={(compact ? 'ml-0.5 h-3.5 w-3.5' : 'ml-1 h-4 w-4 sm:h-5 sm:w-5') + ' fill-current drop-shadow'} />
        </span>
      </span>

      {!compact && (
        <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-slate-950/70 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white backdrop-blur-md shadow-sm">
          <Play className="h-2.5 w-2.5 fill-current text-violet-400" /> Watch Lesson
        </span>
      )}
    </>
  );
}

function ManualCover() {
  return (
    <span aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-violet-900 via-indigo-800 to-slate-900 text-white">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/15 shadow-inner backdrop-blur-md">
        <FileText className="h-7 w-7" />
      </span>
      <span className="text-[11px] font-bold uppercase tracking-widest text-violet-100">PDF User Manual</span>
    </span>
  );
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
    let alive = true;
    setLoading(true);
    setError('');
    erpApi.trainingVideos()
      .then(r => { if (alive) setRows(r.rows); })
      .catch(e => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [revision]);

  const modules = [...new Set([...MODULES, ...rows.map(row => row.module)])];
  const visible = rows.filter(row =>
    (!module || row.module === module) &&
    [row.module, row.title, row.description].filter(Boolean).join(' ').toLowerCase().includes(q.toLowerCase().trim())
  );
  const watchId = watch ? youtubeVideoId(watch.url) : null;

  const remove = async () => {
    if (!deleting?._id || busy) return;
    setBusy(true);
    setDeleteError('');
    try {
      await erpApi.deleteTrainingVideo(deleting._id);
      setDeleting(null);
      setRevision(v => v + 1);
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : 'Could not delete video.');
    } finally {
      setBusy(false);
    }
  };

  const activeModules = Array.from(new Set(rows.map(r => r.module))).filter(Boolean);
  const openItem = (row: TrainingVideo) => {
    if (row.type === 'manual') window.open(row.url, '_blank', 'noopener,noreferrer');
    else setWatch(row);
  };

  return (
    <section className="training-library relative isolate min-w-0 space-y-6 rounded-3xl bg-gradient-to-br from-[#f8f8fd] via-[#f1efff] to-[#f7f8ff] p-3 sm:space-y-7 sm:p-6 lg:p-7">
      {/* Decorative ambient background ring */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 overflow-hidden rounded-t-3xl">
        <div className="absolute -right-10 -top-48 h-72 w-[80%] -rotate-12 rounded-[50%] border-[30px] border-violet-200/20" />
      </div>

      {/* Header Banner */}
      <div className="relative isolate flex min-h-36 items-center overflow-hidden rounded-2xl bg-[#302678] px-5 py-6 shadow-[0_10px_30px_-16px_rgba(67,56,202,0.65)] sm:px-8">
        <img
          src="/products/hospital_icu_background.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 -z-10 h-full w-3/4 object-cover object-center opacity-70"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#25205e] via-[#443393]/95 to-[#6654d5]/30" />
        <img
          src="/products/cutouts/contec_cms8000_patient_monitor.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-8 right-5 -z-10 hidden h-48 w-48 rotate-[-5deg] object-contain drop-shadow-2xl md:block"
        />
        <div className="relative flex max-w-xl items-start gap-4 text-white sm:items-center sm:gap-5 md:pr-20">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/15 shadow-inner backdrop-blur-sm sm:h-16 sm:w-16">
            <Video className="h-7 w-7 text-violet-100 sm:h-9 sm:w-9" />
          </span>
          <div>
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Training Library</h2>
            <p className="mt-1.5 max-w-sm text-xs leading-5 text-violet-100 sm:text-sm">
              Watch training guides, master module processes, and help your hospital team work smarter.
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-5">
        {([
          { label: 'Training Videos', value: rows.length, caption: 'Videos available for your team', icon: Video, green: false },
          { label: 'Modules Covered', value: activeModules.length, caption: 'Modules with published training', icon: Layers3, green: true }
        ] as const).map(({ label, value, caption, icon: Icon, green }) => (
          <div
            key={label}
            className={
              'relative isolate flex min-w-0 items-center gap-4 overflow-hidden rounded-2xl border p-4 shadow-[0_6px_22px_-12px_rgba(66,54,140,0.3)] sm:p-5 ' +
              (green ? 'border-emerald-100 bg-gradient-to-br from-white to-[#edf9f6]' : 'border-violet-200/80 bg-gradient-to-br from-white to-[#eeebff]')
            }
          >
            <Icon
              aria-hidden="true"
              className={'pointer-events-none absolute -right-1 bottom-0 -z-10 h-24 w-24 -rotate-6 sm:right-6 ' + (green ? 'text-emerald-200/60' : 'text-violet-200/60')}
            />
            <span className={'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl sm:h-14 sm:w-14 ' + (green ? 'bg-emerald-100 text-emerald-600' : 'bg-violet-100 text-violet-600')}>
              <Icon className="h-7 w-7" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900">{label}</p>
              <p className="mt-1 text-3xl font-bold leading-none tracking-tight text-slate-950">
                {loading ? <SkeletonBlock className="h-8 w-12" /> : value}
              </p>
              <p className="mt-2 text-[11px] font-medium text-slate-600 sm:text-xs">{caption}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search, Filter & Action Row */}
      <div className="flex flex-wrap items-center gap-3 sm:gap-4">
        <div className="relative w-full min-w-0 sm:max-w-lg sm:flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            aria-label="Search training videos"
            placeholder="Search videos, modules, or topics..."
            value={q}
            onChange={e => setQ(e.target.value)}
            className="min-h-12 w-full rounded-2xl border border-violet-200 bg-white/95 py-3 pl-11 pr-4 text-base text-slate-900 shadow-[0_3px_12px_-6px_rgba(76,60,145,0.25)] outline-none placeholder:text-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-100 sm:text-sm"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <CustomSelect
          className="min-w-0 flex-1 sm:w-60 sm:flex-none"
          triggerClassName="min-h-12 rounded-2xl border border-violet-200 bg-white/95 px-4 py-3 text-sm font-medium text-slate-800 shadow-[0_3px_12px_-6px_rgba(76,60,145,0.25)] outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
          ariaLabel="Training module"
          value={module}
          onChange={setModule}
          options={[{ value: '', label: 'All modules' }, ...modules.map(value => ({ value, label: value }))]}
        />

        {canManage && (
          <button
            type="button"
            onClick={() => setForm({ title: '', module: '', description: '', url: '' })}
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-indigo-700 px-5 text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(91,33,182,0.6)] transition-all hover:shadow-[0_10px_25px_-5px_rgba(91,33,182,0.7)] hover:from-violet-700 hover:to-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 sm:ml-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Add Video</span>
          </button>
        )}
      </div>

      {/* Quick Category / Module Filter Chips */}
      {activeModules.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => setModule('')}
            className={
              'inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ' +
              (!module
                ? 'bg-violet-700 text-white shadow-[0_4px_12px_rgba(109,40,217,0.35)]'
                : 'bg-white text-slate-600 border border-slate-200/90 hover:border-violet-300 hover:text-slate-900 shadow-sm')
            }
          >
            <span>All Videos</span>
            <span className={'rounded-full px-1.5 py-0.5 text-[10px] ' + (!module ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600')}>
              {rows.length}
            </span>
          </button>

          {activeModules.map(m => {
            const count = rows.filter(r => r.module === m).length;
            const active = module === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setModule(active ? '' : m)}
                className={
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ' +
                  (active
                    ? 'bg-violet-700 text-white shadow-[0_4px_12px_rgba(109,40,217,0.35)]'
                    : 'bg-white text-slate-600 border border-slate-200/90 hover:border-violet-300 hover:text-slate-900 shadow-sm')
                }
              >
                <span>{m}</span>
                <span className={'rounded-full px-1.5 py-0.5 text-[10px] ' + (active ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600')}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Grid Section */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4">
          {[1, 2, 3, 4, 5, 6].map(n => (
            <div key={n} className="overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white shadow-sm animate-pulse">
              <div className="aspect-video w-full bg-slate-200" />
              <div className="p-4 sm:p-5 space-y-3">
                <div className="h-4 w-24 rounded-lg bg-slate-200" />
                <div className="h-5 w-3/4 rounded bg-slate-200" />
                <div className="h-3 w-full rounded bg-slate-100" />
                <div className="h-3 w-2/3 rounded bg-slate-100" />
                <div className="pt-3 border-t border-slate-100 flex justify-between">
                  <div className="h-4 w-20 rounded bg-slate-200" />
                  <div className="h-4 w-12 rounded bg-slate-200" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50/80 p-5 text-sm text-red-900 shadow-sm">
          <p className="font-semibold">{error}</p>
          <button type="button" onClick={() => setRevision(v => v + 1)} className="mt-2 font-bold underline hover:text-red-950">
            Click here to retry
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Showing <span className="font-bold text-slate-900">{visible.length}</span> {visible.length === 1 ? 'training video' : 'training videos'}
              {module && <span className="text-violet-700">· Filtered by {module}</span>}
            </span>
            {(q || module) && (
              <button
                type="button"
                onClick={() => { setQ(''); setModule(''); }}
                className="font-bold text-violet-600 hover:text-violet-800 hover:underline"
              >
                Clear all filters
              </button>
            )}
          </div>

          {/* Premium Video Grid */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4">
            {visible.map(row => {
              const displayTitle = row.title && row.title.trim() && row.title !== row.module
                ? row.title
                : `${row.module} Complete Guide`;
              const displayDesc = row.description && row.description.trim()
                ? row.description
                : `Comprehensive walkthrough and operational training for the ${row.module} module.`;

              return (
                <article
                  key={row._id}
                  className="group relative flex flex-col min-w-0 overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white shadow-[0_4px_20px_-6px_rgba(20,15,60,0.06),0_1px_3px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-violet-300 hover:shadow-[0_20px_40px_-12px_rgba(99,102,241,0.22),0_4px_16px_-4px_rgba(0,0,0,0.06)]"
                >
                  {/* Thumbnail Banner */}
                  <button
                    type="button"
                    onClick={() => openItem(row)}
                    aria-label={(row.type === 'manual' ? 'Open ' : 'Watch ') + displayTitle}
                    className="relative flex aspect-video w-full cursor-pointer items-center justify-center overflow-hidden bg-slate-950 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-violet-400"
                  >
                    {row.type === 'manual' ? <ManualCover /> : <VideoThumbnail url={row.url} />}

                    {/* Top-left module chip floating over thumbnail */}
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/65 px-3 py-1 text-[10px] font-semibold tracking-wide text-white backdrop-blur-md shadow-sm">
                      <span className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-pulse" />
                      {row.module}
                    </span>
                  </button>

                  {/* Card Content */}
                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-lg border border-violet-100 bg-violet-50/80 px-2.5 py-1 text-[11px] font-bold text-violet-700">
                          <Layers3 className="h-3 w-3 text-violet-600" />
                          {row.module}
                        </span>

                        {canManage && (
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setForm({ ...row });
                              }}
                              aria-label={'Edit ' + row.module}
                              title="Edit training video"
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-violet-50 hover:text-violet-700"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteError('');
                                setDeleting(row);
                              }}
                              aria-label={'Delete ' + row.module}
                              title="Delete training video"
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      <h3
                        className="text-base font-bold text-slate-900 transition-colors duration-200 group-hover:text-violet-700 line-clamp-1"
                        title={displayTitle}
                      >
                        {displayTitle}
                      </h3>

                      <p className="text-xs leading-relaxed text-slate-600 line-clamp-2 min-h-[2.25rem]">
                        {displayDesc}
                      </p>
                    </div>

                    {/* Card Footer */}
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => openItem(row)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-600 transition-colors hover:text-violet-800"
                      >
                        <span>{row.type === 'manual' ? 'Open Manual' : 'Watch Lesson'}</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                      </button>

                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600">
                        <Sparkles className="h-3 w-3 text-amber-500" />
                        {row.type === 'manual' ? 'PDF Manual' : 'Video Guide'}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Empty State */}
          {!visible.length && (
            <div className="rounded-3xl border border-dashed border-violet-200/90 bg-white/75 p-10 text-center shadow-sm backdrop-blur-sm sm:p-14">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-100 to-indigo-100 text-violet-600 shadow-inner">
                <Video className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">
                {q || module ? 'No matching training videos' : 'No training videos yet'}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 leading-relaxed">
                {q || module
                  ? 'No videos matched your search or selected module. Try clearing filters to see all available lessons.'
                  : canManage
                  ? 'Publish your first module guide and video URL to help your hospital team master Criti Care ERP.'
                  : 'Your administrator will publish training videos here soon.'}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {q || module ? (
                  <button
                    type="button"
                    onClick={() => { setQ(''); setModule(''); }}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-violet-300 bg-white px-5 text-xs font-semibold text-violet-700 shadow-sm hover:bg-violet-50"
                  >
                    Clear Filters
                  </button>
                ) : canManage ? (
                  <button
                    type="button"
                    onClick={() => setForm({ title: '', module: '', description: '', url: '' })}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-700 px-5 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(99,102,241,0.4)] hover:from-violet-700 hover:to-indigo-800"
                  >
                    <Plus className="h-4 w-4" /> Add Training Video
                  </button>
                ) : null}
              </div>
            </div>
          )}
        </>
      )}

      {/* Add / Edit Video Modal */}
      {form && (
        <TrainingForm
          initial={form}
          modules={modules}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); setRevision(v => v + 1); }}
        />
      )}

      {/* Video Watch Dialog */}
      {watch && (
        <ModuleDialog title={watch.title || `${watch.module} Training`} onClose={() => setWatch(null)}>
          {watchId ? (
            <div className="space-y-4">
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-lg">
                <iframe
                  title={(watch.title || watch.module) + ' training video'}
                  src={'https://www.youtube-nocookie.com/embed/' + watchId + '?rel=0&playsinline=1&autoplay=1'}
                  allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-800">
                    <Layers3 className="h-3.5 w-3.5" />
                    {watch.module}
                  </span>
                  <a
                    href={'https://www.youtube.com/watch?v=' + watchId}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 transition-colors hover:text-violet-700 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open on YouTube
                  </a>
                </div>

                <h3 className="mt-2.5 text-base font-bold text-slate-900">
                  {watch.title && watch.title !== watch.module ? watch.title : `${watch.module} Complete Guide`}
                </h3>

                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                  {watch.description || `Comprehensive step-by-step training and operational walkthrough for ${watch.module}.`}
                </p>
              </div>
            </div>
          ) : (
            <p role="alert" className="text-sm text-red-800">
              This video needs a valid YouTube URL. Ask your administrator to update its link.
            </p>
          )}
        </ModuleDialog>
      )}

      {/* Delete Confirmation Modal */}
      {deleting && (
        <ModuleDialog title="Delete training video?" busy={busy} onClose={() => setDeleting(null)}>
          <p className="text-sm text-slate-700">
            Are you sure you want to remove the <strong className="font-semibold text-slate-950">{deleting.title || deleting.module}</strong> video from the training library?
          </p>
          {deleteError && <p role="alert" className="mt-3 text-sm text-red-800">{deleteError}</p>}
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" disabled={busy} onClick={() => setDeleting(null)} className={button}>
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={remove}
              className={button + ' border-red-700 bg-red-700 text-white hover:bg-red-800'}
            >
              {busy ? 'Deleting...' : 'Delete Video'}
            </button>
          </div>
        </ModuleDialog>
      )}
    </section>
  );
}

function TrainingForm({
  initial,
  modules,
  onClose,
  onSaved,
}: {
  initial: TrainingVideo;
  modules: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [module, setModule] = useState(initial.module || '');
  const [title, setTitle] = useState(initial.title || '');
  const [description, setDescription] = useState(initial.description || '');
  const [url, setUrl] = useState(initial.url || '');
  const [kind, setKind] = useState<'video' | 'manual'>(initial.type === 'manual' ? 'manual' : 'video');
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const suggestions = useId();
  const formId = useId();
  const id = youtubeVideoId(url);
  const isManual = kind === 'manual';

  const changeKind = (next: 'video' | 'manual') => {
    setKind(next);
    setError('');
    setUrl(next === initial.type ? initial.url || '' : '');
  };

  const uploadManual = async (file: File | undefined) => {
    if (!file) return;
    if (file.type !== 'application/pdf' || file.size > 10 * 1024 * 1024) {
      setError('Choose a PDF file up to 10 MB.');
      return;
    }
    if (!cloudinaryConfigured()) {
      setError('File uploads are unavailable. Ask your administrator to configure Cloudinary.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const result = await uploadToCloudinary(file, { folder: 'criticare/training-manuals' });
      setUrl(result.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed. Try again.');
    } finally {
      setUploading(false);
    }
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || uploading) return;
    if (!module.trim() || (!isManual && !id) || (isManual && !url)) {
      setError(isManual ? 'Enter a module name and upload the PDF manual.' : 'Enter a module name and a valid YouTube video URL.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await erpApi.saveTrainingVideo({
        ...initial,
        type: kind,
        title: title.trim() || module.trim(),
        module: module.trim(),
        description: description.trim(),
        url: isManual ? url : 'https://www.youtube.com/watch?v=' + id,
      });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save video.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModuleDialog
      title={initial._id ? 'Edit Training Video' : 'Add Training Video'}
      busy={busy}
      onClose={onClose}
      compact
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" disabled={busy} onClick={onClose} className={button}>
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            disabled={busy || uploading}
            className={button + ' border-violet-700 bg-violet-700 text-white hover:bg-violet-800'}
          >
            {busy ? 'Saving...' : 'Save Video'}
          </button>
        </div>
      }
    >
      <form id={formId} onSubmit={save} className="space-y-4">
        <fieldset disabled={busy} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-800">
              Module Name *
              <input
                required
                maxLength={100}
                list={suggestions}
                value={module}
                onChange={e => setModule(e.target.value)}
                placeholder="e.g. Settings, Attendance, Billing"
                className={moduleField}
              />
              <datalist id={suggestions}>
                {modules.map(name => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800">
              Video Title (Optional)
              <input
                maxLength={180}
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder={module ? `${module} Complete Walkthrough` : 'e.g. How to manage user permissions'}
                className={moduleField}
              />
            </label>
          </div>

          <div role="group" aria-label="Training item type" className="grid grid-cols-2 gap-2">
            {([['video', 'YouTube video', Video], ['manual', 'User manual (PDF)', FileText]] as const).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                aria-pressed={kind === value}
                onClick={() => changeKind(value)}
                className={
                  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors ' +
                  (kind === value ? 'border-violet-700 bg-violet-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50')
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>

          {isManual ? (
            <div>
              <p className="block text-xs font-semibold text-slate-800">PDF user manual *</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <label className={button + ' cursor-pointer border-violet-300 bg-violet-50 text-violet-800 hover:bg-violet-100'}>
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {uploading ? 'Uploading...' : url ? 'Replace PDF' : 'Upload PDF'}
                  <input
                    type="file"
                    accept="application/pdf"
                    className="sr-only"
                    disabled={uploading || busy}
                    onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; uploadManual(file); }}
                  />
                </label>
                {url && (
                  <>
                    <a href={url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-blue-800 underline">View PDF</a>
                    <button type="button" aria-label="Remove PDF" onClick={() => setUrl('')} className="rounded-lg p-2 text-red-700 hover:bg-red-50"><X className="h-4 w-4" /></button>
                  </>
                )}
              </div>
              <p className="mt-1 text-[11px] text-slate-600">PDF only, up to 10 MB.</p>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-800">
                YouTube Video URL *
                <input
                  required
                  type="url"
                  maxLength={2000}
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  className={moduleField}
                />
              </label>
              <p className="mt-1 text-[11px] text-slate-600">Supports standard YouTube links, Shorts, and Share URLs.</p>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-800">
              Short Description (Optional)
              <textarea
                maxLength={1000}
                rows={2}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Brief summary of what team members will learn from this video..."
                className={moduleField + ' resize-none'}
              />
            </label>
          </div>

          {/* Live Preview Card */}
          {!isManual && id && (
            <div className="mt-2 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Card Preview</p>
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="flex gap-3 items-center">
                  <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-xl bg-slate-900">
                    <VideoThumbnail url={url} compact />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                      {module.trim() || 'Module'}
                    </span>
                    <p className="mt-1 truncate text-xs font-bold text-slate-900">
                      {title.trim() || (module.trim() ? `${module.trim()} Complete Guide` : 'Video Title')}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                      {description.trim() || 'Click to watch lesson'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </fieldset>
        {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      </form>
    </ModuleDialog>
  );
}
