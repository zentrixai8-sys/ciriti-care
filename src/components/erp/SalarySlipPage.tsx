import { LoadingSkeleton } from './LoadingSkeleton';
import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
  Wallet, Loader2, Plus, Trash2, Printer, Save, CalendarDays, FileText,
} from 'lucide-react';
import { erpApi, fmtMoney, type CompanySettings, type PayLine, type Payslip } from './erpApi';
import { CustomSelect } from './CustomSelect';

const EASE = [0.2, 0.8, 0.25, 1] as const;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const GLASS = 'rounded-[1.75rem] bg-white/70 ring-1 ring-black/[0.05] backdrop-blur-xl';
const lbl = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500';
const fld = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#2b2b2b]';

type TeamRow = { _id: string; name: string; empCode?: string };

// ── number → Indian words (for the printed slip) ──
function amountInWords(num: number): string {
  const n = Math.round(num);
  if (n === 0) return 'Zero Rupees';
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (x: number): string => x < 20 ? a[x] : `${b[Math.floor(x / 10)]}${x % 10 ? ' ' + a[x % 10] : ''}`;
  const three = (x: number): string => `${x >= 100 ? a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : ''}${x % 100 ? two(x % 100) : ''}`;
  let out = '';
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n / 100000) % 100);
  const thousand = Math.floor((n / 1000) % 100);
  const hundred = n % 1000;
  if (crore) out += `${two(crore)} Crore `;
  if (lakh) out += `${two(lakh)} Lakh `;
  if (thousand) out += `${two(thousand)} Thousand `;
  if (hundred) out += three(hundred);
  return `${out.trim()} Rupees`;
}

const sumLines = (rows: PayLine[]) => rows.reduce((s, r) => s + (Number(r.amount) || 0), 0);

