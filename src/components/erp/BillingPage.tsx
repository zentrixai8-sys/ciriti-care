import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Receipt, Search, Plus, Eye, Pencil, Trash2, X, Loader2, Check, Printer, Settings2, FileSpreadsheet,
  Wallet, TrendingUp, CircleAlert, Package, RefreshCw, Inbox,
} from 'lucide-react';
import {
  erpApi, fmtMoney, fmtDate,
  type Billing, type InvoiceItem, type ProductOption, type BillPaymentStatus, type CompanySettings,
} from './erpApi';
import { CustomSelect } from './CustomSelect';
import { InvoicePrint } from './InvoicePrint';
import { exportSheets } from './xlsxExport';

const EASE = [0.2, 0.8, 0.25, 1] as const;

const lbl = 'mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500';
const fld = 'w-full rounded-xl bg-white/60 px-3 py-2.5 text-sm text-slate-700 ring-1 ring-white/80 backdrop-blur-sm outline-none transition-all placeholder:text-slate-400 focus:bg-white/80 focus:ring-2 focus:ring-[#2b2b2b]';

const PAY_MODES = ['AGAINST SERVICE', 'CASH', 'UPI', 'BANK TRANSFER', 'CHEQUE', 'CREDIT'].map((v) => ({ value: v, label: v }));

const STATUS_STYLE: Record<BillPaymentStatus, string> = {
  paid: 'bg-emerald-100 text-emerald-700',
  partial: 'bg-[#f6d55c] text-[#2b2b2b]',
  unpaid: 'bg-rose-100 text-rose-700',
};

