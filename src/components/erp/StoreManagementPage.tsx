import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, CheckCircle2, ChevronLeft, ChevronRight, Download, Eye, History, Loader2, Package, Pencil, Plus, Printer, Search, ShoppingCart, Warehouse } from 'lucide-react';
import { erpApi, fmtMoney, type ErpUser, type ServiceMaterialRequest } from './erpApi';
import type { StockMovement, StoreHolderRow, StoreItem, StoreListResponse, StoreLookups, StorePurchaseRow } from './storeTypes';
import { CustomSelect } from './CustomSelect';
import { DirectoryStat } from './DirectoryStat';
import { LoadingSkeleton } from './LoadingSkeleton';
import { exportSheets } from './xlsxExport';
import { StoreDetailsDialog, StoreHistoryDialog, StoreItemDialog, StoreMovementDialog, type StoreMovePreset } from './StoreForms';
import { StockBadge, StockItemName, StockLedgerEntry, StockProgress, movementLabels, storeButton, storeDate, storeError, storePrimary, storeToday } from './storeUi';
import { StoreRequestDispatchDialog, WorkshopStoreIndents } from './WorkshopStoreIndents';

type StoreTab = 'inventory' | 'reorder' | 'engineers' | 'purchases' | 'history';
type Modal = { kind: 'edit'; item?: StoreItem } | { kind: 'move'; itemId: string; preset: StoreMovePreset } | { kind: 'details'; itemId: string } | { kind: 'history'; item: StoreItem };
type SecondaryList = { kind: 'history'; rows: StockMovement[] } | { kind: 'purchases'; rows: StorePurchaseRow[] } | { kind: 'engineers'; rows: StoreHolderRow[] };
const emptyLookups: StoreLookups = { ok: true, employees: [], products: [], categories: [], locations: ['Main Store'] };
const escaped = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
async function exportStock(rows: StoreItem[], print: boolean) {
  const headings = ['Item', 'SKU', 'Brand', 'Category', 'Location', 'Unit', 'On hand', 'Available', 'Reserved', 'Engineer stock', 'Damaged', 'Expired', 'Minimum', 'Target', 'Level', 'Pending purchase', 'Reorder qty', 'Supplier', 'Purchase cost', 'Stock value'];
  const cells = rows.map(row => [row.name, row.sku, row.brand, row.category, row.location, row.unit, row.quantity, row.availableQuantity, row.reservedQuantity, row.engineerQuantity, row.damagedQuantity, row.expiredQuantity, row.minStock, row.targetStock, row.stockStatus, row.pendingQuantity, row.reorderQuantity, row.supplierName, row.purchasePrice, row.stockValue]);
  if (print) {
    const compact = [0, 1, 4, 5, 6, 7, 12, 13, 14, 15, 16];
    const frame = document.createElement('iframe'); frame.setAttribute('title', 'Stock report print preview'); frame.style.cssText = 'position:fixed;left:-10000px;width:1px;height:1px;border:0';
    frame.srcdoc = `<!doctype html><html><head><title>Criti Care · Stock Report</title><style>@page{size:A4 landscape;margin:12mm}body{font:11px Arial;color:#152238}h1{font-size:20px;margin:0 0 8px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{padding:7px;border:1px solid #bdc9d8;text-align:left;overflow-wrap:anywhere}th{background:#eef2f6}tr{break-inside:avoid}td:last-child{font-weight:bold}</style></head><body><h1>Criti Care · Stock Report</h1><p>Current stock as of ${escaped(storeToday())} · ${rows.length} items · Expired quantities are excluded from available stock.</p><table><thead><tr>${compact.map(i => `<th>${escaped(headings[i])}</th>`).join('')}</tr></thead><tbody>${cells.map(row => `<tr>${compact.map(i => `<td>${escaped(row[i])}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
    frame.onload = () => { frame.contentWindow?.focus(); frame.contentWindow?.print(); window.setTimeout(() => frame.remove(), 60000); };
    document.body.appendChild(frame); return;
  }
  await exportSheets(`stock-report-${storeToday()}.xlsx`, [{ name: 'Stock Report', rows: [headings, ...cells.map(row => row.map(value => value ?? ''))] }]);
}

export function StoreManagementPage({ user }: { user: ErpUser }) {
  const canAdjust = ['admin', 'superadmin'].includes(user.role);
  const [tab, setTab] = useState<StoreTab>('inventory'), [q, setQ] = useState(''), [category, setCategory] = useState(''), [supplier, setSupplier] = useState(''), [level, setLevel] = useState('all'), [month, setMonth] = useState(() => storeToday().slice(0, 7)), [page, setPage] = useState(1), [subFilter, setSubFilter] = useState('');
  const [data, setData] = useState<StoreListResponse | null>(null), [loading, setLoading] = useState(true), [error, setError] = useState(''), [revision, setRevision] = useState(0);
  const [list, setList] = useState<SecondaryList | null>(null), [listTotal, setListTotal] = useState(0), [listLoading, setListLoading] = useState(false), [listError, setListError] = useState('');
  const [lookups, setLookups] = useState<StoreLookups>(emptyLookups), [lookupError, setLookupError] = useState(''), [lookupRevision, setLookupRevision] = useState(0);
  const [modal, setModal] = useState<Modal | null>(null), [success, setSuccess] = useState(''), [exporting, setExporting] = useState(false);
  const [serviceMatReqs, setServiceMatReqs] = useState<ServiceMaterialRequest[]>([]);
  const [selectedServiceRequest, setSelectedServiceRequest] = useState<ServiceMaterialRequest | null>(null);
  const [serviceRequestsError, setServiceRequestsError] = useState('');
  const request = useRef(0);
  const stockPage = ['inventory', 'reorder'].includes(tab) ? page : 1;
  const effectiveLevel = tab === 'reorder' ? 'reorder' : tab === 'inventory' ? level : 'all';
  useEffect(() => {
    const id = ++request.current; setLoading(true); setError('');
    const timer = window.setTimeout(() => { erpApi.storeItems({ q, category, supplier, level: effectiveLevel, month, page: String(stockPage) }).then(result => { if (id !== request.current) return; setData(result); if (stockPage > 1 && !result.rows.length) setPage(Math.max(1, Math.ceil(result.total / 25))); }).catch(error => { if (id === request.current) setError(storeError(error)); }).finally(() => { if (id === request.current) setLoading(false); }); }, q.trim() ? 250 : 0);
    return () => { clearTimeout(timer); ++request.current; };
  }, [q, category, supplier, effectiveLevel, month, stockPage, revision]);
  useEffect(() => {
    let active = true; setLookupError(''); erpApi.storeLookups().then(result => { if (active) setLookups(result); }).catch(error => { if (active) setLookupError(storeError(error)); }); return () => { active = false; };
  }, [lookupRevision, revision]);
  useEffect(() => {
    let active = true, latest = 0;
    const load = () => {
      const requestId = ++latest;
      erpApi.storeServiceMaterialRequests().then(({ rows }) => {
        if (!active || requestId !== latest) return;
        setServiceMatReqs(rows);
        setServiceRequestsError('');
      }).catch(error => { if (active && requestId === latest) setServiceRequestsError(storeError(error)); });
    };
    load();
    const timer = window.setInterval(() => { if (!document.hidden) load(); }, 15000);
    window.addEventListener('focus', load);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', load); };
  }, [revision]);
  useEffect(() => {
    if (tab === 'inventory' || tab === 'reorder') return;
    let active = true; setListLoading(true); setListError('');
    const timer = setTimeout(() => {
      const params = { q, category, supplier, month, page: String(page), type: tab === 'history' ? subFilter : '', status: tab === 'purchases' ? subFilter || 'pending' : '' };
      const fetch = async () => {
        if (tab === 'history') { const result = await erpApi.storeMovements(params); return { kind: 'history' as const, rows: result.rows, total: result.total }; }
        if (tab === 'purchases') { const result = await erpApi.storePurchases(params); return { kind: 'purchases' as const, rows: result.rows, total: result.total }; }
        const result = await erpApi.storeHolders(params); return { kind: 'engineers' as const, rows: result.rows, total: result.total };
      };
      fetch().then(result => { if (!active) return; setList(result); setListTotal(result.total); if (page > 1 && !result.rows.length) setPage(Math.max(1, Math.ceil(result.total / 25))); }).catch(error => { if (active) setListError(storeError(error)); }).finally(() => { if (active) setListLoading(false); });
    }, q.trim() ? 250 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [tab, q, category, supplier, month, page, subFilter, revision]);
  const changeTab = (value: StoreTab) => { setTab(value); setPage(1); setSubFilter(''); };
  const chooseLevel = (value: string) => { changeTab('inventory'); setLevel(value); };
  const move = (itemId: string, preset: StoreMovePreset) => { setSuccess(''); setModal({ kind: 'move', itemId, preset }); };
  const saved = (message?: string) => { setModal(null); setSuccess(message || 'Saved. Stock balances, reorder suggestions and activity history are updated.'); setRevision(value => value + 1); };
  const report = async (print = false) => { if (exporting) return; setExporting(true); setError(''); try { const result = await erpApi.storeExport({ q, category, supplier, level: effectiveLevel }); await exportStock(result.rows, print); } catch (error) { setError(storeError(error)); } finally { setExporting(false); } };
  const number = (value?: number) => error || value === undefined ? '—' : value.toLocaleString('en-IN');
  const stockView = tab === 'inventory' || tab === 'reorder';
  const visibleTotal = stockView ? data?.total || 0 : listTotal;
  const contentLoading = stockView ? loading : listLoading;
  const contentError = stockView ? error : listError;
  const totals = data?.stats;
  return <section className="min-w-0 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700"><span className="h-2 w-2 rounded-full bg-emerald-600" />Stock, purchases and engineer inventory in one place.</p><div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap"><button className={storeButton + ' justify-center'} disabled={exporting} onClick={() => report(false)}>{exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Export stock</button><button className={storeButton + ' justify-center'} disabled={exporting} onClick={() => report(true)}><Printer className="h-4 w-4" />Print stock</button><button className={storePrimary + ' col-span-2 justify-center sm:col-span-1'} onClick={() => setModal({ kind: 'edit' })}><Plus className="h-4 w-4" />Add item</button></div></div>
    <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-2 sm:gap-3 xl:grid-cols-4 [&_.erp-directory-stat>p]:hidden">
      <button className="min-w-0 text-left" onClick={() => chooseLevel('all')}><DirectoryStat loading={loading} label="Store items" value={number(totals?.items)} icon={Warehouse} description="All items in this search/category" /></button>
      <button className="min-w-0 text-left" onClick={() => chooseLevel('low')}><DirectoryStat loading={loading} label="Low / out" value={number(totals?.low)} icon={AlertTriangle} tone="from-red-500 to-rose-700" description="At or below minimum stock" /></button>
      <button className="min-w-0 text-left" onClick={() => chooseLevel('high')}><DirectoryStat loading={loading} label="High / sufficient" value={number(totals?.high)} icon={CheckCircle2} tone="from-emerald-500 to-green-700" description="At or above target stock" /></button>
      <button className="min-w-0 text-left" onClick={() => changeTab('reorder')}><DirectoryStat loading={loading} label="Need to order" value={number(totals?.reorder)} icon={ShoppingCart} tone="from-amber-500 to-orange-700" description="Low items after pending purchases" /></button>
    </div>
    {!loading && !error && totals && <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-slate-300 bg-white/80 px-4 py-3 text-xs font-medium text-slate-700 sm:flex sm:flex-wrap sm:items-center sm:gap-x-5"><span>Store on hand: <strong className="text-slate-950">{number(totals.units)}</strong></span><span>Available: <strong className="text-emerald-900">{number(totals.available)}</strong></span><span>Reserved: <strong className="text-blue-900">{number(totals.reserved)}</strong></span><button className="font-semibold underline decoration-dotted" onClick={() => changeTab('engineers')}>With engineers: {number(totals.engineer)}</button><span className={totals.damaged ? 'font-semibold text-red-800' : ''}>Damaged: {number(totals.damaged)}</span><span className={totals.expired ? 'font-semibold text-red-800' : ''}>Expired: {number(totals.expired)}</span><span className="col-span-2 sm:col-span-auto">Stock value: <strong className="text-slate-950">{fmtMoney(totals.value)}</strong></span></div>}
    <div className="space-y-4 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm"><div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))_190px]">
      <div className="relative min-w-0"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" /><input aria-label="Search store items" maxLength={200} value={q} onChange={event => { setQ(event.target.value); setPage(1); }} placeholder="Search or scan SKU, item, brand, supplier..." className="min-h-11 w-full rounded-xl border border-slate-400 bg-white py-2 pl-10 pr-3 text-base text-slate-950 outline-none placeholder:text-slate-600 focus:border-amber-600 sm:text-sm" /></div>
      <CustomSelect ariaLabel="Store category" value={category} onChange={value => { setCategory(value); setPage(1); }} options={[{ value: '', label: 'All categories' }, ...Array.from(new Set([...lookups.categories, ...(category ? [category] : [])])).map(value => ({ value, label: value }))]} />
      <CustomSelect ariaLabel="Store supplier" value={supplier} onChange={value => { setSupplier(value); setPage(1); }} options={[{ value: '', label: 'All suppliers' }, ...Array.from(new Set([...(lookups.suppliers || []), ...(supplier ? [supplier] : [])])).map(value => ({ value, label: value }))]} />
      <CustomSelect ariaLabel="Stock level" disabled={!stockView || tab === 'reorder'} value={effectiveLevel} onChange={value => { setLevel(value); setPage(1); }} options={[{ value: 'all', label: 'All stock levels' }, { value: 'low', label: '🔴 Low / out of stock' }, { value: 'medium', label: '🟡 Medium stock' }, { value: 'high', label: '🟢 High / sufficient' }, { value: 'reorder', label: 'Needs reordering' }]} />
      <div className="flex min-w-0 items-center gap-2"><input aria-label="Stock report month" type="month" min="1900-01" max="9998-12" value={month} onChange={event => { setMonth(event.target.value); setPage(1); }} className="min-h-11 min-w-0 w-full rounded-xl border border-slate-400 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-amber-600" />{month && <button aria-label="All months" className="shrink-0 text-xs font-semibold text-slate-700 underline" onClick={() => { setMonth(''); setPage(1); }}>All</button>}</div>
    </div><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><p className="min-w-0 flex-1 text-[11px] font-medium leading-relaxed text-slate-600">Stock levels show current available quantity. Month filters the IN/OUT totals and movement history. Expired, damaged and reserved quantities are excluded from available stock.</p><button type="button" className={storeButton + ' shrink-0'} onClick={() => { setQ(''); setCategory(''); setSupplier(''); setLevel('all'); setMonth(''); changeTab('inventory'); }}>Reset filters</button></div></div>
    {(canAdjust || user.role === 'inventory') && <WorkshopStoreIndents lookups={lookups} onStockSaved={saved} />}
    {serviceRequestsError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">Service Call Material Requests: {serviceRequestsError} <button type="button" onClick={() => setRevision(value => value + 1)} className="font-bold underline">Retry</button></p>}
    {serviceMatReqs.length > 0 && (
      <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-amber-950">Service Call Material Requests ({serviceMatReqs.length} pending)</h3>
          </div>
        </div>
        <div className="mt-3 grid gap-2.5 md:grid-cols-2">
          {serviceMatReqs.map(req => (
            <div key={req._id || req.callId} className="flex flex-col justify-between gap-2 rounded-xl border border-amber-200 bg-white p-3">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-950">{req.customerName} {req.requestId ? <span className="font-mono text-[11px] text-slate-500">({req.requestId})</span> : null}</p>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">{req.status === 'Issued' ? 'Challan pending' : 'Requested'}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-600">Engineer: <strong className="text-slate-800">{req.engineerName || req.requestedBy || '?'}</strong>{req.equipmentName ? ` · ${req.equipmentName}` : ''}</p>
                <ul className="mt-2 space-y-1 text-xs text-slate-800">
                  {(req.items || []).map((it, idx) => (
                    <li key={idx} className="flex items-center justify-between rounded bg-slate-50 px-2 py-1">
                      <span className="font-medium">{it.name}</span>
                      <span className="font-bold text-slate-950">{it.qty} {it.unit || 'pcs'}</span>
                    </li>
                  ))}
                </ul>
                {req.note && <p className="mt-1.5 text-[11px] italic text-slate-600">Note: {req.note}</p>}
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  disabled={!req._id || !req.callId}
                  onClick={() => setSelectedServiceRequest(req)}
                  className={storePrimary + ' !min-h-9 !px-3 !text-xs'}
                >
                  <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                  Record Stock OUT
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    )}
    <div className="flex flex-wrap gap-2" role="group" aria-label="Store sections">{([{ key: 'inventory', label: 'Inventory', icon: Package }, { key: 'reorder', label: 'Reorder list', icon: ShoppingCart }] as const).map(({ key, label, icon: Icon }) => <button key={key} aria-pressed={tab === key} onClick={() => changeTab(key)} className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold shadow-sm ${tab === key ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'}`}><Icon className="h-4 w-4" />{label}{key === 'reorder' && !loading && totals ? <span className="rounded-md bg-amber-300 px-1.5 py-0.5 text-[10px] font-bold text-slate-900">{totals.reorder}</span> : null}</button>)}</div>
    {success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-900">{success}</p>}
    {lookupError && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">Engineer/product choices could not load. <button onClick={() => setLookupRevision(value => value + 1)} className="font-bold underline">Retry</button></p>}
    {tab === 'reorder' && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium leading-relaxed text-amber-950">Suggested order = target − available − pending purchase quantity. Record the supplier order here, then receive stock against it when it arrives.</p>}
    {tab === 'purchases' && <CustomSelect ariaLabel="Supplier order filter" className="w-full sm:w-56" value={subFilter || 'pending'} onChange={value => { setSubFilter(value); setPage(1); }} options={[{ value: 'pending', label: 'Pending / partially received' }, { value: 'all', label: 'All supplier orders' }]} />}
    {tab === 'history' && <CustomSelect ariaLabel="Movement history type" className="w-full sm:w-64" value={subFilter} onChange={value => { setSubFilter(value); setPage(1); }} options={[{ value: '', label: 'All movements & updates' }, ...Object.entries(movementLabels).map(([value, label]) => ({ value, label }))]} />}
    {contentError ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{contentError}<button className="ml-3 font-bold underline" onClick={() => setRevision(value => value + 1)}>Retry</button></p> : contentLoading ? <LoadingSkeleton layout="list" rows={5} label="Loading store records" /> : !visibleTotal ? <div className="rounded-3xl border border-slate-300 bg-white px-5 py-12 text-center"><Warehouse className="mx-auto h-10 w-10 text-slate-500" /><h3 className="mt-3 text-base font-bold text-slate-950">{tab === 'reorder' ? 'No items need reordering' : tab === 'engineers' ? 'No stock is pending with engineers' : tab === 'purchases' ? 'No supplier orders found' : tab === 'history' ? 'No movements in this period' : 'No stock items found'}</h3><p className="mx-auto mt-2 max-w-md text-sm text-slate-700">{tab === 'inventory' ? 'Add an item, then record an inward entry with its opening quantity or supplier invoice.' : 'Try another search, category or month where applicable.'}</p></div> : stockView && data ? <>
      <p className="text-xs font-semibold text-slate-700">{data.total} {tab === 'reorder' ? 'items to replenish' : 'stock items'}</p>
      <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-sm sm:hidden">
        {data.rows.map(item => {
          const qty = item.availableQuantity ?? item.quantity ?? 0;
          return (
            <button
              key={item._id}
              type="button"
              onClick={() => item._id && setModal({ kind: 'details', itemId: item._id })}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 active:bg-slate-100"
            >
              <span className="min-w-0 flex-1 break-words text-sm font-bold text-slate-900">{item.name}</span>
              <span className="flex shrink-0 items-center gap-2">
                <span className={`rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums ${qty <= 0 ? 'bg-rose-100 text-rose-800' : ['low', 'out'].includes(item.stockStatus || '') ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'}`}>
                  {qty} {item.unit || 'Units'}
                </span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </span>
            </button>
          );
        })}
      </div>
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-300 bg-white shadow-sm sm:block"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="border-b border-slate-300 bg-slate-100 text-xs font-bold text-slate-900"><tr>{(tab === 'reorder' ? ['Item / SKU', 'Stock level', 'Available / target', 'Already ordered', 'Order recommendation', 'Supplier', 'Actions'] : ['Item / SKU', 'Stock level', 'Available stock', 'Balances', 'Category / location', 'Supplier / reorder', 'Actions']).map(label => <th key={label} className="p-3.5">{label}</th>)}</tr></thead><tbody>{data.rows.map(item => <tr key={item._id} className={`border-b border-slate-200 last:border-0 ${['low', 'out'].includes(item.stockStatus || '') ? 'bg-rose-50/30' : item.stockStatus === 'high' ? 'bg-emerald-50/20' : 'bg-amber-50/20'}`}>
        <td data-label="Item / SKU" className="max-w-[240px] p-3.5"><div className="erp-mobile-value"><StockItemName item={item} />{item.importWarning && <p className="mt-2 rounded-lg border border-red-200 bg-red-50 p-2 text-xs font-semibold leading-5 text-red-800">{item.importWarning}</p>}</div></td>
        <td data-label="Stock level" className="p-3.5"><div className="erp-mobile-value"><StockBadge level={item.stockStatus} />{(item.expiredQuantity || 0) > 0 && <p className="mt-2 text-xs font-bold text-red-800">Expired: {item.expiredQuantity}</p>}{(item.damagedQuantity || 0) > 0 && <p className="mt-1 text-xs font-bold text-red-800">Damaged: {item.damagedQuantity}</p>}</div></td>
        <td data-label="Available stock" className="p-3.5"><div className="erp-mobile-value"><StockProgress item={item} /></div></td>
        <td data-label={tab === 'reorder' ? 'Already ordered' : 'Balances'} className="p-3.5"><div className="erp-mobile-value space-y-1 text-xs font-medium text-slate-700">{tab === 'reorder' ? <><p className="text-base font-bold text-blue-900">{item.pendingQuantity || 0} {item.unit}</p><p>Pending supplier receipt</p></> : <><p>On hand <strong>{item.quantity}</strong></p><p>Reserved <strong>{item.reservedQuantity || 0}</strong></p><p>With engineers <strong>{item.engineerQuantity || 0}</strong></p></>}</div></td>
        <td data-label={tab === 'reorder' ? 'Order recommendation' : 'Category / location'} className="p-3.5"><div className="erp-mobile-value">{tab === 'reorder' ? <><p className="text-lg font-bold text-red-800">{item.reorderQuantity} {item.unit}</p><p className="mt-1 text-xs font-medium text-slate-700">To reach target {item.targetStock}</p></> : <><p className="text-xs font-semibold text-slate-800">{item.category || 'Uncategorized'}</p><p className="mt-1 break-words text-xs text-slate-700">{item.location}</p><p className="mt-1 text-[10px] font-medium capitalize text-slate-600">{item.tracking || 'quantity'} tracking</p></>}</div></td>
        <td data-label="Supplier / reorder" className="max-w-[200px] p-3.5"><div className="erp-mobile-value"><p className="break-words text-xs font-semibold text-slate-800">{item.supplierName || 'No preferred supplier'}</p>{item.supplierPhone && <a href={'tel:' + item.supplierPhone.replace(/[^\d+]/g, '')} className="mt-1 inline-block text-xs font-semibold text-blue-800 underline">{item.supplierPhone}</a>}{tab !== 'reorder' && <p className="mt-2 text-xs font-semibold text-slate-700">{(item.reorderQuantity || 0) > 0 ? `Top-up: ${item.reorderQuantity} ${item.unit}` : item.pendingQuantity ? `Incoming: ${item.pendingQuantity} ${item.unit}` : 'Target covered'}</p>}</div></td>
        <td data-label="Actions" className="max-w-[290px] p-3.5"><div className="erp-mobile-value !flex flex-nowrap gap-2">{tab === 'reorder' ? <button className={storePrimary + ' !min-h-10 !px-3 !text-xs'} onClick={() => move(item._id!, { type: 'purchase_order', quantity: item.reorderQuantity })}><ShoppingCart className="h-3.5 w-3.5" />Order {item.reorderQuantity}</button> : <><button aria-label={`Stock inward ${item.name}`} className={storeButton + ' !border-emerald-300 !bg-emerald-50 !text-emerald-900'} onClick={() => move(item._id!, { type: 'inward' })}><ArrowDownLeft className="h-3.5 w-3.5" />IN</button><button aria-label={`Stock outward ${item.name}`} className={storeButton + ' !border-blue-300 !bg-blue-50 !text-blue-900'} onClick={() => move(item._id!, { type: 'outward' })}><ArrowUpRight className="h-3.5 w-3.5" />OUT</button><button className={storeButton} onClick={() => move(item._id!, { type: 'issue' })}>Stock entry</button></>}<button aria-label={`Details ${item.name}`} className={storeButton} onClick={() => setModal({ kind: 'details', itemId: item._id! })}><Eye className="h-3.5 w-3.5" /></button><button aria-label={`History ${item.name}`} className={storeButton} onClick={() => setModal({ kind: 'history', item })}><History className="h-3.5 w-3.5" /></button><button aria-label={`Edit ${item.name}`} className={storeButton} onClick={() => setModal({ kind: 'edit', item })}><Pencil className="h-3.5 w-3.5" /></button></div></td>
      </tr>)}</tbody></table></div>
    </> : tab === 'history' && list?.kind === 'history' ? <div className="grid min-w-0 gap-3 lg:grid-cols-2">{list.rows.map(movement => <StockLedgerEntry key={movement.itemId + '-' + movement.requestId} movement={movement} showItem />)}</div> : tab === 'engineers' && list?.kind === 'engineers' ? <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">{list.rows.map(row => <article key={row._id} className="rounded-2xl border border-slate-300 bg-white p-4 shadow-sm"><p className="text-sm font-bold text-slate-950">{row.engineerName}</p><p className="mt-1 break-words text-xs font-semibold text-slate-700">{row.itemName} · {row.sku}</p><p className="mt-4 text-2xl font-bold text-blue-950">{row.heldQuantity} <span className="text-sm">{row.unit} held</span></p><div className="mt-4 flex flex-wrap gap-2"><button className={storeButton} onClick={() => move(row.itemId, { type: 'return', engineerId: row.engineerId, recipient: row.engineerName })}>Unused return</button><button className={storeButton} onClick={() => move(row.itemId, { type: 'consume', engineerId: row.engineerId, recipient: row.engineerName })}>Record used</button><button className={storeButton} onClick={() => setModal({ kind: 'details', itemId: row.itemId })}>Details</button></div></article>)}</div> : tab === 'purchases' && list?.kind === 'purchases' ? <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">{list.rows.map(order => <article key={order.itemId + order.id} className="rounded-2xl border border-slate-300 bg-white p-4 shadow-sm"><p className="break-words text-sm font-bold text-slate-950">{order.reference}</p><p className="mt-1 break-words text-xs font-semibold text-slate-700">{order.itemName} · {order.sku}</p><p className="mt-2 text-xs font-medium text-slate-700">Supplier: <strong>{order.supplier}</strong></p><div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-700">{[['Ordered', order.quantity], ['Received', order.received], ['Pending', ['ordered', 'part_received'].includes(order.status) ? order.quantity - order.received : 0]].map(([label, value]) => <div key={label}><p>{label}</p><p className="mt-1 text-lg font-bold text-slate-950">{value}</p></div>)}</div><p className="mt-3 text-xs font-semibold capitalize text-slate-700">{order.status.replace(/_/g, ' ')}{order.expectedDate ? ` · Expected ${storeDate(order.expectedDate)}` : ''}</p>{order.expectedDate && order.expectedDate < storeToday() && ['ordered', 'part_received'].includes(order.status) && <p className="mt-2 text-xs font-bold text-red-800">Receipt overdue</p>}<div className="mt-4 flex flex-wrap gap-2">{['ordered', 'part_received'].includes(order.status) && <><button className={storePrimary + ' !text-xs'} onClick={() => move(order.itemId, { type: 'inward', purchaseOrderId: order.id, quantity: order.quantity - order.received, recipient: order.supplier })}>Receive stock</button><button className={storeButton + ' !text-red-800'} onClick={() => move(order.itemId, { type: 'purchase_cancel', purchaseOrderId: order.id, quantity: 0 })}>Cancel balance</button></>}<button className={storeButton} onClick={() => setModal({ kind: 'details', itemId: order.itemId })}>Item details</button></div></article>)}</div> : null}
    {visibleTotal > 25 && <div className="flex items-center justify-between gap-3 text-xs font-semibold text-slate-700"><p>Page {page} of {Math.ceil(visibleTotal / 25)}</p><div className="flex gap-2"><button className={storeButton} disabled={contentLoading || page === 1} onClick={() => setPage(value => value - 1)}><ChevronLeft className="h-4 w-4" />Previous</button><button className={storeButton} disabled={contentLoading || page * 25 >= visibleTotal} onClick={() => setPage(value => value + 1)}>Next<ChevronRight className="h-4 w-4" /></button></div></div>}
    {modal?.kind === 'edit' && <StoreItemDialog initial={modal.item} lookups={lookups} onClose={() => setModal(null)} onSaved={saved} />}
    {modal?.kind === 'move' && <StoreMovementDialog itemId={modal.itemId} preset={modal.preset} lookups={lookups} canAdjust={canAdjust} onClose={() => setModal(null)} onSaved={saved} />}
    {selectedServiceRequest?._id && <StoreRequestDispatchDialog
      requestId={selectedServiceRequest._id} customerName={selectedServiceRequest.customerName} equipmentName={selectedServiceRequest.equipmentName}
      recipient={selectedServiceRequest.engineerName || selectedServiceRequest.requestedBy || selectedServiceRequest.customerName}
      requestedAt={selectedServiceRequest.requestedAt}
      items={selectedServiceRequest.items.map(item => `${item.name} × ${item.qty}${item.note ? ` · ${item.note}` : ''}`).join('\n')}
      link={{ serviceRequest: { callId: selectedServiceRequest.callId, key: selectedServiceRequest.dispatchKey || selectedServiceRequest._id, customerName: selectedServiceRequest.customerName } }}
      lookups={lookups} onClose={() => setSelectedServiceRequest(null)} onStockSaved={saved}
      onRelease={() => {
        setServiceMatReqs(rows => rows.filter(row => row._id !== selectedServiceRequest._id));
        setSelectedServiceRequest(null);
        saved('Material issue and delivery challan recorded.');
      }}
    />}
    {modal?.kind === 'history' && <StoreHistoryDialog item={modal.item} onClose={() => setModal(null)} />}
    {modal?.kind === 'details' && <StoreDetailsDialog itemId={modal.itemId} onClose={() => setModal(null)} onMove={preset => move(modal.itemId, preset)} onHistory={item => setModal({ kind: 'history', item })} />}
  </section>;
}
