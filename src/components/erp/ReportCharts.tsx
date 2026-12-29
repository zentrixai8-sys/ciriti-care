import React from 'react';
import { reportValue, type ReportData, type ReportFormat, type ReportKind, type ReportSummary } from './reportTypes';

type Row = Record<string, string | number>;
type Datum = { label: string; value: number };

const PALETTE = ['#0f766e', '#2563eb', '#7c3aed', '#d97706', '#db2777', '#0891b2', '#65a30d', '#dc2626', '#4f46e5', '#0d9488', '#ea580c', '#475569'];

function groupSum(rows: Row[], labelKey: string, valueKey: string, limit = 12): Datum[] {
  const map = new Map<string, number>();
  for (const row of rows) {
    const label = String(row[labelKey] ?? '').trim() || 'Unassigned';
    map.set(label, (map.get(label) || 0) + (Number(row[valueKey]) || 0));
  }
  return [...map.entries()].map(([label, value]) => ({ label, value })).filter(d => d.value > 0).sort((a, b) => b.value - a.value).slice(0, limit);
}

const shortValue = (n: number, format: ReportFormat) => {
  const abs = Math.abs(n);
  const compact = abs >= 1e7 ? (n / 1e7).toFixed(1).replace(/\.0$/, '') + 'Cr' : abs >= 1e5 ? (n / 1e5).toFixed(1).replace(/\.0$/, '') + 'L' : abs >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k' : reportValue(n, format === 'money' ? 'number' : format);
  return format === 'money' ? '₹' + compact : compact;
};

// Vertical column bar chart (inline SVG) — clearly reads as a bar graph.
function BarChart({ title, data, format }: { title: string; data: Datum[]; format: ReportFormat }) {
  const show = data.slice(0, 8);
  const max = Math.max(1, ...show.map(d => d.value));
  const W = 320, H = 180, padB = 46, padT = 22, padX = 8, plot = H - padB - padT;
  const bw = show.length ? (W - padX * 2) / show.length : 0;
  const barW = Math.min(46, bw * 0.62);
  const gridLines = [0, 0.25, 0.5, 0.75, 1];
  return (
    <figure className="min-w-0 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm">
      <figcaption className="mb-3 text-sm font-bold text-slate-900">{title}</figcaption>
      {!show.length ? <p className="py-6 text-center text-xs text-slate-500">No data to chart.</p> : (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-48 w-full overflow-visible" role="img" aria-label={title}>
          {gridLines.map(g => { const y = padT + plot * (1 - g); return <g key={g}><line x1={padX} y1={y} x2={W - padX} y2={y} stroke="#e2e8f0" strokeWidth={1} /><text x={padX} y={y - 2} className="fill-slate-400 text-[8px]">{shortValue(max * g, format)}</text></g>; })}
          {show.map((d, i) => {
            const h = (d.value / max) * plot;
            const x = padX + i * bw + (bw - barW) / 2;
            const y = padT + plot - h;
            return (
              <g key={d.label}>
                <title>{d.label}: {reportValue(d.value, format)}</title>
                <rect x={x} y={y} width={barW} height={Math.max(1, h)} rx={3} fill={PALETTE[i % PALETTE.length]} />
                <text x={x + barW / 2} y={y - 4} textAnchor="middle" className="fill-slate-700 text-[8px] font-bold">{shortValue(d.value, format)}</text>
                <text x={x + barW / 2} y={H - padB + 12} textAnchor="middle" className="fill-slate-600 text-[8px] font-semibold">{d.label.length > 9 ? d.label.slice(0, 8) + '…' : d.label}</text>
              </g>
            );
          })}
          <line x1={padX} y1={padT + plot} x2={W - padX} y2={padT + plot} stroke="#94a3b8" strokeWidth={1} />
        </svg>
      )}
    </figure>
  );
}

