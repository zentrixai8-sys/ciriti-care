import { LoadingSkeleton } from './LoadingSkeleton';
import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Loader2, Package, Search } from 'lucide-react';
import { erpApi, fmtMoney, type ProductOption } from './erpApi';

export function OrderProductPicker({ value, selectedId, onSelect, disabled, source = 'catalog' }: { value: string; selectedId: string; onSelect: (product: ProductOption) => void; disabled: boolean; source?: 'catalog' | 'quotation' }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [active, setActive] = useState(-1);
  const [retry, setRetry] = useState(0);
  const root = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    let alive = true; setLoading(true); setError(''); setActive(-1);
    const timer = window.setTimeout(() => {
      const search = source === 'quotation' ? erpApi.searchQuotationProducts : erpApi.searchOrderProducts;
      search(query).then((result) => { if (alive) setRows(result.rows); }).catch(() => { if (alive) { setRows([]); setError('Could not load products.'); } }).finally(() => { if (alive) setLoading(false); });
    }, 200);
    return () => { alive = false; clearTimeout(timer); };
  }, [open, query, retry, source]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  const pick = (product: ProductOption) => { onSelect(product); setOpen(false); setQuery(''); trigger.current?.focus(); };
  return <div ref={root} className="min-w-0">
    <button ref={trigger} type="button" disabled={disabled} aria-label={value ? `Change product: ${value}` : 'Select product'} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`} onClick={() => { setOpen(!open); setQuery(''); }} className={`flex min-h-11 w-full items-center gap-2 rounded-xl border bg-white px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-amber-200 ${open ? 'border-amber-400' : 'border-slate-400'}`}><Package className="h-4 w-4 shrink-0 text-[#9a7b26]" /><span className={`min-w-0 flex-1 break-words text-sm ${value ? 'font-semibold text-slate-800' : 'text-slate-600'}`}>{value || 'Select a product'}</span><ChevronDown className={`h-4 w-4 shrink-0 text-slate-600 transition-transform ${open ? 'rotate-180' : ''}`} /></button>
    {open && <div className="mt-2 overflow-hidden rounded-xl border border-[#e5d7a4] bg-white shadow-sm">
      <div className="relative border-b border-slate-200"><Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-600" /><input ref={input} autoFocus role="combobox" aria-label="Search catalog products" aria-expanded={true} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or product code" onKeyDown={(event) => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false); }
        if (event.key === 'ArrowDown') { event.preventDefault(); setActive((index) => Math.min(index + 1, rows.length - 1)); }
        if (event.key === 'ArrowUp') { event.preventDefault(); setActive((index) => Math.max(index - 1, 0)); }
        if (event.key === 'Enter') { event.preventDefault(); if (!loading && active >= 0 && rows[active]) pick(rows[active]); }
      }} className="min-h-11 w-full bg-transparent py-2 pl-9 pr-3 text-base text-slate-700 outline-none sm:text-sm" /></div>
      <div id={`${id}-list`} role="listbox" aria-label="Catalog products" className="max-h-44 overflow-y-auto overscroll-contain">
        {loading ? <LoadingSkeleton rows={3} label="Loading products" /> : error ? <div role="alert" className="p-3 text-xs text-red-600">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-2 min-h-8 font-semibold underline">Retry</button></div> : !rows.length ? <p className="p-4 text-xs text-slate-600">No products found. Try another search.</p> : rows.map((product, index) => <button id={`${id}-${index}`} key={product._id} type="button" role="option" aria-selected={product._id === selectedId} onClick={() => pick(product)} className={`flex min-h-12 w-full items-center justify-between gap-2 border-b border-slate-50 px-3 py-2.5 text-left last:border-0 hover:bg-amber-50 ${active === index || product._id === selectedId ? 'bg-[#fff7dc]' : 'bg-white'}`}><span className="min-w-0"><span className="block break-words text-xs font-semibold text-slate-800">{product.productName}</span><span className="mt-1 block text-[11px] text-slate-600">{product.productCode ? `${product.productCode} · ` : ''}{fmtMoney(product.unitPrice)} · GST {product.gstRate || 0}%</span></span>{product._id === selectedId && <Check className="h-4 w-4 shrink-0 text-amber-700" />}</button>)}
      </div>
    </div>}
  </div>;
}
