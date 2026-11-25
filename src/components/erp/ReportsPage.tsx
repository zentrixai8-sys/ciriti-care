import React, { useEffect, useState } from 'react';
import { BarChart3, CalendarDays, ChevronLeft, ChevronRight, Download, FileSpreadsheet, FileText, Loader2, Route, Target, Users, Wallet } from 'lucide-react';
import { erpApi, type ErpUser } from './erpApi';
import { CustomSelect } from './CustomSelect';
import { DirectoryStat } from './DirectoryStat';
import { LoadingSkeleton } from './LoadingSkeleton';
import { downloadReport } from './reportExport';
import { ReportCharts } from './ReportCharts';
import { reportValue, type ReportChoices, type ReportData, type ReportKind } from './reportTypes';

const definitions = [
  { key: 'travel', title: 'Travel', icon: Route }, { key: 'expenses', title: 'Expenses', icon: Wallet },
  { key: 'sales', title: 'Sales', icon: BarChart3 }, { key: 'targets', title: 'Target vs achievement', icon: Target },
  { key: 'performance', title: 'Employee performance', icon: Users },
] as const;
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-sm disabled:cursor-not-allowed disabled:opacity-50';
const currentMonth = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit' }).format(new Date());
export function ReportsPage({ user }: { user: ErpUser }) {
  const admin = ['admin', 'superadmin'].includes(user.role);
  const [kind, setKind] = useState<ReportKind>('travel'), [month, setMonth] = useState(currentMonth), [employeeId, setEmployeeId] = useState(''), [page, setPage] = useState(1), [revision, setRevision] = useState(0);
  const [choices, setChoices] = useState<ReportChoices | null>(null), [choiceError, setChoiceError] = useState('');
  const [data, setData] = useState<ReportData | null>(null), [loading, setLoading] = useState(true), [error, setError] = useState(''), [exporting, setExporting] = useState<'pdf' | 'xlsx' | null>(null), [exportError, setExportError] = useState('');
  const [chartRows, setChartRows] = useState<ReportData['rows']>([]), [chartLoading, setChartLoading] = useState(false);
  useEffect(() => { let active = true; setChoiceError(''); erpApi.reportOptions().then(result => { if (active) setChoices(result); }).catch(error => { if (active) setChoiceError(error.message); }); return () => { active = false; }; }, [revision, user.id]);
  useEffect(() => {
    let active = true; setLoading(true); setError(''); setExportError(''); setData(null);
    if (!month) { setLoading(false); return () => { active = false; }; }
    erpApi.report(kind, { month, employeeId: admin ? employeeId : '', page: String(page) }).then(result => { if (active) { setData(result); if (page > 1 && !result.rows.length) setPage(Math.max(1, Math.ceil(result.total / 25))); } }).catch(error => { if (active) setError(error.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [kind, month, employeeId, page, revision, admin, user.id]);
  // Charts need the whole month, not one page, so the full set is fetched once per filter change.
  useEffect(() => {
    let active = true; setChartRows([]);
    if (!month) return () => { active = false; };
    setChartLoading(true);
    erpApi.report(kind, { month, employeeId: admin ? employeeId : '', export: 'true' })
      .then(result => { if (active) setChartRows(result.rows || []); })
      .catch(() => { if (active) setChartRows([]); })
      .finally(() => { if (active) setChartLoading(false); });
    return () => { active = false; };
  }, [kind, month, employeeId, revision, admin, user.id]);
  const employeeLabel = admin ? employeeId ? choices?.employees.find(e => e._id === employeeId)?.name || 'Selected employee' : 'All employees' : user.name || 'My records';
  const exportReport = async (format: 'pdf' | 'xlsx') => {
    if (exporting || loading || !data?.total) return;
    setExporting(format); setExportError('');
    try { const report = await erpApi.report(kind, { month, employeeId: admin ? employeeId : '', export: 'true' }); await downloadReport(report, format, employeeLabel); }
    catch (error) { setExportError(error instanceof Error ? error.message : 'Could not download the report.'); }
    finally { setExporting(null); }
  };
  const title = definitions.find(d => d.key === kind)?.title || 'Report';
  return <section className="min-w-0 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><span className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"><FileText className="h-6 w-6 text-slate-800" /></span><div><h2 className="text-lg font-bold text-slate-950">Report centre</h2><p className="mt-1 text-xs font-medium text-slate-700">{admin ? 'Review monthly team activity and download detailed reports.' : 'Your monthly activity, expenses and achievements.'}</p></div></div><div className="flex flex-wrap gap-2"><button type="button" className={button} disabled={loading || !data?.total || !!exporting} onClick={() => exportReport('pdf')}>{exporting === 'pdf' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Download PDF</button><button type="button" className={button + ' !border-slate-900 !bg-slate-900 !text-white'} disabled={loading || !data?.total || !!exporting} onClick={() => exportReport('xlsx')}>{exporting === 'xlsx' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />}Download Excel</button></div></div>
    <div role="group" aria-label="Report types" className="flex flex-wrap gap-2">{definitions.filter(d => admin || d.key !== 'performance').map(({ key, title, icon: Icon }) => <button type="button" key={key} aria-pressed={kind === key} onClick={() => { setKind(key); setPage(1); }} className={button + (kind === key ? ' !border-slate-900 !bg-slate-900 !text-white' : '')}><Icon className="h-4 w-4" />{title}</button>)}</div>
    <div className="grid min-w-0 gap-4 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm sm:grid-cols-2"><label className="min-w-0 text-xs font-bold text-slate-800"><span className="mb-2 inline-flex items-center gap-2"><CalendarDays className="h-4 w-4" />Report month</span><input type="month" aria-label="Report month" value={month} min="1900-01" max="9998-12" onChange={event => { setMonth(event.target.value); setPage(1); }} className="min-h-11 w-full min-w-0 rounded-xl border border-slate-400 bg-white px-3 text-base font-medium text-slate-950 outline-none focus:border-amber-600 sm:text-sm" /></label>{admin ? <div className="min-w-0"><p className="mb-2 text-xs font-bold text-slate-800">Employee</p><CustomSelect ariaLabel="Report employee" value={employeeId} onChange={value => { setEmployeeId(value); setPage(1); }} options={[{ value: '', label: 'All employees' }, ...(choices?.employees || []).map(e => ({ value: e._id, label: e.name + (e.empCode ? ` · ${e.empCode}` : '') }))]} /></div> : <div className="flex min-w-0 flex-col justify-end rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-800"><span className="text-xs font-semibold text-slate-600">Employee</span><strong className="mt-1 break-words">{employeeLabel}</strong></div>}</div>
    {choiceError && <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">{choiceError}<button type="button" className="ml-3 font-bold underline" onClick={() => setRevision(v => v + 1)}>Retry employee choices</button></p>}
    {exportError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">{exportError}</p>}
    {loading ? <LoadingSkeleton layout="cards" rows={3} label="Generating report" /> : error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-900">{error}<button type="button" className="ml-3 font-bold underline" onClick={() => setRevision(v => v + 1)}>Retry report</button></p> : !month ? <p className="rounded-xl border border-slate-300 bg-white p-5 text-sm text-slate-800">Select a month to generate your report.</p> : data && <>
      <div className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4">{data.summary.map((value, i) => <DirectoryStat key={value.key} label={value.label} value={reportValue(value.value, value.format)} icon={i === 0 ? BarChart3 : i === 1 ? Users : Target} tone={i === 1 ? 'from-emerald-500 to-green-700' : 'from-slate-700 to-slate-950'} description={`${month} · ${employeeLabel}`} />)}</div>
      {data.rows.length > 0 && <div className="space-y-3"><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-bold text-slate-900">Visual summary</h3>{chartLoading && <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600"><Loader2 className="h-3.5 w-3.5 animate-spin" />Loading charts…</span>}</div><ReportCharts kind={kind} rows={chartRows.length ? chartRows : data.rows} summary={data.summary} /></div>}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-800"><h3 className="font-bold">{title}</h3><span className="text-xs font-semibold">{data.total.toLocaleString('en-IN')} records · {month}</span></div>
      <div className="space-y-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-medium leading-5 text-slate-700">{data.notes.map(note => <p key={note}>{note}</p>)}</div>
      {!data.rows.length ? <div className="rounded-2xl border border-slate-300 bg-white p-10 text-center"><FileText className="mx-auto h-9 w-9 text-slate-500" /><p className="mt-3 font-bold text-slate-900">No records for this month</p><p className="mt-2 text-sm text-slate-700">Choose another month{admin ? ' or employee' : ''} to view activity.</p></div> : <div className="overflow-x-auto rounded-2xl border border-slate-300 bg-white shadow-sm"><table className="erp-mobile-table w-full text-left text-sm"><thead className="border-b border-slate-300 bg-slate-100 text-xs font-bold text-slate-950"><tr>{data.columns.map(c => <th key={c.key} className="px-4 py-3">{c.label}</th>)}</tr></thead><tbody>{data.rows.map((row, i) => <tr key={String(row._id || '') + '-' + i} className="border-b border-slate-200 last:border-0 even:bg-slate-50">{data.columns.map(c => <td key={c.key} data-label={c.label} className={'max-w-xs break-words px-4 py-3 text-slate-900 ' + (c.key === 'employee' ? 'font-semibold' : '')}><div className="erp-mobile-value">{reportValue(row[c.key], c.format)}</div></td>)}</tr>)}</tbody></table></div>}
      {data.total > 25 && <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-slate-700"><p>Page {page} of {Math.ceil(data.total / 25)}</p><div className="flex gap-2"><button type="button" className={button} disabled={loading || page === 1} onClick={() => setPage(v => v - 1)}><ChevronLeft className="h-4 w-4" />Previous</button><button type="button" className={button} disabled={loading || page * 25 >= data.total} onClick={() => setPage(v => v + 1)}>Next<ChevronRight className="h-4 w-4" /></button></div></div>}
    </>}
  </section>;
}
