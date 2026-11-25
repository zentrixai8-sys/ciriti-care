import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Phone, CalendarClock, XCircle, RotateCcw, Inbox, Building2, MapPin } from 'lucide-react';
import { erpApi, fmtDate } from './erpApi';

interface Lead {
  _id?: string; customerName?: string; doctorName?: string; city?: string;
  salesPersonName?: string; employeeName?: string;
  personName?: string; contactNumber?: string; purpose?: string; discussionPoint?: string;
  nextMeetingDate?: string; interested?: string; leadStatus?: string; lostReason?: string; lostAt?: string;
  outDateTime?: string | null; createdAt?: string; date?: string;
}

const todayISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

export function SalesLeadsPanel({ type, employeeId, onChanged }: { type: 'interested' | 'lost'; employeeId?: string; onChanged?: () => void }) {
  const [rows, setRows] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [lostFor, setLostFor] = useState<Lead | null>(null);
  const [busyId, setBusyId] = useState('');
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

  const today = todayISO();
  const card = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm';
  const chip = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold';

  if (loading) return <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-500 shadow-sm"><Loader2 className="h-5 w-5 animate-spin" /> Loading leads…</div>;
  if (error) return <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}<button type="button" className="ml-2 font-bold underline" onClick={() => setReload(v => v + 1)}>Retry</button></p>;
  if (!rows.length) return (
    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-12 text-center shadow-sm">
      <Inbox className="mx-auto mb-2 h-8 w-8 text-slate-300" />
      <p className="text-sm font-semibold text-slate-700">{type === 'interested' ? 'No interested leads yet' : 'No lost leads'}</p>
      <p className="mt-1 text-xs text-slate-500">{type === 'interested' ? 'Leads marked "Interested: Yes" during checkout appear here.' : 'Leads you mark as lost appear here with their reason.'}</p>
    </div>
  );

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold text-slate-600">{rows.length} {type === 'interested' ? 'interested lead' : 'lost lead'}{rows.length === 1 ? '' : 's'}</p>
      <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map(lead => {
          const phone = String(lead.contactNumber || '').replace(/[^\d+]/g, '');
          const due = lead.nextMeetingDate && lead.nextMeetingDate <= today;
          return (
            <article key={lead._id} className={card}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="flex items-center gap-1.5 break-words text-sm font-bold text-slate-900"><Building2 className="h-4 w-4 shrink-0 text-slate-400" />{lead.customerName || 'Customer'}</h3>
                  {lead.city && <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500"><MapPin className="h-3 w-3" />{lead.city}</p>}
                </div>
                {type === 'interested'
                  ? <span className={chip + ' bg-emerald-100 text-emerald-800'}>Interested</span>
                  : <span className={chip + ' bg-rose-100 text-rose-800'}>Lost</span>}
              </div>

              <div className="mt-2 space-y-1 text-xs text-slate-700">
                {lead.personName && <p><span className="font-semibold text-slate-900">{lead.personName}</span>{lead.purpose ? ` · ${lead.purpose}` : ''}</p>}
                {lead.salesPersonName && <p className="text-[11px] text-slate-500">By {lead.salesPersonName}</p>}
                {lead.discussionPoint && <p className="mt-1 rounded-lg bg-slate-50 px-2 py-1.5 leading-relaxed text-slate-600">{lead.discussionPoint}</p>}
              </div>

              {type === 'interested' && lead.nextMeetingDate && (
                <p className={'mt-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-bold ' + (due ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700')}>
                  <CalendarClock className="h-3.5 w-3.5" />Follow-up: {fmtDate(lead.nextMeetingDate)}{due ? ' · Due' : ''}
                </p>
              )}
              {type === 'lost' && (
                <div className="mt-2 rounded-lg border border-rose-100 bg-rose-50 px-2.5 py-1.5 text-xs text-rose-900">
                  <p className="font-bold">Reason</p>
                  <p className="mt-0.5 break-words leading-relaxed">{lead.lostReason || 'Not recorded'}</p>
                  {lead.lostAt && <p className="mt-1 text-[10px] font-semibold text-rose-700">{fmtDate(lead.lostAt)}</p>}
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                {phone.replace(/\D/g, '').length >= 7 && <a href={`tel:${phone}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50"><Phone className="h-3.5 w-3.5" />Call</a>}
                {type === 'interested'
                  ? <button type="button" onClick={() => setLostFor(lead)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 text-xs font-bold text-rose-800 hover:bg-rose-100"><XCircle className="h-3.5 w-3.5" />Mark Lost</button>
                  : <button type="button" disabled={busyId === lead._id} onClick={() => reopen(lead)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60">{busyId === lead._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}Reopen</button>}
              </div>
            </article>
          );
        })}
      </div>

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
  return (
    <div className="fixed inset-0 z-[97] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onClick={onClose}>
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
    </div>
  );
}
