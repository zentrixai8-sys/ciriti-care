import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  X, Plus, Trash2, Search, Loader2, Check, Building2, UserRound, Percent, CalendarClock, Package, ChevronDown, UserPlus,
} from 'lucide-react';
import { erpApi, fmtMoney, type CustomerOption, type EmployeeOption, type ProductOption, type ErpUser, type TermItem } from './erpApi';
import { generateQuotationPdf } from '../../utils/quotationPdf';
import { QuotationCompanyDetails } from './QuotationCompanyDetails';
import { storeQuotationPdf } from './quotationFiles';
import { QuotationSignatureField } from './QuotationSignatureField';
import type { QuotationSignatureInput } from '../../utils/quotationSignature';
import { OrderProductPicker } from './OrderProductPicker';

const EASE = [0.2, 0.8, 0.25, 1] as const;

interface LineItem { productId?: string; productName: string; hsnCode: string; quantity: number; price: number; gstRate?: number; productSource?: 'master'; specifications?: string[]; masterPrice?: number }
interface Charge { title: string; amount: number }

const num = (v: string) => (v === '' ? 0 : Number(v) || 0);

const empInitials = (s = '') => s.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

// Premium searchable sales-person picker.
export const SalesPersonSelect: React.FC<{ employees: EmployeeOption[]; value: string; onChange: (id: string) => void; disabled?: boolean }> = ({ employees, value, onChange, disabled }) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const selected = employees.find((e) => e._id === value);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onEsc);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onEsc); };
  }, [open]);

  const filtered = q.trim()
    ? employees.filter((e) => `${e.name} ${e.empCode || ''}`.toLowerCase().includes(q.toLowerCase()))
    : employees;

  const pick = (id: string) => { onChange(id); setOpen(false); setQ(''); };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full items-center gap-2 rounded-lg border bg-slate-50 px-2.5 py-2 text-left text-sm transition-all ${open ? 'border-violet-400 bg-white ring-2 ring-violet-100' : 'border-slate-200 hover:border-violet-300'}`}
      >
        {selected ? (
          <>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-[10px] font-bold text-white">{empInitials(selected.name)}</span>
            <span className="min-w-0 flex-1 truncate font-medium text-slate-800">{selected.name}</span>
            {selected.empCode && <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-500">{selected.empCode}</span>}
          </>
        ) : (
          <span className="flex-1 text-slate-400">Select sales person…</span>
        )}
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute z-40 mt-1.5 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_20px_50px_-15px_rgba(15,23,42,0.35)]"
          >
            <div className="border-b border-slate-100 p-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  autoFocus
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search sales person…"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2 text-xs outline-none transition-all focus:border-violet-400 focus:bg-white"
                />
              </div>
            </div>
            <div data-lenis-prevent className="max-h-56 overflow-y-auto p-1">
              <button type="button" onClick={() => pick('')} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-slate-500 transition-colors hover:bg-slate-50">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400">—</span>
                No sales person
              </button>
              {filtered.map((e) => {
                const active = e._id === value;
                return (
                  <button
                    key={e._id}
                    type="button"
                    onClick={() => pick(e._id)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors ${active ? 'bg-violet-50' : 'hover:bg-slate-50'}`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-[10px] font-bold text-white">{empInitials(e.name)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-800">{e.name}</span>
                      {e.empCode && <span className="block truncate text-[10px] text-slate-400">{e.empCode}</span>}
                    </span>
                    {active && <Check className="h-4 w-4 shrink-0 text-violet-600" />}
                  </button>
                );
              })}
              {filtered.length === 0 && <p className="px-2 py-5 text-center text-xs text-slate-400">No sales person found.</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const CreateQuotationModal: React.FC<{ user?: ErpUser; onClose: () => void; onCreated: (row: Record<string, unknown>, pdfError?: string) => void }> = ({ user, onClose, onCreated }) => {
  const still = useReducedMotion();

  // customer
  const [customerName, setCustomerName] = useState('');
  const [city, setCity] = useState('');
  const [customerId, setCustomerId] = useState<string | undefined>();
  const [custResults, setCustResults] = useState<CustomerOption[]>([]);
  const [custOpen, setCustOpen] = useState(false);
  // add-new-customer flow
  const [addingCust, setAddingCust] = useState(false);
  const [newMobile, setNewMobile] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [savingCust, setSavingCust] = useState(false);
  const [custErr, setCustErr] = useState('');

  // employee
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [employeeId, setEmployeeId] = useState('');

  // settings
  const [gst, setGst] = useState('18');
  const [validity, setValidity] = useState('30');
  const [terms, setTerms] = useState('');
  const [termPresets, setTermPresets] = useState<TermItem[]>([]);
  useEffect(() => {
    erpApi.terms().then((r) => setTermPresets((r.rows || []).filter((t) => t.isActive !== false))).catch(() => {});
  }, []);
  const [signature, setSignature] = useState<QuotationSignatureInput | null>(null);
  const [signatureBusy, setSignatureBusy] = useState(false);

  // items + charges
  const [items, setItems] = useState<LineItem[]>([{ productName: '', hsnCode: '', quantity: 1, price: 0 }]);
  const [charges, setCharges] = useState<Charge[]>([]);

  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    erpApi.employees().then((r) => {
      setEmployees(r.rows);
      // If the logged-in account is itself a sales person (matched by email), default to them.
      // Otherwise (e.g. admin), leave it blank so they can pick from all sales persons.
      const email = user?.email?.trim().toLowerCase();
      const mine = email ? r.rows.find((e) => (e.email || '').trim().toLowerCase() === email) : undefined;
      if (mine) setEmployeeId(mine._id);
    }).catch(() => {});
  }, [user?.email]);

  // debounced customer search
  const custTimer = useRef<number | undefined>(undefined);
  const custReq = useRef(0);
  useEffect(() => {
    window.clearTimeout(custTimer.current);
    const q = customerName.trim();
    if (q.length < 2) { setCustResults([]); return; }
    custTimer.current = window.setTimeout(() => {
      const id = ++custReq.current;
      erpApi.searchCustomers(q).then((r) => {
        // Ignore stale responses: only apply the latest request's results.
        if (id === custReq.current) { setCustResults(r.rows); setCustOpen(true); }
      }).catch(() => {});
    }, 300);
    return () => window.clearTimeout(custTimer.current);
  }, [customerName]);

  const pickCustomer = (c: CustomerOption) => {
    setCustomerName(c.name); setCity(c.city || ''); setCustomerId(c._id); setCustOpen(false); setAddingCust(false);
  };
  const saveNewCustomer = async () => {
    const name = customerName.trim();
    if (!name) { setCustErr('Enter a customer name first.'); return; }
    setSavingCust(true); setCustErr('');
    try {
      const res = await erpApi.createCustomer({ name, city: city.trim(), mobile: newMobile.trim(), email: newEmail.trim() });
      setCustomerId(res.customer._id);
      setCustomerName(res.customer.name);
      if (res.customer.city) setCity(res.customer.city);
      setAddingCust(false); setCustOpen(false); setCustResults([]); setNewMobile(''); setNewEmail('');
    } catch (err) {
      setCustErr(err instanceof Error ? err.message : 'Could not add customer.');
    } finally {
      setSavingCust(false);
    }
  };
  const addProduct = (p: ProductOption) => {
    if (p.productSource === 'master' && !items.some(item => item.productName.trim())) setGst(String(p.gstRate ?? 0));
    setItems((prev) => [...prev.filter((i) => i.productName || i.price), {
      productId: p._id, productName: p.productName, hsnCode: String(p.hsnCode ?? ''), quantity: 1, price: p.unitPrice || 0,
      gstRate: p.productSource === 'master' ? p.gstRate ?? 0 : num(gst), productSource: p.productSource, specifications: p.specifications, masterPrice: p.productSource === 'master' ? p.unitPrice : undefined,
    }]);
  };

  const setItem = (idx: number, patch: Partial<LineItem>) =>
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  const removeItem = (idx: number) => setItems((prev) => prev.filter((_, i) => i !== idx));
  const addBlankItem = () => setItems((prev) => [...prev, { productName: '', hsnCode: '', quantity: 1, price: 0 }]);

  const setCharge = (idx: number, patch: Partial<Charge>) =>
    setCharges((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  const removeCharge = (idx: number) => setCharges((prev) => prev.filter((_, i) => i !== idx));
  const addCharge = () => setCharges((prev) => [...prev, { title: '', amount: 0 }]);

  // live totals
  const subTotal = items.reduce((s, i) => s + i.quantity * i.price, 0);
  const otherTotal = charges.reduce((s, c) => s + (c.amount || 0), 0);
  const rates = [...new Set(items.filter(item => item.productName.trim()).map(item => item.gstRate ?? num(gst)))];
  const taxAmount = rates.length > 1 ? +items.reduce((sum, item) => sum + +(item.quantity * item.price * (item.gstRate ?? num(gst)) / 100).toFixed(2), 0).toFixed(2) : +(subTotal * (rates[0] ?? num(gst)) / 100).toFixed(2);
  const grandTotal = subTotal + taxAmount + otherTotal;

  const save = async () => {
    setError('');
    if (!customerName.trim()) { setError('Please enter a customer name.'); return; }
    const validItems = items.filter((i) => i.productName.trim() && i.quantity > 0);
    if (validItems.length === 0) { setError('Add at least one product with name and quantity.'); return; }
    setSaving(true);
    try {
      const res = await erpApi.createQuotation({
        customer: { customerId, customerName: customerName.trim(), city: city.trim() },
        employeeId: employeeId || undefined,
        gstPercentage: num(gst),
        validityDays: num(validity) || 30,
        products: validItems.map((i) => ({ productId: i.productId, productName: i.productName.trim(), hsnCode: i.hsnCode.trim(), quantity: i.quantity, price: i.price, gstRate: i.gstRate ?? num(gst), productSource: i.productSource })),
        otherCharges: charges.filter((c) => c.title.trim()).map((c) => ({ title: c.title.trim(), amount: c.amount || 0 })),
        termsAndConditions: terms.trim(),
        signature,
      });
      let row = res.row || {};
      let pdfError: string | undefined;
      // Generate a PDF, store it on Cloudinary and save its URL on the quotation.
      try {
        setStep('Generating PDF…');
        const salesPerson = employees.find((e) => e._id === employeeId)?.name || '';
        const blob = await generateQuotationPdf({ ...(row as object), salesPerson } as Parameters<typeof generateQuotationPdf>[0]);
        setStep('Uploading PDF…');
        const id = (row as { _id?: string })._id;
        if (!id) throw new Error('Quotation identifier is missing.');
        const url = await storeQuotationPdf(String(id), (row as { quotationNo?: string }).quotationNo, blob);
        row = { ...row, quotationPdf: url };
      } catch (err) {
        pdfError = 'Quotation saved. The PDF could not be stored. ' + (err instanceof Error ? err.message : '');
      }
      onCreated(row, pdfError);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create quotation.');
    } finally {
      setSaving(false);
      setStep('');
    }
  };

  const field = 'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition-all focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100';

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[80] flex items-start justify-center bg-slate-900/50 px-3 pb-3 pt-10 backdrop-blur-sm sm:px-4 sm:pb-4 sm:pt-16"
    >
      <motion.div
        initial={still ? false : { opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.3, ease: EASE }}
        onClick={(e) => e.stopPropagation()}
        className="erp-form-theme flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        {/* header */}
        <div className="erp-form-header relative z-10 flex shrink-0 items-center justify-between border-b border-slate-100 bg-gradient-to-br from-violet-50 to-white p-5 shadow-[0_6px_16px_-10px_rgba(15,23,42,0.25)]">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Create Quotation</h3>
            <p className="text-sm text-slate-500">A new quotation number is assigned automatically.</p>
          </div>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>

        <div data-lenis-prevent className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          <QuotationCompanyDetails />

          {/* customer + employee */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="relative">
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Customer *</label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={customerName}
                  onChange={(e) => { setCustomerName(e.target.value); setCustomerId(undefined); setAddingCust(false); }}
                  onFocus={() => setCustOpen(true)}
                  placeholder="Search or type customer…"
                  className={field + ' pl-9' + (customerId ? ' pr-9' : '')}
                />
                {customerId && <Check className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500" />}
              </div>
              {custOpen && (custResults.length > 0 || customerName.trim().length >= 2) && (
                <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                  {addingCust ? (
                    // inline add-new-customer form
                    <div className="space-y-2 p-3">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700"><UserPlus className="h-3.5 w-3.5 text-violet-600" /> Add &ldquo;{customerName.trim()}&rdquo;</p>
                      <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs outline-none focus:border-violet-400 focus:bg-white" />
                      <input value={newMobile} onChange={(e) => setNewMobile(e.target.value)} placeholder="Mobile number" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs outline-none focus:border-violet-400 focus:bg-white" />
                      <input value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="Email (optional)" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs outline-none focus:border-violet-400 focus:bg-white" />
                      {custErr && <p className="text-[11px] text-red-500">{custErr}</p>}
                      <div className="flex gap-2 pt-0.5">
                        <button type="button" onClick={() => { setAddingCust(false); setCustErr(''); }} className="flex-1 rounded-lg border border-slate-200 bg-white py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
                        <button type="button" onClick={saveNewCustomer} disabled={savingCust} className="erp-form-primary flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-violet-600 py-1.5 text-xs font-bold text-white hover:bg-violet-500 disabled:opacity-60">
                          {savingCust ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Add customer
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="max-h-56 overflow-y-auto" data-lenis-prevent>
                      {custResults.map((c) => (
                        <button key={c._id} type="button" onClick={() => pickCustomer(c)} className="flex w-full items-start gap-2 border-b border-slate-50 px-3 py-2 text-left hover:bg-violet-50">
                          <UserRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium text-slate-800">{c.name}</span>
                            <span className="block truncate text-xs text-slate-400">{[c.city, c.mobile].filter(Boolean).join(' · ')}</span>
                          </span>
                        </button>
                      ))}
                      {customerName.trim().length >= 2 && (
                        <button type="button" onClick={() => { setAddingCust(true); setCustErr(''); }} className="flex w-full items-center gap-2 border-t border-slate-100 bg-violet-50/40 px-3 py-2.5 text-left hover:bg-violet-50">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600"><UserPlus className="h-3.5 w-3.5" /></span>
                          <span className="min-w-0 text-sm">
                            <span className="font-semibold text-violet-700">Add new customer</span>
                            <span className="block truncate text-xs text-slate-500">&ldquo;{customerName.trim()}&rdquo; database me nahi? yahin add karo</span>
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">City</label>
              <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className={field} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Sales person</label>
              <SalesPersonSelect employees={employees} value={employeeId} onChange={(id) => { setEmployeeId(id); setSignature(null); }} disabled={saving || signatureBusy} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500"><Percent className="mr-1 inline h-3 w-3" />GST %</label>
              <input type="number" aria-label="Default GST percentage" min="0" max="100" value={gst} onChange={(e) => { setGst(e.target.value); setItems(previous => previous.map(item => ({ ...item, gstRate: num(e.target.value) }))); }} className={field} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500"><CalendarClock className="mr-1 inline h-3 w-3" />Validity (days)</label>
              <input type="number" min="1" value={validity} onChange={(e) => setValidity(e.target.value)} className={field} />
            </div>
          </div>

          {/* product search */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Add product</label>
            <OrderProductPicker source="quotation" value="" selectedId="" onSelect={addProduct} disabled={saving} />
          </div>

          {/* line items */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500"><Package className="h-3.5 w-3.5" /> Line items</label>
              <button onClick={addBlankItem} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-600 hover:border-violet-300 hover:text-violet-700"><Plus className="h-3 w-3" /> Row</button>
            </div>
            <div className="space-y-2">
              {items.map((it, idx) => (
                <div key={idx} className="grid grid-cols-12 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-2">
                  <input aria-label={`Product name ${idx+1}`} value={it.productName} readOnly={it.productSource === 'master'} onChange={(e) => setItem(idx, { productName: e.target.value })} placeholder="Product name" className="col-span-12 min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm font-semibold outline-none focus:border-violet-400" />
                  <label className="col-span-4 min-w-0 text-[10px] font-semibold text-slate-600 sm:col-span-2">HSN<input aria-label={`HSN ${idx+1}`} value={it.hsnCode} readOnly={it.productSource === 'master'} onChange={(e) => setItem(idx, { hsnCode: e.target.value })} placeholder="HSN" className="mt-1 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-violet-400" /></label>
                  <label className="col-span-3 min-w-0 text-[10px] font-semibold text-slate-600 sm:col-span-2">Qty<input aria-label={`Quantity ${idx+1}`} type="number" min="0" value={it.quantity} onChange={(e) => setItem(idx, { quantity: num(e.target.value) })} placeholder="Qty" className="mt-1 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-violet-400" /></label>
                  <label className="col-span-5 min-w-0 text-[10px] font-semibold text-slate-600 sm:col-span-3">Unit price<input aria-label={`Unit price ${idx+1}`} type="number" min="0" step="0.01" value={it.price} onChange={(e) => setItem(idx, { price: num(e.target.value) })} placeholder="Price" className="mt-1 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-violet-400" /></label>
                  <label className="col-span-3 min-w-0 text-[10px] font-semibold text-slate-600 sm:col-span-2">GST %<input aria-label={`GST percentage ${idx+1}`} type="number" min="0" max="100" step="0.01" value={it.gstRate ?? gst} onChange={e => setItem(idx, { gstRate: num(e.target.value) })} placeholder="GST %" className="mt-1 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-violet-400" /></label>
                  <span className="col-span-8 min-w-0 text-right text-xs font-semibold text-slate-700 sm:col-span-2"><span className="mb-1 block text-[10px] text-slate-600">Line total</span><span className="break-all">{fmtMoney(it.quantity * it.price)}</span></span>
                  <button type="button" aria-label={`Remove product ${idx+1}`} onClick={() => removeItem(idx)} className="col-span-1 flex min-h-11 items-center justify-center text-slate-500 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                  {it.productSource === 'master' && <div className="col-span-12 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-700"><span>Master sale rate: {fmtMoney(it.masterPrice)} · GST {it.gstRate ?? num(gst)}%</span>{!!it.specifications?.length && <details className="w-full"><summary className="cursor-pointer py-1 text-xs font-semibold text-slate-700">Specifications ({it.specifications.length})</summary><p className="whitespace-pre-line rounded-lg bg-white p-2 text-xs font-normal leading-5 text-slate-700">{it.specifications.join('\n')}</p></details>}</div>}
                </div>
              ))}
            </div>
          </div>

          {/* other charges */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Other charges</label>
              <button onClick={addCharge} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-600 hover:border-violet-300 hover:text-violet-700"><Plus className="h-3 w-3" /> Charge</button>
            </div>
            {charges.length > 0 && (
              <div className="space-y-2">
                {charges.map((c, idx) => (
                  <div key={idx} className="grid grid-cols-12 items-center gap-2">
                    <input value={c.title} onChange={(e) => setCharge(idx, { title: e.target.value })} placeholder="e.g. Handling, Freight" className="col-span-7 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-violet-400" />
                    <input type="number" min="0" value={c.amount} onChange={(e) => setCharge(idx, { amount: num(e.target.value) })} placeholder="Amount" className="col-span-4 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-violet-400" />
                    <button onClick={() => removeCharge(idx)} className="col-span-1 flex justify-center text-slate-400 hover:text-red-500"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* terms */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">Terms &amp; Conditions</label>
            {termPresets.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {termPresets.map((preset) => (
                  <button
                    key={preset._id || preset.title}
                    type="button"
                    onClick={() =>
                      setTerms((cur) =>
                        cur.trim() ? `${cur.trim()}\n\n${preset.title}:\n${preset.description}` : preset.description,
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-slate-900 hover:bg-slate-50"
                  >
                    + {preset.title}
                  </button>
                ))}
              </div>
            )}
            <textarea value={terms} onChange={(e) => setTerms(e.target.value)} rows={3} placeholder="Payment terms, delivery, warranty…" className={field + ' resize-none'} />
          </div>

          {/* totals */}
          <QuotationSignatureField key={employeeId} value={signature} savedImage={employees.find((employee) => employee._id === employeeId)?.signatureUrl || undefined} onChange={setSignature} signerName={employees.find((employee) => employee._id === employeeId)?.name} disabled={saving || !employeeId} onBusyChange={setSignatureBusy} />

          <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-4">
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd className="font-medium text-slate-800">{fmtMoney(subTotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">{rates.length > 1 ? 'GST (mixed rates)' : `GST (${rates[0] ?? num(gst)}%)`}</dt><dd className="font-medium text-slate-800">{fmtMoney(taxAmount)}</dd></div>
              {otherTotal > 0 && <div className="flex justify-between"><dt className="text-slate-500">Other charges</dt><dd className="font-medium text-slate-800">{fmtMoney(otherTotal)}</dd></div>}
              <div className="mt-1 flex justify-between border-t border-violet-200 pt-2 text-base"><dt className="font-bold text-slate-900">Grand Total</dt><dd className="font-black text-violet-700">{fmtMoney(grandTotal)}</dd></div>
            </dl>
          </div>

          {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
        </div>

        {/* footer */}
        <div className="flex shrink-0 gap-3 border-t border-slate-100 p-4">
          <button onClick={onClose} className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50">Cancel</button>
          <button onClick={save} disabled={saving || signatureBusy} className="erp-form-primary flex flex-[1.5] items-center justify-center gap-2 rounded-xl bg-violet-600 py-2.5 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition-colors hover:bg-violet-500 disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {saving ? (step || 'Creating…') : 'Create Quotation'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
