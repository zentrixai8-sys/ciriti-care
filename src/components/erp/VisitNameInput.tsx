import React, { useEffect, useId, useState } from 'react';
import { Building2, User, Plus, Loader2 } from 'lucide-react';
import { erpApi } from './erpApi';

type Suggestion = { name: string; doctorName: string; address: string };
export function VisitNameInput({ kind, value, company = '', onChange, onSelect, className = '' }: {
  kind: 'company' | 'doctor'; value: string; company?: string; onChange: (value: string) => void;
  onSelect: (suggestion: Suggestion) => void; className?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false), [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<Suggestion[]>([]), [error, setError] = useState('');
  const [active, setActive] = useState(-1);
  const labelOf = (row: Suggestion) => kind === 'company' ? row.name : row.doctorName;
  useEffect(() => {
    let alive = true;
    setRows([]); setError(''); setActive(-1);
    if (!open || !value.trim()) { setLoading(false); return; }
    setLoading(true);
    const timer = window.setTimeout(() => {
      erpApi.visitSuggestions(kind, value.trim(), company).then(result => { if (alive) setRows(result.rows); }).catch(() => { if (alive) setError('Suggestions unavailable. You can still type and save a name.'); }).finally(() => { if (alive) setLoading(false); });
    }, 250);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [kind, value, company, open]);
  useEffect(() => { if (active >= 0) document.getElementById(id + '-' + active)?.scrollIntoView({ block: 'nearest' }); }, [active, id]);
  const choose = (row: Suggestion) => { onSelect(row); setOpen(false); };
  const newName = !loading && !error && !rows.some(row => labelOf(row).trim().toLowerCase() === value.trim().toLowerCase());
  const Icon = kind === 'company' ? Building2 : User;
  return <div className={`min-w-0 ${className}`} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false); }}>
    <input value={value} maxLength={200} autoComplete="off" role="combobox" aria-label={kind === 'company' ? 'Company / hospital name' : 'Doctor name'} aria-expanded={open && !!value.trim()} aria-controls={open && value.trim() ? id : undefined} aria-autocomplete="list" aria-activedescendant={active >= 0 ? id + '-' + active : undefined} placeholder={kind === 'company' ? 'Company / hospital name' : 'Doctor name'} onFocus={() => setOpen(true)} onChange={event => { onChange(event.target.value); setOpen(true); }} onKeyDown={event => {
      if (event.key === 'Escape' && open) { event.preventDefault(); event.stopPropagation(); setOpen(false); }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setOpen(true); if (rows.length) setActive(index => (index + (event.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length); }
      if (event.key === 'Enter') { event.preventDefault(); if (open && active >= 0 && rows[active]) choose(rows[active]); else setOpen(false); }
    }} className="min-h-11 w-full min-w-0 rounded-xl border border-slate-400 bg-white px-3 py-2 text-base text-slate-800 outline-none focus:border-amber-600 sm:text-sm" />
    {open && value.trim() && <div className="mt-1 overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
      <div id={id} role="listbox" aria-label={kind === 'company' ? 'Existing companies / hospitals' : 'Existing doctors'} data-lenis-prevent className="max-h-44 overflow-y-auto overscroll-contain">
        {loading && <p role="status" className="flex items-center gap-2 px-3 py-3 text-xs text-slate-600"><Loader2 className="h-3.5 w-3.5 animate-spin" />Searching existing names...</p>}
        {error && <p role="status" className="px-3 py-3 text-xs text-slate-600">{error}</p>}
        {!loading && rows.map((row, index) => <button key={labelOf(row)} id={id + '-' + index} type="button" role="option" aria-selected={active === index} tabIndex={-1} onMouseDown={event => event.preventDefault()} onClick={() => choose(row)} className={`flex w-full items-start gap-2 border-b border-slate-100 px-3 py-2.5 text-left last:border-0 hover:bg-amber-50 ${active === index ? 'bg-amber-100' : ''}`}><Icon className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" /><span className="min-w-0"><span className="block break-words text-xs font-semibold text-slate-900">{labelOf(row)}</span><span className="mt-0.5 block break-words text-[11px] text-slate-600">{kind === 'doctor' ? row.name : row.address || 'Existing entry'}</span></span></button>)}
      </div>
      {newName && <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => setOpen(false)} className="flex w-full items-center gap-2 bg-amber-50 px-3 py-2.5 text-left text-xs font-semibold text-amber-900"><Plus className="h-4 w-4 shrink-0" /><span className="break-words">Use new name: {value.trim()}</span></button>}
    </div>}
  </div>;
}
