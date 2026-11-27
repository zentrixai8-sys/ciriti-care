import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Phone, CalendarClock, XCircle, RotateCcw, Inbox, Building2, MapPin, Eye, X, User } from 'lucide-react';
import { erpApi, fmtDate } from './erpApi';
import { PaginationBar } from './PaginationBar';

interface Lead {
  _id?: string; customerName?: string; doctorName?: string; city?: string; address?: string;
  salesPersonName?: string; employeeName?: string;
  personName?: string; contactNumber?: string; purpose?: string; discussionPoint?: string;
  nextMeetingDate?: string; interested?: string; leadStatus?: string; lostReason?: string; lostAt?: string;
  outDateTime?: string | null; createdAt?: string; date?: string;
}

const todayISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

export function SalesLeadsPanel({
  type,
  layout = 'list',
  query = '',
  employeeId,
  onChanged,
}: {
  type: 'interested' | 'lost';
  layout?: 'grid' | 'list';
  query?: string;
  employeeId?: string;
  onChanged?: () => void;
}) {
  const [rows, setRows] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [lostFor, setLostFor] = useState<Lead | null>(null);
  const [selected, setSelected] = useState<Lead | null>(null);
  const [busyId, setBusyId] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 15;
  useEffect(() => { setPage(1); }, [type, query]);
  const request = useRef(0);

  useEffect(() => {
    const id = ++request.current;
    setLoading(true); setError('');
    erpApi.visitLeads(type, employeeId || undefined)
      .then(res => { if (id === request.current) setRows((Array.isArray(res?.rows) ? res.rows : []) as Lead[]); })
      .catch(() => { if (id === request.current) setError('Could not load leads.'); })
      .finally(() => { if (id === request.current) setLoading(false); });
  }, [type, employeeId, reload]);

  const refresh = () => { setReload(v => v + 1); onChanged?.(); };

  const reopen = async (lead: Lead) => {
    if (!lead._id || busyId) return;
    setBusyId(lead._id);
    try { await erpApi.markLead(lead._id, 'reopen'); refresh(); }
    catch { setError('Could not reopen this lead.'); }
    finally { setBusyId(''); }
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(l =>
      [l.customerName, l.personName, l.doctorName, l.city, l.salesPersonName, l.employeeName, l.purpose, l.discussionPoint, l.lostReason, l.contactNumber]
        .some(v => String(v || '').toLowerCase().includes(q)),
    );
  }, [rows, query]);

  const paged = useMemo(() => visible.slice((page - 1) * pageSize, page * pageSize), [visible, page]);
  const today = todayISO();
  const card = 'cursor-pointer rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs transition hover:border-slate-300 hover:shadow-md flex flex-col justify-between';
  const chip = 'inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold';

  if (loading) return <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-500 shadow-sm"><Loader2 className="h-5 w-5 animate-spin" /> Loading leads…</div>;
  if (error) return <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}<button type="button" className="ml-2 font-bold underline" onClick={() => setReload(v => v + 1)}>Retry</button></p>;
  if (!visible.length) return (
    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-12 text-center shadow-sm">
      <Inbox className="mx-auto mb-2 h-8 w-8 text-slate-300" />
      <p className="text-sm font-semibold text-slate-700">{type === 'interested' ? 'No interested leads found' : 'No lost leads found'}</p>
      <p className="mt-1 text-xs text-slate-500">{query ? 'Try clearing your search query.' : type === 'interested' ? 'Leads marked "Interested: Yes" during checkout appear here.' : 'Leads you mark as lost appear here with their reason.'}</p>
    </div>
  );

  const renderGridCards = (mobileOnly = false) => (
    <div className={`${mobileOnly ? 'grid sm:hidden' : 'grid'} min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`}>
      {paged.map(lead => {
        const phone = String(lead.contactNumber || '').replace(/[^\d+]/g, '');
        const due = lead.nextMeetingDate && lead.nextMeetingDate <= today;
        return (
          <article key={lead._id} onClick={() => setSelected(lead)} className={card}>
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 line-clamp-1" title={lead.customerName || 'Customer'}>
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{lead.customerName || 'Customer'}</span>
                  </h3>
                  {lead.city && <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500"><MapPin className="h-3 w-3 shrink-0" />{lead.city}</p>}
                </div>
                {type === 'interested'
                  ? <span className={chip + ' bg-emerald-100 text-emerald-800'}>Interested</span>
                  : <span className={chip + ' bg-rose-100 text-rose-800'}>Lost</span>}
              </div>

              <div className="mt-2 space-y-1 text-xs text-slate-700">
                {lead.personName && <p className="truncate"><span className="font-semibold text-slate-900">{lead.personName}</span>{lead.purpose ? ` · ${lead.purpose}` : ''}</p>}
                {(lead.salesPersonName || lead.employeeName) && <p className="text-[11px] text-slate-500">By {lead.salesPersonName || lead.employeeName}</p>}
                {type === 'interested' && lead.discussionPoint && (
                  <p className="mt-1 rounded-lg bg-slate-50 px-2 py-1.5 text-[11px] leading-relaxed text-slate-600 line-clamp-2">{lead.discussionPoint}</p>
                )}
              </div>

              {type === 'interested' && lead.nextMeetingDate && (
                <p className={'mt-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ' + (due ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700')}>
                  <CalendarClock className="h-3 w-3" />{fmtDate(lead.nextMeetingDate)}{due ? ' · Due' : ''}
                </p>
              )}
              {type === 'lost' && (
                <div className="mt-2 rounded-lg border border-rose-100 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-900">
                  <p className="font-bold line-clamp-2">{lead.lostReason || 'Not recorded'}</p>
                  {lead.lostAt && <p className="mt-0.5 text-[10px] font-semibold text-rose-700">{fmtDate(lead.lostAt)}</p>}
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5" onClick={e => e.stopPropagation()}>
              {phone.replace(/\D/g, '').length >= 7 && (
                <a href={`tel:${phone}`} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-slate-800 hover:bg-slate-50">
                  <Phone className="h-3 w-3" />Call
                </a>
              )}
              {type === 'interested' ? (
                <button type="button" onClick={() => setLostFor(lead)} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 text-[11px] font-bold text-rose-800 hover:bg-rose-100">
                  <XCircle className="h-3 w-3" />Mark Lost
                </button>
              ) : (
                <button type="button" disabled={busyId === lead._id} onClick={() => reopen(lead)} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60">
                  {busyId === lead._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}Reopen
                </button>
              )}
              <button type="button" onClick={() => setSelected(lead)} className="ml-auto inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 px-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-50">
                <Eye className="h-3 w-3" />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold text-slate-600">
        {visible.length} {type === 'interested' ? 'interested lead' : 'lost lead'}{visible.length === 1 ? '' : 's'}
      </p>

      {layout === 'grid' ? (
        renderGridCards(false)
      ) : (
        <>
          {/* Mobile always gets compact grid cards */}
          {renderGridCards(true)}

          {/* Laptop / Desktop gets crisp Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm sm:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">Customer / City</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">Person Met</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">Salesperson</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">{type === 'interested' ? 'Discussion' : 'Lost Reason'}</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">{type === 'interested' ? 'Follow-up' : 'Lost On'}</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">Status</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map(lead => {
                    const phone = String(lead.contactNumber || '').replace(/[^\d+]/g, '');
                    const due = lead.nextMeetingDate && lead.nextMeetingDate <= today;
                    return (
                      <tr
                        key={lead._id}
                        onClick={() => setSelected(lead)}
                        className="cursor-pointer border-b border-slate-100 last:border-0 transition-colors hover:bg-amber-50/40"
                      >
                        <td className="min-w-[180px] max-w-[230px] px-4 py-3">
                          <div className="font-bold text-slate-900">{lead.customerName || 'Customer'}</div>
                          {lead.city && <div className="mt-0.5 text-xs text-slate-500">{lead.city}</div>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-700">
                          <div className="font-semibold text-slate-900">{lead.personName || lead.doctorName || '—'}</div>
                          {lead.contactNumber && <div className="text-slate-500">{lead.contactNumber}</div>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-800">
                          {lead.salesPersonName || lead.employeeName || '—'}
                        </td>
                        <td className="max-w-[260px] px-4 py-3 text-xs text-slate-600">
                          <p className="line-clamp-2">{type === 'interested' ? (lead.discussionPoint || lead.purpose || '—') : (lead.lostReason || 'Not recorded')}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs">
                          {type === 'interested' ? (
                            lead.nextMeetingDate ? (
                              <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${due ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700'}`}>
                                <CalendarClock className="h-3 w-3" /> {fmtDate(lead.nextMeetingDate)}{due ? ' · Due' : ''}
                              </span>
                            ) : '—'
                          ) : (
                            <span className="text-slate-600">{lead.lostAt ? fmtDate(lead.lostAt) : '—'}</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {type === 'interested'
                            ? <span className={chip + ' bg-emerald-100 text-emerald-800'}>Interested</span>
                            : <span className={chip + ' bg-rose-100 text-rose-800'}>Lost</span>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            {phone.replace(/\D/g, '').length >= 7 && (
                              <a href={`tel:${phone}`} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-slate-800 hover:bg-slate-50">
                                <Phone className="h-3 w-3" />Call
                              </a>
                            )}
                            {type === 'interested' ? (
                              <button type="button" onClick={() => setLostFor(lead)} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 text-[11px] font-bold text-rose-800 hover:bg-rose-100">
                                <XCircle className="h-3 w-3" />Mark Lost
                              </button>
                            ) : (
                              <button type="button" disabled={busyId === lead._id} onClick={() => reopen(lead)} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60">
                                {busyId === lead._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}Reopen
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <PaginationBar page={page} total={visible.length} pageSize={pageSize} onPage={setPage} />

      {/* Lead Full Details Modal */}
      {selected && createPortal(
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" onClick={() => setSelected(null)}>
          <div role="dialog" aria-modal="true" onClick={e => e.stopPropagation()} className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <header className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{selected.customerName || 'Lead Details'}</h3>
                  {type === 'interested'
                    ? <span className={chip + ' bg-emerald-100 text-emerald-800'}>Interested</span>
                    : <span className={chip + ' bg-rose-100 text-rose-800'}>Lost</span>}
                </div>
                {selected.city && <p className="mt-0.5 text-xs text-slate-500">{selected.city}</p>}
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/70">
                <X className="h-4 w-4" />
              </button>
            </header>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5 text-xs">
              <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-500">Person Met</p>
                  <p className="mt-1 flex items-center gap-1 font-bold text-slate-900"><User className="h-3.5 w-3.5 text-slate-400" />{selected.personName || selected.doctorName || '—'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-500">Contact</p>
                  <p className="mt-1 font-bold text-slate-900">{selected.contactNumber || '—'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-500">Salesperson</p>
                  <p className="mt-1 font-semibold text-slate-800">{selected.salesPersonName || selected.employeeName || '—'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-500">Purpose</p>
                  <p className="mt-1 font-semibold text-slate-800">{selected.purpose || '—'}</p>
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
                <p className="text-[10px] font-bold uppercase text-slate-500">{type === 'interested' ? 'Discussion / Requirements' : 'Lost Reason'}</p>
                <p className="mt-1 whitespace-pre-wrap leading-relaxed text-slate-700">
                  {type === 'interested' ? (selected.discussionPoint || 'No discussion recorded.') : (selected.lostReason || 'Not recorded')}
                </p>
              </div>
              {selected.nextMeetingDate && type === 'interested' && (
                <p className="rounded-xl bg-amber-50 px-3 py-2 font-bold text-amber-900">Next Follow-up: {fmtDate(selected.nextMeetingDate)}</p>
              )}
            </div>
            <footer className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <button type="button" onClick={() => setSelected(null)} className="min-h-9 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-100">Close</button>
            </footer>
          </div>
        </div>,
        document.body,
      )}

      {lostFor && <LostReasonModal lead={lostFor} onClose={() => setLostFor(null)} onDone={() => { setLostFor(null); refresh(); }} />}
    </div>
  );
}

function LostReasonModal({ lead, onClose, onDone }: { lead: Lead; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const presets = ['Budget / price issue', 'Chose competitor', 'No requirement now', 'Not responding', 'Postponed indefinitely'];
  const submit = async () => {
    if (saving) return;
    if (!reason.trim()) { setError('Please add a reason.'); return; }
    setSaving(true); setError('');
    try { await erpApi.markLead(lead._id!, 'lost', reason.trim()); onDone(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not mark the lead lost.'); }
    finally { setSaving(false); }
  };
  return createPortal(
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl">
        <h3 className="text-lg font-bold text-slate-900">Mark lead as lost</h3>
        <p className="mt-1 text-xs text-slate-600">{lead.customerName || 'Customer'}{lead.personName ? ` · ${lead.personName}` : ''}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {presets.map(p => <button key={p} type="button" onClick={() => setReason(p)} className={'rounded-full border px-2.5 py-1 text-[11px] font-semibold ' + (reason === p ? 'border-rose-400 bg-rose-50 text-rose-800' : 'border-slate-300 text-slate-600 hover:bg-slate-50')}>{p}</button>)}
        </div>
        <label className="mt-3 block text-xs font-semibold text-slate-700">Reason *
          <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3} maxLength={1000} placeholder="Why was this lead lost?" className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-rose-400" />
        </label>
        {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
          <button type="button" disabled={saving} onClick={submit} className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}Mark Lost</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
