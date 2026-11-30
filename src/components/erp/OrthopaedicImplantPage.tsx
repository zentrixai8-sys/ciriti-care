import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity, AlertTriangle, CheckCircle2, ClipboardCheck, Eye, FileText,
  Package, Plus, Receipt, RotateCcw, Search, ShieldCheck, Trash2, Truck, Upload, X,
} from 'lucide-react';
import {
  erpApi, fmtDate, fmtMoney,
  type OrthoCaseItem, type OrthoImplantCase, type OrthoImplantItem, type OrthoStage,
} from './erpApi';
import { PaginationBar } from './PaginationBar';
import { LoadingSkeleton } from './LoadingSkeleton';
import { CustomSelect } from './CustomSelect';
import { uploadToCloudinary } from '../../utils/cloudinary';

const STAGE_META: { key: OrthoStage; step: number; label: string; short: string; tone: string }[] = [
  { key: 'requested', step: 1, label: '1. Request via Call', short: 'Request', tone: 'bg-sky-50 text-sky-700 border-sky-200' },
  { key: 'ready', step: 2, label: '2. Readiness & CSSD', short: 'Ready/CSSD', tone: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { key: 'dispatched', step: 3, label: '3. Physical Delivery', short: 'Dispatched', tone: 'bg-amber-50 text-amber-700 border-amber-200' },
  { key: 'handover_confirmed', step: 4, label: '4. Handover Confirmed', short: 'Handover', tone: 'bg-teal-50 text-teal-700 border-teal-200' },
  { key: 'consumed', step: 5, label: '5. Surgery Consumption', short: 'Consumed', tone: 'bg-purple-50 text-purple-700 border-purple-200' },
  { key: 'reconciled', step: 6, label: '6. Return & Reconciliation', short: 'Reconciled', tone: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  { key: 'billed', step: 7, label: '7. GST Billed', short: 'Billed', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { key: 'closed', step: 8, label: 'Case Closed', short: 'Closed', tone: 'bg-slate-100 text-slate-700 border-slate-300' },
];

const stageInfo = (stage: string) =>
  STAGE_META.find((s) => s.key === stage) || STAGE_META[0];

const nextStageOf = (stage: OrthoStage): OrthoStage | null => {
  const idx = STAGE_META.findIndex((s) => s.key === stage);
  return idx >= 0 && idx < STAGE_META.length - 1 ? STAGE_META[idx + 1].key : null;
};

const EXCEPTIONS = [
  'None',
  'Surgery Postponed',
  'Cancelled',
  'Partial Dispatch',
  'Missing Tray/Part',
  'Damaged Seal/Item',
  'Unconfirmed Handover',
];

const emptyItemRow = (): OrthoCaseItem => ({
  itemId: '',
  itemName: '',
  kind: 'Implant',
  batchLotNo: '',
  serialNo: '',
  expiryDate: '',
  requestedQty: 1,
  dispatchedQty: 1,
  usedQty: 0,
  openedUnusedQty: 0,
  returnedOkQty: 0,
  damagedQty: 0,
  missingQty: 0,
  unitPrice: 0,
  gstPercent: 5,
  varianceReason: '',
});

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

  // Create Case Form
  const [caseForm, setCaseForm] = useState({
    hospitalName: '',
    surgeonName: '',
    surgeonPhone: '',
    surgeryType: 'Trauma',
    surgeryDate: new Date().toISOString().slice(0, 10),
    surgeryTime: '10:00',
    priority: 'Normal' as 'Normal' | 'Urgent' | 'Emergency',
    supplyMode: 'Loaner / Consignment' as 'Loaner / Consignment' | 'Direct Sale',
    callNotes: '',
    items: [emptyItemRow()],
  });

  // Inventory Item Form
  const [itemForm, setItemForm] = useState({
    code: '',
    name: '',
    kind: 'Implant' as 'Implant' | 'Instrument Set' | 'Consumable',
    category: 'Trauma',
    batchLotNo: '',
    serialNo: '',
    expiryDate: '',
    sterilityStatus: 'Sterile',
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

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErr('');
    try {
      const cleanItems = caseForm.items.filter((i) => i.itemName.trim());
      if (!cleanItems.length) throw new Error('Add at least one implant or instrument set.');
      await erpApi.createOrthoCase({
        ...caseForm,
        requestedBy: userName,
        items: cleanItems,
      });
      setCreateCaseOpen(false);
      setCaseForm({
        hospitalName: '',
        surgeonName: '',
        surgeonPhone: '',
        surgeryType: 'Trauma',
        surgeryDate: new Date().toISOString().slice(0, 10),
        surgeryTime: '10:00',
        priority: 'Normal',
        supplyMode: 'Loaner / Consignment',
        callNotes: '',
        items: [emptyItemRow()],
      });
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
        sterilityStatus: existing.sterilityStatus || 'Sterile',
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
        sterilityStatus: 'Sterile',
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
              End-to-End Lifecycle: Request → CSSD Readiness → Dispatch → Handover → Surgery Usage → Return Reconciliation → GST Billing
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
          { label: 'Dispatched / OT', value: (summary.cases.dispatched || 0) + (summary.cases.handover_confirmed || 0), tone: 'text-amber-700', sub: `${summary.cases.ready || 0} ready in CSSD` },
          { label: 'Surgery Consumed', value: summary.cases.consumed || 0, tone: 'text-purple-700', sub: 'Awaiting return/QC' },
          { label: 'Reconciled / Billed', value: (summary.cases.reconciled || 0) + (summary.cases.billed || 0) + (summary.cases.closed || 0), tone: 'text-emerald-700', sub: fmtMoney(summary.cases.billedTotal || 0) },
          { label: 'Stock / Reserved', value: `${summary.inventory.totalStock || 0} / ${summary.inventory.totalReserved || 0}`, tone: 'text-teal-700', sub: `${summary.inventory.needsCssd || 0} pending CSSD` },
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
            <ClipboardCheck className="h-3.5 w-3.5" /> Cases & 7-Stage Flow ({summary.cases.totalCases ?? casesTotal})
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
                  {s.step <= 7 ? `${s.step}. ${s.short}` : s.short} ({summary.cases[s.key] || 0})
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
                        <th className="px-3 py-2.5">Billing</th>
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
                              <p className="font-bold text-slate-900">{fmtMoney(c.billing?.totalAmount || 0)}</p>
                              <p className="text-[10px] text-slate-500">{c.billing?.paymentStatus || 'Pending'}</p>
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
                            expired ? 'bg-rose-100 text-rose-700' : it.sterilityStatus === 'Sterile' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          }`}>
                            {expired ? 'Expired' : it.sterilityStatus}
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
                        <th className="px-3 py-2.5">Expiry / Sterility</th>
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
                                expired ? 'bg-rose-100 text-rose-700' : it.sterilityStatus === 'Sterile' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                              }`}>
                                {expired ? 'Expired' : it.sterilityStatus}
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

      {/* ───────────────────────── CREATE REQUEST MODAL (STAGE 1) ───────────────────────── */}
      {createCaseOpen && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Stage 1: New Implant / Set Request</h2>
                <p className="text-xs text-slate-500">Create request ticket & reserve stock for surgery</p>
              </div>
              <button type="button" onClick={() => setCreateCaseOpen(false)} className="rounded-full bg-slate-100 p-2 text-slate-500"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreateCase} className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Hospital / Client *</label>
                  <input required value={caseForm.hospitalName} onChange={(e) => setCaseForm({ ...caseForm, hospitalName: e.target.value })} placeholder="Hospital name" className="h-9 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-teal-500" />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Surgeon Name *</label>
                  <input required value={caseForm.surgeonName} onChange={(e) => setCaseForm({ ...caseForm, surgeonName: e.target.value })} placeholder="Dr. ..." className="h-9 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-teal-500" />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Surgeon / OT Phone</label>
                  <input value={caseForm.surgeonPhone} onChange={(e) => setCaseForm({ ...caseForm, surgeonPhone: e.target.value })} placeholder="Mobile number" className="h-9 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-teal-500" />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Surgery Specialty</label>
                  <CustomSelect
                    value={caseForm.surgeryType}
                    onChange={(v) => setCaseForm({ ...caseForm, surgeryType: v })}
                    options={['Trauma', 'Spine', 'Arthroplasty', 'Arthroscopy', 'Other'].map((x) => ({ value: x, label: x }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Surgery Date</label>
                  <input type="date" value={caseForm.surgeryDate} onChange={(e) => setCaseForm({ ...caseForm, surgeryDate: e.target.value })} className="h-9 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-teal-500" />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Surgery Time</label>
                  <input type="time" value={caseForm.surgeryTime} onChange={(e) => setCaseForm({ ...caseForm, surgeryTime: e.target.value })} className="h-9 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-teal-500" />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Priority</label>
                  <CustomSelect
                    value={caseForm.priority}
                    onChange={(v) => setCaseForm({ ...caseForm, priority: v as 'Normal' | 'Urgent' | 'Emergency' })}
                    options={['Normal', 'Urgent', 'Emergency'].map((x) => ({ value: x, label: x }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Supply Mode</label>
                  <CustomSelect
                    value={caseForm.supplyMode}
                    onChange={(v) => setCaseForm({ ...caseForm, supplyMode: v as 'Loaner / Consignment' | 'Direct Sale' })}
                    options={['Loaner / Consignment', 'Direct Sale'].map((x) => ({ value: x, label: x }))}
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="font-bold text-slate-700">Requested Implants & Instrument Sets</label>
                  <button
                    type="button"
                    onClick={() => setCaseForm({ ...caseForm, items: [...caseForm.items, emptyItemRow()] })}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 font-bold text-teal-700 hover:bg-teal-100"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Item
                  </button>
                </div>
                <div className="space-y-2">
                  {caseForm.items.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                      <div className="col-span-12 sm:col-span-5">
                        <label className="mb-0.5 block text-[10px] font-bold text-slate-500">Pick from Master or Type Name</label>
                        {allInventory.length > 0 && (
                          <select
                            value={row.itemId}
                            onChange={(e) => {
                              const picked = allInventory.find((i) => i._id === e.target.value);
                              const next = [...caseForm.items];
                              if (picked) {
                                next[idx] = {
                                  ...next[idx],
                                  itemId: picked._id,
                                  itemName: picked.name,
                                  kind: picked.kind,
                                  batchLotNo: picked.batchLotNo,
                                  serialNo: picked.serialNo,
                                  expiryDate: picked.expiryDate,
                                  unitPrice: picked.unitPrice,
                                  gstPercent: picked.gstPercent,
                                };
                              } else {
                                next[idx] = { ...next[idx], itemId: '' };
                              }
                              setCaseForm({ ...caseForm, items: next });
                            }}
                            className="mb-1 h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-[11px]"
                          >
                            <option value="">-- Custom / Select Master --</option>
                            {allInventory.map((inv) => (
                              <option key={inv._id} value={inv._id}>
                                {inv.name} ({inv.kind} · Avail: {Math.max(0, (inv.stockQty || 0) - (inv.reservedQty || 0))})
                              </option>
                            ))}
                          </select>
                        )}
                        <input
                          required
                          value={row.itemName}
                          onChange={(e) => {
                            const next = [...caseForm.items];
                            next[idx] = { ...next[idx], itemName: e.target.value };
                            setCaseForm({ ...caseForm, items: next });
                          }}
                          placeholder="Implant / Tray name"
                          className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"
                        />
                      </div>
                      <div className="col-span-6 sm:col-span-2">
                        <label className="mb-0.5 block text-[10px] font-bold text-slate-500">Lot / Batch</label>
                        <input
                          value={row.batchLotNo}
                          onChange={(e) => {
                            const next = [...caseForm.items];
                            next[idx] = { ...next[idx], batchLotNo: e.target.value };
                            setCaseForm({ ...caseForm, items: next });
                          }}
                          placeholder="LOT-..."
                          className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2"
                        />
                      </div>
                      <div className="col-span-6 sm:col-span-2">
                        <label className="mb-0.5 block text-[10px] font-bold text-slate-500">Qty</label>
                        <input
                          type="number"
                          min={1}
                          value={row.requestedQty}
                          onChange={(e) => {
                            const q = Math.max(1, Number(e.target.value) || 1);
                            const next = [...caseForm.items];
                            next[idx] = { ...next[idx], requestedQty: q, dispatchedQty: q };
                            setCaseForm({ ...caseForm, items: next });
                          }}
                          className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2"
                        />
                      </div>
                      <div className="col-span-10 sm:col-span-2">
                        <label className="mb-0.5 block text-[10px] font-bold text-slate-500">Rate (₹)</label>
                        <input
                          type="number"
                          min={0}
                          value={row.unitPrice}
                          onChange={(e) => {
                            const next = [...caseForm.items];
                            next[idx] = { ...next[idx], unitPrice: Math.max(0, Number(e.target.value) || 0) };
                            setCaseForm({ ...caseForm, items: next });
                          }}
                          className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1 flex items-end justify-end">
                        {caseForm.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setCaseForm({ ...caseForm, items: caseForm.items.filter((_, i) => i !== idx) })}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600">Call / Surgical Specs Notes</label>
                <textarea rows={2} value={caseForm.callNotes} onChange={(e) => setCaseForm({ ...caseForm, callNotes: e.target.value })} placeholder="Sizes requested, special trays, gate/OT notes..." className="w-full rounded-xl border border-slate-200 p-2.5 outline-none focus:border-teal-500" />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button type="button" onClick={() => setCreateCaseOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600">Cancel</button>
                <button disabled={saving} type="submit" className="rounded-xl bg-teal-600 px-5 py-2 font-bold text-white hover:bg-teal-700 disabled:opacity-60">
                  {saving ? 'Saving...' : 'Create Request & Reserve Stock'}
                </button>
              </div>
            </form>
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
                  <label className="mb-1 block font-bold text-slate-600">Sterility / CSSD Status</label>
                  <select value={itemForm.sterilityStatus} onChange={(e) => setItemForm({ ...itemForm, sterilityStatus: e.target.value })} className="h-9 w-full rounded-xl border border-slate-200 px-2.5">
                    <option value="Sterile">Sterile</option>
                    <option value="Pending CSSD">Pending CSSD</option>
                    <option value="In CSSD">In CSSD</option>
                    <option value="Needs Sterilization">Needs Sterilization</option>
                    <option value="QC Hold">QC Hold</option>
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

      {/* ───────────────────────── CASE DETAIL & 7-STAGE WORKFLOW MODAL ───────────────────────── */}
      {activeCase && (
        <CaseWorkflowModal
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

/* ───────────────────────── 7-STAGE CASE MODAL ───────────────────────── */
const CaseWorkflowModal: React.FC<{
  orthoCase: OrthoImplantCase;
  userName: string;
  onClose: () => void;
  onUpdated: (updated: OrthoImplantCase) => Promise<void>;
}> = ({ orthoCase, userName, onClose, onUpdated }) => {
  const next = nextStageOf(orthoCase.stage);
  const [items, setItems] = useState<OrthoCaseItem[]>(orthoCase.items || []);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  // Stage-specific fields
  const [cssdBatchNo, setCssdBatchNo] = useState('');
  const [qcNotes, setQcNotes] = useState('');
  const [deliveryExecutive, setDeliveryExecutive] = useState(orthoCase.deliveryExecutive || '');
  const [deliveryPhone, setDeliveryPhone] = useState('');
  const [vehicleRoute, setVehicleRoute] = useState('');
  const [dropOffPoint, setDropOffPoint] = useState('OT / Central Sterile');
  const [sealedBoxCount, setSealedBoxCount] = useState(1);

  const [receiverName, setReceiverName] = useState('');
  const [receiverRole, setReceiverRole] = useState('OT Staff');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [handoverOtp, setHandoverOtp] = useState('');
  const [proofPhotoUrl, setProofPhotoUrl] = useState('');

  const [patientRef, setPatientRef] = useState('');
  const [surgeryNotes, setSurgeryNotes] = useState('');

  const [returnPickupBy, setReturnPickupBy] = useState(userName || '');
  const [reSterilizationStatus, setReSterilizationStatus] = useState('Pending CSSD');

  const [rateContractApplied, setRateContractApplied] = useState('Standard Hospital Rate');
  const [discountPercent, setDiscountPercent] = useState(orthoCase.billing?.discountPercent || 0);
  const [creditDays, setCreditDays] = useState(orthoCase.billing?.creditDays || 30);
  const [paidAmount, setPaidAmount] = useState(orthoCase.billing?.paidAmount || 0);
  const [paymentRef, setPaymentRef] = useState(orthoCase.billing?.paymentRef || '');

  const [exceptionFlag, setExceptionFlag] = useState(orthoCase.exceptionFlag || 'None');
  const [exceptionNote, setExceptionNote] = useState(orthoCase.exceptionNote || '');
  const [rescheduledDate, setRescheduledDate] = useState(orthoCase.surgeryDate || '');

  useEffect(() => {
    setItems(orthoCase.items || []);
  }, [orthoCase]);

  const handleUploadProof = async (file?: File) => {
    if (!file) return;
    try {
      const up = await uploadToCloudinary(file, { folder: 'ortho-handover' });
      if (up.url) setProofPhotoUrl(up.url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed');
    }
  };

  const submitStage = async (targetStage: OrthoStage) => {
    setBusy(true);
    setErr('');
    try {
      const res = await erpApi.updateOrthoCaseStage(orthoCase._id, {
        stage: targetStage,
        items,
        cssdBatchNo,
        qcNotes,
        deliveryExecutive,
        deliveryPhone,
        vehicleRoute,
        dropOffPoint,
        sealedBoxCount,
        receiverName,
        receiverRole,
        receiverPhone,
        handoverOtp,
        proofPhotoUrl,
        patientRef,
        surgeryNotes,
        returnPickupBy,
        reSterilizationStatus,
        rateContractApplied,
        discountPercent,
        creditDays,
        paidAmount,
        paymentRef,
      });
      await onUpdated(res.row);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not update stage');
    } finally {
      setBusy(false);
    }
  };

  const saveException = async () => {
    setBusy(true);
    setErr('');
    try {
      const res = await erpApi.updateOrthoCaseStage(orthoCase._id, {
        exceptionFlag,
        exceptionNote,
        rescheduledDate,
      });
      await onUpdated(res.row);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to save exception');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-teal-700">{orthoCase.caseNo}</span>
              <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${stageInfo(orthoCase.stage).tone}`}>
                {stageInfo(orthoCase.stage).label}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {orthoCase.hospitalName} · Dr. {orthoCase.surgeonName} · {orthoCase.surgeryType} ({fmtDate(orthoCase.surgeryDate)})
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full bg-slate-100 p-2 text-slate-500"><X className="h-4 w-4" /></button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
          {err && <div className="rounded-xl bg-rose-50 px-3 py-2 font-semibold text-rose-700">{err}</div>}

          {/* 7-Stage Stepper */}
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
            {STAGE_META.map((s) => {
              const currentStep = stageInfo(orthoCase.stage).step;
              const done = s.step < currentStep || orthoCase.stage === 'closed';
              const active = s.key === orthoCase.stage;
              return (
                <div
                  key={s.key}
                  className={`rounded-xl border px-2 py-2 text-center text-[10px] font-bold ${
                    active ? 'border-teal-600 bg-teal-600 text-white shadow-sm' : done ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  <div>{s.step <= 7 ? `Stage ${s.step}` : 'Done'}</div>
                  <div className="truncate">{s.short}</div>
                </div>
              );
            })}
          </div>

          {/* Item-wise Reconciliation Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-2.5 py-2">Implant / Set</th>
                  <th className="px-2.5 py-2">Lot / Exp</th>
                  <th className="px-2.5 py-2 text-center">Disp</th>
                  <th className="px-2.5 py-2 text-center">Used</th>
                  <th className="px-2.5 py-2 text-center">Ret OK</th>
                  <th className="px-2.5 py-2 text-center">Dmg/Miss</th>
                  <th className="px-2.5 py-2 text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="px-2.5 py-2 font-semibold text-slate-900">{it.itemName}</td>
                    <td className="px-2.5 py-2 text-slate-500">{it.batchLotNo || '—'} {it.expiryDate ? `· ${fmtDate(it.expiryDate)}` : ''}</td>
                    <td className="px-2.5 py-2 text-center">
                      <input
                        type="number"
                        min={0}
                        value={it.dispatchedQty}
                        disabled={orthoCase.stage === 'closed'}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx] = { ...copy[idx], dispatchedQty: Math.max(0, Number(e.target.value) || 0) };
                          setItems(copy);
                        }}
                        className="h-7 w-12 rounded border border-slate-200 text-center"
                      />
                    </td>
                    <td className="px-2.5 py-2 text-center">
                      <input
                        type="number"
                        min={0}
                        value={it.usedQty}
                        disabled={orthoCase.stage === 'closed'}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx] = { ...copy[idx], usedQty: Math.max(0, Number(e.target.value) || 0) };
                          setItems(copy);
                        }}
                        className="h-7 w-12 rounded border border-purple-200 bg-purple-50/40 text-center font-bold"
                      />
                    </td>
                    <td className="px-2.5 py-2 text-center">
                      <input
                        type="number"
                        min={0}
                        value={it.returnedOkQty}
                        disabled={orthoCase.stage === 'closed'}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx] = { ...copy[idx], returnedOkQty: Math.max(0, Number(e.target.value) || 0) };
                          setItems(copy);
                        }}
                        className="h-7 w-12 rounded border border-emerald-200 bg-emerald-50/40 text-center font-bold"
                      />
                    </td>
                    <td className="px-2.5 py-2 text-center">
                      <div className="inline-flex gap-1">
                        <input
                          type="number"
                          min={0}
                          title="Damaged Qty"
                          value={it.damagedQty}
                          disabled={orthoCase.stage === 'closed'}
                          onChange={(e) => {
                            const copy = [...items];
                            copy[idx] = { ...copy[idx], damagedQty: Math.max(0, Number(e.target.value) || 0) };
                            setItems(copy);
                          }}
                          className="h-7 w-10 rounded border border-amber-200 text-center"
                        />
                        <input
                          type="number"
                          min={0}
                          title="Missing Qty"
                          value={it.missingQty}
                          disabled={orthoCase.stage === 'closed'}
                          onChange={(e) => {
                            const copy = [...items];
                            copy[idx] = { ...copy[idx], missingQty: Math.max(0, Number(e.target.value) || 0) };
                            setItems(copy);
                          }}
                          className="h-7 w-10 rounded border border-rose-200 text-center"
                        />
                      </div>
                    </td>
                    <td className="px-2.5 py-2 text-right font-semibold tabular-nums">{fmtMoney(it.unitPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Next Stage Action Panel */}
          {next && (
            <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-teal-900">
                  Next Action → {stageInfo(next).label}
                </h3>
              </div>

              {next === 'ready' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input value={cssdBatchNo} onChange={(e) => setCssdBatchNo(e.target.value)} placeholder="CSSD / Sterilization Batch No" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                  <input value={qcNotes} onChange={(e) => setQcNotes(e.target.value)} placeholder="Pre-op QC & kit completeness notes" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                </div>
              )}

              {next === 'dispatched' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <input value={deliveryExecutive} onChange={(e) => setDeliveryExecutive(e.target.value)} placeholder="Delivery Executive Name" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                  <input value={deliveryPhone} onChange={(e) => setDeliveryPhone(e.target.value)} placeholder="Executive Phone" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                  <input value={vehicleRoute} onChange={(e) => setVehicleRoute(e.target.value)} placeholder="Vehicle / Route" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                  <input value={dropOffPoint} onChange={(e) => setDropOffPoint(e.target.value)} placeholder="Drop-off Point (OT / CSSD)" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                  <input type="number" min={1} value={sealedBoxCount} onChange={(e) => setSealedBoxCount(Number(e.target.value) || 1)} placeholder="Sealed Box Count" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                </div>
              )}

              {next === 'handover_confirmed' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <input value={receiverName} onChange={(e) => setReceiverName(e.target.value)} placeholder="Hospital Receiver Name" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                  <select value={receiverRole} onChange={(e) => setReceiverRole(e.target.value)} className="h-9 rounded-xl border border-slate-200 bg-white px-2.5">
                    <option value="OT Staff">OT Staff</option>
                    <option value="Nurse">Nurse</option>
                    <option value="Central Sterile">Central Sterile (CSSD)</option>
                    <option value="Store">Hospital Store</option>
                    <option value="Purchase">Purchase Dept</option>
                  </select>
                  <input value={receiverPhone} onChange={(e) => setReceiverPhone(e.target.value)} placeholder="Receiver Phone" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                  <input value={handoverOtp} onChange={(e) => setHandoverOtp(e.target.value)} placeholder="OTP / Sign-off Code" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                  <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 font-semibold text-slate-700">
                    <Upload className="h-3.5 w-3.5" /> {proofPhotoUrl ? 'Proof Uploaded' : 'Upload Signed Challan / Photo'}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleUploadProof(e.target.files?.[0])} />
                  </label>
                </div>
              )}

              {next === 'consumed' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input value={patientRef} onChange={(e) => setPatientRef(e.target.value)} placeholder="Patient / OT Case Ref (for recall traceability)" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                  <input value={surgeryNotes} onChange={(e) => setSurgeryNotes(e.target.value)} placeholder="Surgery & implant usage notes (update Used Qty in table above)" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                </div>
              )}

              {next === 'reconciled' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input value={returnPickupBy} onChange={(e) => setReturnPickupBy(e.target.value)} placeholder="Return Pick-up Executive" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                  <select value={reSterilizationStatus} onChange={(e) => setReSterilizationStatus(e.target.value)} className="h-9 rounded-xl border border-slate-200 bg-white px-2.5">
                    <option value="Pending CSSD">Pending CSSD Re-sterilization</option>
                    <option value="In Sterilization">In Sterilization</option>
                    <option value="Ready / Restored">Ready / Restored</option>
                  </select>
                </div>
              )}

              {next === 'billed' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <input value={rateContractApplied} onChange={(e) => setRateContractApplied(e.target.value)} placeholder="Hospital Rate Contract" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                  <input type="number" min={0} max={100} value={discountPercent} onChange={(e) => setDiscountPercent(Number(e.target.value) || 0)} placeholder="Discount %" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                  <input type="number" min={0} value={creditDays} onChange={(e) => setCreditDays(Number(e.target.value) || 0)} placeholder="Credit Days" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                </div>
              )}

              {next === 'closed' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input type="number" min={0} value={paidAmount} onChange={(e) => setPaidAmount(Number(e.target.value) || 0)} placeholder="Paid Amount (₹)" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                  <input value={paymentRef} onChange={(e) => setPaymentRef(e.target.value)} placeholder="Payment / UTR Reference" className="h-9 rounded-xl border border-slate-200 bg-white px-3" />
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void submitStage(next)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white shadow hover:bg-teal-700 disabled:opacity-60"
                >
                  {next === 'dispatched' ? <Truck className="h-4 w-4" /> : next === 'billed' ? <Receipt className="h-4 w-4" /> : next === 'reconciled' ? <RotateCcw className="h-4 w-4" /> : next === 'ready' ? <ShieldCheck className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                  {busy ? 'Updating...' : `Confirm & Move to ${stageInfo(next).short}`}
                </button>
              </div>
            </div>
          )}

          {/* Billing Summary */}
          {orthoCase.billing && (
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-4">
              <div><p className="text-[10px] text-slate-400 font-bold uppercase">Subtotal</p><p className="font-bold text-slate-900">{fmtMoney(orthoCase.billing.subtotal || 0)}</p></div>
              <div><p className="text-[10px] text-slate-400 font-bold uppercase">GST</p><p className="font-bold text-slate-900">{fmtMoney(orthoCase.billing.gstAmount || 0)}</p></div>
              <div><p className="text-[10px] text-slate-400 font-bold uppercase">Total Billed</p><p className="font-extrabold text-emerald-700">{fmtMoney(orthoCase.billing.totalAmount || 0)}</p></div>
              <div><p className="text-[10px] text-slate-400 font-bold uppercase">Payment</p><p className="font-bold text-slate-800">{orthoCase.billing.paymentStatus || 'Pending'}</p></div>
            </div>
          )}

          {/* Exceptions & Rescheduling */}
          <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-3 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Exceptions, Alerts & Rescheduling</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <select value={exceptionFlag} onChange={(e) => setExceptionFlag(e.target.value)} className="h-8 rounded-lg border border-rose-200 bg-white px-2">
                {EXCEPTIONS.map((ex) => <option key={ex} value={ex}>{ex}</option>)}
              </select>
              <input type="date" value={rescheduledDate} onChange={(e) => setRescheduledDate(e.target.value)} className="h-8 rounded-lg border border-rose-200 bg-white px-2" />
              <input value={exceptionNote} onChange={(e) => setExceptionNote(e.target.value)} placeholder="Exception / reschedule reason" className="h-8 rounded-lg border border-rose-200 bg-white px-2.5 sm:col-span-2" />
            </div>
            <div className="flex justify-end">
              <button type="button" disabled={busy} onClick={() => void saveException()} className="rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700">
                Save Exception / Reschedule
              </button>
            </div>
          </div>

          {/* Audit Timeline */}
          {orthoCase.timeline && orthoCase.timeline.length > 0 && (
            <div>
              <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <FileText className="h-3.5 w-3.5" /> Audit Timeline
              </p>
              <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                {[...orthoCase.timeline].reverse().map((ev, i) => (
                  <div key={i} className="flex items-start justify-between gap-2 text-[11px]">
                    <div>
                      <span className="font-bold text-slate-800">{ev.action}</span>
                      <span className="text-slate-500"> · by {ev.by}</span>
                      {ev.note && <p className="text-[10px] text-slate-500">{ev.note}</p>}
                    </div>
                    <span className="shrink-0 text-[10px] text-slate-400">{fmtDate(ev.at)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
