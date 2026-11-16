import React, { useRef } from 'react';
import { ChevronRight } from 'lucide-react';

export interface QuickAction<T extends string> {
  key: T;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}


export function QuickActions<T extends string>({ actions, onGo }: { actions: QuickAction<T>[]; onGo: (page: T) => void }) {
  const row = useRef<HTMLDivElement>(null);
  if (!actions.length) return null;
  return <section aria-labelledby="quick-actions-title" className="min-w-0">
    <div className="mb-1 flex items-center justify-between">
      <h3 id="quick-actions-title" className="text-xs font-bold text-slate-900">Quick actions</h3>
      <button type="button" aria-label="Scroll quick actions" onClick={() => row.current?.scrollBy({ left: 220, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })} className="flex h-7 w-7 items-center justify-center text-slate-600 hover:text-teal-700"><ChevronRight className="h-3.5 w-3.5" /></button>
    </div>
    <div ref={row} role="navigation" aria-label="Quick access to your pages" className="flex snap-x snap-proximity gap-3 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {actions.map(({ key, label, icon: Icon }) => <button type="button" key={key} title={label} onClick={() => onGo(key)} className="group flex w-16 shrink-0 snap-start flex-col items-center gap-1.5 rounded-lg bg-transparent py-1 text-center focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal-600">
        <span className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-slate-300 bg-slate-200 text-slate-900 transition-colors group-hover:bg-slate-200/70 group-active:bg-teal-50"><Icon className="h-5 w-5" /></span>
        <span className="flex min-h-6 items-center justify-center text-[11px] font-semibold leading-4 text-slate-800">{label}</span>
      </button>)}
    </div>
  </section>;
}