const StatusChip: React.FC<{ s?: BillPaymentStatus }> = ({ s = 'unpaid' }) => (
  <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${STATUS_STYLE[s]}`}>{s}</span>
);

const StatTile: React.FC<{ label: string; value: string; icon: React.ComponentType<{ className?: string }>; accent?: boolean }> = ({ label, value, icon: Icon, accent }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }}
    className="rounded-2xl bg-white/80 p-3 sm:bg-white/60 sm:p-4 ring-1 ring-white/80 backdrop-blur-sm"
  >
    <span className={`mb-2 sm:mb-3 flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-xl ${accent ? 'bg-gradient-to-br from-[#f6d55c] to-[#ffc700] text-[#2b2b2b]' : 'bg-[#2b2b2b] text-white'}`}>
      <Icon className="h-4 w-4" />
    </span>
    <p className="break-words text-base font-semibold sm:text-xl sm:font-light text-[#1f1f1f]">{value}</p>
    <p className="mt-0.5 text-[11px] text-slate-500">{label}</p>
  </motion.div>
);

// Portalled to <body>: the ERP renders pages inside `relative z-[1]`, which opens a
// stacking context the modal's own z-index cannot escape — the sticky topbar (z-20)
// would otherwise paint over the modal and swallow clicks on its close button.
const Shell: React.FC<{ title: string; subtitle?: string; onClose: () => void; wide?: boolean; footer: React.ReactNode; children: React.ReactNode }> =
  ({ title, subtitle, onClose, wide, footer, children }) => {
    const still = useReducedMotion();
    return createPortal(
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
        className="erp-shell fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
        <motion.div
          initial={still ? false : { opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: 0.97 }}
          transition={{ duration: 0.25, ease: EASE }} onClick={(e) => e.stopPropagation()}
          className={`flex max-h-[92vh] w-full ${wide ? 'max-w-5xl' : 'max-w-lg'} flex-col overflow-hidden rounded-3xl bg-[#faf8f3] shadow-2xl`}>
          <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#2b2b2b] to-black px-6 py-5 text-white">
            <div className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[#f6d55c]/20 blur-3xl" />
            <div className="relative flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f6d55c] to-[#ffc700] text-[#2b2b2b] shadow-lg">
                <Receipt className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold leading-tight">{title}</h2>
                {subtitle && <p className="mt-0.5 text-xs text-white/60">{subtitle}</p>}
              </div>
              <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-xl text-white/70 transition-colors hover:bg-white/15 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          <div data-lenis-prevent className="erp-slim-scroll min-h-0 flex-1 space-y-5 overflow-y-auto p-6">{children}</div>
          <div className="flex shrink-0 justify-end gap-3 border-t border-white/80 bg-white/40 px-6 py-4 backdrop-blur-sm">{footer}</div>
        </motion.div>
      </motion.div>,
      document.body,
    );
  };

// ── create / edit invoice modal ──
const dateInput = (v?: string | null) => (v ? String(v).slice(0, 10) : '');

const BillFormModal: React.FC<{ company: CompanySettings | null; initial?: Billing | null; onClose: () => void; onSaved: () => void }> =
  ({ company, initial, onClose, onSaved }) => {
  const [buyer, setBuyer] = useState({
    name: initial?.buyer?.name || '',
    address: initial?.buyer?.address || '',
    city: initial?.buyer?.city || '',
    stateName: initial?.buyer?.stateName || company?.stateName || 'Chhattisgarh',
    stateCode: initial?.buyer?.stateCode || company?.stateCode || '22',
    gstin: initial?.buyer?.gstin || '',
    mobile: initial?.buyer?.mobile || '',
  });
  const [meta, setMeta] = useState({
    invoiceDate: dateInput(initial?.invoiceDate) || new Date().toISOString().slice(0, 10),
    buyersOrderDate: dateInput(initial?.buyersOrderDate),
    modeTermsOfPayment: initial?.modeTermsOfPayment || 'AGAINST SERVICE',
    buyersOrderNo: initial?.buyersOrderNo || '',
    dispatchedThrough: initial?.dispatchedThrough || '',
    destination: initial?.destination || '',
    deliveryNote: initial?.deliveryNote || '',
    referenceNoAndDate: initial?.referenceNoAndDate || '',
    otherReferences: initial?.otherReferences || '',
    dispatchDocNo: initial?.dispatchDocNo || '',
    deliveryNoteDate: initial?.deliveryNoteDate || '',
    termsOfDelivery: initial?.termsOfDelivery || '',
  });

  const [items, setItems] = useState<InvoiceItem[]>(initial?.items ? initial.items.map((it) => ({ ...it })) : []);
  const [gstRate, setGstRate] = useState(String(initial?.tax?.gstRate ?? 18));
  const [discount, setDiscount] = useState(initial?.tax?.discount ? String(initial.tax.discount) : '');
  const [paidAmount, setPaidAmount] = useState(initial?.payment?.paidAmount ? String(initial.payment.paidAmount) : '');
  const [paymentMode, setPaymentMode] = useState(initial?.payment?.mode || '');
  const [notes, setNotes] = useState(initial?.notes || '');

  const [prodQuery, setProdQuery] = useState('');
  const [prodResults, setProdResults] = useState<ProductOption[]>([]);
  const [prodOpen, setProdOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      erpApi.searchProducts(prodQuery.trim())
        .then((r) => { if (alive) setProdResults(r.rows || []); })
        .catch(() => { if (alive) setProdResults([]); });
    }, 220);
    return () => { alive = false; clearTimeout(t); };
  }, [prodQuery]);

  const addProduct = (p: ProductOption) => {
    setItems((prev) => [...prev, {
      productId: p._id, description: p.productName, subDescription: '',
      hsnSac: p.hsnCode || '', batch: '', exp: '',
      quantity: 1, unit: 'PCS', rate: Number(p.unitPrice) || 0, ratePer: 'PCS',
    }]);
    setProdQuery('');
    setProdOpen(false);
  };

  const addBlank = () => setItems((p) => [...p, { description: '', subDescription: '', hsnSac: '', batch: '', exp: '', quantity: 1, unit: 'PCS', rate: 0, ratePer: 'PCS' }]);
  const patchItem = (i: number, patch: Partial<InvoiceItem>) => setItems((p) => p.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const removeItem = (i: number) => setItems((p) => p.filter((_, idx) => idx !== i));

  // Mirrors the server's calculation so the preview matches the stored invoice.
  const interState = !!buyer.stateCode && !!company?.stateCode && buyer.stateCode !== company.stateCode;
  const gross = items.reduce((s, it) => s + (Number(it.quantity) || 0) * (Number(it.rate) || 0), 0);
  const taxableValue = Math.max(0, gross - (Number(discount) || 0));
  const rate = Number(gstRate) || 0;
  const halfTax = (taxableValue * (rate / 2)) / 100;
  const fullTax = (taxableValue * rate) / 100;
  const totalTax = interState ? fullTax : halfTax * 2;
  const grandTotal = Math.round(taxableValue + totalTax);

  const save = async () => {
    setErr('');
    if (!buyer.name.trim()) return setErr('Buyer name is required');
    const valid = items.filter((it) => it.description.trim() && Number(it.quantity) > 0);
    if (valid.length === 0) return setErr('Add at least one line item');

    setSaving(true);
    const payload = {
      buyer: { ...buyer, name: buyer.name.trim() },
      items: valid,
      gstRate: rate,
      discount: Number(discount) || 0,
      paidAmount: Number(paidAmount) || 0,
      paymentMode,
      ...meta,
      notes,
    };
    try {
      if (initial) await erpApi.updateBilling(initial._id, payload);
      else await erpApi.createBilling(payload);
      onSaved();
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : `Failed to ${initial ? 'update' : 'create'} invoice`);
    } finally {
      setSaving(false);
    }
  };

  const metaField = (key: keyof typeof meta, label: string, type = 'text') => (
    <div key={key}>
      <label className={lbl}>{label}</label>
      <input type={type} value={meta[key]} onChange={(e) => setMeta({ ...meta, [key]: e.target.value })} className={fld} />
    </div>
  );

  return (
    <Shell
      title={initial ? `Edit Invoice #${initial.invoiceNo}` : 'New Tax Invoice'} wide onClose={onClose}
      subtitle={initial ? 'Totals and tax are recalculated on save' : 'Invoice number is assigned automatically'}
      footer={
        <>
          <button onClick={onClose} disabled={saving}
            className="rounded-xl bg-white/60 px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-white/80 transition-all hover:bg-white disabled:opacity-50">Cancel</button>
          <button onClick={save} disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2b2b2b] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-black/20 transition-all hover:bg-black disabled:opacity-50">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {saving ? 'Saving…' : initial ? 'Update invoice' : 'Create invoice'}
          </button>
        </>
      }
    >
      {/* buyer */}
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Buyer (Bill to)</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2"><label className={lbl}>Name <span className="text-rose-500">*</span></label>
            <input value={buyer.name} onChange={(e) => setBuyer({ ...buyer, name: e.target.value })} placeholder="LIFE LINE HOSPITAL, AMBIKAPUR" className={fld} /></div>
          <div><label className={lbl}>GSTIN/UIN</label><input value={buyer.gstin} onChange={(e) => setBuyer({ ...buyer, gstin: e.target.value })} className={fld} /></div>
          <div><label className={lbl}>Address</label><input value={buyer.address} onChange={(e) => setBuyer({ ...buyer, address: e.target.value })} className={fld} /></div>
          <div><label className={lbl}>State name</label><input value={buyer.stateName} onChange={(e) => setBuyer({ ...buyer, stateName: e.target.value })} className={fld} /></div>
          <div>
            <label className={lbl}>State code</label>
            <input value={buyer.stateCode} onChange={(e) => setBuyer({ ...buyer, stateCode: e.target.value })} className={fld} />
            <p className="mt-1 text-[10px] text-slate-400">
              {interState ? 'Different state → IGST' : `Same as seller (${company?.stateCode}) → CGST + SGST`}
            </p>
          </div>
        </div>
      </div>

      {/* invoice meta */}
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Invoice details</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {metaField('invoiceDate', 'Invoice date', 'date')}
          <div>
            <label className={lbl}>Mode/Terms of payment</label>
            <CustomSelect value={meta.modeTermsOfPayment} onChange={(v) => setMeta({ ...meta, modeTermsOfPayment: v })} options={PAY_MODES} />
          </div>
          {metaField('buyersOrderNo', "Buyer's order no.")}
          {metaField('buyersOrderDate', "Buyer's order date", 'date')}
          {metaField('dispatchedThrough', 'Dispatched through')}
          {metaField('destination', 'Destination')}
          {metaField('deliveryNote', 'Delivery note')}
          {metaField('deliveryNoteDate', 'Delivery note date')}
          {metaField('dispatchDocNo', 'Dispatch doc no.')}
          {metaField('referenceNoAndDate', 'Reference no. & date')}
          {metaField('otherReferences', 'Other references')}
          {metaField('termsOfDelivery', 'Terms of delivery')}
        </div>
      </div>

      {/* product picker */}
      <div className="relative">
        <label className={lbl}>Add product / service</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={prodQuery} onChange={(e) => { setProdQuery(e.target.value); setProdOpen(true); }} onFocus={() => setProdOpen(true)}
            placeholder="Search product by name, code or HSN…" className={`${fld} pl-9`} />
        </div>
        {prodOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setProdOpen(false)} />
            <div data-lenis-prevent className="erp-slim-scroll absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-xl bg-white/95 shadow-lg ring-1 ring-white/80 backdrop-blur-sm">
              {prodResults.length === 0 ? (
                <p className="px-3 py-4 text-center text-xs text-slate-400">No products match “{prodQuery}”</p>
              ) : prodResults.map((p) => (
                <button key={p._id} onClick={() => addProduct(p)}
                  className="flex w-full items-center justify-between gap-2 border-b border-slate-100 px-3 py-2.5 text-left last:border-0 hover:bg-slate-100">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-800">{p.productName}</span>
                    {p.hsnCode && <span className="block truncate text-[11px] text-slate-400">HSN {p.hsnCode}</span>}
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-slate-600">{fmtMoney(p.unitPrice)}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* line items */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500"><Package className="h-3.5 w-3.5" /> Line items</span>
          <button onClick={addBlank} className="inline-flex items-center gap-1 rounded-lg bg-white/60 px-2 py-1 text-[11px] font-bold text-slate-600 ring-1 ring-white/80 hover:bg-white">
            <Plus className="h-3 w-3" /> Blank row
          </button>
        </div>

        {items.length === 0 ? (
          <p className="rounded-xl bg-white/50 px-3 py-6 text-center text-xs text-slate-400">Search above, or add a blank row.</p>
        ) : (
          <div className="space-y-2">
            {items.map((it, i) => (
              <div key={i} className="rounded-xl bg-white/60 p-2.5 ring-1 ring-white/80">
                <div className="mb-2 flex items-start gap-2">
                  <span className="mt-2 w-5 shrink-0 text-center text-xs font-bold text-slate-400">{i + 1}</span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <input value={it.description} onChange={(e) => patchItem(i, { description: e.target.value })}
                      placeholder="Description of goods / services"
                      className="w-full rounded-lg bg-white/70 px-2.5 py-2 text-sm font-semibold outline-none focus:ring-2 focus:ring-[#2b2b2b]" />
                    <input value={it.subDescription || ''} onChange={(e) => patchItem(i, { subDescription: e.target.value })}
                      placeholder="Sub-description (e.g. FOR VENTILATOR)"
                      className="w-full rounded-lg bg-white/70 px-2.5 py-1.5 text-xs italic outline-none focus:ring-2 focus:ring-[#2b2b2b]" />
                  </div>
                  <button onClick={() => removeItem(i)} title="Remove line" className="mt-1.5 shrink-0 text-rose-500 transition-colors hover:text-rose-700">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 pl-7 sm:grid-cols-6">
                  {([
                    ['hsnSac', 'HSN/SAC', 'text'], ['batch', 'Batch', 'text'], ['exp', 'Exp', 'text'],
                    ['quantity', 'Qty', 'number'], ['unit', 'Unit', 'text'], ['rate', 'Rate', 'number'],
                  ] as const).map(([key, ph, type]) => (
                    <input key={key} type={type} value={(it[key] as string | number) ?? ''} placeholder={ph} title={ph}
                      onChange={(e) => patchItem(i, { [key]: type === 'number' ? Number(e.target.value) : e.target.value } as Partial<InvoiceItem>)}
                      className="rounded-lg bg-white/70 px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-[#2b2b2b]" />
                  ))}
                </div>
                <p className="mt-1.5 pr-1 text-right text-sm font-bold text-slate-800">
                  {fmtMoney((Number(it.quantity) || 0) * (Number(it.rate) || 0))}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* charges + payment */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div><label className={lbl}>GST %</label><input type="number" min="0" value={gstRate} onChange={(e) => setGstRate(e.target.value)} className={fld} /></div>
        <div><label className={lbl}>Discount (₹)</label><input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="0" className={fld} /></div>
        <div><label className={lbl}>Amount paid (₹)</label><input type="number" min="0" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} placeholder="0" className={fld} /></div>
        <div><label className={lbl}>Payment mode</label><CustomSelect value={paymentMode} onChange={setPaymentMode} placeholder="Select" options={PAY_MODES} /></div>
        <div className="sm:col-span-4"><label className={lbl}>Notes</label><input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" className={fld} /></div>
      </div>

      {/* live totals */}
      <div className="rounded-2xl bg-[#2b2b2b] p-4 text-white">
        <div className="flex justify-between py-1 text-sm text-white/70"><span>Taxable value</span><span>{fmtMoney(taxableValue)}</span></div>
        {interState ? (
          <div className="flex justify-between py-1 text-sm text-white/70"><span>IGST ({rate}%)</span><span>{fmtMoney(fullTax)}</span></div>
        ) : (
          <>
            <div className="flex justify-between py-1 text-sm text-white/70"><span>CGST ({rate / 2}%)</span><span>{fmtMoney(halfTax)}</span></div>
            <div className="flex justify-between py-1 text-sm text-white/70"><span>SGST ({rate / 2}%)</span><span>{fmtMoney(halfTax)}</span></div>
          </>
        )}
        <div className="mt-2 flex justify-between border-t border-white/15 pt-2 text-lg font-bold">
          <span>Grand total</span><span className="text-[#f6d55c]">{fmtMoney(grandTotal)}</span>
        </div>
      </div>

      {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{err}</p>}
    </Shell>
  );
};

// ── company letterhead settings ──
const SettingsModal: React.FC<{ settings: CompanySettings; onClose: () => void; onSaved: (s: CompanySettings) => void }> = ({ settings, onClose, onSaved }) => {
  const [form, setForm] = useState<CompanySettings>(settings);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const set = (k: keyof CompanySettings, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const save = async () => {
    setErr('');
    setSaving(true);
    try {
      const r = await erpApi.saveCompanySettings(form);
      onSaved(r.settings);
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const group = (title: string, fields: [keyof CompanySettings, string][]) => (
    <div>
      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">{title}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map(([k, label]) => (
          <div key={k}>
            <label className={lbl}>{label}</label>
            <input value={(form[k] as string) ?? ''} onChange={(e) => set(k, e.target.value)} className={fld} />
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <Shell
      title="Invoice letterhead" wide onClose={onClose}
      subtitle="Printed on every tax invoice"
      footer={
        <>
          <button onClick={onClose} disabled={saving} className="rounded-xl bg-white/60 px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-white/80 hover:bg-white disabled:opacity-50">Cancel</button>
          <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#2b2b2b] px-5 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-black disabled:opacity-50">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Save
          </button>
        </>
      }
    >
      {group('Company', [['companyName', 'Company name'], ['financialYear', 'Financial year'], ['companyAddress', 'Address'], ['gstNumber', 'GSTIN/UIN'], ['stateName', 'State name'], ['stateCode', 'State code'], ['form20B', 'FORM 20 B'], ['form21B', 'FORM 21 B'], ['companyPhone', 'Contact'], ['companyEmail', 'E-Mail'], ['website', 'Website'], ['jurisdiction', 'Jurisdiction']])}
      {group('Bank details', [['bankAccountName', "A/c holder's name"], ['bankName', 'Bank name'], ['accountNumber', 'A/c no.'], ['branchName', 'Branch'], ['ifscCode', 'IFS code'], ['swiftCode', 'SWIFT code']])}
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Declaration</p>
        {(form.declarations || []).map((d, i) => (
          <input key={i} value={d} className={`${fld} mb-2`}
            onChange={(e) => setForm((p) => ({ ...p, declarations: p.declarations.map((x, idx) => (idx === i ? e.target.value : x)) }))} />
        ))}
      </div>
      {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{err}</p>}
    </Shell>
  );
};

// ── invoice preview + print + record payment ──
const InvoiceModal: React.FC<{ bill: Billing; company: CompanySettings; onClose: () => void; onSaved: () => void }> = ({ bill, company, onClose, onSaved }) => {
  const [paid, setPaid] = useState(String(bill.payment?.paidAmount ?? 0));
  const [mode, setMode] = useState(bill.payment?.mode || '');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const balance = Math.max(0, (bill.tax?.grandTotal ?? 0) - (Number(paid) || 0));

  // The ERP shell is a fixed overlay, so the invoice is portalled to <body>
  // and a body class hides everything else while printing.
  const print = () => {
    document.body.classList.add('printing-invoice');
    const cleanup = () => {
      document.body.classList.remove('printing-invoice');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
  };

  const savePayment = async () => {
    setErr('');
    setSaving(true);
    try {
      await erpApi.updateBilling(bill._id, { paidAmount: Number(paid) || 0, paymentMode: mode });
      onSaved();
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to update payment');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Shell
        title={`Invoice #${bill.invoiceNo}`} wide onClose={onClose}
        subtitle={`${bill.buyer?.name} · ${fmtDate(bill.invoiceDate)}`}
        footer={
          <>
            <button onClick={print} className="inline-flex items-center gap-2 rounded-xl bg-white/60 px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-white/80 hover:bg-white">
              <Printer className="h-4 w-4" /> Print
            </button>
            <button onClick={savePayment} disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2b2b2b] px-5 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-black disabled:opacity-50">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wallet className="h-4 w-4" />} Save payment
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div><label className={lbl}>Amount paid (₹)</label><input type="number" min="0" value={paid} onChange={(e) => setPaid(e.target.value)} className={fld} /></div>
          <div><label className={lbl}>Mode</label><CustomSelect value={mode} onChange={setMode} placeholder="Select" options={PAY_MODES} /></div>
          <div>
            <label className={lbl}>Balance after this</label>
            <div className="rounded-xl bg-white/60 px-3 py-2.5 text-sm font-bold text-[#1f1f1f] ring-1 ring-white/80">{fmtMoney(balance)}</div>
          </div>
        </div>
        {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{err}</p>}

        <div className="overflow-x-auto rounded-2xl bg-white p-2 ring-1 ring-slate-200">
          <InvoicePrint bill={bill} company={company} />
        </div>
      </Shell>

      {createPortal(
        <div id="invoice-print-root" className="erp-shell hidden"><InvoicePrint bill={bill} company={company} /></div>,
        document.body,
      )}
    </>
  );
};

export const BillingPage: React.FC = () => {
  const [rows, setRows] = useState<Billing[]>([]);
  const [stats, setStats] = useState({ total: 0, totalValue: 0, paidValue: 0, dueValue: 0 });
  const [company, setCompany] = useState<CompanySettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Billing | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [detail, setDetail] = useState<Billing | null>(null);

  useEffect(() => {
    erpApi.companySettings().then((r) => setCompany(r.settings)).catch(() => {});
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    erpApi.billings({ q: query.trim(), status, limit: 100 })
      .then((r) => { setRows(r.rows || []); setStats(r.stats); })
      .catch(() => setError('Could not load invoices. Is the backend running?'))
      .finally(() => setLoading(false));
  }, [query, status]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const [exporting, setExporting] = useState(false);

  // Two sheets: one row per invoice, plus a flat line-item sheet so the data can
  // be pivoted in Excel. Figures stay numeric (not pre-formatted strings) so
  // Excel can sum them.
  const exportExcel = async () => {
    setExporting(true);
    setError('');
    try {
      const invoices: (string | number)[][] = [[
        'Invoice No', 'Date', 'Buyer', 'City', 'State', 'GSTIN',
        'Items', 'Taxable', 'GST %', 'CGST', 'SGST', 'IGST', 'Tax Total',
        'Discount', 'Grand Total', 'Paid', 'Balance', 'Status', 'Payment Mode',
      ]];
      const lineItems: (string | number)[][] = [[
        'Invoice No', 'Date', 'Buyer', 'Sl', 'Description', 'HSN/SAC',
        'Qty', 'Unit', 'Rate', 'Amount',
      ]];

      for (const b of rows) {
        const t = b.tax;
        invoices.push([
          b.invoiceNo, fmtDate(b.invoiceDate), b.buyer?.name || '', b.buyer?.city || '',
          b.buyer?.stateName || '', b.buyer?.gstin || '', b.items?.length || 0,
          t?.taxableValue ?? 0, t?.gstRate ?? 0,
          t?.cgstAmount ?? 0, t?.sgstAmount ?? 0, t?.igstAmount ?? 0, t?.totalTax ?? 0,
          t?.discount ?? 0, t?.grandTotal ?? 0,
          b.payment?.paidAmount ?? 0, b.payment?.balance ?? 0,
          (b.payment?.status || '').toUpperCase(), b.payment?.mode || '',
        ]);

        (b.items || []).forEach((it, i) => {
          lineItems.push([
            b.invoiceNo, fmtDate(b.invoiceDate), b.buyer?.name || '',
            i + 1, it.description || '', it.hsnSac || '',
            it.quantity ?? 0, it.unit || '', it.rate ?? 0, it.amount ?? 0,
          ]);
        });
      }

      const stamp = new Date().toISOString().slice(0, 10);
      await exportSheets(`billing-${stamp}.xlsx`, [
        { name: 'Invoices', rows: invoices },
        { name: 'Line Items', rows: lineItems },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not export the invoices.');
    } finally {
      setExporting(false);
    }
  };

  const remove = async (b: Billing) => {
    if (!window.confirm(`Delete invoice #${b.invoiceNo}? This cannot be undone.`)) return;
    try {
      await erpApi.deleteBilling(b._id);
      setRows((prev) => prev.filter((r) => r._id !== b._id));
    } catch {
      setError('Failed to delete the invoice.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-y-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="shrink-0 rounded-lg bg-white/60 p-2 ring-1 ring-white/80"><Receipt className="h-6 w-6 text-[#2b2b2b]" /></div>
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#1f1f1f] sm:text-3xl lg:text-4xl">Billing</h1>
            <p className="mt-1 text-sm text-slate-500">{stats.total} tax invoice{stats.total === 1 ? '' : 's'}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <button onClick={() => setSettingsOpen(true)} title="Invoice letterhead" disabled={!company}
            className="rounded-full bg-white/60 p-2.5 text-slate-600 ring-1 ring-white/80 transition-colors hover:text-[#2b2b2b] disabled:opacity-40">
            <Settings2 className="h-5 w-5" />
          </button>
          <button onClick={exportExcel} disabled={exporting || rows.length === 0} title="Export to Excel"
            className="rounded-full bg-white/60 p-2.5 text-slate-600 ring-1 ring-white/80 transition-colors hover:text-emerald-700 disabled:opacity-40">
            {exporting ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileSpreadsheet className="h-5 w-5" />}
          </button>
          <button onClick={load} title="Refresh" className="rounded-full bg-white/60 p-2.5 text-slate-600 ring-1 ring-white/80 transition-colors hover:text-[#2b2b2b]">
            <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button onClick={() => setAdding(true)}
            className="flex shrink-0 items-center gap-2 rounded-full bg-[#2b2b2b] px-4 py-2.5 font-medium text-white transition hover:bg-black sm:px-5">
            <Plus className="h-5 w-5 shrink-0" /><span className="whitespace-nowrap">New Invoice</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Invoices" value={String(stats.total)} icon={Receipt} />
        <StatTile label="Billed value" value={fmtMoney(stats.totalValue)} icon={TrendingUp} />
        <StatTile label="Received" value={fmtMoney(stats.paidValue)} icon={Wallet} accent />
        <StatTile label="Outstanding" value={fmtMoney(stats.dueValue)} icon={CircleAlert} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 basis-full sm:min-w-[200px] sm:flex-1 sm:basis-auto sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search invoice no, buyer or product…"
            className="w-full rounded-xl bg-white/60 py-2.5 pl-10 pr-3 text-sm text-slate-700 ring-1 ring-white/80 backdrop-blur-sm outline-none transition-all focus:ring-2 focus:ring-[#2b2b2b]" />
        </div>
        <CustomSelect value={status} onChange={setStatus} className="min-w-0 flex-1 sm:w-40 sm:flex-none sm:shrink-0"
          options={[{ value: 'all', label: 'All status' }, { value: 'paid', label: 'Paid' }, { value: 'partial', label: 'Partial' }, { value: 'unpaid', label: 'Unpaid' }]} />
      </div>

      {error && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-8 text-center text-sm text-red-600">{error}</div>}

      {!error && (
        <div className="overflow-hidden rounded-2xl bg-white/60 ring-1 ring-white/80 backdrop-blur-sm">
          <div className="overflow-x-auto">
            <table className="erp-mobile-table w-full min-w-[920px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/40">
                  {['Inv No', 'Date', 'Buyer', 'Items', 'Taxable', 'Tax', 'Total', 'Balance', 'Status', ''].map((h, i) => (
                    <th key={h || i} className={`px-4 py-3 text-xs font-semibold text-slate-600 ${i >= 4 && i <= 7 ? 'text-right' : 'text-left'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={10} className="px-4 py-12 text-center text-slate-400"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></td></tr>
                ) : rows.length === 0 ? (
                  <tr><td colSpan={10} className="px-4 py-14 text-center text-slate-400">
                    <Inbox className="mx-auto mb-2 h-7 w-7" />
                    <p className="text-sm">{query || status !== 'all' ? 'No invoices match your filters' : 'No invoices yet — create your first one'}</p>
                  </td></tr>
                ) : rows.map((b) => {
                  const names = (b.items || []).map((i) => i.description).filter(Boolean).join(', ');
                  return (
                    <motion.tr key={b._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-b border-slate-100 transition hover:bg-slate-50/40">
                      <td data-label="Invoice" className="px-4 py-3 font-mono text-xs font-bold text-slate-700"><div className="erp-mobile-value">{b.invoiceNo}</div></td>
                      <td data-label="Date" className="px-4 py-3 font-bold text-slate-800"><div className="erp-mobile-value">{fmtDate(b.invoiceDate)}</div></td>
                      <td data-label="Buyer" className="px-4 py-3"><div className="erp-mobile-value">
                        <span className="block font-medium text-slate-800">{b.buyer?.name}</span>
                        {b.buyer?.stateName && <span className="block text-[11px] text-slate-400">{b.buyer.stateName}</span>}
                      </div></td>
                      <td data-label="Items" className="max-w-[240px] px-4 py-3"><div className="erp-mobile-value">
                        <span className="block truncate text-slate-600" title={names}>{names || '—'}</span>
                        <span className="text-[11px] text-slate-400">{b.items?.length || 0} item{b.items?.length === 1 ? '' : 's'}</span>
                      </div></td>
                      <td data-label="Taxable" className="px-4 py-3 text-right font-bold text-slate-800"><div className="erp-mobile-value">{fmtMoney(b.tax?.taxableValue)}</div></td>
                      <td data-label="Tax" className="px-4 py-3 text-right text-slate-500"><div className="erp-mobile-value">
                        <span className="font-bold text-slate-800">{fmtMoney(b.tax?.totalTax)}</span>
                        <span className="block text-[10px] text-slate-400">{b.tax?.interState ? 'IGST' : 'CGST+SGST'}</span>
                      </div></td>
                      <td data-label="Total" className="px-4 py-3 text-right font-bold text-slate-900"><div className="erp-mobile-value">{fmtMoney(b.tax?.grandTotal)}</div></td>
                      <td data-label="Balance" className="px-4 py-3 text-right font-bold text-rose-600"><div className="erp-mobile-value">{fmtMoney(b.payment?.balance)}</div></td>
                      <td data-label="Status" className="px-4 py-3"><div className="erp-mobile-value"><StatusChip s={b.payment?.status} /></div></td>
                      <td data-label="Actions" className="px-4 py-3"><div className="erp-mobile-value">
                        <div className="flex items-center justify-end gap-1.5">
                          <button onClick={() => setDetail(b)} title="View / print"
                            className="rounded-lg bg-white/70 p-1.5 text-slate-600 ring-1 ring-white/80 transition-colors hover:text-[#2b2b2b]"><Eye className="h-4 w-4" /></button>
                          <button onClick={() => setEditing(b)} title="Edit invoice"
                            className="rounded-lg bg-white/70 p-1.5 text-slate-600 ring-1 ring-white/80 transition-colors hover:text-[#2b2b2b]"><Pencil className="h-4 w-4" /></button>
                          <button onClick={() => remove(b)} title="Delete"
                            className="rounded-lg bg-white/70 p-1.5 text-rose-500 ring-1 ring-white/80 transition-colors hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
                        </div>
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
        {adding && <BillFormModal company={company} onClose={() => setAdding(false)} onSaved={load} />}
        {editing && <BillFormModal company={company} initial={editing} onClose={() => setEditing(null)} onSaved={load} />}
        {settingsOpen && company && <SettingsModal settings={company} onClose={() => setSettingsOpen(false)} onSaved={setCompany} />}
        {detail && company && <InvoiceModal bill={detail} company={company} onClose={() => setDetail(null)} onSaved={load} />}
      </AnimatePresence>
    </div>
  );
};
