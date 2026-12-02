import React from 'react';
import type { StockLevel, StockMovement, StoreItem } from './storeTypes';
import { ArrowDownLeft, ArrowUpRight, Download, ExternalLink, Package } from 'lucide-react';
import { downloadStoreChallan } from './storeChallanPdf';
export const storeButton = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45';
export const storePrimary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-amber-300 shadow-sm hover:bg-slate-800 disabled:opacity-50';
export const stockLabels: Record<StockLevel, string> = { out: 'Out of stock', low: 'Low stock', medium: 'Medium stock', high: 'High / sufficient' };
export const stockColors: Record<StockLevel, string> = { out: 'border-rose-300 bg-rose-100 text-rose-900', low: 'border-red-300 bg-red-50 text-red-800', medium: 'border-amber-300 bg-amber-50 text-amber-900', high: 'border-emerald-300 bg-emerald-50 text-emerald-900' };
export const movementLabels: Record<string, string> = { inward: 'Stock inward', outward: 'Stock outward / dispatch', issue: 'Issue to engineer', return: 'Unused return', consume: 'Used on service', damage: 'Mark damaged', supplier_return: 'Return to supplier', transfer: 'Location transfer', reserve: 'Reserve for Sales Order', release: 'Release reservation', adjust: 'Physical stock count', purchase_order: 'Order stock from supplier', purchase_cancel: 'Cancel pending order', item_created: 'Item created', item_updated: 'Item details updated' };
export const storeToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const storeDate = (value?: string) => value ? new Date(value.slice(0, 10) + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
export const storeTime = (value?: string) => value ? new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
export const storeError = (error: unknown) => error instanceof Error ? error.message : 'Could not complete the request.';
export function StockBadge({ level = 'out' }: { level?: StockLevel }) { return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold ${stockColors[level]}`}><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />{stockLabels[level]}</span>; }
export function StockItemName({ item }: { item: StoreItem }) { return <div className="flex min-w-0 items-center gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">{item.imageUrl ? <img alt="" src={item.imageUrl} className="h-full w-full object-contain" loading="lazy" /> : <Package className="h-5 w-5 text-slate-600" />}</span><div className="min-w-0"><p className="break-words text-sm font-bold text-slate-950">{item.name}</p><p className="mt-1 break-all font-mono text-[11px] font-semibold text-slate-600">{item.sku}{item.brand ? ` · ${item.brand}` : ''}</p></div></div>; }
export function StockProgress({ item }: { item: StoreItem }) {
  const available = item.availableQuantity ?? item.quantity, target = item.targetStock || Math.max(item.minStock * 2, item.minStock + 1), level = item.stockStatus || (available <= item.minStock ? 'low' : 'high');
  return <div className="min-w-[130px]"><div className="flex items-baseline gap-1"><span className={`text-xl font-bold tabular-nums ${['out', 'low'].includes(level) ? 'text-red-800' : level === 'medium' ? 'text-amber-900' : 'text-emerald-900'}`}>{available.toLocaleString('en-IN')}</span><span className="text-xs font-semibold text-slate-600">{item.unit} available</span></div><div className="relative mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200"><div style={{ width: `${Math.min(100, available / target * 100)}%` }} className={`h-full rounded-full ${['out', 'low'].includes(level) ? 'bg-red-600' : level === 'medium' ? 'bg-amber-500' : 'bg-emerald-600'}`} /></div><p className="mt-1.5 text-[10px] font-medium text-slate-600">Min {item.minStock} · Target {target}</p></div>;
}
export function StockLedgerEntry({ movement, showItem = false }: { movement: StockMovement; showItem?: boolean }) {
  const delta = movement.delta || 0;
  const [downloadError, setDownloadError] = React.useState('');
  const download = async () => {
    setDownloadError('');
    try { await downloadStoreChallan(movement); }
    catch { setDownloadError('Could not download the delivery challan. Please try again.'); }
  };
  return <article className="rounded-2xl border border-slate-300 bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm font-bold text-slate-950">{movementLabels[movement.type] || movement.type}</p>{showItem && <p className="mt-1 break-words text-xs font-semibold text-slate-700">{movement.itemName} · {movement.sku}</p>}<p className="mt-1 text-[11px] font-medium text-slate-600">{storeTime(movement.createdAt)} · {movement.createdByName || 'Staff'}</p></div><span className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-sm font-bold ${delta > 0 ? 'bg-emerald-50 text-emerald-900' : delta < 0 ? 'bg-red-50 text-red-800' : 'bg-slate-100 text-slate-800'}`}>{delta > 0 ? <ArrowDownLeft className="h-4 w-4" /> : delta < 0 ? <ArrowUpRight className="h-4 w-4" /> : null}{delta > 0 ? '+' : ''}{delta} {movement.unit || ''}</span></div>
    <p className="mt-3 break-words text-xs font-semibold text-slate-800">{movement.referenceLabel || movement.reference}</p>{movement.referenceLabel && <p className="mt-1 text-xs text-slate-700">Reference: {movement.reference}</p>}
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700">{movement.recipient && <p>To / from: <strong>{movement.recipient}</strong></p>}{movement.location && <p>Location: {movement.location}{movement.toLocation ? ` → ${movement.toLocation}` : ''}</p>}{['consume', 'reserve', 'release', 'purchase_order'].includes(movement.type) && <p>Quantity: <strong>{movement.quantity}</strong></p>}</div>
    {movement.notes && <p className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-2 text-xs leading-relaxed text-slate-700">{movement.notes}</p>}
    {!!movement.allocations?.length && <details className="mt-2 text-xs text-slate-700"><summary className="cursor-pointer font-semibold">Serial / batch / allocation details</summary><ul className="mt-2 space-y-1">{movement.allocations.map((part, i) => <li key={i} className="break-all">{part.serialNumber ? `S/N ${part.serialNumber}` : part.batchNumber ? `Batch ${part.batchNumber}` : part.location} · Qty {part.quantity}{part.expiryDate ? ` · Exp ${storeDate(part.expiryDate)}` : ''}</li>)}</ul></details>}
    {typeof movement.afterQuantity === 'number' && <p className="mt-3 border-t border-slate-200 pt-2 text-[11px] font-semibold text-slate-700">Store balance: {movement.afterQuantity}{typeof movement.afterAvailable === 'number' ? ` · Available: ${movement.afterAvailable}` : ''}</p>}
    {movement.attachmentUrl && <a className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-xs font-bold text-blue-800 underline" target="_blank" rel="noreferrer" href={movement.attachmentUrl}>View attachment<ExternalLink className="h-3 w-3" /></a>}
    {movement.challan && <div className="mt-3">
      <button type="button" onClick={() => void download()} className={storeButton}><Download aria-hidden="true" className="h-4 w-4" /> Delivery challan</button>
      {downloadError && <p role="alert" className="mt-2 text-xs text-red-800">{downloadError}</p>}
    </div>}
  </article>;
}
