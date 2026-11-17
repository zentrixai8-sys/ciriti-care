import React from 'react';

export function SkeletonBlock({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={'erp-skeleton shrink-0 rounded-md ' + (className.split(/\s+/).includes('block') ? '' : 'inline-block ') + className} />;
}

// Placeholders only: no fetching, timers, or changes to the loaded page.
export function LoadingSkeleton({ layout = 'list', rows = 5, label = 'Loading records', className = '' }: {
  layout?: 'list' | 'cards' | 'products' | 'details'; rows?: number; label?: string; className?: string;
}) {
  const cards = layout === 'cards' || layout === 'products';
  return <div role="status" aria-label={label} aria-busy="true" className={'min-w-0 ' + (cards ? 'grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 ' : 'space-y-3 ') + className}>
    <span className="sr-only">{label}...</span>
    {Array.from({ length: rows }, (_, i) => <div aria-hidden="true" key={i} className="min-w-0 rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm">
      {layout === 'products' && <SkeletonBlock className="mb-4 aspect-[4/3] w-full rounded-xl" />}
      <div className="flex min-w-0 items-center gap-3"><SkeletonBlock className="h-10 w-10 rounded-xl" /><div className="min-w-0 flex-1 space-y-2"><SkeletonBlock className="block h-3 w-2/3 max-w-52" /><SkeletonBlock className="block h-2 w-1/3 max-w-32" /></div><SkeletonBlock className="h-5 w-12 rounded-full" /></div>
      {(cards || layout === 'details') && <div className="mt-4 space-y-3"><SkeletonBlock className="block h-3 w-5/6" /><SkeletonBlock className="block h-3 w-2/3" /><div className="flex justify-between border-t border-slate-100 pt-3"><SkeletonBlock className="h-7 w-20 rounded-lg" /><SkeletonBlock className="h-7 w-14 rounded-lg" /></div></div>}
    </div>)}
  </div>;
}

// Valid table markup when a page already renders its own table and header.
export function TableSkeleton({ columns, rows = 5 }: { columns: number; rows?: number }) {
  return <>{Array.from({ length: rows }, (_, row) => <tr key={row} aria-busy="true" className="erp-loading-row border-b border-slate-200 last:border-0">{Array.from({ length: columns }, (_, column) => <td key={column} className="erp-loading-cell px-4 py-4">{row === 0 && column === 0 && <span role="status" className="sr-only">Loading records...</span>}<SkeletonBlock className={'block h-3.5 w-full rounded ' + (column === 0 ? 'max-w-36' : 'max-w-24')} /><SkeletonBlock className="mt-2 block h-2 w-1/2 max-w-20" /></td>)}</tr>)}</>;
}
