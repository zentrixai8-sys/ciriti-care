import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Search, RefreshCw, Inbox } from 'lucide-react';
import { get } from './erpApi';

export interface Column {
  key: string; // dot-path into the row
  label: string;
  render?: (value: unknown, row: Record<string, unknown>) => React.ReactNode;
  align?: 'left' | 'right' | 'center';
  mono?: boolean;
}

interface DataTableProps {
  columns: Column[];
  rows: Record<string, unknown>[];
  loading?: boolean;
  error?: string;
  emptyText?: string;
  onRefresh?: () => void;
  searchKeys?: string[]; // dot-paths searched by the search box
  hideToolbar?: boolean; // hide the built-in search/count/refresh row (when the page supplies its own)
}

export const DataTable: React.FC<DataTableProps> = ({
  columns,
  rows,
  loading,
  error,
  emptyText = 'No records yet.',
  onRefresh,
  searchKeys,
  hideToolbar,
}) => {
  const still = useReducedMotion();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    if (!query.trim()) return rows;
    const keys = searchKeys ?? columns.map((c) => c.key);
    const q = query.toLowerCase();
    return rows.filter((row) =>
      keys.some((k) => {
        const v = get(row, k);
        return v != null && String(v).toLowerCase().includes(q);
      })
    );
  }, [rows, query, searchKeys, columns]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white/90 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.15)] backdrop-blur">
      {/* Toolbar */}
      {!hideToolbar && (
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50/80 to-transparent p-3.5">
        <div className="relative min-w-0 basis-full sm:min-w-[180px] sm:flex-1 sm:basis-auto sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-9 pr-3 text-base sm:text-sm text-slate-900 outline-none transition-all focus:border-cyan-400 focus:bg-white focus:ring-4 focus:ring-cyan-100"
          />
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
          {filtered.length} of {rows.length}
        </span>
        {onRefresh && (
          <motion.button
            whileTap={still ? undefined : { scale: 0.95 }}
            onClick={onRefresh}
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-cyan-300 hover:text-cyan-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </motion.button>
        )}
      </div>
      )}

      {/* Body */}
      <div className="space-y-3 p-3 sm:hidden">
        {loading ? Array.from({ length: 3 }, (_, index) => <div key={index} className="h-28 animate-pulse rounded-xl bg-slate-100" />)
          : error ? <p role="alert" className="py-6 text-center text-sm text-red-600">{error}</p>
          : filtered.length === 0 ? <p className="py-6 text-center text-xs text-slate-500">{query ? 'No matches for your search.' : emptyText}</p>
          : filtered.map((row, index) => <div key={String(row._id ?? index)} className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white px-3">
            {columns.map((column) => {
              const value = get(row, column.key);
              return <div key={column.key} className="flex items-start justify-between gap-3 py-2.5">
                {column.label && <span className="max-w-[40%] shrink-0 text-[10px] font-medium uppercase tracking-wide text-slate-400">{column.label}</span>}
                <div className={`min-w-0 flex-1 break-words text-right text-xs text-slate-700 ${column.mono ? 'font-mono' : ''}`}>{column.render ? column.render(value, row) : value != null && value !== '' ? String(value) : '—'}</div>
              </div>;
            })}
          </div>)}
      </div>
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] uppercase tracking-wider text-slate-500">
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={`whitespace-nowrap px-4 py-3.5 font-semibold ${c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : ''}`}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              // Shimmer skeleton rows
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-slate-50">
                  {columns.map((c) => (
                    <td key={c.key} className="px-4 py-4">
                      <div className="h-3.5 w-full max-w-[120px] animate-pulse rounded bg-slate-200/70" />
                    </td>
                  ))}
                </tr>
              ))
            ) : error ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-sm text-red-500">
                  {error}
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-16 text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
                    <Inbox className="h-7 w-7 text-slate-300" />
                  </div>
                  <p className="text-sm text-slate-400">{query ? 'No matches for your search.' : emptyText}</p>
                </td>
              </tr>
            ) : (
              filtered.map((row, i) => (
                <motion.tr
                  key={(row._id as string) ?? i}
                  initial={still ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: Math.min(i * 0.025, 0.4), ease: [0.2, 0.8, 0.25, 1] }}
                  className="group border-b border-slate-50 transition-colors last:border-0 hover:bg-cyan-50/50"
                >
                  {columns.map((c) => {
                    const raw = get(row, c.key);
                    return (
                      <td
                        key={c.key}
                        className={`px-4 py-3.5 align-middle text-slate-700 ${c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : ''} ${c.mono ? 'font-mono text-xs' : ''}`}
                      >
                        {c.render ? c.render(raw, row) : raw != null && raw !== '' ? String(raw) : <span className="text-slate-300">—</span>}
                      </td>
                    );
                  })}
                </motion.tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// A small coloured status pill used across the ERP tables.
export const StatusPill: React.FC<{ value: unknown }> = ({ value }) => {
  const s = String(value ?? '').toLowerCase();
  const tone =
    /active|completed|approved|delivered|paid|accepted/.test(s)
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : /pending|processing|progress|draft|quotation/.test(s)
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : /cancel|reject|inactive|failed/.test(s)
          ? 'bg-red-50 text-red-700 border-red-200'
          : 'bg-slate-100 text-slate-600 border-slate-200';
  if (!value) return <span className="text-slate-300">—</span>;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${tone}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {String(value)}
    </span>
  );
};
