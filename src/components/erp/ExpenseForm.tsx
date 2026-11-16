import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Wallet, Plus, X, Trash2, Loader2, Check, Banknote, Smartphone, CreditCard, Landmark, MoreHorizontal } from 'lucide-react';
import { erpApi, fmtMoney } from './erpApi';

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const field = 'min-h-11 w-full min-w-0 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-base font-normal text-slate-800 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 sm:text-sm';
const methods = [
  { value: 'Cash', label: 'Cash', icon: Banknote },
  { value: 'UPI', label: 'UPI', icon: Smartphone },
  { value: 'Card', label: 'Card', icon: CreditCard },
  { value: 'Bank Transfer', label: 'Transfer', icon: Landmark },
  { value: 'Other', label: 'Other', icon: MoreHorizontal },
];

export function ExpenseForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [requestId] = useState(() => crypto.randomUUID());
  const [date, setDate] = useState(today);
  const [session, setSession] = useState('logout');
  const [method, setMethod] = useState('Cash');
  const [location, setLocation] = useState('');
  const [items, setItems] = useState([{ name: '', amount: '' }]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const savingRef = useRef(false);
  const closeRef = useRef(onClose);
  savingRef.current = saving; closeRef.current = onClose;
  const total = items.reduce((sum, item) => sum + Math.round((Number(item.amount) || 0) * 100), 0) / 100;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    formRef.current?.querySelector<HTMLButtonElement>('[aria-label="Close expense form"]')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !savingRef.current) closeRef.current();
      if (event.key !== 'Tab') return;
      const elements = formRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)');
      if (!elements?.length) return;
      const first = elements[0], last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = overflow; document.removeEventListener('keydown', onKey); previous?.focus(); };
  }, []);

  const save = async (event: React.FormEvent) => {
    event.preventDefault(); if (saving) return;
    setSaving(true); setError('');
    try {
      await erpApi.createExpense({ requestId, date, expenseType: session, paymentMethod: method, locationName: location, expenseList: items.map((item) => ({ name: item.name, amount: Number(item.amount) })) });
      onSaved();
    } catch (error) { setError(error instanceof Error ? error.message : 'Could not submit expense'); }
    finally { setSaving(false); }
  };

  return createPortal(<div className="fixed inset-0 z-[150] flex items-end justify-center bg-slate-950/45 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => !saving && onClose()}>
    <form ref={formRef} onSubmit={save} role="dialog" aria-modal="true" aria-labelledby="expense-form-title" className="erp-form-theme flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-[#faf9f5] shadow-2xl sm:max-h-[90dvh] sm:rounded-3xl" onClick={(event) => event.stopPropagation()}>
      <header className="erp-form-header shrink-0 border-b border-amber-900/5 bg-gradient-to-br from-[#fffdf6] to-[#f7efcf] px-4 pb-3 pt-2 sm:pt-4">
        <div aria-hidden className="mx-auto mb-3 h-1 w-9 rounded-full bg-[#d9d1b7] sm:hidden" />
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2b2b2b] text-[#f6d55c]"><Wallet className="h-4 w-4" /></span><div><h2 id="expense-form-title" className="text-base font-bold tracking-tight text-slate-900">Add expense</h2><p className="mt-0.5 text-[10px] text-slate-500">Add items and send for review</p></div></div>
          <button type="button" disabled={saving} onClick={onClose} aria-label="Close expense form" className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-amber-500"><X className="h-4 w-4" /></button>
        </div>
      </header>

      <fieldset disabled={saving} className="min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
        <div className="grid grid-cols-2 items-end gap-2.5">
          <label className="block min-w-0 space-y-1.5 text-[11px] font-semibold text-slate-500">Expense date<input required type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} className={field + ' max-w-full px-2'} /></label>
          <div className="min-w-0"><p id="expense-session-label" className="mb-1.5 text-[11px] font-semibold text-slate-500">Session</p><div role="group" aria-labelledby="expense-session-label" className="flex min-h-11 rounded-xl border border-slate-200/80 bg-white p-1">{[{ value: 'login', label: 'Check-in' }, { value: 'logout', label: 'Check-out' }].map(({ value, label }) => <button type="button" key={value} onClick={() => setSession(value)} aria-pressed={session === value} className={`min-w-0 flex-1 rounded-lg px-1 py-1.5 text-[10px] font-semibold transition-colors ${session === value ? 'bg-[#2b2b2b] text-[#f6d55c] shadow-sm' : 'text-slate-500'}`}>{label}</button>)}</div></div>
        </div>

        <section aria-label="Expense items" className="space-y-2">
          <div className="flex items-center justify-between"><h3 className="text-xs font-semibold text-slate-700">Expense items <span className="ml-1 text-[10px] font-normal text-slate-400">({items.length})</span></h3><span className="text-[10px] text-slate-400">Amount in INR</span></div>
          {items.map((item, index) => <div key={index} className="rounded-2xl border border-slate-200/70 bg-white p-3">
            <div className="mb-2 flex items-center justify-between"><span className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">Item {index + 1}</span>{items.length > 1 && <button type="button" onClick={() => setItems(items.filter((_, i) => i !== index))} aria-label={`Remove item ${index + 1}`} className="flex h-7 w-7 items-center justify-center text-red-400"><Trash2 className="h-3.5 w-3.5" /></button>}</div>
            <div className="grid grid-cols-[minmax(0,1fr)_100px] gap-2">
              <label className="min-w-0 space-y-1 text-[10px] font-medium text-slate-500">Description<input required maxLength={200} value={item.name} onChange={(event) => setItems(items.map((value, i) => i === index ? { ...value, name: event.target.value } : value))} placeholder="Travel, meals..." className={field + ' px-2.5'} /></label>
              <label className="min-w-0 space-y-1 text-[10px] font-medium text-slate-500">Amount<input required type="number" min="0.01" max="10000000" step="0.01" inputMode="decimal" value={item.amount} onChange={(event) => setItems(items.map((value, i) => i === index ? { ...value, amount: event.target.value } : value))} placeholder="0.00" className={field + ' px-2.5 tabular-nums'} /></label>
            </div>
          </div>)}
          <button type="button" disabled={items.length >= 50} onClick={() => setItems([...items, { name: '', amount: '' }])} className="flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#d9c98e] text-[11px] font-semibold text-[#8a6b18] disabled:opacity-40"><Plus className="h-3.5 w-3.5" />Add another item</button>
        </section>

        <section aria-labelledby="expense-payment-label"><h3 id="expense-payment-label" className="mb-2 text-xs font-semibold text-slate-700">Payment method</h3><div role="group" aria-labelledby="expense-payment-label" className="grid grid-cols-5 gap-1.5">{methods.map(({ value, label, icon: Icon }) => <button key={value} type="button" onClick={() => setMethod(value)} aria-pressed={method === value} className={`flex min-h-[58px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border px-0.5 py-2 text-[9px] font-medium transition-colors ${method === value ? 'border-[#d9be59] bg-[#fff3ca] text-[#735917]' : 'border-slate-200/70 bg-white text-slate-500'}`}><Icon className="h-4 w-4" /><span>{label}</span></button>)}</div></section>

        <label className="block space-y-1.5 text-[11px] font-semibold text-slate-500">Location <span className="font-normal text-slate-400">(optional)</span><input maxLength={500} value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Office, city or visit location" className={field} /></label>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}
      </fieldset>

      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200/60 bg-white px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3"><div className="min-w-0"><p className="text-[10px] text-slate-400">Total amount</p><strong className="break-words text-lg font-bold tabular-nums text-slate-900">{fmtMoney(total)}</strong></div><button disabled={saving} type="submit" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#2b2b2b] px-4 text-xs font-semibold text-[#f6d55c] shadow-sm disabled:opacity-50">{saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}Submit expense</button></footer>
    </form>
  </div>, document.body);
}
