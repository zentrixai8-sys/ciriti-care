import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Wallet, Search, X, Loader2, Check, Plus, Trash2, CircleAlert, CalendarClock,
  TrendingDown, RefreshCw, Inbox, Receipt, Phone, BellRing,
} from 'lucide-react';
import { erpApi, fmtMoney, fmtDate, type PaymentFollowUp, type FollowUpState } from './erpApi';
import { CustomSelect } from './CustomSelect';

const EASE = [0.2, 0.8, 0.25, 1] as const;

const lbl = 'mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500';
const fld = 'w-full rounded-xl bg-white/60 px-3 py-2.5 text-sm text-slate-700 ring-1 ring-white/80 backdrop-blur-sm outline-none transition-all placeholder:text-slate-400 focus:bg-white/80 focus:ring-2 focus:ring-[#2b2b2b]';

const MODES = ['Cash', 'UPI', 'Bank transfer', 'Cheque', 'Card'].map((v) => ({ value: v, label: v }));

const FU_STYLE: Record<FollowUpState, { chip: string; label: string }> = {
  overdue: { chip: 'bg-rose-100 text-rose-700', label: 'Overdue' },
  today: { chip: 'bg-[#f6d55c] text-[#2b2b2b]', label: 'Due today' },
  upcoming: { chip: 'bg-sky-100 text-sky-700', label: 'Upcoming' },
  none: { chip: 'bg-slate-100 text-slate-500', label: 'Not set' },
};

const StatTile: React.FC<{ label: string; value: string; icon: React.ComponentType<{ className?: string }>; accent?: boolean }> = ({ label, value, icon: Icon, accent }) => (
  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }}
    className="rounded-2xl bg-white/80 p-3 sm:bg-white/60 sm:p-4 ring-1 ring-white/80 backdrop-blur-sm">
    <span className={`mb-2 sm:mb-3 flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-xl ${accent ? 'bg-gradient-to-br from-[#f6d55c] to-[#ffc700] text-[#2b2b2b]' : 'bg-[#2b2b2b] text-white'}`}>
      <Icon className="h-4 w-4" />
    </span>
    <p className="break-words text-base font-semibold sm:text-xl sm:font-light text-[#1f1f1f]">{value}</p>
    <p className="mt-0.5 text-[11px] text-slate-500">{label}</p>
  </motion.div>
);

