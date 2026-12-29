import { LoadingSkeleton } from './LoadingSkeleton';
import React, { useEffect, useState } from 'react';
import { ArrowRightLeft, Bell, Package, Plus, Search, ChevronDown, CheckCircle2, Clock, Eye, FileText, Pencil, ListChecks, Trash2, UserRound, XCircle, Loader2, ExternalLink, CalendarDays, X } from 'lucide-react';
import { erpApi, fmtDate, fmtMoney, type CallRecord, type ErpUser } from './erpApi';
import { resolveServerFileUrl } from '../../utils/cloudinary';
import { DirectoryStat } from './DirectoryStat';
import { CustomSelect } from './CustomSelect';
import { CallForm } from './CallForm';
import { CallLookup } from './CallLookup';
import { ModuleDialog, moduleField } from './ModuleDialog';
import type { CallAssignee } from './callTypes';
import { CallProgressDialog } from './CallProgressDialog';
import { WorkshopCallDialog, workshopStageLabel } from './WorkshopCallDialog';
import { CallCoverageBadge } from './CallEquipmentDetails';
const serviceActionClass = 'h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2';
const viewActionClass = serviceActionClass + ' border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 focus-visible:outline-emerald-700';
const editActionClass = serviceActionClass + ' border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-slate-700';
const progressActionClass = 'min-h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-200 bg-sky-50 px-2.5 text-xs font-semibold text-sky-900 hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700';
const deleteActionClass = serviceActionClass + ' border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 focus-visible:outline-rose-700 disabled:opacity-50';
const configs = { service: { title: 'Service Calls', statuses: ['Open', 'Pending', 'Escalated', 'Resolved'], done: 'Resolved' }, workshop: { title: 'Workshop Calls', statuses: ['Waiting', 'Active', 'Hold', 'Completed'], done: 'Completed' } };
export function CallsPage({ kind, user, onBilling }: { kind: 'service' | 'workshop'; user: ErpUser; onBilling?: () => void }) {
  const config = configs[kind], Icon = kind === 'service' ? Bell : Package;
  const service = kind === 'service', manage = ['admin', 'superadmin'].includes(user.role);
  const canRaiseWorkshopTicket = manage || ['employee', 'user', 'sales'].includes(user.role);
  const [rows, setRows] = useState<CallRecord[]>([]), [total, setTotal] = useState(0), [counts, setCounts] = useState<Record<string, number>>({}), [unassigned, setUnassigned] = useState(0);
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [q, setQ] = useState(''), [status, setStatus] = useState(''), [scheduledDate, setScheduledDate] = useState(''), [view, setView] = useState(''), [page, setPage] = useState(1), [revision, setRevision] = useState(0), [form, setForm] = useState<CallRecord | null>(null);
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  useEffect(() => {
    let alive = true, request = 0;
    const load = (quiet = false) => {
      const current = ++request;
      if (!quiet) { setLoading(true); setError(''); }
      erpApi.calls(kind, { q, status, scheduledDate, view, page: String(page) }).then(result => {
        if (!alive || current !== request) return;
        const lastPage = Math.max(1, Math.ceil(result.total / 25));
        if (page > lastPage) { setPage(lastPage); return; }
        setRows(result.rows); setTotal(result.total); setUnassigned(result.unassigned || 0);
        if (service && !manage) setForm(current => {
          const status = current?.workflow?.materialRequest?.status;
          if (status !== 'Pending' && status !== 'Requested') return current;
          return result.rows.find(row => row._id === current?._id && row.workflow?.materialRequest?.status === 'Issued') || current;
        });
        setCounts(Object.fromEntries(result.breakdown.parts.map((part, i) => [part, result.breakdown.segments[i]]))); setError('');
      }).catch(error => { if (alive && current === request && !quiet) setError(error.message); }).finally(() => { if (alive && current === request) setLoading(false); });
    };
    setLoading(true);
    const timer = window.setTimeout(() => load(), q.trim() ? 250 : 0);
    const refresh = () => { if (!document.hidden) load(true); };
    const poll = window.setInterval(refresh, 15000);
    window.addEventListener('focus', refresh); document.addEventListener('visibilitychange', refresh);
    return () => { alive = false; clearTimeout(timer); clearInterval(poll); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, [kind, q, status, scheduledDate, view, page, revision, user.id, service, manage]);
  const all = Object.values(counts).reduce((a, b) => a + b, 0), completed = counts[config.done] || 0;
  const add = () => setForm({ requestId: crypto.randomUUID(), customerName: '', contactPerson: '', phone: '', equipmentName: '', serialNumber: '', assignedTo: '', assignedToId: null, scheduledDate: '', description: '', notes: '', status: config.statuses[0], priority: 'Normal', category: '' });
  const saved = (acceptedCall?: CallRecord) => { setForm(acceptedCall || null); setRevision(v => v + 1); };
  const [deciding, setDeciding] = useState('');
  const [expandedCallId, setExpandedCallId] = useState<string | null>(null);
  const [inlineCallId, setInlineCallId] = useState<string | null>(null);
  const [closedDetails, setClosedDetails] = useState<CallRecord | null>(null);
  const [editingWorkshopCall, setEditingWorkshopCall] = useState<CallRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [transferTarget, setTransferTarget] = useState<CallRecord | null>(null);
  const [transferTo, setTransferTo] = useState<{ id: string; name: string }>({ id: '', name: '' });
  const [transferNote, setTransferNote] = useState('');
  const [transferBusy, setTransferBusy] = useState(false);
  const [transferError, setTransferError] = useState('');
  const submitTransfer = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!transferTarget?._id || transferBusy) return;
    if (!transferTo.id) { setTransferError('Select a sales person from the list.'); return; }
    setTransferBusy(true); setTransferError('');
    try {
      await erpApi.transferServiceCall(transferTarget._id, { targetUserId: transferTo.id, note: transferNote });
      setTransferTarget(null); setTransferTo({ id: '', name: '' }); setTransferNote('');
      setRevision(v => v + 1);
    } catch (e) { setTransferError(e instanceof Error ? e.message : 'Could not transfer service call.'); }
    finally { setTransferBusy(false); }
  };
  const deleteCall = async (call: CallRecord) => {
    const label = service ? 'service call' : 'workshop call';
    if (!call._id || deletingId || !window.confirm(`Permanently delete the ${label} for ${call.customerName} (${call.equipmentName})?`)) return;
    setDeletingId(call._id);
    setDeleteError('');
    try {
      await erpApi.deleteCall(kind, call._id);
      setRevision(current => current + 1);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : `Could not delete the ${label}.`);
    } finally {
      setDeletingId(null);
    }
  };
  const decide = async (id: string, decision: 'approved' | 'rejected') => {
    if (deciding) return;
    setDeciding(id);
    try { await erpApi.decideServiceAssignment(id, decision); setRevision(v => v + 1); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not update the request.'); }
    finally { setDeciding(''); }
  };
  const acceptAssignment = async (id: string, decision: 'accepted' | 'declined') => {
    if (deciding) return;
    setDeciding(id);
    try {
      const { row } = await erpApi.acceptServiceAssignment(id, decision);
      if (decision === 'accepted' && window.matchMedia('(width < 640px)').matches) {
        setRows(current => current.map(call => call._id === id ? row : call));
        setExpandedCallId(id);
        setInlineCallId(id);
        setRevision(v => v + 1);
      } else {
        saved(decision === 'accepted' ? row : undefined);
      }
    }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not update assignment.'); }
    finally { setDeciding(''); }
  };
  if (closedDetails) return <CallProgressDialog
    standalone
    call={closedDetails}
    userId={user.id}
    onClose={() => setClosedDetails(null)}
    onSaved={updated => { setClosedDetails(updated || null); setRevision(v => v + 1); }}
  />;

  return <section className="min-w-0 space-y-5">
    <div className="flex flex-wrap items-center justify-end gap-3 sm:justify-between">
      <div className="hidden items-center gap-3 sm:flex">
        <span className="rounded-lg bg-white p-2 ring-1 ring-slate-200"><Icon className="h-6 w-6 text-slate-800" /></span>
        <div>
          <h2 className="text-lg font-bold text-slate-900">{service ? 'Service requests' : config.title + ' directory'}</h2>
          <p className="mt-1 text-xs font-medium text-slate-600">{service ? manage ? 'Review incoming requests, assign your team and track progress.' : 'Raise a request or manage the calls assigned to you.' : user.role === 'inventory' ? 'Review workshop spare-parts indents and record release to engineers.' : manage ? 'Track equipment receipt, repair approval, billing and handover.' : 'Raise a workshop ticket or review calls assigned to you.'}</p>
        </div>
      </div>
      {(service || canRaiseWorkshopTicket) && <button type="button" onClick={add} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#2b2b2b] px-4 text-sm font-semibold text-white sm:w-auto">
        <Plus aria-hidden="true" className="h-4 w-4" />{service ? 'Raise request' : 'Raise workshop ticket'}
      </button>}
    </div>
    <div className={'erp-summary-grid grid grid-cols-2 gap-3 ' + (service ? 'sm:grid-cols-4' : 'sm:grid-cols-3')}>
      <DirectoryStat loading={loading} label={service ? 'Total requests' : 'Total calls'} value={loading || error ? '—' : String(all)} icon={Icon} description={service && !manage ? 'Your raised and assigned requests' : 'All calls in this directory'} />
      {service && <DirectoryStat loading={loading} label="Awaiting assignment" value={loading || error ? '—' : String(unassigned)} icon={UserRound} tone="from-amber-600 to-amber-700" description="Waiting for admin assignment" />}
      <DirectoryStat loading={loading} label="In progress" value={loading || error ? '—' : String(Math.max(0, all - completed - (service ? unassigned : 0)))} icon={Clock} tone="from-sky-600 to-blue-700" description="Calls awaiting completion" />
      <DirectoryStat loading={loading} label={config.done} value={loading || error ? '—' : String(completed)} icon={CheckCircle2} tone="from-emerald-500 to-green-600" description="Completed customer calls" />
    </div>
    {service && !manage && <div role="group" aria-label="Service request view" className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-slate-300 bg-white p-1">{[{value:'',label:'All my requests'},{value:'raised',label:'Raised by me'},{value:'assigned',label:'Assigned to me'}].map(option => <button key={option.value} type="button" aria-pressed={view === option.value} onClick={() => { setView(option.value); setPage(1); }} className={'min-h-10 rounded-lg px-3 text-xs font-semibold ' + (view === option.value ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100')}>{option.label}</button>)}</div>}
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative w-full sm:max-w-md"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" /><input aria-label="Search calls" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} placeholder="Search customer, equipment, sales person..." className="min-h-11 w-full rounded-xl border border-slate-400 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-amber-600" /></div>
      <CustomSelect ariaLabel="Filter call status" value={status} onChange={v => { setStatus(v); setPage(1); }} className="w-full sm:w-44" options={[{ value: '', label: 'All statuses' }, ...config.statuses.map(value => ({ value, label: value }))]} />
      {!service && manage && <CustomSelect ariaLabel="Workshop queue" value={view} onChange={v => { setView(v); setPage(1); }} className="w-full sm:w-52" options={[{ value: '', label: 'All workshop calls' }, { value: 'spares', label: 'Spare-parts indents' }, { value: 'billing', label: 'Ready for billing' }, { value: 'approval', label: 'Repair approvals' }]} />}
      <div className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-slate-400 bg-white px-2 py-1">
        <CalendarDays className="h-4 w-4 shrink-0 text-slate-500" />
        <button
          type="button"
          onClick={() => { setScheduledDate(d => d === todayIso ? '' : todayIso); setPage(1); }}
          aria-pressed={scheduledDate === todayIso}
          className={'rounded-lg px-2.5 py-1 text-xs font-bold transition ' + (scheduledDate === todayIso ? 'bg-amber-500 text-white shadow-xs' : 'bg-amber-50 text-amber-800 hover:bg-amber-100')}
        >
          Today
        </button>
        <input
          type="date"
          aria-label="Filter by scheduled date"
          value={scheduledDate}
          onChange={e => { setScheduledDate(e.target.value); setPage(1); }}
          className="bg-transparent text-xs font-semibold text-slate-800 outline-none"
        />
        {scheduledDate && (
          <button
            type="button"
            onClick={() => { setScheduledDate(''); setPage(1); }}
            aria-label="Clear date filter"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
    {service && deleteError && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{deleteError}</p>}
    {error ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}<button onClick={() => setRevision(v => v + 1)} className="ml-2 underline">Retry</button></p> : loading ? <LoadingSkeleton label="Loading calls" /> : !rows.length ? <div className="rounded-2xl border border-slate-300 bg-white p-10 text-center"><Icon className="mx-auto h-8 w-8 text-slate-500" /><h3 className="mt-3 text-sm font-bold">{service ? 'No requests found' : 'No calls found'}</h3><p className="mt-1 text-xs text-slate-600">{service ? 'Raise a request or adjust your search filters.' : 'Raise a ticket or adjust your search filters.'}</p></div> : <div className="min-w-0 sm:overflow-x-auto sm:rounded-2xl sm:border sm:border-slate-300 sm:bg-white sm:shadow-sm"><table className="erp-mobile-table call-card-table w-full text-left text-sm sm:min-w-[980px]"><thead className="border-b border-slate-300 bg-slate-100 text-xs text-slate-800"><tr>{['Customer', 'Equipment', ...(service ? ['Raised by'] : []), 'Assigned to', 'Scheduled', ...(service ? ['Site / Charges'] : []), 'Priority / status', 'Issue / notes', 'Action'].map(label => <th key={label} className="p-3 font-bold">{label}</th>)}</tr></thead><tbody>{rows.map(row => {
      const isToday = row.scheduledDate === todayIso;
      const isOverdue = Boolean(row.scheduledDate && row.scheduledDate < todayIso && row.status !== config.done);
      const workshopInvoiced = !service && row.workshopStage === 'invoiced';
      const workshopInvoiceUrl = !service ? (row.workshop?.invoiceUrl || row.workshop?.invoice?.url || '') : '';
      const expanded = expandedCallId === row._id;
      const summaryStatus = !service ? workshopStageLabel(row) : row.assignmentStatus === 'pending_acceptance' ? 'Awaiting acceptance' : row.status;
      const closedServiceCall = service && row.status === config.done;
      const inlineOpen = service && !manage && expanded && inlineCallId === row._id;
      const actionLabel = !service ? (row.status === config.done || row.workshopStage === 'completed' ? 'Closed' : row.workshopStage === 'awaiting_acceptance' && row.pendingAssigneeId === user.id ? 'Review assignment' : 'Update') : manage ? (closedServiceCall ? 'Edit service call' : 'Edit or assign service call')
        : row.assignmentStatus === 'pending_acceptance' && row.pendingAssigneeId === user.id ? 'Accept / View'
          : row.canUpdate && row.status !== config.done ? 'Update progress' : 'View request';
      const viewLabel = `View service call details for ${row.customerName}`;
      const updatesProgress = actionLabel === 'Update progress';
      const ActionIcon = manage ? Pencil : updatesProgress ? ListChecks : Eye;
      const actionClass = updatesProgress ? progressActionClass : manage ? editActionClass : viewActionClass;
      const deleteLabel = `Delete ${service ? 'service' : 'workshop'} call for ${row.customerName}`;
      const deleteButton = manage && row._id && (
        <button type="button" onClick={() => deleteCall(row)} disabled={deletingId !== null} aria-label={deleteLabel} title={deleteLabel} className={'inline-flex ' + deleteActionClass}>
          {deletingId === row._id ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Trash2 aria-hidden="true" className="h-4 w-4" />}
        </button>
      );
      return <tr key={row._id} className={'border-b border-slate-200 last:border-0 ' + (workshopInvoiced ? 'bg-emerald-50/90 border-l-4 border-l-emerald-600' : isToday ? 'bg-amber-50/80 border-l-4 border-l-amber-500' : 'even:bg-slate-50') + (!expanded ? ' call-card-collapsed' : '') + (inlineOpen ? ' call-card-editing' : '')}>
        <td className="block sm:hidden" colSpan={service ? 9 : 7}>
          <div className="flex items-center gap-1">
          <button
            type="button"
            aria-expanded={closedServiceCall ? undefined : expanded}
            aria-label={closedServiceCall ? viewLabel : undefined}
            onClick={() => {
              if (closedServiceCall) { setClosedDetails(row); return; }
              setInlineCallId(null);
              setExpandedCallId(expanded ? null : row._id ?? null);
            }}
            className="flex min-h-14 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-amber-600"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-slate-900">{row.customerName}</span>
              <span className="block truncate text-xs text-slate-600">{row.equipmentName}</span>
            </span>
            <span className="flex max-w-[40%] shrink-0 flex-col items-end gap-1">
              <span className={'rounded-full px-2 py-1 text-center text-[10px] font-bold leading-tight ' + (row.status === config.done ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900')}>{summaryStatus}</span>
              {row.scheduledDate && <span className="text-[10px] font-semibold text-slate-600">{isToday ? 'Today' : fmtDate(row.scheduledDate)}</span>}
            </span>
            {!closedServiceCall && <ChevronDown aria-hidden="true" className={'h-4 w-4 shrink-0 text-slate-600 transition-transform motion-reduce:transition-none ' + (expanded ? 'rotate-180' : '')} />}
          </button>
          {closedServiceCall && (
            <button type="button" onClick={() => setClosedDetails(row)} aria-label={viewLabel} title={viewLabel} className={'inline-flex ' + viewActionClass}>
              <Eye aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
          {closedServiceCall && manage && <button type="button" onClick={() => setForm({ ...row })} aria-label={actionLabel} title={actionLabel} className={'inline-flex ' + editActionClass}>
            <Pencil aria-hidden="true" className="h-4 w-4" />
          </button>}
          {closedServiceCall && deleteButton}
          </div>
        </td>
      <td data-label="Customer" className={'p-3' + (closedServiceCall ? ' group relative' : '')}>
        {closedServiceCall && <button type="button" onClick={() => setClosedDetails(row)} aria-label={viewLabel} title={viewLabel} className="absolute inset-0 z-10 hidden w-full cursor-pointer rounded-md hover:bg-emerald-500/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-700 sm:block" />}
        <div className="min-w-0 sm:contents">
          <p className={'font-semibold' + (closedServiceCall ? ' group-hover:text-emerald-800 group-hover:underline' : '')}>{row.customerName}</p>
          <p className="mt-1 text-xs text-slate-600">{row.contactPerson} {row.phone}</p>
        </div>
      </td>
      <td data-label="Equipment" className="p-3"><div className="min-w-0 sm:contents">{row.equipmentName}<p className="mt-1 break-all text-xs text-slate-600">{row.serialNumber}</p>{row.equipmentDetails?.brand && <p className="mt-1 text-xs text-slate-600">{row.equipmentDetails.brand}</p>}<div className="mt-2"><CallCoverageBadge equipment={row.equipmentDetails} /></div></div></td>
      {service && <td data-label="Raised by" className="p-3"><div className="min-w-0 sm:contents"><p className="font-semibold">{row.createdByName || 'User'}</p><p className="mt-1 text-xs text-slate-600">{fmtDate(row.createdAt)}</p></div></td>}
      <td data-label="Assigned to" className="p-3"><div className="min-w-0 sm:contents">{service && row.assignmentStatus === 'requested' ? <div className="space-y-1.5"><span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-800">Self-assign requested</span><p className="text-xs font-semibold text-slate-800">{row.requestedAssigneeName || 'Employee'}</p>{manage && <div className="flex flex-wrap gap-1.5 pt-0.5"><button type="button" disabled={deciding === row._id} onClick={() => decide(row._id!, 'approved')} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60">{deciding === row._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}Approve</button><button type="button" disabled={deciding === row._id} onClick={() => decide(row._id!, 'rejected')} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2 text-[11px] font-bold text-rose-800 hover:bg-rose-100 disabled:opacity-60"><XCircle className="h-3 w-3" />Reject</button></div>}</div> : row.assignmentStatus === 'pending_acceptance' ? <div className="space-y-1.5"><span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">Pending acceptance</span><p className="text-xs font-semibold text-slate-800">{row.pendingAssigneeName || 'Assigned User'}</p>{(service && !manage && String(row.pendingAssigneeId || '') === String(user.id || '')) && <div className="flex flex-wrap gap-1.5 pt-0.5"><button type="button" disabled={deciding === row._id} onClick={() => acceptAssignment(row._id!, 'accepted')} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60">{deciding === row._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}Accept</button><button type="button" disabled={deciding === row._id} onClick={() => acceptAssignment(row._id!, 'declined')} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2 text-[11px] font-bold text-rose-800 hover:bg-rose-100 disabled:opacity-60"><XCircle className="h-3 w-3" />Decline</button></div>}</div> : <><p className={!row.assignedToId && service ? 'text-xs font-semibold text-amber-800' : 'font-semibold'}>{row.assignedTo || (service || row.workshopStage === 'received' ? 'Awaiting admin assignment' : '—')}</p>{service && row.assignmentStatus === 'rejected' && !row.assignedToId && <p className="mt-1 text-[11px] font-semibold text-rose-700">Self-assign rejected</p>}{service && row.assignmentStatus === 'declined' && !row.assignedToId && <p className="mt-1 text-[11px] font-semibold text-rose-700">Declined by user</p>}{service && row.assignedTo && !row.assignedToId && <p className="mt-1 text-xs text-amber-800">Link an employee account</p>}{row.assignedAt && <p className="mt-1 text-xs text-slate-600">Assigned {fmtDate(row.assignedAt)}</p>}</>}</div></td>
      <td data-label="Scheduled" className="p-3"><div className="min-w-0 sm:contents">{isToday && <span className="mb-1 inline-block rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">Today</span>}{!isToday && isOverdue && <span className="mb-1 inline-block rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">Overdue</span>}<p className={isToday ? 'font-bold text-amber-950' : ''}>{row.scheduledDate ? fmtDate(row.scheduledDate) : '—'}</p>{row.taskTime && <p className="mt-0.5 text-xs text-slate-600">{row.taskTime}</p>}{!service && <p className="mt-1 text-xs text-slate-600">Created {fmtDate(row.createdAt)}</p>}</div></td>
      {service && <td data-label="Site / Charges" className={'p-3' + (row.siteType || row.grandTotal || row.charges || row.labourCharges || row.servicePdf ? '' : ' service-call-empty-site')}><div className="min-w-0 space-y-1">{row.siteType ? <span className={'inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ' + (row.siteType === 'Offsite' ? 'bg-violet-100 text-violet-800' : 'bg-sky-100 text-sky-800')}>{row.siteType}</span> : <span className="text-xs text-slate-400">—</span>}{(row.grandTotal || row.charges || row.labourCharges) ? <p className="text-xs font-bold tabular-nums text-slate-900">{fmtMoney(row.grandTotal || ((row.charges || 0) + (row.labourCharges || 0) + (row.otherCharges || 0)))}</p> : null}{row.servicePdf && <a href={resolveServerFileUrl(row.servicePdf.includes('/') ? row.servicePdf : `servicePdf/${row.servicePdf}`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-700 hover:underline">PDF <ExternalLink className="h-3 w-3" /></a>}</div></td>}
      <td data-label="Priority / status" className="p-3"><div className="min-w-0 sm:contents"><span className={'rounded-full px-2 py-1 text-[10px] font-bold ' + (row.status === config.done || workshopInvoiced ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900')}>{workshopInvoiced ? 'Bill Made' : row.status}</span>{!service && <p className="mt-1 text-xs font-semibold text-slate-700">{workshopStageLabel(row)}</p>}{row.workshop?.invoiceRef && <p className="mt-0.5 text-[11px] font-semibold text-emerald-800">Inv: {row.workshop.invoiceRef}</p>}{row.legacyStatus && <p className="mt-1 text-[10px] font-semibold text-slate-500">{row.legacyStatus}</p>}<p className="mt-1 text-xs font-semibold">{row.priority}</p></div></td>
      <td data-label="Issue / notes" className="max-w-xs whitespace-pre-wrap break-words p-3 text-xs leading-5"><div className="min-w-0 sm:contents">{row.description}{row.notes && <p className="mt-2 text-slate-600">Notes: {row.notes}</p>}</div></td>
      <td data-label="Action" className={'p-3' + (closedServiceCall ? ' service-call-desktop-action' : '')}>
        <div className="flex items-center gap-2">
        {closedServiceCall && (
          <button type="button" onClick={() => setClosedDetails(row)} aria-label={viewLabel} title={viewLabel} className={'hidden sm:inline-flex ' + viewActionClass}>
            <Eye aria-hidden="true" className="h-4 w-4" />
          </button>
        )}
        {service && (!closedServiceCall || manage) && <button type="button" onClick={() => setForm({ ...row })} aria-label={actionLabel} title={actionLabel} className={(manage ? 'inline-flex ' : 'hidden sm:inline-flex ') + actionClass}>
          <ActionIcon aria-hidden="true" className="h-4 w-4" />
          {updatesProgress && actionLabel}
        </button>}
        {service && manage && !closedServiceCall && row._id && (
          <button
            type="button"
            onClick={() => { setTransferTarget(row); setTransferTo({ id: '', name: '' }); setTransferNote(''); setTransferError(''); }}
            aria-label={`Transfer service call for ${row.customerName}`}
            title="Transfer to another person"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
          >
            <ArrowRightLeft aria-hidden="true" className="h-4 w-4" />
          </button>
        )}
        {!service && workshopInvoiceUrl && (
          <a
            href={workshopInvoiceUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`View invoice for ${row.customerName}`}
            title="View uploaded invoice"
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 text-emerald-800 hover:bg-emerald-100"
          >
            <FileText aria-hidden="true" className="h-4 w-4" />
          </a>
        )}
        {!service && <button type="button" onClick={() => setForm({ ...row })} className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold hover:bg-slate-50 sm:w-auto">
          <ListChecks aria-hidden="true" className="h-4 w-4" />{actionLabel}
        </button>}
        {!service && manage && (
          <button type="button" onClick={() => setEditingWorkshopCall({ ...row })} aria-label={`Edit workshop call for ${row.customerName}`} title="Edit workshop call" className={'inline-flex ' + editActionClass}>
            <Pencil aria-hidden="true" className="h-4 w-4" />
          </button>
        )}
        {!service && deleteButton}
        {deleteButton}
        {service && !manage && !closedServiceCall && (
          <button type="button" onClick={() => setInlineCallId(row._id ?? null)} aria-label={actionLabel} title={actionLabel} className={'inline-flex sm:hidden ' + actionClass}>
            <ActionIcon aria-hidden="true" className="h-4 w-4" />
            {updatesProgress && actionLabel}
          </button>
        )}
        </div>
      </td>
      {inlineOpen && (
        <td colSpan={9} className="block border-t border-slate-100 py-3 sm:hidden">
          <CallProgressDialog
            inline
            call={row}
            userId={user.id}
            onClose={() => setInlineCallId(null)}
            onSaved={acceptedCall => {
              if (acceptedCall) setRows(current => current.map(call => call._id === acceptedCall._id ? acceptedCall : call));
              else setInlineCallId(null);
              setRevision(v => v + 1);
            }}
          />
        </td>
      )}
    </tr>; })}</tbody></table></div>}
    {total > 25 && <div className="flex items-center justify-between text-xs"><button disabled={page === 1 || loading} onClick={() => setPage(p => p - 1)} className="min-h-10 disabled:opacity-40">Previous</button><span>Page {page} of {Math.ceil(total / 25)}</span><button disabled={page * 25 >= total || loading} onClick={() => setPage(p => p + 1)} className="min-h-10 disabled:opacity-40">Next</button></div>}
    {form && (!service && form._id ? <WorkshopCallDialog call={form} user={user} onClose={() => setForm(null)} onUpdated={saved} onBilling={onBilling} />
      : service && !manage && form._id ? <CallProgressDialog call={form} userId={user.id} onClose={() => setForm(null)} onSaved={saved} />
        : <CallForm kind={kind} canManage={manage} initial={form} onClose={() => setForm(null)} onSaved={saved} />)}
    {editingWorkshopCall && (
      <CallForm
        kind="workshop"
        canManage={manage}
        initial={editingWorkshopCall}
        onClose={() => setEditingWorkshopCall(null)}
        onSaved={() => { setEditingWorkshopCall(null); setRevision(v => v + 1); }}
      />
    )}
    {transferTarget && (
      <ModuleDialog
        title="Transfer Service Call"
        busy={transferBusy}
        onClose={() => setTransferTarget(null)}
        footer={
          <>
            {transferError && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800">{transferError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" disabled={transferBusy} onClick={() => setTransferTarget(null)} className="min-h-10 rounded-xl border border-slate-300 px-4 text-xs font-semibold">Cancel</button>
              <button type="submit" form="transfer-service-call-form" disabled={transferBusy || !transferTo.id} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white disabled:opacity-50">
                {transferBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRightLeft className="h-3.5 w-3.5" />}
                Transfer Call
              </button>
            </div>
          </>
        }
      >
        <form id="transfer-service-call-form" onSubmit={submitTransfer} className="space-y-4 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="font-bold text-slate-900">{transferTarget.customerName}</p>
            <p className="mt-0.5 text-slate-700">{transferTarget.equipmentName}{transferTarget.serialNumber ? ` · S/N: ${transferTarget.serialNumber}` : ''}</p>
            <p className="mt-1 text-slate-500">Current assignee: <strong className="text-slate-800">{transferTarget.assignedTo || transferTarget.pendingAssigneeName || 'Unassigned'}</strong></p>
            <p className="mt-1 text-[11px] text-emerald-700 font-medium">All existing call observations, estimates, and timeline history will be preserved.</p>
          </div>
          <CallLookup<CallAssignee>
            label="Transfer to sales person / engineer *"
            value={transferTo.name}
            onChange={(name) => setTransferTo({ id: '', name })}
            onSelect={(person) => setTransferTo({ id: person._id, name: person.name })}
            load={(q) => erpApi.callAssignees(q)}
            disabled={transferBusy}
            placeholder="Search active employee / sales person"
            emptyText="No matching active employees."
            optionLabel={(p) => p.name}
            renderOption={(p) => (
              <>
                <span className="block text-sm font-semibold text-slate-900">{p.name}</span>
                <span className="mt-0.5 block text-xs text-slate-600">{[p.empCode, p.department].filter(Boolean).join(' · ')}</span>
              </>
            )}
          />
          <label className="block text-xs font-semibold text-slate-800">
            Transfer note / reason (optional)
            <textarea
              rows={2}
              maxLength={300}
              value={transferNote}
              onChange={(e) => setTransferNote(e.target.value)}
              placeholder="Reason for transfer or handover instructions..."
              className={moduleField}
            />
          </label>
        </form>
      </ModuleDialog>
    )}
  </section>;
}
