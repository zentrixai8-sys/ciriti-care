import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { LoadingSkeleton } from './LoadingSkeleton';
import { moduleField } from './ModuleDialog';

interface LookupResult<T> { rows: T[]; exactMatchId?: string | null; hasMore?: boolean }
const lookupCache = new WeakMap<object, Map<string, { at: number; result: LookupResult<unknown> }>>();
const CACHE_TTL_MS = 60_000;

export function CallLookup<T extends { _id: string }>({ label, value, onChange, onSelect, load, renderOption, optionLabel, placeholder, emptyText, disabled, required, maxLength = 250, autoResolve = false, lookupWhileClosed = false, onSearching, allowManualEntry = false }: {
  label: string; value: string; onChange: (value: string) => void; onSelect: (option: T) => void;
  load: (query: string) => Promise<LookupResult<T>>; renderOption: (option: T) => React.ReactNode;
  optionLabel: (option: T) => string; placeholder: string; emptyText: string;
  disabled?: boolean; required?: boolean; maxLength?: number; autoResolve?: boolean;
  lookupWhileClosed?: boolean; onSearching?: (busy: boolean) => void; allowManualEntry?: boolean;
}) {
  const id = useId(), root = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  const completed = useRef<{ value: string; load: typeof load; retry: number } | null>(null);
  const [open, setOpen] = useState(false), [rows, setRows] = useState<T[]>([]), [loading, setLoading] = useState(false), [error, setError] = useState(''), [retry, setRetry] = useState(0), [active, setActive] = useState(-1), [hasMore, setHasMore] = useState(false);
  const select = (option: T) => { onSelect(option); setOpen(false); setError(''); };
  useEffect(() => {
    if (disabled || (!open && !(lookupWhileClosed && value.trim()))) return;
    if (!open && completed.current?.value === value && completed.current.load === load && completed.current.retry === retry) return;
    const key = value.trim().toLowerCase();
    const fnCache = lookupCache.get(load);
    const cached = retry === 0 ? fnCache?.get(key) : undefined;
    if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
      const result = cached.result as LookupResult<T>;
      setRows(result.rows); setHasMore(!!result.hasMore); setError(''); setLoading(false); onSearching?.(false);
      completed.current = { value, load, retry };
      const exact = autoResolve && value.trim() && result.exactMatchId ? result.rows.find(row => row._id === result.exactMatchId) : undefined;
      if (exact) select(exact);
      return;
    }
    let alive = true; setLoading(true); setError(''); setActive(-1); onSearching?.(true);
    const timer = window.setTimeout(() => {
      load(value).then(result => {
        if (!alive) return;
        let map = lookupCache.get(load);
        if (!map) { map = new Map(); lookupCache.set(load, map); }
        map.set(key, { at: Date.now(), result });
        setRows(result.rows); setHasMore(!!result.hasMore);
        const exact = autoResolve && value.trim() && result.exactMatchId ? result.rows.find(row => row._id === result.exactMatchId) : undefined;
        if (exact) select(exact);
      }).catch(err => { if (alive) setError(err instanceof Error ? err.message : 'Could not load matches. Please try again.'); })
        .finally(() => { if (alive) { completed.current = { value, load, retry }; setLoading(false); onSearching?.(false); } });
    }, value.trim() ? 120 : 0);
    return () => { alive = false; clearTimeout(timer); setLoading(false); onSearching?.(false); };
  }, [open, value, load, retry, disabled, autoResolve, lookupWhileClosed, onSearching]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  useEffect(() => { if (active >= 0) document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' }); }, [active, id]);
  return <div ref={root} className="relative min-w-0" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false); }}>
    <label htmlFor={id} className="text-xs font-semibold text-slate-800">{label}{required ? ' *' : ''}</label>
    <div className="relative">
      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
      <input ref={input} id={id} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={open ? `${id}-options` : undefined} aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined} required={required} disabled={disabled} maxLength={maxLength} value={value} autoComplete="off" placeholder={placeholder} className={moduleField + ' pl-9 pr-10'}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onChange={event => { onChange(event.target.value); setOpen(true); }} onKeyDown={event => {
          if (event.key === 'Escape' && open) { event.preventDefault(); event.stopPropagation(); setOpen(false); }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setOpen(true); if (!loading && rows.length) setActive(index => event.key === 'ArrowDown' ? Math.min(index + 1, rows.length - 1) : index < 0 ? rows.length - 1 : Math.max(0, index - 1)); }
          if (event.key === 'Enter' && open) {
            event.preventDefault();
            if (allowManualEntry && active < 0) setOpen(false);
            else if (!loading && rows.length) select(rows[active < 0 ? 0 : active]);
          }
        }} />
      <button type="button" disabled={disabled} aria-label={`Show ${label.toLowerCase()} options`} aria-expanded={open} tabIndex={-1} onClick={() => { setOpen(!open); if (!open) input.current?.focus(); }} className="absolute inset-y-1 right-1 flex w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"><ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} /></button>
    </div>
    {open && <div id={`${id}-options`} role="listbox" aria-label={`${label} matches`} data-lenis-prevent className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto overscroll-contain rounded-xl border border-slate-300 bg-white shadow-xl">
      {loading ? <LoadingSkeleton rows={2} label={`Loading ${label.toLowerCase()}`} className="p-2" /> : error ? <div role="alert" className="p-3 text-xs text-red-800">{error}<button type="button" onClick={() => setRetry(value => value + 1)} className="ml-2 min-h-8 font-semibold underline">Retry</button></div> : !rows.length ? <p role="status" className="p-3 text-xs leading-5 text-slate-600">{emptyText}</p> : rows.map((row, index) => <button id={`${id}-${index}`} key={row._id} type="button" role="option" aria-selected={active === index} aria-label={optionLabel(row)} onMouseDown={event => event.preventDefault()} onClick={() => select(row)} className={`block w-full border-b border-slate-100 px-3 py-2.5 text-left last:border-0 ${active === index ? 'bg-amber-50' : 'hover:bg-slate-50'}`}>{renderOption(row)}</button>)}
      {hasMore && !loading && !error && <p className="border-t border-slate-200 p-2 text-[11px] text-slate-600">More matches available. Type more of the S/N to narrow the list.</p>}
    </div>}
    {!open && loading && <p role="status" className="mt-1 text-[11px] text-slate-600">Looking up S/N...</p>}
    {!open && error && <p role="alert" className="mt-1 text-xs text-red-800">{error}<button type="button" onClick={() => setRetry(value => value + 1)} className="ml-2 min-h-8 font-semibold underline">Retry lookup</button></p>}
  </div>;
}
