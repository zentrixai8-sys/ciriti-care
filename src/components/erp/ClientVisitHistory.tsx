import { LoadingSkeleton } from './LoadingSkeleton';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { History, X, Loader2, CalendarDays, User, ChevronLeft, ChevronRight } from 'lucide-react';
import { erpApi, fmtDate } from './erpApi';

const dateTime = (value?: string) => {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  return isNaN(date.getTime()) ? 'Not recorded' : date.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
export function ClientHistoryButton({ visitId, clientName }: { visitId?: string; clientName?: string }) {
  const [open, setOpen] = useState(false);
  if (!visitId || !clientName) return null;
  return <><button type="button" onClick={event => { event.stopPropagation(); setOpen(true); }} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-semibold text-slate-800 hover:border-amber-500 hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-amber-600" aria-label={`View visit history for ${clientName}`}><History className="h-3.5 w-3.5" />Visit history</button>{open && <ClientVisitHistory visitId={visitId} name={clientName} onClose={() => setOpen(false)} />}</>;
}
function ClientVisitHistory({ visitId, name, onClose }: { visitId: string; name: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<Awaited<ReturnType<typeof erpApi.clientVisitHistory>> | null>(null);
  const [page, setPage] = useState(1), [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true), [error, setError] = useState('');
  useEffect(() => { const element = dialog.current; element?.showModal(); return () => { element?.close(); }; }, []);
  useEffect(() => {
    let alive = true; setLoading(true); setError('');
    erpApi.clientVisitHistory(visitId, page).then(result => { if (alive) setData(result); }).catch(error => { if (alive) { setData(null); setError(error instanceof Error ? error.message : 'Could not load visit history.'); } }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [visitId, page, retry]);
  return createPortal(<dialog ref={dialog} onCancel={onClose} onClose={onClose} aria-labelledby="client-history-title" className="erp-form-theme fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-2xl overflow-hidden rounded-3xl border border-slate-300 p-0 shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm" onClick={event => {
    event.stopPropagation();
    if (event.target === event.currentTarget) { const box = event.currentTarget.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose(); }
  }}>
    <div className="erp-form-header flex items-start justify-between gap-3 px-5 py-4"><div className="min-w-0"><h2 id="client-history-title" className="flex items-center gap-2 text-lg font-bold"><History className="h-5 w-5" />Client visit history</h2><p className="mt-1 break-words text-sm font-semibold">{data?.clientName || name}</p><p className="mt-1 text-xs">All dates ? {data ? data.total + ' recorded visits' : 'Visit timeline'}</p></div><button type="button" autoFocus onClick={onClose} aria-label="Close client history" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white"><X className="h-5 w-5" /></button></div>
    <div data-lenis-prevent className="max-h-[65dvh] space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
      {loading ? <LoadingSkeleton rows={3} label="Loading visit history" /> : error ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}<button type="button" onClick={() => setRetry(value => value + 1)} className="ml-2 font-semibold underline">Try again</button></p> : !data?.rows.length ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center"><History className="mx-auto h-7 w-7 text-slate-500" /><h3 className="mt-3 text-sm font-bold text-slate-900">No meetings recorded yet</h3><p className="mt-1 text-xs text-slate-600">Checked-in and completed visits will appear here. Unvisited plans are excluded.</p></div> : data.rows.map(row => <article key={row._id} className="rounded-2xl border border-slate-300 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="flex items-center gap-2 text-sm font-bold text-slate-900"><CalendarDays className="h-4 w-4 text-amber-800" />{dateTime(row.historyDate || row.date || row.createdAt)}</h3><div className="flex items-center gap-1.5">{(row as { source?: string }).source === 'salestasks' && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">Legacy Sales Task</span>}<span className={`rounded-full px-2 py-1 text-[10px] font-bold ${row.status === 'completed' || row.outDateTime ? 'bg-emerald-100 text-emerald-900' : 'bg-sky-100 text-sky-900'}`}>{row.status === 'completed' || row.outDateTime ? 'Completed' : 'In progress'}</span></div></div>
        <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700"><User className="h-3.5 w-3.5" />{row.employeeName || row.salesPersonName || 'Salesperson not recorded'}</p>
        <dl className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">{[['Person met', row.personName || row.doctorName || 'Not recorded'], ['Contact', row.contactNumber || 'Not recorded'], ['Check in', dateTime(row.arriveDateTime || row.departDateTime)], ['Check out', dateTime(row.outDateTime)]].map(([label, value]) => <div key={label}><dt className="font-medium text-slate-500">{label}</dt><dd className="mt-1 break-words font-semibold text-slate-800">{value}</dd></div>)}</dl>
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3"><h4 className="text-xs font-bold text-slate-800">Purpose</h4><p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">{row.purpose || 'Not recorded'}</p><h4 className="mt-3 text-xs font-bold text-slate-800">Discussion / notes</h4><p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">{row.discussionPoint || row.remark || 'No discussion notes recorded.'}</p></div>
        {row.nextMeetingDate && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">Next meeting: {fmtDate(row.nextMeetingDate)}</p>}
        {(row.address || row.city || row.stayDuration) && <p className="mt-3 break-words text-xs text-slate-600">{row.address || row.city}{row.stayDuration ? ' ? Duration: ' + row.stayDuration : ''}</p>}
      </article>)}
    </div>
    {data && data.total > data.limit && <footer className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs"><button type="button" disabled={loading || page === 1} onClick={() => setPage(value => value - 1)} className="flex min-h-10 items-center gap-1 font-semibold text-slate-800 disabled:opacity-40"><ChevronLeft className="h-4 w-4" />Previous</button><span>Page {page} of {Math.ceil(data.total / data.limit)}</span><button type="button" disabled={loading || page * data.limit >= data.total} onClick={() => setPage(value => value + 1)} className="flex min-h-10 items-center gap-1 font-semibold text-slate-800 disabled:opacity-40">Next<ChevronRight className="h-4 w-4" /></button></footer>}
  </dialog>, document.body);
}