// ── payment history + record payment + follow-up ──
const DetailModal: React.FC<{ row: PaymentFollowUp; onClose: () => void; onSaved: () => void }> = ({ row, onClose, onSaved }) => {
  const still = useReducedMotion();
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [mode, setMode] = useState('');
  const [reference, setReference] = useState('');
  const [nextDate, setNextDate] = useState(row.followUp?.nextDate ? String(row.followUp.nextDate).slice(0, 10) : '');
  const [remark, setRemark] = useState(row.followUp?.remark || '');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  const addPayment = async () => {
    setErr('');
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) return setErr('Enter an amount greater than zero');
    if (amt > row.balance) return setErr(`Amount cannot exceed the balance of ${fmtMoney(row.balance)}`);

    setBusy('pay');
    try {
      await erpApi.addPayment(row._id, { amount: amt, date, mode, reference });
      setAmount(''); setReference('');
      onSaved();
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to record payment');
    } finally {
      setBusy('');
    }
  };

  const removePayment = async (paymentId: string) => {
    if (!window.confirm('Remove this payment entry? The balance will go back up.')) return;
    setBusy(paymentId);
    try {
      await erpApi.deletePayment(row._id, paymentId);
      onSaved();
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to remove the payment');
    } finally {
      setBusy('');
    }
  };

  const saveFollowUp = async () => {
    setErr('');
    setBusy('fu');
    try {
      await erpApi.saveFollowUp(row._id, { nextDate: nextDate || null, remark });
      onSaved();
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to save the follow-up');
    } finally {
      setBusy('');
    }
  };

  return createPortal(
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
      className="erp-shell fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <motion.div
        initial={still ? false : { opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: 0.97 }}
        transition={{ duration: 0.25, ease: EASE }} onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-[#faf8f3] shadow-2xl">

        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#2b2b2b] to-black px-6 py-5 text-white">
          <div className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[#f6d55c]/20 blur-3xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="font-mono text-xs font-bold text-[#f6d55c]">Invoice #{row.invoiceNo}</span>
              <h2 className="mt-1 truncate text-lg font-bold">{row.buyer?.name}</h2>
              <p className="mt-0.5 text-xs text-white/60">
                {fmtDate(row.invoiceDate)} · {row.ageDays} day{row.ageDays === 1 ? '' : 's'} old
                {row.buyer?.mobile ? ` · ${row.buyer.mobile}` : ''}
              </p>
            </div>
            <button onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white/70 transition-colors hover:bg-white/15 hover:text-white">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative mt-4 grid grid-cols-3 gap-2">
            {[
              ['Invoice total', fmtMoney(row.grandTotal), 'text-white'],
              ['Received', fmtMoney(row.paidAmount), 'text-emerald-300'],
              ['Balance', fmtMoney(row.balance), 'text-[#f6d55c]'],
            ].map(([k, v, cls]) => (
              <div key={k} className="rounded-xl bg-white/10 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wide text-white/50">{k}</p>
                <p className={`text-sm font-bold ${cls}`}>{v}</p>
              </div>
            ))}
          </div>
        </div>

        <div data-lenis-prevent className="erp-slim-scroll min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
          {/* history */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Payment history</p>
            {row.openingPaid <= 0 && row.payments.length === 0 ? (
              <p className="rounded-xl bg-white/50 px-3 py-6 text-center text-xs text-slate-400">Nothing received yet.</p>
            ) : (
              <div className="space-y-2">
                {row.openingPaid > 0 && (
                  <div className="flex items-center gap-3 rounded-xl bg-white/60 px-3 py-2.5 ring-1 ring-white/80">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-500">
                      <Receipt className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-slate-800">Recorded at billing</span>
                      <span className="block text-[11px] text-slate-400">Before itemised tracking began</span>
                    </span>
                    <span className="shrink-0 text-sm font-bold text-slate-700">{fmtMoney(row.openingPaid)}</span>
                  </div>
                )}
                {row.payments.map((p) => (
                  <div key={p._id} className="flex items-center gap-3 rounded-xl bg-white/60 px-3 py-2.5 ring-1 ring-white/80">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                      <Check className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-slate-800">{fmtDate(p.date)}</span>
                      <span className="block truncate text-[11px] text-slate-400">
                        {[p.mode, p.reference, p.note].filter(Boolean).join(' · ') || 'No details'}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-bold text-emerald-700">{fmtMoney(p.amount)}</span>
                    <button onClick={() => removePayment(p._id)} disabled={!!busy} title="Remove entry"
                      className="shrink-0 text-rose-400 transition-colors hover:text-rose-600 disabled:opacity-40">
                      {busy === p._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* record payment */}
          {row.balance > 0 && (
            <div className="rounded-2xl bg-white/50 p-4 ring-1 ring-white/80">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Record a payment</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div><label className={lbl}>Amount (₹)</label><input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={String(row.balance)} className={fld} /></div>
                <div><label className={lbl}>Date</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={fld} /></div>
                <div><label className={lbl}>Mode</label><CustomSelect value={mode} onChange={setMode} placeholder="Select" options={MODES} /></div>
                <div><label className={lbl}>Reference</label><input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="UTR / cheque no" className={fld} /></div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <button onClick={() => setAmount(String(row.balance))} className="text-xs font-semibold text-slate-500 underline-offset-2 hover:text-[#2b2b2b] hover:underline">
                  Pay full balance ({fmtMoney(row.balance)})
                </button>
                <button onClick={addPayment} disabled={!!busy}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#2b2b2b] px-4 py-2 text-sm font-bold text-white shadow-lg transition-all hover:bg-black disabled:opacity-50">
                  {busy === 'pay' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add payment
                </button>
              </div>
            </div>
          )}

          {/* follow-up */}
          <div className="rounded-2xl bg-white/50 p-4 ring-1 ring-white/80">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Next follow-up</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div><label className={lbl}>Date</label><input type="date" value={nextDate} onChange={(e) => setNextDate(e.target.value)} className={fld} /></div>
              <div className="sm:col-span-2"><label className={lbl}>Remark</label><input value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="e.g. Call accounts dept after 25th" className={fld} /></div>
            </div>
            <div className="mt-3 flex justify-end">
              <button onClick={saveFollowUp} disabled={!!busy}
                className="inline-flex items-center gap-2 rounded-xl bg-white/70 px-4 py-2 text-sm font-semibold text-slate-700 ring-1 ring-white/80 transition-all hover:bg-white disabled:opacity-50">
                {busy === 'fu' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarClock className="h-4 w-4" />} Save follow-up
              </button>
            </div>
          </div>

          {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{err}</p>}
        </div>

        <div className="flex shrink-0 justify-end border-t border-white/80 bg-white/40 px-6 py-4 backdrop-blur-sm">
          <button onClick={onClose} className="rounded-xl bg-white/60 px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-white/80 hover:bg-white">Close</button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
};

export const PaymentFollowUpPage: React.FC = () => {
  const [rows, setRows] = useState<PaymentFollowUp[]>([]);
  const [stats, setStats] = useState({ outstanding: 0, overdue: 0, dueToday: 0, billsPending: 0, collected: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState('pending');
  const [detail, setDetail] = useState<PaymentFollowUp | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    erpApi.paymentFollowUps({ q: query.trim(), scope })
      .then((r) => { setRows(r.rows || []); setStats(r.stats); })
      .catch(() => setError('Could not load payment follow-ups. Is the backend running?'))
      .finally(() => setLoading(false));
  }, [query, scope]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-y-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="shrink-0 rounded-lg bg-white/60 p-2 ring-1 ring-white/80"><Wallet className="h-6 w-6 text-[#2b2b2b]" /></div>
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#1f1f1f] sm:text-3xl lg:text-4xl">Payment Follow-up</h1>
            <p className="mt-1 text-sm text-slate-500">{stats.billsPending} invoice{stats.billsPending === 1 ? '' : 's'} awaiting payment</p>
          </div>
        </div>
        <button onClick={load} title="Refresh" className="shrink-0 rounded-full bg-white/60 p-2.5 text-slate-600 ring-1 ring-white/80 transition-colors hover:text-[#2b2b2b]">
          <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Total outstanding" value={fmtMoney(stats.outstanding)} icon={TrendingDown} />
        <StatTile label="Follow-ups overdue" value={String(stats.overdue)} icon={CircleAlert} />
        <StatTile label="Due today" value={String(stats.dueToday)} icon={BellRing} accent />
        <StatTile label="Collected this month" value={fmtMoney(stats.collected)} icon={Wallet} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 basis-full sm:min-w-[200px] sm:flex-1 sm:basis-auto sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search invoice no, buyer or mobile…"
            className="w-full rounded-xl bg-white/60 py-2.5 pl-10 pr-3 text-sm text-slate-700 ring-1 ring-white/80 backdrop-blur-sm outline-none transition-all focus:ring-2 focus:ring-[#2b2b2b]" />
        </div>
        <CustomSelect value={scope} onChange={setScope} className="min-w-0 flex-1 sm:w-48 sm:flex-none sm:shrink-0"
          options={[{ value: 'pending', label: 'All pending' }, { value: 'overdue', label: 'Follow-up overdue' }, { value: 'all', label: 'All invoices' }]} />
      </div>

      {error && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-8 text-center text-sm text-red-600">{error}</div>}

      {!error && (
        <div className="overflow-hidden rounded-2xl bg-white/60 ring-1 ring-white/80 backdrop-blur-sm">
          <div className="overflow-x-auto">
            <table className="erp-mobile-table w-full min-w-[980px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/40">
                  {['Inv', 'Buyer', 'Invoice date', 'Age', 'Total', 'Received', 'Balance', 'Payments', 'Next follow-up', ''].map((h, i) => (
                    <th key={h || i} className={`px-4 py-3 text-xs font-semibold text-slate-600 ${i >= 4 && i <= 6 ? 'text-right' : 'text-left'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={10} className="px-4 py-12 text-center text-slate-400"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></td></tr>
                ) : rows.length === 0 ? (
                  <tr><td colSpan={10} className="px-4 py-14 text-center text-slate-400">
                    <Inbox className="mx-auto mb-2 h-7 w-7" />
                    <p className="text-sm">{query ? 'No invoices match your search' : 'Nothing pending — everything is collected'}</p>
                  </td></tr>
                ) : rows.map((r) => {
                  const fu = FU_STYLE[r.followUpState];
                  const pct = r.grandTotal > 0 ? Math.round((r.paidAmount / r.grandTotal) * 100) : 0;
                  return (
                    <motion.tr key={r._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      onClick={() => setDetail(r)}
                      className="cursor-pointer border-b border-slate-100 transition hover:bg-slate-50/40">
                      <td data-label="Invoice" className="px-4 py-3 font-mono text-xs font-bold text-slate-700"><div className="erp-mobile-value">{r.invoiceNo}</div></td>
                      <td data-label="Buyer" className="px-4 py-3"><div className="erp-mobile-value">
                        <span className="block font-medium text-slate-800">{r.buyer?.name}</span>
                        {r.buyer?.mobile && (
                          <span className="flex items-center gap-1 text-[11px] text-slate-400"><Phone className="h-3 w-3" />{r.buyer.mobile}</span>
                        )}
                      </div></td>
                      <td data-label="Invoice date" className="px-4 py-3 font-bold text-slate-800"><div className="erp-mobile-value">{fmtDate(r.invoiceDate)}</div></td>
                      <td data-label="Age" className="px-4 py-3"><div className="erp-mobile-value">
                        <span className={`text-xs font-semibold ${r.ageDays > 60 ? 'text-rose-600' : r.ageDays > 30 ? 'text-amber-600' : 'text-slate-500'}`}>
                          {r.ageDays}d
                        </span>
                      </div></td>
                      <td data-label="Total" className="px-4 py-3 text-right font-bold text-slate-800"><div className="erp-mobile-value">{fmtMoney(r.grandTotal)}</div></td>
                      <td data-label="Received" className="px-4 py-3 text-right"><div className="erp-mobile-value">
                        <span className="block font-bold text-emerald-700">{fmtMoney(r.paidAmount)}</span>
                        <span className="mt-1 block h-1 w-full overflow-hidden rounded-full bg-slate-200">
                          <span className="block h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                        </span>
                      </div></td>
                      <td data-label="Balance" className="px-4 py-3 text-right font-bold text-rose-600"><div className="erp-mobile-value">{fmtMoney(r.balance)}</div></td>
                      <td data-label="Payments" className="px-4 py-3 text-slate-500"><div className="erp-mobile-value">
                        {r.payments.length > 0 || r.openingPaid > 0 ? (
                          <>
                            <span className="text-xs font-semibold text-slate-700">{r.payments.length + (r.openingPaid > 0 ? 1 : 0)} entr{r.payments.length + (r.openingPaid > 0 ? 1 : 0) === 1 ? 'y' : 'ies'}</span>
                            {r.payments.length > 0 && (
                              <span className="block text-[11px] text-slate-400">last {fmtDate(r.payments[r.payments.length - 1].date)}</span>
                            )}
                          </>
                        ) : <span className="text-xs text-slate-400">None</span>}
                      </div></td>
                      <td data-label="Next follow-up" className="px-4 py-3"><div className="erp-mobile-value">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${fu.chip}`}>{fu.label}</span>
                        {r.followUp?.nextDate && <span className="mt-1 block text-[11px] text-slate-400">{fmtDate(r.followUp.nextDate)}</span>}
                        {r.followUp?.remark && <span className="block max-w-[180px] truncate text-[11px] text-slate-400" title={r.followUp.remark}>{r.followUp.remark}</span>}
                      </div></td>
                      <td data-label="Actions" className="px-4 py-3 text-right"><div className="erp-mobile-value">
                        <span className="rounded-lg bg-white/70 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 ring-1 ring-white/80">Open</span>
                      </div></td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AnimatePresence>
        {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onSaved={load} />}
      </AnimatePresence>
    </div>
  );
};
