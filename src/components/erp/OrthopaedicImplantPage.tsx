import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity, AlertTriangle, ClipboardCheck, Eye, Package, Plus, Search, Trash2, X,
} from 'lucide-react';
import { erpApi, fmtDate, fmtMoney, type OrthoImplantCase, type OrthoImplantItem } from './erpApi';
import { PaginationBar } from './PaginationBar';
import { LoadingSkeleton } from './LoadingSkeleton';
import { STAGE_META, stageInfo } from './orthoStages';
import { Stage1CallRegisterForm, type Stage1Payload } from './OrthoStageForms';
import { OrthoCaseWorkflowModal } from './OrthoCaseWorkflowModal';


export const OrthopaedicImplantPage: React.FC<{ userName?: string; canDelete?: boolean }> = ({
  userName = '',
  canDelete = false,
}) => {
  const [tab, setTab] = useState<'cases' | 'inventory'>('cases');
  const [summary, setSummary] = useState<{
    cases: Record<string, number>;
    inventory: Record<string, number>;
  }>({ cases: {}, inventory: {} });

  // Cases state
  const [cases, setCases] = useState<OrthoImplantCase[]>([]);
  const [casesLoading, setCasesLoading] = useState(true);
  const [caseRevision, setCaseRevision] = useState(0);
  const [casesTotal, setCasesTotal] = useState(0);
  const [casePage, setCasePage] = useState(1);
  const [caseQuery, setCaseQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [exceptionOnly, setExceptionOnly] = useState(false);

  // Inventory state
  const [items, setItems] = useState<OrthoImplantItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(true);
  const [itemsTotal, setItemsTotal] = useState(0);
  const [itemPage, setItemPage] = useState(1);
  const [itemQuery, setItemQuery] = useState('');
  const [kindFilter, setKindFilter] = useState('All');
  const [allInventory, setAllInventory] = useState<OrthoImplantItem[]>([]);

  // Modals
  const [createCaseOpen, setCreateCaseOpen] = useState(false);
  const [activeCase, setActiveCase] = useState<OrthoImplantCase | null>(null);
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<OrthoImplantItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  // Inventory Item Form
  const [itemForm, setItemForm] = useState({
    code: '',
    name: '',
    kind: 'Implant' as 'Implant' | 'Instrument Set' | 'Consumable',
    category: 'Trauma',
    batchLotNo: '',
    serialNo: '',
    expiryDate: '',
    stockQty: 1,
    unitPrice: 0,
    gstPercent: 5,
    location: 'Main Warehouse',
    bomText: '',
    notes: '',
  });

  const loadSummary = useCallback(async () => {
    try {
      const s = await erpApi.orthoSummary();
      setSummary({ cases: s.cases || {}, inventory: s.inventory || {} });
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (tab !== 'cases') return;
    let active = true;
    setCasesLoading(true);
    erpApi.orthoCases({
      q: caseQuery,
      stage: stageFilter,
      exception: exceptionOnly ? 'true' : 'false',
      page: String(casePage),
      limit: '20',
    }).then((res) => {
      if (!active) return;
      setCases(res.rows || []);
      setCasesTotal(res.total || 0);
    }).catch((e) => {
      if (active) setErr(e instanceof Error ? e.message : 'Failed to load orthopaedic cases');
    }).finally(() => {
      if (active) setCasesLoading(false);
    });
    return () => { active = false; };
  }, [tab, caseQuery, stageFilter, exceptionOnly, casePage, caseRevision]);

  const loadItems = useCallback(async () => {
    setItemsLoading(true);
    try {
      const res = await erpApi.orthoItems({
        q: itemQuery,
        kind: kindFilter,
        page: String(itemPage),
        limit: '25',
      });
      setItems(res.rows || []);
      setItemsTotal(res.total || 0);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load implant inventory');
    } finally {
      setItemsLoading(false);
    }
  }, [itemQuery, kindFilter, itemPage]);

  const loadAllInventory = useCallback(async () => {
    try {
      const res = await erpApi.orthoItems({ limit: '100', page: '1' });
      setAllInventory(res.rows || []);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    void loadSummary();
    void loadAllInventory();
  }, [loadSummary, loadAllInventory]);

  useEffect(() => {
    if (tab === 'inventory') void loadItems();
  }, [tab, loadItems]);

  const refreshAfterCaseChange = async () => {
    setCaseRevision((revision) => revision + 1);
    await Promise.all([loadSummary(), loadAllInventory()]);
  };

  /** Stage 1 — persist the call register sheet and reserve stock. */
  const handleCreateCase = async (values: Stage1Payload) => {
    setSaving(true);
    setErr('');
    try {
      await erpApi.createOrthoCase({
        ...values,
        requestedBy: values.coordinator || userName,
      });
      setCreateCaseOpen(false);
      setTab('cases');
      setCaseQuery('');
      setStageFilter('all');
      setExceptionOnly(false);
      setCasePage(1);
      await refreshAfterCaseChange();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not create request');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErr('');
    try {
      const payload = {
        ...itemForm,
        bomItems: itemForm.bomText.split(',').map((s) => s.trim()).filter(Boolean),
      };
      if (editItem) {
        await erpApi.updateOrthoItem(editItem._id, payload);
      } else {
        await erpApi.createOrthoItem(payload);
      }
      setItemModalOpen(false);
      setEditItem(null);
      await Promise.all([loadItems(), loadSummary(), loadAllInventory()]);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not save implant item');
    } finally {
      setSaving(false);
    }
  };

  const openNewItemModal = (existing?: OrthoImplantItem) => {
    if (existing) {
      setEditItem(existing);
      setItemForm({
        code: existing.code || '',
        name: existing.name || '',
        kind: existing.kind || 'Implant',
        category: existing.category || 'Trauma',
        batchLotNo: existing.batchLotNo || '',
        serialNo: existing.serialNo || '',
        expiryDate: existing.expiryDate || '',
        stockQty: existing.stockQty ?? 1,
        unitPrice: existing.unitPrice ?? 0,
        gstPercent: existing.gstPercent ?? 5,
        location: existing.location || 'Main Warehouse',
        bomText: (existing.bomItems || []).join(', '),
        notes: existing.notes || '',
      });
    } else {
      setEditItem(null);
      setItemForm({
        code: '',
        name: '',
        kind: 'Implant',
        category: 'Trauma',
        batchLotNo: '',
        serialNo: '',
        expiryDate: '',
        stockQty: 1,
        unitPrice: 0,
        gstPercent: 5,
        location: 'Main Warehouse',
        bomText: '',
        notes: '',
      });
    }
    setItemModalOpen(true);
  };

  const handleDeleteCase = async (id: string) => {
    if (!confirm('Delete this orthopaedic implant case?')) return;
    await erpApi.deleteOrthoCase(id);
    if (activeCase?._id === id) setActiveCase(null);
    await refreshAfterCaseChange();
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm('Delete this implant / set from inventory?')) return;
    await erpApi.deleteOrthoItem(id);
    await Promise.all([loadItems(), loadSummary(), loadAllInventory()]);
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4 pb-10">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-800 px-5 py-4 text-white shadow-md sm:px-7 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-emerald-300" />
              <h1 className="text-xl font-black tracking-tight sm:text-2xl">Orthopaedic Implant</h1>
            </div>
            <p className="mt-1 text-xs text-teal-100/85">
              Register calls, deliver with challan, record pickup and confirm for billing
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openNewItemModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white ring-1 ring-white/20 transition hover:bg-white/25"
            >
              <Package className="h-4 w-4" /> Add Implant / Set
            </button>
            <button
              type="button"
              onClick={() => setCreateCaseOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow transition hover:bg-emerald-300"
            >
              <Plus className="h-4 w-4" /> New Implant Request
            </button>
          </div>
        </div>
      </div>

      {err && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          <span>{err}</span>
          <button type="button" onClick={() => setErr('')}><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
        {[
          { label: 'Total Cases', value: summary.cases.totalCases || 0, tone: 'text-slate-900', sub: `${summary.cases.requested || 0} new requests` },
          { label: 'Dispatched / OT', value: (summary.cases.dispatched || 0) + (summary.cases.handover_confirmed || 0), tone: 'text-amber-700', sub: `${summary.cases.ready || 0} ready for delivery` },
          { label: 'Surgery Consumed', value: summary.cases.consumed || 0, tone: 'text-purple-700', sub: 'Awaiting return/QC' },
          { label: 'Reconciled', value: (summary.cases.reconciled || 0) + (summary.cases.billed || 0) + (summary.cases.closed || 0), tone: 'text-emerald-700', sub: 'Returns reconciled' },
          { label: 'Stock / Reserved', value: `${summary.inventory.totalStock || 0} / ${summary.inventory.totalReserved || 0}`, tone: 'text-teal-700', sub: 'Stock and reservations' },
          { label: 'Alerts / Exceptions', value: (summary.cases.exceptions || 0) + (summary.inventory.expiringSoon || 0) + (summary.inventory.expired || 0), tone: 'text-rose-700', sub: `${summary.inventory.expiringSoon || 0} expiring soon` },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{kpi.label}</p>
            <p className={`mt-1 text-lg font-black tabular-nums ${kpi.tone}`}>{kpi.value}</p>
            <p className="mt-0.5 text-[10px] font-medium text-slate-500">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Main Sub-Module Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setTab('cases')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
              tab === 'cases' ? 'bg-slate-900 text-white shadow' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardCheck className="h-3.5 w-3.5" /> Implant Delivery Cases ({summary.cases.totalCases ?? casesTotal})
          </button>
          <button
            type="button"
            onClick={() => setTab('inventory')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
              tab === 'inventory' ? 'bg-slate-900 text-white shadow' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Package className="h-3.5 w-3.5" /> Implant & Set Inventory ({itemsTotal})
          </button>
        </div>
      </div>

      {tab === 'cases' ? (
        <div className="space-y-3">
          {/* Case Filters */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={caseQuery}
                  onChange={(e) => { setCaseQuery(e.target.value); setCasePage(1); }}
                  placeholder="Search case no, hospital, surgeon, challan, invoice..."
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-8 pr-3 text-xs font-medium text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
                />
              </div>
              <button
                type="button"
                onClick={() => { setExceptionOnly(!exceptionOnly); setCasePage(1); }}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                  exceptionOnly
                    ? 'border-rose-300 bg-rose-50 text-rose-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5" /> Exceptions ({summary.cases.exceptions || 0})
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={stageFilter === 'all'}
                onClick={() => { setStageFilter('all'); setCasePage(1); }}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  stageFilter === 'all' ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Stages
              </button>
              {STAGE_META.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  aria-pressed={stageFilter === s.key}
                  onClick={() => { setStageFilter(s.key); setCasePage(1); }}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    stageFilter === s.key ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {s.step}. {s.short} ({summary.cases[s.key] || 0})
                </button>
              ))}
            </div>
          </div>

          {/* Cases List (Mobile Cards + Desktop Table) */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-sm sm:p-4">
            {casesLoading ? (
              <LoadingSkeleton label="Loading orthopaedic implant cases" />
            ) : cases.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm font-semibold text-slate-500">No orthopaedic implant cases found.</p>
                <button
                  type="button"
                  onClick={() => setCreateCaseOpen(true)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
                >
                  <Plus className="h-4 w-4" /> Create First Request
                </button>
              </div>
            ) : (
              <>
                {/* Mobile Cards */}
                <div className="space-y-2.5 sm:hidden">
                  {cases.map((c) => {
                    const meta = stageInfo(c.stage);
                    return (
                      <article
                        key={c._id}
                        onClick={() => setActiveCase(c)}
                        className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition active:scale-[0.99]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[11px] font-extrabold text-teal-700">{c.caseNo}</p>
                            <h3 className="text-sm font-bold text-slate-900">{c.hospitalName}</h3>
                            <p className="text-xs text-slate-600">Dr. {c.surgeonName} · {c.surgeryType}</p>
                          </div>
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.tone}`}>
                            {meta.short}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span>Surgery: {fmtDate(c.surgeryDate)} {c.surgeryTime || ''}</span>
                          <span className="font-semibold text-slate-700">{c.items?.length || 0} items</span>
                        </div>
                        {c.exceptionFlag && c.exceptionFlag !== 'None' && (
                          <div className="mt-2 inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            <AlertTriangle className="h-3 w-3" /> {c.exceptionFlag}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>

                {/* Desktop Table */}
                <div className="hidden overflow-x-auto sm:block">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="px-3 py-2.5">Case / Challan</th>
                        <th className="px-3 py-2.5">Hospital & Surgeon</th>
                        <th className="px-3 py-2.5">Surgery</th>
                        <th className="px-3 py-2.5">Items / Mode</th>
                        <th className="px-3 py-2.5">Stage</th>
                        <th className="px-3 py-2.5">Handover</th>
                        <th className="px-3 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {cases.map((c) => {
                        const meta = stageInfo(c.stage);
                        return (
                          <tr
                            key={c._id}
                            onClick={() => setActiveCase(c)}
                            className="cursor-pointer transition hover:bg-slate-50/80"
                          >
                            <td className="px-3 py-2.5">
                              <p className="font-extrabold text-teal-700">{c.caseNo}</p>
                              {c.challanNo && <p className="text-[10px] text-slate-500">{c.challanNo}</p>}
                              {c.invoiceNo && <p className="text-[10px] font-semibold text-emerald-700">{c.invoiceNo}</p>}
                            </td>
                            <td className="px-3 py-2.5">
                              <p className="font-bold text-slate-900">{c.hospitalName}</p>
                              <p className="text-[11px] text-slate-500">Dr. {c.surgeonName}</p>
                            </td>
                            <td className="px-3 py-2.5">
                              <p className="font-semibold text-slate-800">{c.surgeryType}</p>
                              <p className="text-[11px] text-slate-500">{fmtDate(c.surgeryDate)} {c.surgeryTime || ''}</p>
                            </td>
                            <td className="px-3 py-2.5">
                              <p className="font-semibold text-slate-800">{c.items?.length || 0} items</p>
                              <p className="text-[10px] text-slate-500">{c.supplyMode}</p>
                            </td>
                            <td className="px-3 py-2.5">
                              <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.tone}`}>
                                {meta.label}
                              </span>
                              {c.exceptionFlag && c.exceptionFlag !== 'None' && (
                                <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-rose-600">
                                  <AlertTriangle className="h-3 w-3" /> {c.exceptionFlag}
                                </p>
                              )}
                            </td>
                            <td className="px-3 py-2.5 tabular-nums">
                              <p className="font-bold text-slate-900">{c.handover?.receiverName || '—'}</p>
                              <p className="text-[10px] text-slate-500">{c.handover?.receiverRole || ''}</p>
                            </td>
                            <td className="px-3 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setActiveCase(c)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1.5 text-[11px] font-bold text-teal-700 hover:bg-teal-100"
                                >
                                  <Eye className="h-3.5 w-3.5" /> Manage
                                </button>
                                {canDelete && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteCase(c._id)}
                                    className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                                    title="Delete case"
                                  >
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

                <PaginationBar
                  page={casePage}
                  total={casesTotal}
                  pageSize={20}
                  onPage={setCasePage}
                />
              </>
            )}
          </div>
        </div>
      ) : (
        /* ───────────────────────── INVENTORY & SET MASTER ───────────────────────── */
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={itemQuery}
                onChange={(e) => { setItemQuery(e.target.value); setItemPage(1); }}
                placeholder="Search code, implant name, lot/batch, serial..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-8 pr-3 text-xs font-medium text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Implant', 'Instrument Set', 'Consumable'].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => { setKindFilter(k); setItemPage(1); }}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                    kindFilter === k ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-sm sm:p-4">
            {itemsLoading ? (
              <LoadingSkeleton label="Loading implants & instrument sets" />
            ) : items.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm font-semibold text-slate-500">No implants or instrument sets added yet.</p>
                <button
                  type="button"
                  onClick={() => openNewItemModal()}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
                >
                  <Plus className="h-4 w-4" /> Add Implant / Set
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-2.5 sm:hidden">
                  {items.map((it) => {
                    const expired = Boolean(it.expiryDate && it.expiryDate < today);
                    return (
                      <article key={it._id} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[10px] font-bold text-slate-400">{it.code} · {it.kind}</p>
                            <h3 className="text-sm font-bold text-slate-900">{it.name}</h3>
                            <p className="text-[11px] text-slate-500">Lot: {it.batchLotNo || '—'} · Serial: {it.serialNo || '—'}</p>
                          </div>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            expired ? 'bg-rose-100 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                          }`}>
                            {expired ? 'Expired' : 'In date'}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span>Avail: <b>{Math.max(0, (it.stockQty || 0) - (it.reservedQty || 0))}</b> / {it.stockQty}</span>
                          <span className="font-bold text-slate-800">{fmtMoney(it.unitPrice)} ({it.gstPercent}% GST)</span>
                        </div>
                        <div className="mt-2 flex justify-end gap-2">
                          <button type="button" onClick={() => openNewItemModal(it)} className="rounded-lg bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700">Edit</button>
                          {canDelete && <button type="button" onClick={() => handleDeleteItem(it._id)} className="rounded-lg bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-600">Delete</button>}
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="hidden overflow-x-auto sm:block">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="px-3 py-2.5">Code / Item</th>
                        <th className="px-3 py-2.5">Type / Category</th>
                        <th className="px-3 py-2.5">Batch / Lot & Serial</th>
                        <th className="px-3 py-2.5">Expiry</th>
                        <th className="px-3 py-2.5">Stock (Avail / Res)</th>
                        <th className="px-3 py-2.5">Rate & GST</th>
                        <th className="px-3 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {items.map((it) => {
                        const expired = Boolean(it.expiryDate && it.expiryDate < today);
                        const avail = Math.max(0, (it.stockQty || 0) - (it.reservedQty || 0));
                        return (
                          <tr key={it._id} className="hover:bg-slate-50/80">
                            <td className="px-3 py-2.5">
                              <p className="font-bold text-slate-900">{it.name}</p>
                              <p className="text-[10px] text-slate-500">{it.code} · {it.location}</p>
                            </td>
                            <td className="px-3 py-2.5">
                              <p className="font-semibold text-slate-800">{it.kind}</p>
                              <p className="text-[10px] text-slate-500">{it.category}</p>
                            </td>
                            <td className="px-3 py-2.5">
                              <p className="font-medium text-slate-800">Lot: {it.batchLotNo || '—'}</p>
                              <p className="text-[10px] text-slate-500">S/N: {it.serialNo || '—'}</p>
                            </td>
                            <td className="px-3 py-2.5">
                              <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                expired ? 'bg-rose-100 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                              }`}>
                                {expired ? 'Expired' : 'In date'}
                              </span>
                              <p className="mt-0.5 text-[10px] text-slate-500">Exp: {it.expiryDate ? fmtDate(it.expiryDate) : 'N/A'}</p>
                            </td>
                            <td className="px-3 py-2.5 tabular-nums">
                              <span className="font-bold text-emerald-700">{avail} avail</span>
                              <span className="text-slate-400"> / </span>
                              <span className="font-semibold text-amber-700">{it.reservedQty || 0} res</span>
                              <p className="text-[10px] text-slate-500">Total: {it.stockQty}</p>
                            </td>
                            <td className="px-3 py-2.5 tabular-nums">
                              <p className="font-bold text-slate-900">{fmtMoney(it.unitPrice)}</p>
                              <p className="text-[10px] text-slate-500">GST {it.gstPercent}%</p>
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <div className="inline-flex gap-1">
                                <button type="button" onClick={() => openNewItemModal(it)} className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-200">Edit</button>
                                {canDelete && <button type="button" onClick={() => handleDeleteItem(it._id)} className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"><Trash2 className="h-3.5 w-3.5" /></button>}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <PaginationBar
                  page={itemPage}
                  total={itemsTotal}
                  pageSize={25}
                  onPage={setItemPage}
                />
              </>
            )}
          </div>
        </div>
      )}
      {/* ───────────────────────── STAGE 1 FORM — CALL REGISTER ───────────────────────── */}
      {createCaseOpen && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">New Orthopaedic Implant Case</h2>
                <p className="text-xs text-slate-500">Stage 1 of 4 · log the call and reserve stock for surgery</p>
              </div>
              <button type="button" onClick={() => setCreateCaseOpen(false)} aria-label="Close call register form" className="rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <Stage1CallRegisterForm
                userName={userName}
                inventory={allInventory}
                busy={saving}
                error={err}
                onCancel={() => setCreateCaseOpen(false)}
                onSubmit={handleCreateCase}
              />
            </div>
          </div>
        </div>
      )}


      {/* ───────────────────────── ADD / EDIT INVENTORY MODAL ───────────────────────── */}
      {itemModalOpen && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h2 className="text-base font-extrabold text-slate-900">{editItem ? 'Edit Implant / Set' : 'Add Implant / Instrument Set'}</h2>
              <button type="button" onClick={() => setItemModalOpen(false)} className="rounded-full bg-slate-100 p-2 text-slate-500"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleSaveItem} className="flex-1 space-y-3 overflow-y-auto p-5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block font-bold text-slate-600">Implant / Set Name *</label>
                  <input required value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} placeholder="e.g. Distal Femur Locking Plate 9-Hole" className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Code / SKU</label>
                  <input value={itemForm.code} onChange={(e) => setItemForm({ ...itemForm, code: e.target.value })} placeholder="Auto if blank" className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Type</label>
                  <select value={itemForm.kind} onChange={(e) => setItemForm({ ...itemForm, kind: e.target.value as 'Implant' | 'Instrument Set' | 'Consumable' })} className="h-9 w-full rounded-xl border border-slate-200 px-2.5">
                    <option value="Implant">Implant</option>
                    <option value="Instrument Set">Instrument Set</option>
                    <option value="Consumable">Consumable</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Category</label>
                  <select value={itemForm.category} onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })} className="h-9 w-full rounded-xl border border-slate-200 px-2.5">
                    <option value="Trauma">Trauma</option>
                    <option value="Spine">Spine</option>
                    <option value="Arthroplasty">Arthroplasty</option>
                    <option value="Sports Medicine">Sports Medicine</option>
                    <option value="General">General</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Batch / Lot No</label>
                  <input value={itemForm.batchLotNo} onChange={(e) => setItemForm({ ...itemForm, batchLotNo: e.target.value })} className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Serial No</label>
                  <input value={itemForm.serialNo} onChange={(e) => setItemForm({ ...itemForm, serialNo: e.target.value })} className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Expiry Date</label>
                  <input type="date" value={itemForm.expiryDate} onChange={(e) => setItemForm({ ...itemForm, expiryDate: e.target.value })} className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Stock Qty</label>
                  <input type="number" min={0} value={itemForm.stockQty} onChange={(e) => setItemForm({ ...itemForm, stockQty: Number(e.target.value) || 0 })} className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Unit Price (₹)</label>
                  <input type="number" min={0} value={itemForm.unitPrice} onChange={(e) => setItemForm({ ...itemForm, unitPrice: Number(e.target.value) || 0 })} className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">GST %</label>
                  <input type="number" min={0} max={28} value={itemForm.gstPercent} onChange={(e) => setItemForm({ ...itemForm, gstPercent: Number(e.target.value) || 0 })} className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block font-bold text-slate-600">Warehouse / Location</label>
                  <input value={itemForm.location} onChange={(e) => setItemForm({ ...itemForm, location: e.target.value })} className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block font-bold text-slate-600">Set BOM / Tray Checklist (comma separated)</label>
                  <input value={itemForm.bomText} onChange={(e) => setItemForm({ ...itemForm, bomText: e.target.value })} placeholder="e.g. Depth Gauge, Drill Bit 3.2mm, Screwdriver, Plate Bender" className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button type="button" onClick={() => setItemModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600">Cancel</button>
                <button disabled={saving} type="submit" className="rounded-xl bg-teal-600 px-5 py-2 font-bold text-white hover:bg-teal-700 disabled:opacity-60">
                  {saving ? 'Saving...' : 'Save Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────── CASE DETAIL & DELIVERY WORKFLOW MODAL ───────────────────────── */}
      {activeCase && (
        <OrthoCaseWorkflowModal
          orthoCase={activeCase}
          userName={userName}
          onClose={() => setActiveCase(null)}
          onUpdated={async (updated) => {
            setActiveCase(updated);
            await refreshAfterCaseChange();
          }}
        />
      )}
    </div>
  );
};
