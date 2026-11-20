import React, { useState, useRef, useEffect, useId } from 'react';
import { ChevronDown, Search } from 'lucide-react';

interface Option { value: string; label: string; disabled?: boolean }
interface CustomSelectProps {
  value: string; onChange: (value: string) => void; options: Option[];
  placeholder?: string; className?: string; disabled?: boolean; ariaLabel?: string; triggerClassName?: string;
  constrainMenu?: boolean;
}
export const CustomSelect: React.FC<CustomSelectProps> = ({ value, onChange, options, placeholder = 'Select an option', className = 'w-full', disabled = false, ariaLabel, triggerClassName, constrainMenu = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const [position, setPosition] = useState<'bottom' | 'top'>('bottom');
  const [menuHeight, setMenuHeight] = useState(208);
  const containerRef = useRef<HTMLDivElement>(null), buttonRef = useRef<HTMLButtonElement>(null), inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const filtered = options.filter(option => option.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const close = (focus = false) => { setIsOpen(false); if (focus) buttonRef.current?.focus(); };
  const choose = (option: Option) => { if (option.disabled) return; onChange(option.value); close(true); };
  const open = () => { if (disabled) return; setQuery(''); setActive(-1); setIsOpen(true); };
  useEffect(() => {
    if (!isOpen) return;
    const outside = (event: MouseEvent) => { if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false); };
    document.addEventListener('mousedown', outside);
    let canAlign = true;
    const place = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      if (!constrainMenu) { setPosition(window.innerHeight - rect.bottom < 300 && rect.top > window.innerHeight - rect.bottom ? 'top' : 'bottom'); return; }
      // A dialog's scrolling body can clip a menu even when the viewport has room.
      let top = window.visualViewport?.offsetTop || 0;
      let bottom = top + (window.visualViewport?.height || window.innerHeight);
      for (let parent = containerRef.current?.parentElement; parent; parent = parent.parentElement) {
        if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(parent).overflowY)) {
          const bounds = parent.getBoundingClientRect();
          top = Math.max(top, bounds.top + parent.clientTop);
          bottom = Math.min(bottom, bounds.top + parent.clientTop + parent.clientHeight);
        }
      }
      const above = Math.max(0, rect.top - top - 8), below = Math.max(0, bottom - rect.bottom - 8);
      if (canAlign && Math.max(above, below) < 144) {
        canAlign = false;
        buttonRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
        place();
        return;
      }
      const upwards = below < 272 && above > below;
      setPosition(upwards ? 'top' : 'bottom');
      setMenuHeight(Math.min(208, Math.max(0, (upwards ? above : below) - 64)));
    };
    place();
    inputRef.current?.focus({ preventScroll: constrainMenu });
    if (constrainMenu) {
      window.addEventListener('scroll', place, true);
      window.addEventListener('resize', place);
      window.visualViewport?.addEventListener('resize', place);
      window.visualViewport?.addEventListener('scroll', place);
    }
    return () => {
      document.removeEventListener('mousedown', outside);
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
      window.visualViewport?.removeEventListener('resize', place);
      window.visualViewport?.removeEventListener('scroll', place);
    };
  }, [isOpen, constrainMenu]);
  useEffect(() => { if (disabled) setIsOpen(false); }, [disabled]);
  useEffect(() => { setActive(-1); }, [query]);
  useEffect(() => { if (active >= 0) document.getElementById(id + '-' + active)?.scrollIntoView({ block: 'nearest' }); }, [active, id]);
  return <div ref={containerRef} className={`relative ${className}`} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) close(); }} onKeyDown={(event) => {
    if (event.key === 'Escape' && isOpen) { event.preventDefault(); event.stopPropagation(); close(true); }
  }}>
    <button ref={buttonRef} type="button" disabled={disabled} aria-label={ariaLabel} aria-expanded={isOpen} aria-haspopup="listbox" aria-controls={isOpen ? id : undefined} onClick={() => isOpen ? close() : open()} onKeyDown={(event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); open(); }
      else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && event.key !== ' ') { open(); setQuery(event.key); }
    }} className={triggerClassName ? `flex w-full items-center justify-between gap-2 ${triggerClassName}` : 'flex w-full items-center justify-between gap-2 rounded-xl border border-slate-400 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 shadow-sm outline-none hover:border-slate-500 focus:border-amber-600 focus:ring-2 focus:ring-amber-100 disabled:cursor-not-allowed disabled:opacity-60'}>
      <span className="truncate">{options.find(option => option.value === value)?.label || placeholder}</span><ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
    </button>
    {isOpen && <div className={`absolute left-0 z-[60] w-full min-w-[180px] overflow-hidden rounded-xl border border-slate-300 bg-white shadow-lg ${position === 'bottom' ? 'top-full mt-1' : 'bottom-full mb-1'}`}>
      <div className="relative border-b border-slate-200 p-2"><Search aria-hidden="true" className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" /><input ref={inputRef} value={query} onChange={event => setQuery(event.target.value)} role="combobox" aria-label={`Search ${ariaLabel || placeholder}`} aria-expanded={true} aria-controls={id} aria-autocomplete="list" aria-activedescendant={active >= 0 ? id + '-' + active : undefined} placeholder="Type to search..." autoComplete="off" className="min-h-10 w-full rounded-lg border border-slate-400 bg-white py-2 pl-9 pr-2 text-base font-normal text-slate-900 placeholder:text-slate-600 outline-none focus:border-amber-600 sm:text-sm" onKeyDown={event => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault(); const direction = event.key === 'ArrowDown' ? 1 : -1;
          let next = active; for (let step = 0; step < filtered.length; step++) { next = (next + direction + filtered.length) % filtered.length; if (!filtered[next].disabled) { setActive(next); break; } }
        } else if (event.key === 'Enter') { event.preventDefault(); const option = filtered[active] || filtered.find(option => !option.disabled); if (option) choose(option); }
      }} /></div>
      <div id={id} role="listbox" aria-label={ariaLabel || placeholder} data-lenis-prevent style={constrainMenu ? { maxHeight: menuHeight } : undefined} className="erp-slim-scroll max-h-52 overflow-y-auto overscroll-contain">
        {filtered.map((option, index) => <button key={option.value} id={id + '-' + index} type="button" role="option" tabIndex={-1} disabled={option.disabled} aria-selected={value === option.value} onMouseDown={event => event.preventDefault()} onClick={() => choose(option)} className={`w-full px-3 py-2.5 text-left text-sm font-medium disabled:opacity-50 ${value === option.value ? 'bg-[#2b2b2b] text-white' : active === index ? 'bg-amber-100 text-slate-900' : 'text-slate-800 hover:bg-slate-100'}`}>{option.label}</button>)}
        {!filtered.length && <p role="status" className="px-3 py-4 text-sm font-normal text-slate-600">No options found.</p>}
      </div>
    </div>}
  </div>;
};

// Compatibility wrapper for option-based controls using the shared searchable dropdown.
export function SearchableSelect({ children, value, onChange, className, disabled, 'aria-label': ariaLabel }: {
  children: React.ReactNode; value: string; onChange: (value: string) => void; className?: string; disabled?: boolean; 'aria-label'?: string;
}) {
  const options: Option[] = [];
  const text = (node: React.ReactNode): string => React.Children.toArray(node).map(child => React.isValidElement<{ children?: React.ReactNode }>(child) ? text(child.props.children) : String(child)).join('');
  const collect = (nodes: React.ReactNode) => React.Children.forEach(nodes, child => {
    if (!React.isValidElement<{ value?: string; disabled?: boolean; children?: React.ReactNode }>(child)) return;
    if (child.type === 'option') options.push({ value: child.props.value ?? text(child.props.children), label: text(child.props.children), disabled: child.props.disabled });
    else collect(child.props.children);
  });
  collect(children);
  return <CustomSelect value={value} onChange={onChange} options={options} disabled={disabled} ariaLabel={ariaLabel} className="w-full min-w-0" triggerClassName={className} />;
}