// Donut built from inline SVG arcs — used for a part-to-whole split (expense status).
function DonutChart({ title, data, format }: { title: string; data: Datum[]; format: ReportFormat }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const R = 60, RI = 38, C = 80;
  let angle = -Math.PI / 2;
  const arc = (value: number) => {
    const slice = total > 0 ? (value / total) * Math.PI * 2 : 0;
    const start = angle, end = angle + slice; angle = end;
    const large = slice > Math.PI ? 1 : 0;
    const p = (r: number, a: number) => `${C + r * Math.cos(a)} ${C + r * Math.sin(a)}`;
    return `M ${p(R, start)} A ${R} ${R} 0 ${large} 1 ${p(R, end)} L ${p(RI, end)} A ${RI} ${RI} 0 ${large} 0 ${p(RI, start)} Z`;
  };
  return (
    <figure className="min-w-0 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm">
      <figcaption className="mb-3 text-sm font-bold text-slate-900">{title}</figcaption>
      {total <= 0 ? <p className="py-6 text-center text-xs text-slate-500">No data to chart.</p> : (
        <div className="flex flex-wrap items-center gap-4">
          <svg viewBox="0 0 160 160" className="h-36 w-36 shrink-0" role="img" aria-label={title}>
            {data.map((d, i) => d.value > 0 && <path key={d.label} d={arc(d.value)} fill={PALETTE[i % PALETTE.length]} />)}
            <text x={C} y={C - 4} textAnchor="middle" className="fill-slate-500 text-[9px] font-semibold">Total</text>
            <text x={C} y={C + 12} textAnchor="middle" className="fill-slate-900 text-[11px] font-bold">{reportValue(total, format)}</text>
          </svg>
          <ul className="min-w-0 flex-1 space-y-1.5">
            {data.map((d, i) => (
              <li key={d.label} className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex min-w-0 items-center gap-1.5"><span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: PALETTE[i % PALETTE.length] }} /><span className="truncate font-semibold text-slate-800">{d.label}</span></span>
                <span className="shrink-0 font-bold tabular-nums text-slate-900">{reportValue(d.value, format)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </figure>
  );
}

// Target vs achievement — each row as a progress bar, coloured by how close it is.
function ProgressChart({ rows }: { rows: Row[] }) {
  const items = rows.slice(0, 14).map(row => {
    const target = Number(row.target) || 0, actual = Number(row.actual) || 0;
    const pct = Number(row.progress) || (target > 0 ? (actual / target) * 100 : 0);
    return { label: `${row.employee ?? ''} · ${row.metric ?? ''}`.trim(), target, actual, pct, format: (String(row.metric || '').toLowerCase().includes('amount') ? 'money' : 'number') as ReportFormat };
  });
  return (
    <figure className="min-w-0 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm">
      <figcaption className="mb-3 text-sm font-bold text-slate-900">Achievement vs target</figcaption>
      {!items.length ? <p className="py-6 text-center text-xs text-slate-500">No targets to chart.</p> : (
        <ul className="space-y-3">
          {items.map((d, i) => {
            const clamped = Math.max(0, Math.min(100, d.pct));
            const colour = d.pct >= 100 ? '#059669' : d.pct >= 60 ? '#d97706' : '#dc2626';
            return (
              <li key={d.label + i} className="min-w-0">
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <span className="min-w-0 truncate font-semibold text-slate-800" title={d.label}>{d.label}</span>
                  <span className="shrink-0 font-bold tabular-nums text-slate-900">{Math.round(d.pct)}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full" style={{ width: `${Math.max(2, clamped)}%`, backgroundColor: colour }} />
                </div>
                <p className="mt-1 text-[11px] text-slate-600">{reportValue(d.actual, d.format)} of {reportValue(d.target, d.format)}</p>
              </li>
            );
          })}
        </ul>
      )}
    </figure>
  );
}

export function ReportCharts({ kind, rows, summary }: { kind: ReportKind; rows: ReportData['rows']; summary: ReportSummary[] }) {
  let charts: React.ReactNode;
  if (kind === 'travel') {
    charts = <>
      <BarChart title="Travel by employee (straight-line km)" data={groupSum(rows, 'employee', 'distanceKm')} format="distance" />
      <BarChart title="Visits by employee" data={groupSum(rows, 'employee', 'visits')} format="number" />
    </>;
  } else if (kind === 'visits') {
    charts = <>
      <BarChart title="Planned visits by employee" data={groupSum(rows, 'employee', 'planned')} format="number" />
      <BarChart title="Completed visits by employee" data={groupSum(rows, 'employee', 'completed')} format="number" />
    </>;
  } else if (kind === 'expenses') {
    const byStatus = summary.filter(s => ['paid', 'pending', 'rejected'].includes(s.key)).map(s => ({ label: s.label, value: Number(s.value) || 0 }));
    charts = <>
      <BarChart title="Expenses by employee" data={groupSum(rows, 'employee', 'amount')} format="money" />
      <DonutChart title="Claimed amount by status" data={byStatus} format="money" />
    </>;
  } else if (kind === 'sales') {
    charts = <>
      <BarChart title="Order value by salesperson" data={groupSum(rows, 'employee', 'sales')} format="money" />
      <BarChart title="Orders by salesperson" data={groupSum(rows, 'employee', 'orders')} format="number" />
    </>;
  } else if (kind === 'customer-sales') {
    charts = <>
      <BarChart title="Order value by customer" data={groupSum(rows, 'customer', 'amount')} format="money" />
      <BarChart title="Top products sold (qty)" data={groupSum(rows, 'product', 'qty')} format="number" />
    </>;
  } else if (kind === 'targets') {
    charts = <ProgressChart rows={rows} />;
  } else {
    charts = <>
      <BarChart title="Order value by employee" data={groupSum(rows, 'employee', 'sales')} format="money" />
      <BarChart title="Visits by employee" data={groupSum(rows, 'employee', 'visits')} format="number" />
    </>;
  }
  return <div className={'grid min-w-0 gap-4 ' + (kind === 'targets' ? '' : 'lg:grid-cols-2')}>{charts}</div>;
}
