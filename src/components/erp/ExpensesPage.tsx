import { LoadingSkeleton } from './LoadingSkeleton';
import { DirectoryStat } from './DirectoryStat';
import { ExpenseForm } from './ExpenseForm';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Clock, CheckCircle2, LayoutGrid, Table2, Wallet, Plus, X, Trash2, Loader2, ChevronDown, ChevronLeft, ChevronRight, Filter, Check, Search } from 'lucide-react';
import { erpApi, fmtDate, fmtMoney, type ErpUser, type EmployeeExpense, type ExpenseResponse } from './erpApi';
import { CustomSelect } from './CustomSelect';

const field = 'min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base outline-none focus:border-amber-400 sm:text-sm';
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const statuses = ['Pending', 'Approved', 'Paid', 'Rejected', 'Unreviewed'];
const tones: Record<string, string> = { Pending: 'bg-amber-50 text-amber-700', Approved: 'bg-emerald-50 text-emerald-700', Paid: 'bg-sky-50 text-sky-700', Rejected: 'bg-red-50 text-red-700', Unreviewed: 'bg-slate-100 text-slate-500' };
export function ExpensesPage({ user, admin }: { user: ErpUser; admin: boolean }) {
  const [data, setData] = useState<ExpenseResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState(''), [to, setTo] = useState('');
  const [month, setMonth] = useState('');
  const [includeEmpty, setIncludeEmpty] = useState(false);
  const [filters, setFilters] = useState(false);
  const [view, setView] = useState<'cards' | 'table'>('table');
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<EmployeeExpense | null>(null);
  const [review, setReview] = useState<{ row: EmployeeExpense; status: string } | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { const timer = setTimeout(() => { setSearch(query); setPage(1); }, 300); return () => clearTimeout(timer); }, [query]);
  useEffect(() => {
    let alive = true; setLoading(true); setError('');
    erpApi.expenses({ page: String(page), status, q: search, from, to, includeEmpty: String(includeEmpty) }).then((result) => { if (alive) setData(result); }).catch((error) => { if (alive) { setData(null); setError(error instanceof Error ? error.message : 'Could not load expenses'); } }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [page, status, search, from, to, includeEmpty, version, user.id]);
  const refresh = () => setVersion((value) => value + 1);
  const selectMonth = (value: string) => {
    setMonth(value); setPage(1);
    if (!value) { setFrom(''); setTo(''); return; }
    const [year, monthNumber] = value.split('-').map(Number);
    const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    setFrom(`${value}-01`);
    setTo(`${value}-${String(lastDay).padStart(2, '0')}`);
  };
  const changeStatus = async () => {
    if (!review || busy) return; setBusy(true); setError('');
    try { await erpApi.reviewExpense(review.row._id, review.status, note); setReview(null); refresh(); }
    catch (error) { setError(error instanceof Error ? error.message : 'Could not review expense'); }
    finally { setBusy(false); }
  };
  const openDetails = (event: React.MouseEvent<HTMLElement>, row: EmployeeExpense) => {
    if ((event.target as HTMLElement).closest('button, a, details, input, textarea, select')) return;
    setSelected(row);
  };
  return <div className="min-w-0 space-y-5">
    {!admin && <div className="flex justify-end"><button type="button" onClick={() => setAdding(true)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#2b2b2b] px-4 text-sm font-semibold text-white hover:bg-black sm:px-5"><Plus className="h-4 w-4" />Add Expense</button></div>}
    <div className="erp-summary-grid grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
      <DirectoryStat loading={loading} label="Total expenses" value={loading || !data ? '—' : fmtMoney(data.summary.amount)} icon={Wallet} description="Total value matching your filters" />
      <DirectoryStat loading={loading} label="Awaiting payment" value={loading || !data ? '—' : fmtMoney(data.summary.pending)} icon={Clock} tone="from-amber-600 to-amber-700" description="Claims awaiting review or payment" />
      <DirectoryStat loading={loading} label="Paid" value={loading || !data ? '—' : fmtMoney(data.summary.paid)} icon={CheckCircle2} tone="from-emerald-500 to-green-600" description="Expenses marked as paid" />
    </div>
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative w-full sm:max-w-md"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" /><input aria-label="Search expenses" value={query} onChange={event => setQuery(event.target.value)} placeholder={admin ? 'Search employee, item, location...' : 'Search item or location...'} className="min-h-11 w-full rounded-xl border border-slate-400 bg-white py-2 pl-9 pr-3 text-sm font-medium text-slate-900 shadow-sm placeholder:text-slate-600 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-100" /></div>
      <CustomSelect ariaLabel="Expense status" className="min-w-[160px] flex-1 sm:w-44 sm:flex-none" value={status} onChange={value => { setStatus(value); setPage(1); }} options={[{ value: '', label: 'All statuses' }, ...statuses.map(value => ({ value, label: value === 'Unreviewed' ? 'Status not set' : value }))]} />
      <button type="button" onClick={() => setFilters(!filters)} aria-expanded={filters} aria-controls="expense-advanced-filters" className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-xs font-semibold shadow-sm ${filters ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-700'}`}><Filter className="h-4 w-4" />Filters</button>
      <div role="group" aria-label="Expense view" className="flex gap-1 rounded-xl border border-slate-300 bg-white p-1 shadow-sm">{([{ key: 'table', label: 'Table', icon: Table2 }, { key: 'cards', label: 'Cards', icon: LayoutGrid }] as const).map(({ key, label, icon: Icon }) => <button type="button" key={key} aria-pressed={view === key} onClick={() => setView(key)} className={`inline-flex min-h-8 items-center gap-2 rounded-lg px-3 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-amber-500 ${view === key ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'}`}><Icon className="h-4 w-4" />{label}</button>)}</div>
    </div>
    {filters && <div id="expense-advanced-filters" className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-300 bg-white p-4"><label className="min-w-[180px] flex-1 text-xs font-semibold text-slate-700">Month<div className="mt-1 flex min-w-0 items-center gap-2"><input aria-label="Expense month" type="month" min="1900-01" max="9998-12" value={month} onChange={event => selectMonth(event.target.value)} className={field} />{month && <button type="button" aria-label="Clear expense month filter" onClick={() => selectMonth('')} className="min-h-11 shrink-0 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100">All months</button>}</div></label><label className="min-w-[140px] flex-1 text-xs font-semibold text-slate-700">From<input type="date" value={from} max={to || undefined} onChange={event => { setFrom(event.target.value); setMonth(''); setPage(1); }} className={field + ' mt-1'} /></label><label className="min-w-[140px] flex-1 text-xs font-semibold text-slate-700">To<input type="date" value={to} min={from || undefined} onChange={event => { setTo(event.target.value); setMonth(''); setPage(1); }} className={field + ' mt-1'} /></label><label className="flex min-h-11 items-center gap-2 text-xs font-medium text-slate-700"><input type="checkbox" checked={includeEmpty} onChange={event => { setIncludeEmpty(event.target.checked); setPage(1); }} className="accent-amber-600" />Include empty entries</label><button type="button" onClick={() => { setQuery(''); setSearch(''); setFrom(''); setTo(''); setMonth(''); setIncludeEmpty(false); setStatus(''); setPage(1); }} className="min-h-11 px-2 text-xs font-semibold text-slate-700 hover:text-slate-950">Reset filters</button></div>}
    <p className="text-xs font-medium text-slate-600">{data ? data.total + ' records' : '— records'}</p>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}
    {loading ? <LoadingSkeleton layout={view === 'table' ? 'list' : 'cards'} rows={6} label="Loading expenses" /> : !data ? null : !data.rows.length ? <div className="rounded-2xl bg-white/80 p-7 text-center"><Wallet className="mx-auto mb-3 h-7 w-7 text-amber-600" /><h3 className="text-sm font-semibold">No expenses found</h3><p className="mt-2 text-xs text-slate-500">{!admin ? 'Add an expense or change your filters.' : 'Try changing the filters or including empty entries.'}</p></div> : view === 'table' ? <div role="region" aria-label="Expenses table" tabIndex={0} className="overflow-x-auto rounded-2xl border border-slate-300 bg-white shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500">
      <table className="erp-mobile-table erp-responsive-records w-full min-w-[950px] text-left text-xs">
        <caption className="sr-only">{admin ? 'Employee expenses' : 'My expenses'} matching the selected filters</caption>
        <thead className="border-b border-slate-200 bg-slate-100 text-[11px] uppercase tracking-wide text-slate-700"><tr>{[...(admin ? ['Employee'] : []), 'Date / time', 'Type', 'Items / location', 'Payment', 'Amount', 'Status', ...(admin ? ['Actions'] : [])].map((label) => <th key={label} scope="col" className={`px-4 py-3 font-semibold ${label === 'Amount' ? 'text-right' : ''}`}>{label}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">{data.rows.map((row) => <tr key={row._id} onClick={(event) => openDetails(event, row)} className="cursor-pointer align-top even:bg-slate-50/70 hover:bg-amber-50/60">
          {admin && <th scope="row" data-label="Employee" className="max-w-[180px] break-words px-4 py-4 font-semibold text-slate-800"><button type="button" onClick={() => setSelected(row)} className="text-left hover:underline focus-visible:outline-2 focus-visible:outline-amber-500" aria-label={`View expense details for ${row.employeeName || row.empCode || 'Employee'}`}>{row.employeeName || row.empCode || 'Employee'}</button></th>}
          <td data-label="Date / time" className="whitespace-nowrap px-4 py-4 text-slate-600"><button type="button" onClick={() => setSelected(row)} className="hover:underline" aria-label="View expense details">{fmtDate(row.date)}</button>{row.time && <p className="mt-1 text-[10px] text-slate-400">{row.time}</p>}</td>
          <td data-label="Type" className="whitespace-nowrap px-4 py-4 text-slate-600">{row.expenseType === 'login' ? 'Check-in' : row.expenseType === 'logout' ? 'Check-out' : 'Expense'}</td>
          <td data-label="Items / location" className="min-w-[220px] max-w-[340px] px-4 py-4"><details><summary className="cursor-pointer text-slate-600">{row.expenseList?.length || 0} expense items</summary><ul className="mt-2 space-y-1">{row.expenseList?.map((item, index) => <li key={item._id || index} className="flex justify-between gap-3 text-[11px] text-slate-600"><span className="break-words">{item.name}</span><span className="shrink-0 tabular-nums">{fmtMoney(item.amount)}</span></li>)}{!row.expenseList?.length && <li className="text-[10px] text-slate-400">No item details stored.</li>}</ul></details>{row.locationName && <p className="mt-2 break-words text-[10px] leading-4 text-slate-400">{row.locationName}</p>}{row.reviewNote && <p className="mt-2 break-words text-[10px] text-slate-500">Review note: {row.reviewNote}</p>}</td>
          <td data-label="Payment" className="px-4 py-4 text-slate-500">{row.paymentMethod || 'Payment not set'}</td>
          <td data-label="Amount" className="whitespace-nowrap px-4 py-4 text-right font-semibold tabular-nums text-slate-800">{fmtMoney(row.grandTotal)}</td>
          <td data-label="Status" className="px-4 py-4"><span className={`inline-block whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-semibold ${tones[row.displayStatus] || tones.Unreviewed}`}>{row.displayStatus === 'Unreviewed' ? 'Status not set' : row.displayStatus}</span></td>
          {admin && <td data-label="Actions" className="px-4 py-3">{row.grandTotal > 0 && ['Pending', 'Unreviewed', 'Approved'].includes(row.displayStatus) ? <div className="flex gap-2">{(row.displayStatus === 'Approved' ? ['Paid'] : ['Rejected', 'Approved']).map((decision) => <button key={decision} onClick={() => { setNote(''); setError(''); setReview({ row, status: decision }); }} className={`min-h-10 whitespace-nowrap rounded-lg px-3 text-[10px] font-semibold ${decision === 'Rejected' ? 'bg-red-50 text-red-600' : 'bg-[#2b2b2b] text-[#f6d55c]'}`}>{decision === 'Approved' ? 'Approve' : decision === 'Paid' ? 'Mark paid' : 'Reject'}</button>)}</div> : <span className="text-slate-400">No actions</span>}</td>}
        </tr>)}</tbody>
      </table>
    </div> : <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{data.rows.map((row) => <article key={row._id} onClick={(event) => openDetails(event, row)} className="min-w-0 cursor-pointer rounded-2xl border border-white bg-white/90 p-3 shadow-sm transition-shadow hover:shadow-md"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate text-sm font-semibold text-slate-800"><button type="button" onClick={() => setSelected(row)} className="text-left hover:underline" aria-label="View expense details">{admin ? row.employeeName || row.empCode || 'Employee' : fmtDate(row.date)}</button></h3><p className="mt-1 text-[10px] text-slate-400">{admin ? fmtDate(row.date) + ' · ' : ''}{row.expenseType === 'login' ? 'Check-in' : row.expenseType === 'logout' ? 'Check-out' : 'Expense'}{row.time ? ` · ${row.time}` : ''}</p></div><span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold ${tones[row.displayStatus] || tones.Unreviewed}`}>{row.displayStatus === 'Unreviewed' ? 'Status not set' : row.displayStatus}</span></div><div className="mt-3 flex items-center justify-between"><strong className="text-lg tabular-nums">{fmtMoney(row.grandTotal)}</strong><span className="text-[10px] text-slate-400">{row.paymentMethod || 'Payment not set'}</span></div>{row.locationName && <p className="mt-1 break-words text-[10px] leading-4 text-slate-500">{row.locationName}</p>}<details className="mt-2 border-t border-slate-100 pt-1"><summary className="flex min-h-8 cursor-pointer items-center justify-between text-[10px] font-semibold text-slate-500">{row.expenseList?.length || 0} expense items<ChevronDown className="h-3 w-3" /></summary><ul className="space-y-1 pb-2">{row.expenseList?.map((item, index) => <li key={item._id || index} className="flex justify-between gap-2 text-[11px] text-slate-600"><span className="min-w-0 break-words">{item.name}</span><span className="shrink-0 tabular-nums">{fmtMoney(item.amount)}</span></li>)}{!row.expenseList?.length && <li className="text-[10px] text-slate-400">No item details stored.</li>}</ul></details>{row.reviewNote && <p className="mt-1 rounded-lg bg-slate-50 p-2 text-[10px] leading-4 text-slate-500">Review note: {row.reviewNote}</p>}{admin && row.grandTotal > 0 && ['Pending', 'Unreviewed', 'Approved'].includes(row.displayStatus) && <div className="mt-2 flex justify-end gap-2 border-t border-slate-100 pt-2">{(row.displayStatus === 'Approved' ? ['Paid'] : ['Rejected', 'Approved']).map((decision) => <button key={decision} onClick={() => { setNote(''); setError(''); setReview({ row, status: decision }); }} className={`min-h-9 rounded-lg px-3 text-[10px] font-semibold ${decision === 'Rejected' ? 'bg-red-50 text-red-600' : 'bg-[#2b2b2b] text-[#f6d55c]'}`}>{decision === 'Approved' ? 'Approve' : decision === 'Paid' ? 'Mark paid' : 'Reject'}</button>)}</div>}</article>)}</div>}
    {data && data.total > 25 && <div className="flex items-center justify-between"><button disabled={page <= 1 || loading} onClick={() => setPage(page - 1)} className="flex min-h-10 items-center gap-1 text-xs text-slate-600 disabled:opacity-30"><ChevronLeft className="h-4 w-4" />Previous</button><span className="text-[10px] text-slate-500">Page {page} of {Math.ceil(data.total / 25)}</span><button disabled={page * 25 >= data.total || loading} onClick={() => setPage(page + 1)} className="flex min-h-10 items-center gap-1 text-xs text-slate-600 disabled:opacity-30">Next<ChevronRight className="h-4 w-4" /></button></div>}
    {selected && <ExpenseDetails row={selected} onClose={() => setSelected(null)} />}
    {adding && <ExpenseForm onClose={() => setAdding(false)} onSaved={() => { setAdding(false); setStatus(''); setQuery(''); setSearch(''); setFrom(''); setTo(''); setMonth(''); setPage(1); refresh(); }} />}
    {review && createPortal(<div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" onClick={() => !busy && setReview(null)}><div role="dialog" aria-modal="true" aria-labelledby="expense-review-title" onClick={(event) => event.stopPropagation()} className="erp-form-theme w-full max-w-sm space-y-4 rounded-3xl border border-slate-300 bg-white p-5 shadow-2xl"><h2 id="expense-review-title" className="text-lg font-bold text-slate-950">{review.status === 'Paid' ? 'Mark expense as paid?' : `${review.status === 'Approved' ? 'Approve' : 'Reject'} expense?`}</h2><p className="text-xs text-slate-500">{review.row.employeeName || 'Employee'} · {fmtMoney(review.row.grandTotal)}</p><label className="block text-sm font-semibold text-slate-800">Review note (optional)<textarea rows={2} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} className="mt-2 min-h-24 w-full resize-none rounded-xl border border-slate-400 bg-white px-3 py-2 text-base font-medium text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-100 sm:text-sm" /></label>{error && <p role="alert" className="text-xs text-red-600">{error}</p>}<div className="flex justify-end gap-2"><button disabled={busy} onClick={() => setReview(null)} className="min-h-11 rounded-xl border border-slate-400 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50">Cancel</button><button disabled={busy} onClick={changeStatus} className="erp-form-primary inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#2b2b2b] px-5 text-sm font-bold text-[#f6d55c] disabled:opacity-40">{busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}Confirm</button></div></div></div>, document.body)}
  </div>;
}

function ExpenseDetails({ row, onClose }: { row: EmployeeExpense; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); };
  }, []);
  const fields = [
    ['Employee', row.employeeName || row.empCode || 'Employee'],
    ['Date', fmtDate(row.date)], ['Time', row.time || 'Not recorded'],
    ['Type', row.expenseType === 'login' ? 'Check-in' : row.expenseType === 'logout' ? 'Check-out' : 'Expense'],
    ['Payment', row.paymentMethod || 'Not set'],
    ['Status', row.displayStatus === 'Unreviewed' ? 'Status not set' : row.displayStatus],
  ];
  return createPortal(<dialog ref={dialog} onCancel={onClose} onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) { const box = event.currentTarget.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose(); } }} aria-labelledby="expense-details-title" className="erp-form-theme fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 text-slate-800 shadow-2xl backdrop:bg-slate-950/45 backdrop:backdrop-blur-sm">
    <div className="erp-form-header flex items-center justify-between gap-3"><h2 id="expense-details-title" className="text-lg font-bold">Expense details</h2><button type="button" autoFocus onClick={onClose} aria-label="Close expense details" className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200"><X className="h-4 w-4" /></button></div>
    <dl className="mt-5 grid grid-cols-2 gap-4">{fields.map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 break-words text-sm font-semibold">{value}</dd></div>)}</dl>
    {row.locationName && <div className="mt-4"><h3 className="text-xs text-slate-500">Location</h3><p className="mt-1 break-words text-sm">{row.locationName}</p></div>}
    <div className="mt-5 overflow-hidden rounded-xl border border-slate-200"><table className="w-full text-sm"><caption className="bg-slate-50 px-3 py-2 text-left font-semibold">Expense items ({row.expenseList?.length || 0})</caption><thead><tr className="border-y border-slate-200"><th scope="col" className="px-3 py-2 text-left text-xs text-slate-500">Item</th><th scope="col" className="px-3 py-2 text-right text-xs text-slate-500">Amount</th></tr></thead><tbody>{row.expenseList?.map((item, index) => <tr key={item._id || index} className="border-b border-slate-100"><td className="break-words px-3 py-2">{item.name}</td><td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{fmtMoney(item.amount)}</td></tr>)}{!row.expenseList?.length && <tr><td colSpan={2} className="px-3 py-4 text-center text-xs text-slate-500">No item details stored.</td></tr>}</tbody><tfoot><tr className="bg-amber-50 font-bold"><th scope="row" className="px-3 py-3 text-left">Total</th><td className="px-3 py-3 text-right tabular-nums">{fmtMoney(row.grandTotal)}</td></tr></tfoot></table></div>
    {row.reviewNote && <div className="mt-4 rounded-xl bg-slate-50 p-3"><h3 className="text-xs font-semibold text-slate-500">Review note</h3><p className="mt-1 whitespace-pre-wrap break-words text-sm">{row.reviewNote}</p></div>}
  </dialog>, document.body);
}
