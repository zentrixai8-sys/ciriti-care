import { lockScroll } from '../../utils/smoothScroll';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, X, Trash2, Loader2, Truck, Check, Banknote, Landmark, Clock } from 'lucide-react';
import { erpApi, fmtMoney, type ProductOption, type CustomerOption, type EmployeeOption } from './erpApi';
import { OrderProductPicker } from './OrderProductPicker';

type Item = { key: string; productId: string; productName: string; quantity: string; unitPrice: string; gstRate: string };
const newItem = (): Item => ({ key: crypto.randomUUID(), productId: '', productName: '', quantity: '1', unitPrice: '', gstRate: '0' });
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const field = 'min-h-11 w-full min-w-0 rounded-xl border border-slate-400 bg-white px-3 py-2 text-base font-medium text-slate-900 placeholder:text-slate-600 placeholder:opacity-100 hover:border-slate-500 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 sm:text-sm';

export function SalesOrderForm({ onClose, onSaved, allowAssignment = false }: { onClose: () => void; onSaved: () => void; allowAssignment?: boolean }) {
  const [requestId] = useState(() => crypto.randomUUID());
  const [customer, setCustomer] = useState({ name: '', phone: '', city: '', address: '' });
  const [suggestions, setSuggestions] = useState<CustomerOption[]>([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [items, setItems] = useState<Item[]>(() => [newItem()]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [employeeId, setEmployeeId] = useState('');
  const [assignmentError, setAssignmentError] = useState('');
  useEffect(() => {
    if (!allowAssignment) return;
    let active = true;
    erpApi.employees().then(({ rows }) => { if (active) setEmployees(rows || []); })
      .catch(() => { if (active) setAssignmentError('Could not load salespeople.'); });
    return () => { active = false; };
  }, [allowAssignment]);
  const [paymentMethod, setPaymentMethod] = useState('credit');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const savingRef = useRef(false), closeRef = useRef(onClose);
  savingRef.current = saving; closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const releaseScroll = lockScroll();
    formRef.current?.querySelector<HTMLButtonElement>('[aria-label="Close order form"]')?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !savingRef.current) closeRef.current();
      if (event.key !== 'Tab') return;
      const nodes = formRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled)');
      if (!nodes?.length) return;
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', keydown);
    return () => { releaseScroll(); document.removeEventListener('keydown', keydown); previous?.focus(); };
  }, []);
  useEffect(() => {
    const q = customer.name.trim();
    if (!suggestOpen || q.length < 2) { setSuggestions([]); return; }
    let active = true;
    const timer = window.setTimeout(() => {
      erpApi.searchCustomers(q).then((result) => { if (active) setSuggestions((result.rows || []).slice(0, 8)); }).catch(() => { if (active) setSuggestions([]); });
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [customer.name, suggestOpen]);
  const subtotalOf =(item: Item) => round((Number(item.quantity) || 0) * round(Number(item.unitPrice) || 0));
  const subtotal = round(items.reduce((sum, item) => sum + subtotalOf(item), 0));
  const tax = round(items.reduce((sum, item) => sum + round(subtotalOf(item) * (Number(item.gstRate) || 0) / 100), 0));
  const total = round(subtotal + tax);
  const changeItem = (key: string, field: 'quantity' | 'unitPrice' | 'gstRate', value: string) => setItems((rows) => rows.map((item) => item.key === key ? { ...item, [field]: value } : item));
  const selectProduct = (key: string, product: ProductOption) => setItems((rows) => rows.map((item) => item.key === key ? { ...item, productId: product._id, productName: product.productName, unitPrice: String(product.unitPrice ?? 0), gstRate: String(product.gstRate ?? 0) } : item));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); if (saving) return;
    if (items.some((item) => !item.productId)) { setError('Select a product for every item.'); return; }
    setSaving(true); setError('');
    try {
      await erpApi.createSalesOrder({ requestId, employeeId: employeeId || undefined, customer, paymentMethod, items: items.map((item) => ({ productId: item.productId, productName: item.productName, quantity: Number(item.quantity), unitPrice: Number(item.unitPrice), gstRate: Number(item.gstRate) })) });
      onSaved();
    } catch (error) { setError(error instanceof Error ? error.message : 'Could not create order.'); }
    finally { setSaving(false); }
  };

  return createPortal(<div className="fixed inset-0 z-[150] flex items-end justify-center bg-slate-950/45 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => !saving && onClose()}>
    <form ref={formRef} role="dialog" aria-modal="true" aria-labelledby="new-so-title" onSubmit={submit} onClick={(event) => event.stopPropagation()} className="erp-form-theme flex max-h-[94dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] bg-[#faf9f5] shadow-2xl sm:max-h-[90dvh] sm:rounded-3xl">
      <header className="erp-form-header shrink-0 border-b border-amber-900/5 bg-gradient-to-br from-[#fffdf6] to-[#f7efcf] px-4 pb-3 pt-2 sm:px-5 sm:pt-4">
        <div aria-hidden className="mx-auto mb-3 h-1 w-9 rounded-full bg-[#d9d1b7] sm:hidden" />
        <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2b2b2b] text-[#f6d55c]"><Truck className="h-4 w-4" /></span><div><h2 id="new-so-title" className="text-base font-bold tracking-tight text-slate-900">New sales order</h2><p className="mt-0.5 text-[11px] text-slate-700">Customer details, products and payment</p></div></div><button type="button" disabled={saving} onClick={onClose} aria-label="Close order form" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-700 hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-amber-500"><X className="h-4 w-4" /></button></div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <fieldset disabled={saving} className="min-w-0 space-y-4 p-4 sm:p-5">
          <section className="space-y-2.5" aria-labelledby="so-customer-label"><h3 id="so-customer-label" className="text-xs font-semibold text-slate-700">Customer details</h3><div className="grid grid-cols-2 gap-2.5">
            <div className="relative col-span-2"><label className="block space-y-1 text-[11px] font-semibold text-slate-700">Customer name<input required maxLength={160} autoComplete="off" placeholder="Hospital or customer name" value={customer.name} onChange={(event) => { setCustomer({ ...customer, name: event.target.value }); setSuggestOpen(true); }} onFocus={() => setSuggestOpen(true)} onBlur={() => setSuggestOpen(false)} className={field} /></label>
              {suggestOpen && suggestions.length > 0 && <ul role="listbox" aria-label="Matching customers" className="absolute left-0 right-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-300 bg-white py-1 shadow-lg">{suggestions.map((option) => <li key={option._id} role="option" aria-selected={false}><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { setCustomer((value) => ({ ...value, name: option.name, phone: option.mobile || value.phone, city: option.city || value.city })); setSuggestOpen(false); setSuggestions([]); }} className="flex w-full flex-col px-3 py-2 text-left text-sm hover:bg-amber-50"><span className="font-semibold text-slate-900">{option.name}</span>{(option.city || option.mobile) && <span className="text-[11px] text-slate-600">{[option.city, option.mobile].filter(Boolean).join(' · ')}</span>}</button></li>)}</ul>}
            </div>
            <label className="min-w-0 space-y-1 text-[11px] font-semibold text-slate-700">Phone<input required type="tel" maxLength={20} inputMode="tel" placeholder="Phone number" value={customer.phone} onChange={(event) => setCustomer({ ...customer, phone: event.target.value })} className={field} /></label>
            <label className="min-w-0 space-y-1 text-[11px] font-semibold text-slate-700">City<input maxLength={160} placeholder="City" value={customer.city} onChange={(event) => setCustomer({ ...customer, city: event.target.value })} className={field} /></label>
            <label className="col-span-2 space-y-1 text-[11px] font-semibold text-slate-700">Address <span className="font-normal text-slate-600">(optional)</span><input maxLength={1000} placeholder="Street, area or delivery location" value={customer.address} onChange={(event) => setCustomer({ ...customer, address: event.target.value })} className={field} /></label>
          </div></section>

          <section aria-labelledby="so-items-label" className="space-y-2"><div className="flex items-center justify-between"><h3 id="so-items-label" className="text-xs font-semibold text-slate-700">Order items <span className="ml-1 text-[11px] font-normal text-slate-600">({items.length})</span></h3><span className="text-[11px] text-slate-600">Prices in INR</span></div>
            {items.map((item, index) => <div key={item.key} className="space-y-2.5 rounded-2xl border border-slate-400 bg-white p-3"><div className="flex items-center justify-between"><span className="text-[9px] font-semibold uppercase tracking-wider text-slate-600">Item {index + 1}</span>{items.length > 1 && <button type="button" onClick={() => setItems((rows) => rows.filter((row) => row.key !== item.key))} aria-label={`Remove item ${index + 1}`} className="flex h-7 w-7 items-center justify-center text-red-400"><Trash2 className="h-3.5 w-3.5" /></button>}</div>
              <div><p className="mb-1 text-[11px] font-semibold text-slate-700">Product / equipment</p><OrderProductPicker value={item.productName} selectedId={item.productId} disabled={saving} onSelect={(product) => selectProduct(item.key, product)} /></div>
              <div className="grid grid-cols-[.7fr_1.3fr_.8fr] gap-2">{([{ field: 'quantity', label: 'Qty', min: '0.001', max: '1000000', step: '0.001' }, { field: 'unitPrice', label: 'Unit price', min: '0', max: '1000000000', step: '0.01' }, { field: 'gstRate', label: 'GST %', min: '0', max: '100', step: '0.01' }] as const).map(({ field: key, label, ...limits }) => <label key={key} className="min-w-0 space-y-1 text-[11px] font-semibold text-slate-700">{label}<input required type="number" inputMode="decimal" {...limits} value={item[key]} onChange={(event) => changeItem(item.key, key, event.target.value)} className={field + ' px-2 tabular-nums'} /></label>)}</div>
              {item.productId && <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-[11px] text-slate-600"><span>Item total incl. GST</span><span className="font-semibold tabular-nums text-slate-600">{fmtMoney(round(subtotalOf(item) + round(subtotalOf(item) * (Number(item.gstRate) || 0) / 100)))}</span></div>}
            </div>)}
            <button type="button" disabled={items.length >= 100} onClick={() => setItems([...items, newItem()])} className="flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#9a7b26] text-[11px] font-semibold text-[#73530d] disabled:opacity-40"><Plus className="h-3.5 w-3.5" />Add another item</button>
          </section>

          {allowAssignment && <label className="block space-y-1 text-xs font-semibold text-slate-700">Salesperson
            <select className={field} value={employeeId} onChange={event => setEmployeeId(event.target.value)}>
              <option value="">Unassigned</option>
              {employees.map(employee => <option key={employee._id} value={employee._id}>{employee.name}{employee.empCode ? ' (' + employee.empCode + ')' : ''}</option>)}
            </select>
            {assignmentError && <span role="alert" className="block text-red-700">{assignmentError}</span>}
          </label>}
          <section aria-labelledby="so-payment-label"><h3 id="so-payment-label" className="mb-2 text-xs font-semibold text-slate-700">Payment method</h3><div role="group" aria-labelledby="so-payment-label" className="grid grid-cols-3 gap-2">{[{ value: 'credit', label: 'Credit', icon: Clock }, { value: 'cash', label: 'Cash', icon: Banknote }, { value: 'bank_transfer', label: 'Bank transfer', icon: Landmark }].map(({ value, label, icon: Icon }) => <button type="button" key={value} onClick={() => setPaymentMethod(value)} aria-pressed={paymentMethod === value} className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-1.5 text-[11px] font-semibold ${paymentMethod === value ? 'border-[#d9be59] bg-[#fff3ca] text-[#735917]' : 'border-slate-400 bg-white text-slate-700'}`}><Icon className="h-3.5 w-3.5 shrink-0" />{label}</button>)}</div></section>
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}
        </fieldset>
      </div>

      <footer className="shrink-0 border-t border-slate-300 bg-white px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 sm:px-5"><div className="mb-2 flex justify-between text-[11px] text-slate-600"><span>Subtotal {fmtMoney(subtotal)}</span><span>GST {fmtMoney(tax)}</span></div><div className="flex items-center justify-between gap-3"><div className="min-w-0"><p className="text-[11px] text-slate-600">Total incl. GST</p><strong className="break-words text-lg font-bold tabular-nums text-slate-900">{fmtMoney(total)}</strong></div><button type="submit" disabled={saving} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#2b2b2b] px-4 text-xs font-semibold text-[#f6d55c] disabled:opacity-50">{saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}Create order</button></div></footer>
    </form>
  </div>, document.body);
}