// ── printable salary slip (reuses the ERP's existing print.css: #invoice-print-area) ──
const SalarySlipPrint: React.FC<{
  company: CompanySettings | null;
  emp: { name: string; empCode?: string; designation?: string; department?: string; pan?: string; uan?: string; bankName?: string; accountNumber?: string; ifsc?: string };
  month: number; year: number;
  workingDays: number; paidDays: number; lopDays: number;
  earnings: PayLine[]; deductions: PayLine[];
}> = ({ company, emp, month, year, workingDays, paidDays, lopDays, earnings, deductions }) => {
  const gross = sumLines(earnings);
  const ded = sumLines(deductions);
  const net = gross - ded;
  const rows = Math.max(earnings.length, deductions.length);
  const money = (n: number) => (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (
    <div id="invoice-print-area" className="mx-auto w-[210mm] bg-white p-[12mm] font-sans text-black">
      {/* header */}
      <div className="border-2 border-black">
        <div className="border-b-2 border-black px-4 py-3 text-center">
          <h1 className="text-lg font-bold uppercase tracking-wide">{company?.companyName || 'Criti Care Medical Equipments'}</h1>
          {company?.companyAddress && <p className="mt-0.5 text-[10px] leading-snug text-black">{company.companyAddress}</p>}
          <p className="mt-0.5 text-[10px]">{[company?.companyPhone && `Ph: ${company.companyPhone}`, company?.companyEmail, company?.gstNumber && `GSTIN: ${company.gstNumber}`].filter(Boolean).join('  |  ')}</p>
          <div className="mt-2 inline-block border border-black bg-black px-4 py-0.5 text-xs font-bold uppercase tracking-wider text-white">
            Salary Slip — {MONTHS[month - 1]} {year}
          </div>
        </div>

        {/* employee meta */}
        <div className="grid grid-cols-2 text-[11px]">
          {[
            ['Employee Name', emp.name],
            ['Employee Code', emp.empCode || '—'],
            ['Designation', emp.designation || '—'],
            ['Department', emp.department || '—'],
            ['PAN', emp.pan || '—'],
            ['UAN', emp.uan || '—'],
            ['Bank', [emp.bankName, emp.accountNumber].filter(Boolean).join(' · ') || '—'],
            ['IFSC', emp.ifsc || '—'],
          ].map(([k, v], i) => (
            <div key={k} className={`flex border-b border-black ${i % 2 === 0 ? 'border-r' : ''}`}>
              <span className="w-32 shrink-0 bg-slate-100 px-3 py-1.5 font-semibold">{k}</span>
              <span className="px-3 py-1.5">{v}</span>
            </div>
          ))}
          <div className="col-span-2 flex border-b border-black">
            <span className="w-32 shrink-0 bg-slate-100 px-3 py-1.5 font-semibold">Attendance</span>
            <span className="px-3 py-1.5">Working Days: <b>{workingDays}</b> &nbsp;·&nbsp; Paid Days: <b>{paidDays}</b> &nbsp;·&nbsp; LOP Days: <b>{lopDays}</b></span>
          </div>
        </div>

        {/* earnings / deductions */}
        <div className="grid grid-cols-2 text-[11px]">
          <div className="grid grid-cols-[1fr_auto] border-r border-black">
            <div className="border-b border-black bg-slate-100 px-3 py-1.5 font-bold uppercase">Earnings</div>
            <div className="border-b border-black bg-slate-100 px-3 py-1.5 text-right font-bold uppercase">Amount</div>
            {Array.from({ length: rows }).map((_, i) => (
              <React.Fragment key={`e${i}`}>
                <div className="border-b border-black px-3 py-1.5">{earnings[i]?.label || ''}</div>
                <div className="border-b border-black px-3 py-1.5 text-right tabular-nums">{earnings[i] ? money(earnings[i].amount) : ''}</div>
              </React.Fragment>
            ))}
            <div className="bg-slate-50 px-3 py-1.5 font-bold">Gross Earnings</div>
            <div className="bg-slate-50 px-3 py-1.5 text-right font-bold tabular-nums">{money(gross)}</div>
          </div>
          <div className="grid grid-cols-[1fr_auto]">
            <div className="border-b border-black bg-slate-100 px-3 py-1.5 font-bold uppercase">Deductions</div>
            <div className="border-b border-black bg-slate-100 px-3 py-1.5 text-right font-bold uppercase">Amount</div>
            {Array.from({ length: rows }).map((_, i) => (
              <React.Fragment key={`d${i}`}>
                <div className="border-b border-black px-3 py-1.5">{deductions[i]?.label || ''}</div>
                <div className="border-b border-black px-3 py-1.5 text-right tabular-nums">{deductions[i] ? money(deductions[i].amount) : ''}</div>
              </React.Fragment>
            ))}
            <div className="bg-slate-50 px-3 py-1.5 font-bold">Total Deductions</div>
            <div className="bg-slate-50 px-3 py-1.5 text-right font-bold tabular-nums">{money(ded)}</div>
          </div>
        </div>

        {/* net pay */}
        <div className="border-t-2 border-black px-4 py-2 text-[12px]">
          <div className="flex items-center justify-between font-bold">
            <span>NET PAYABLE</span>
            <span className="tabular-nums">₹ {money(net)}</span>
          </div>
          <p className="mt-0.5 text-[10px] italic text-black">({amountInWords(net)} Only)</p>
        </div>

        {/* footer */}
        <div className="grid grid-cols-2 border-t border-black text-[10px]">
          <div className="px-4 py-6">
            <p className="text-slate-500">This is a computer-generated salary slip and does not require a signature.</p>
          </div>
          <div className="flex flex-col items-center justify-end border-l border-black px-4 py-6">
            <div className="mt-6 w-40 border-t border-black pt-1 text-center font-semibold">Authorised Signatory</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SalarySlipPage: React.FC = () => {
  const now = new Date();
  const [team, setTeam] = useState<TeamRow[]>([]);
  const [company, setCompany] = useState<CompanySettings | null>(null);
  const [recent, setRecent] = useState<Payslip[]>([]);
  const [recentLoading, setRecentLoading] = useState(true);

  const [empId, setEmpId] = useState('');
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [emp, setEmp] = useState<{ name: string; empCode?: string; designation?: string; department?: string; salary: number; pan?: string; uan?: string; bankName?: string; accountNumber?: string; ifsc?: string } | null>(null);
  const [workingDays, setWorkingDays] = useState(30);
  const [paidDays, setPaidDays] = useState(30);
  const [leaveDays, setLeaveDays] = useState(0);
  const [earnings, setEarnings] = useState<PayLine[]>([]);
  const [deductions, setDeductions] = useState<PayLine[]>([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    erpApi.team().then((r) => setTeam((r.rows || []) as TeamRow[])).catch(() => {});
    erpApi.companySettings().then((r) => setCompany(r.settings)).catch(() => {});
    loadRecent();
  }, []);

  const loadRecent = () => { setRecentLoading(true); return erpApi.payslips().then((r) => setRecent(r.rows || [])).catch(() => {}).finally(() => setRecentLoading(false)); };

  const loadPrefill = async () => {
    if (!empId) { setError('Select an employee first.'); return; }
    setLoading(true); setError(''); setMsg('');
    try {
      const r = await erpApi.payrollPrefill(empId, month, year);
      const e = r.employee;
      setEmp({ name: e.name, empCode: e.empCode, designation: e.designation, department: e.department, salary: e.salary, pan: e.pan, uan: e.uan, bankName: e.bankName, accountNumber: e.accountNumber, ifsc: e.ifsc });
      const wDays = r.daysInMonth || 30;
      const pDays = Math.min(r.presentDays + (r.leaveDays || 0), wDays) || wDays; // treat approved leaves as paid
      setWorkingDays(wDays);
      setPaidDays(pDays);
      setLeaveDays(r.leaveDays || 0);
      const perDay = e.salary / wDays;
      const lop = Math.max(0, wDays - pDays);
      setEarnings([{ label: 'Basic Salary', amount: Math.round(e.salary) }]);
      setDeductions(lop > 0 ? [{ label: `Loss of Pay (${lop} ${lop === 1 ? 'day' : 'days'})`, amount: Math.round(perDay * lop) }] : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load payroll data.');
      setEmp(null);
    } finally { setLoading(false); }
  };

  const gross = useMemo(() => sumLines(earnings), [earnings]);
  const totalDed = useMemo(() => sumLines(deductions), [deductions]);
  const net = gross - totalDed;
  const lopDays = Math.max(0, workingDays - paidDays);

  const editLine = (which: 'e' | 'd', i: number, patch: Partial<PayLine>) => {
    const set = which === 'e' ? setEarnings : setDeductions;
    set((rows) => rows.map((r, idx) => idx === i ? { ...r, ...patch } : r));
  };
  const addLine = (which: 'e' | 'd') => (which === 'e' ? setEarnings : setDeductions)((r) => [...r, { label: '', amount: 0 }]);
  const removeLine = (which: 'e' | 'd', i: number) => (which === 'e' ? setEarnings : setDeductions)((r) => r.filter((_, idx) => idx !== i));

  const print = () => {
    document.body.classList.add('printing-invoice');
    const cleanup = () => { document.body.classList.remove('printing-invoice'); window.removeEventListener('afterprint', cleanup); };
    window.addEventListener('afterprint', cleanup);
    window.print();
  };

  const save = async () => {
    if (!emp) return;
    setSaving(true); setError(''); setMsg('');
    try {
      await erpApi.savePayslip({
        employeeId: empId, employeeName: emp.name, empCode: emp.empCode, designation: emp.designation, department: emp.department,
        month, year, workingDays, paidDays, lopDays,
        earnings: earnings.filter((e) => e.label.trim()), deductions: deductions.filter((d) => d.label.trim()),
        bankName: emp.bankName, accountNumber: emp.accountNumber, ifsc: emp.ifsc, pan: emp.pan, uan: emp.uan,
      });
      setMsg('Salary slip saved.');
      loadRecent();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save slip.');
    } finally { setSaving(false); }
  };

  const reprint = (p: Payslip) => {
    setEmp({ name: p.employeeName, empCode: p.empCode, designation: p.designation, department: p.department, salary: 0, pan: p.bank?.pan, uan: p.bank?.uan, bankName: p.bank?.name, accountNumber: p.bank?.account, ifsc: p.bank?.ifsc });
    setMonth(p.month); setYear(p.year);
    setWorkingDays(p.workingDays); setPaidDays(p.paidDays);
    setEarnings(p.earnings); setDeductions(p.deductions);
    setTimeout(print, 60);
  };

  const removeSaved = async (p: Payslip) => {
    if (!window.confirm(`Delete slip ${p.slipNo}?`)) return;
    try { await erpApi.deletePayslip(p._id); loadRecent(); } catch { setError('Could not delete slip.'); }
  };

  const yearOpts = Array.from({ length: 6 }, (_, i) => now.getFullYear() - i);

  const LineTable: React.FC<{ which: 'e' | 'd'; title: string; rows: PayLine[]; total: number }> = ({ which, title, rows, total }) => (
    <div className={`${GLASS} overflow-hidden`}>
      <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-3">
        <h4 className="text-sm font-semibold text-slate-800">{title}</h4>
        <button onClick={() => addLine(which)} className="inline-flex items-center gap-1 rounded-full bg-[#2b2b2b] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-black"><Plus className="h-3 w-3" /> Add</button>
      </div>
      <div className="divide-y divide-slate-100">
        {rows.length === 0 && <p className="px-4 py-4 text-xs text-slate-400">No {title.toLowerCase()} yet.</p>}
        {rows.map((r, i) => (
          <div key={i} className="flex items-center gap-2 px-3 py-2">
            <input value={r.label} onChange={(e) => editLine(which, i, { label: e.target.value })} placeholder="Label"
              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800 outline-none focus:border-[#2b2b2b]" />
            <input type="number" value={r.amount} onChange={(e) => editLine(which, i, { amount: Number(e.target.value) })} placeholder="0"
              className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-right text-sm tabular-nums text-slate-800 outline-none focus:border-[#2b2b2b]" />
            <button onClick={() => removeLine(which, i)} className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-slate-200/70 px-4 py-2.5 text-sm font-bold text-slate-800">
        <span>Total</span><span className="tabular-nums">{fmtMoney(total)}</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3a3a3a] to-[#1f1f1f] text-[#f6d55c] shadow-md ring-1 ring-white/10"><Wallet className="h-5 w-5" /></span>
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#1f1f1f]">Salary Slips</h2>
          <p className="text-xs text-slate-500">Generate, print and save monthly salary slips for your team.</p>
        </div>
      </div>

      {/* Selector */}
      <div className={`${GLASS} relative z-20 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4`}>
        <div className="lg:col-span-1">
          <label className={lbl}>Employee</label>
          <CustomSelect value={empId} onChange={setEmpId} placeholder="Select employee"
            options={team.map((t) => ({ value: t._id, label: t.empCode ? `${t.name} · ${t.empCode}` : t.name }))} />
        </div>
        <div>
          <label className={lbl}>Month</label>
          <CustomSelect value={String(month)} onChange={(v) => setMonth(Number(v))} options={MONTHS.map((m, i) => ({ value: String(i + 1), label: m }))} />
        </div>
        <div>
          <label className={lbl}>Year</label>
          <CustomSelect value={String(year)} onChange={(v) => setYear(Number(v))} options={yearOpts.map((y) => ({ value: String(y), label: String(y) }))} />
        </div>
        <div className="flex items-end">
          <button onClick={loadPrefill} disabled={loading} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2b2b2b] px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-black disabled:opacity-60">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarDays className="h-4 w-4" />} Load details
          </button>
        </div>
      </div>

      {error && <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
      {msg && <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{msg}</p>}

      {emp && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="space-y-4">
          {/* employee + attendance */}
          <div className={`${GLASS} grid grid-cols-2 gap-3 p-4 sm:grid-cols-4`}>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs text-slate-500">Employee</p>
              <p className="font-semibold text-slate-800">{emp.name}</p>
              <p className="text-[11px] text-slate-500">{[emp.designation, emp.department].filter(Boolean).join(' · ') || emp.empCode}</p>
            </div>
            <div>
              <label className={lbl}>Working days</label>
              <input type="number" min={0} value={workingDays} onChange={(e) => setWorkingDays(Number(e.target.value))} className={fld} />
            </div>
            <div>
              <label className={lbl}>Paid days</label>
              <input type="number" min={0} value={paidDays} onChange={(e) => setPaidDays(Number(e.target.value))} className={fld} />
            </div>
            <div>
              <label className={lbl}>LOP days</label>
              <div className="rounded-xl bg-white/60 px-3 py-2.5 text-sm font-bold text-[#1f1f1f] ring-1 ring-white/80">{lopDays}{leaveDays ? <span className="ml-1 text-[10px] font-normal text-slate-400">({leaveDays} leave paid)</span> : null}</div>
            </div>
          </div>

          {/* earnings / deductions */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <LineTable which="e" title="Earnings" rows={earnings} total={gross} />
            <LineTable which="d" title="Deductions" rows={deductions} total={totalDed} />
          </div>

          {/* net + actions */}
          <div className={`${GLASS} flex flex-wrap items-center justify-between gap-3 p-4`}>
            <div>
              <p className="text-xs text-slate-500">Net Payable</p>
              <p className="text-3xl font-bold tabular-nums text-[#1f1f1f]">{fmtMoney(net)}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={save} disabled={saving} className="erp-form-primary inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-black/5 transition hover:text-[#2b2b2b] disabled:opacity-60">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
              </button>
              <button onClick={print} className="inline-flex items-center gap-2 rounded-xl bg-[#2b2b2b] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-black">
                <Printer className="h-4 w-4" /> Print slip
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Recent slips */}
      {recentLoading && <LoadingSkeleton rows={3} label="Loading salary slips" />}
      {!recentLoading && recent.length > 0 && (
        <div className={`${GLASS} overflow-hidden`}>
          <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-3">
            <h4 className="text-sm font-semibold text-slate-800">Recent slips</h4>

          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-slate-200/70 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-2.5">Slip No</th><th className="px-4 py-2.5">Employee</th><th className="px-4 py-2.5">Month</th>
                  <th className="px-4 py-2.5 text-right">Net Pay</th><th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((p) => (
                  <tr key={p._id} className="border-b border-slate-100 last:border-0 hover:bg-white/60">
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-600">{p.slipNo}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{p.employeeName}{p.empCode ? <span className="text-slate-400"> · {p.empCode}</span> : null}</td>
                    <td className="px-4 py-2.5 text-slate-600">{MONTHS[p.month - 1]} {p.year}</td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-slate-800">{fmtMoney(p.netPay)}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => reprint(p)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Reprint"><Printer className="h-3.5 w-3.5" /></button>
                        <button onClick={() => removeSaved(p)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!recentLoading && !emp && recent.length === 0 && (
        <div className={`${GLASS} flex flex-col items-center justify-center gap-2 py-16 text-center`}>
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f6d55c]/25 text-[#8a6500]"><FileText className="h-6 w-6" /></span>
          <p className="text-base font-semibold text-slate-800">Generate a salary slip</p>
          <p className="max-w-sm text-sm text-slate-500">Pick an employee and month, then “Load details” to auto-fill salary and attendance.</p>
        </div>
      )}

      {/* hidden print area — reuses the ERP's invoice print CSS */}
      {emp && createPortal(
        <div id="invoice-print-root" className="erp-shell hidden">
          <SalarySlipPrint company={company} emp={emp} month={month} year={year} workingDays={workingDays} paidDays={paidDays} lopDays={lopDays} earnings={earnings} deductions={deductions} />
        </div>,
        document.body,
      )}
    </div>
  );
};

export default SalarySlipPage;
