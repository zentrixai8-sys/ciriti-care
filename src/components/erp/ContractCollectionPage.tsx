import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Eye, PhoneCall, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { erpApi, fmtDate, fmtMoney, type ContractCollectionCall } from './erpApi';
import { PaginationBar } from './PaginationBar';
import { LoadingSkeleton } from './LoadingSkeleton';
import { COLLECTION_STAGE_META, collectionStageInfo } from './collectionStages';
import { CollectionStage1PlanForm, type CollectionStage1Payload } from './CollectionStageForms';
import { CollectionCallModal } from './CollectionCallModal';

const PAGE_SIZE = 20;

export const ContractCollectionPage: React.FC<{ userName?: string; canDelete?: boolean }> = ({
  userName = '',
  canDelete = false,
}) => {
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [calls, setCalls] = useState<ContractCollectionCall[]>([]);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [overdueOnly, setOverdueOnly] = useState(false);

  const [planOpen, setPlanOpen] = useState(false);
  const [activeCall, setActiveCall] = useState<ContractCollectionCall | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const loadSummary = useCallback(async () => {
    try {
      const s = await erpApi.collectionSummary();
      setSummary(s.summary || {});
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    erpApi.collectionCalls({
      q: query,
      stage: stageFilter,
      overdue: overdueOnly ? 'true' : 'false',
      page: String(page),
      limit: String(PAGE_SIZE),
    }).then((res) => {
      if (!active) return;
      setCalls(res.rows || []);
      setTotal(res.total || 0);
    }).catch((e) => {
      if (active) setErr(e instanceof Error ? e.message : 'Failed to load collection calls');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [query, stageFilter, overdueOnly, page, revision]);

  useEffect(() => { void loadSummary(); }, [loadSummary]);

  const refresh = async () => {
    setRevision((r) => r + 1);
    await loadSummary();
  };

  /** Stage 1 — save the visit plan. */
  const handlePlanVisit = async (values: CollectionStage1Payload) => {
    setSaving(true); setErr('');
    try {
      await erpApi.createCollectionCall({ ...values });
      setPlanOpen(false);
      setQuery('');
      setStageFilter('all');
      setOverdueOnly(false);
      setPage(1);
      await refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save the visit plan');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this collection call?')) return;
    try {
      await erpApi.deleteCollectionCall(id);
      if (activeCall?._id === id) setActiveCall(null);
      await refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not delete the call');
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const isOverdue = (c: ContractCollectionCall) =>
    c.stage !== 'closed' && !!c.plannedVisitDate && c.plannedVisitDate < today;

  return (
    <div className="space-y-4 pb-10">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-sky-900 to-teal-800 px-5 py-4 text-white shadow-md sm:px-7 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <PhoneCall className="h-5 w-5 text-teal-300" />
              <h1 className="text-xl font-black tracking-tight sm:text-2xl">Contract Collection Call</h1>
            </div>
            <p className="mt-1 text-xs text-sky-100/85">
              Plan the visit, meet the customer, then close the collection or reschedule the next cycle
            </p>
          </div>
          <button type="button" onClick={() => setPlanOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow transition hover:bg-teal-300">
            <Plus className="h-4 w-4" /> Plan New Visit
          </button>
        </div>
      </div>

      {err && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          <span>{err}</span>
          <button type="button" onClick={() => setErr('')} aria-label="Dismiss error"><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total Calls', value: summary.totalCalls || 0, tone: 'text-slate-900', sub: `${summary.planned || 0} awaiting visit` },
          { label: 'Visited', value: summary.visited || 0, tone: 'text-sky-700', sub: 'Outcome pending' },
          { label: 'Closed', value: summary.closed || 0, tone: 'text-emerald-700', sub: 'Collection complete' },
          { label: 'Rescheduled', value: summary.rescheduled || 0, tone: 'text-rose-700', sub: 'On a repeat cycle' },
          { label: 'Outstanding', value: fmtMoney(summary.outstandingTotal || 0), tone: 'text-amber-700', sub: 'Across open calls' },
          { label: 'Collected', value: fmtMoney(summary.collectedTotal || 0), tone: 'text-teal-700', sub: `${summary.overdue || 0} visits overdue` },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{kpi.label}</p>
            <p className={`mt-1 text-lg font-black tabular-nums ${kpi.tone}`}>{kpi.value}</p>
            <p className="mt-0.5 text-[10px] font-medium text-slate-500">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input type="text" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder="Search call no, customer, contact, contract or invoice ref…"
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-8 pr-3 text-xs font-medium text-slate-800 outline-none focus:border-teal-500 focus:bg-white" />
          </div>
          <button type="button" onClick={() => { setOverdueOnly(!overdueOnly); setPage(1); }}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
              overdueOnly ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
            <AlertTriangle className="h-3.5 w-3.5" /> Overdue ({summary.overdue || 0})
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" aria-pressed={stageFilter === 'all'}
            onClick={() => { setStageFilter('all'); setPage(1); }}
            className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
              stageFilter === 'all' ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            All Stages
          </button>
          {COLLECTION_STAGE_META.map((s) => (
            <button key={s.key} type="button" aria-pressed={stageFilter === s.key}
              onClick={() => { setStageFilter(s.key); setPage(1); }}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                stageFilter === s.key ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
              {s.step}. {s.short} ({summary[s.key] || 0})
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-sm sm:p-4">
        {loading ? (
          <LoadingSkeleton label="Loading collection calls" />
        ) : calls.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-slate-500">No collection calls found.</p>
            <button type="button" onClick={() => setPlanOpen(true)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700">
              <Plus className="h-4 w-4" /> Plan First Visit
            </button>
          </div>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="space-y-2.5 sm:hidden">
              {calls.map((c) => {
                const meta = collectionStageInfo(c.stage);
                return (
                  <article key={c._id} onClick={() => setActiveCall(c)}
                    className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition active:scale-[0.99]">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-extrabold text-teal-700">{c.callNo}</p>
                        <h3 className="truncate text-sm font-bold text-slate-900">{c.customerName}</h3>
                        <p className="truncate text-xs text-slate-600">{c.contactPerson || '—'} · {c.assignedTo || '—'}</p>
                      </div>
                      <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.tone}`}>{meta.short}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className={isOverdue(c) ? 'font-bold text-rose-600' : 'text-slate-500'}>
                        Visit: {fmtDate(c.plannedVisitDate)} {c.plannedVisitTime || ''}
                      </span>
                      <span className="font-semibold text-slate-700">{fmtMoney(c.outstandingAmount || 0)}</span>
                    </div>
                    {(c.cycle || 1) > 1 && (
                      <div className="mt-2 inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                        <RotateCcw className="h-3 w-3" /> Cycle {c.cycle}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-3 py-2.5">Call No.</th>
                    <th className="px-3 py-2.5">Customer & Contact</th>
                    <th className="px-3 py-2.5">Planned Visit</th>
                    <th className="px-3 py-2.5 text-right">Outstanding</th>
                    <th className="px-3 py-2.5 text-right">Collected</th>
                    <th className="px-3 py-2.5">Stage</th>
                    <th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {calls.map((c) => {
                    const meta = collectionStageInfo(c.stage);
                    return (
                      <tr key={c._id} onClick={() => setActiveCall(c)} className="cursor-pointer transition hover:bg-slate-50/80">
                        <td className="px-3 py-2.5">
                          <p className="font-extrabold text-teal-700">{c.callNo}</p>
                          {c.contractRef && <p className="text-[10px] text-slate-500">{c.contractRef}</p>}
                          {(c.cycle || 1) > 1 && (
                            <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold text-rose-600">
                              <RotateCcw className="h-3 w-3" /> Cycle {c.cycle}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-bold text-slate-900">{c.customerName}</p>
                          <p className="text-[11px] text-slate-500">{[c.contactPerson, c.phone].filter(Boolean).join(' · ') || '—'}</p>
                        </td>
                        <td className="px-3 py-2.5">
                          <p className={`font-semibold ${isOverdue(c) ? 'text-rose-600' : 'text-slate-800'}`}>
                            {fmtDate(c.plannedVisitDate)} {c.plannedVisitTime || ''}
                          </p>
                          <p className="text-[11px] text-slate-500">{c.assignedTo || '—'}</p>
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-slate-800">
                          {fmtMoney(c.outstandingAmount || 0)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold tabular-nums text-emerald-700">
                          {fmtMoney(c.totalCollected || 0)}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.tone}`}>
                            {meta.label}
                          </span>
                          {isOverdue(c) && (
                            <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-rose-600">
                              <AlertTriangle className="h-3 w-3" /> Visit overdue
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1">
                            <button type="button" onClick={() => setActiveCall(c)}
                              className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1.5 text-[11px] font-bold text-teal-700 hover:bg-teal-100">
                              <Eye className="h-3.5 w-3.5" /> Manage
                            </button>
                            {canDelete && (
                              <button type="button" onClick={() => void handleDelete(c._id)} title="Delete call"
                                className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100">
                                <Trash2 className="h-3.5 w-3.5" />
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

            <PaginationBar page={page} total={total} pageSize={PAGE_SIZE} onPage={setPage} />
          </>
        )}
      </div>

      {/* Stage 1 form */}
      {planOpen && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">New Contract Collection Call</h2>
                <p className="text-xs text-slate-500">Stage 1 of 3 · plan the collection visit</p>
              </div>
              <button type="button" onClick={() => setPlanOpen(false)} aria-label="Close visit plan form"
                className="rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <CollectionStage1PlanForm
                userName={userName}
                busy={saving}
                error={err}
                onCancel={() => setPlanOpen(false)}
                onSubmit={handlePlanVisit}
              />
            </div>
          </div>
        </div>
      )}

      {/* Stage 2 / 3 workflow */}
      {activeCall && (
        <CollectionCallModal
          call={activeCall}
          userName={userName}
          onClose={() => setActiveCall(null)}
          onUpdated={async (updated) => {
            setActiveCall(updated);
            await refresh();
          }}
        />
      )}
    </div>
  );
};
