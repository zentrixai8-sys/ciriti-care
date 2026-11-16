import { CustomSelect } from './CustomSelect';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Pencil, Trash2, RotateCcw, X, Loader2, Package, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { erpApi, type CustomerEquipment } from './erpApi';

const TYPES = ['AMC', 'CMC', 'Value CMC', 'Warranty', 'Extended Warranty'];
const empty: CustomerEquipment = { hospitalName: '', contactPerson: '', equipmentName: '', brand: '', serialNumber: '', contractType: 'AMC', startDate: '', endDate: '' };
const blankFilters = { hospitalName: '', equipmentName: '', brand: '', contractType: '' };
const field = 'w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100';
const date = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split('-').reverse().join('/') : '—';

export function CustomerEquipmentPage() {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState(blankFilters);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<CustomerEquipment[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState<CustomerEquipment | null>(null);
  const [deleting, setDeleting] = useState<CustomerEquipment | null>(null);
  const [saving, setSaving] = useState(false);
  const [revision, setRevision] = useState(0);
  const request = useRef(0);
  const opener = useRef<HTMLButtonElement | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const modalOpen = !!form || !!deleting;
  useEffect(() => {
    const id = ++request.current;
    setLoading(true); setError('');
    const timer = window.setTimeout(() => {
      erpApi.customerEquipment({ ...filters, page: String(page) })
        .then((data) => { if (id !== request.current) return; setRows(data.rows); setTotal(data.total); if (page > 1 && !data.rows.length) setPage(Math.max(1, Math.ceil(data.total / 25))); })
        .catch((err) => { if (id === request.current) setError(err.message || 'Could not load equipment.'); })
        .finally(() => { if (id === request.current) setLoading(false); });
    }, 300);
    return () => { clearTimeout(timer); ++request.current; };
  }, [filters, page, revision]);
  useEffect(() => {
    if (!modalOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusable = () => Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input, select') || []);
    focusable()[0]?.focus();
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) { setForm(null); setDeleting(null); }
      if (e.key === 'Tab') {
        const elements = focusable(), first = elements[0], last = elements[elements.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', handle);
    return () => { document.body.style.overflow = previous; document.removeEventListener('keydown', handle); opener.current?.focus(); };
  }, [modalOpen, saving]);
  const open = (e: React.MouseEvent<HTMLButtonElement>, row?: CustomerEquipment, remove = false) => {
    opener.current = e.currentTarget; setFormError('');
    if (remove && row) setDeleting(row); else setForm(row ? { ...row } : { ...empty });
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault(); if (!form || saving) return;
    if (form.endDate < form.startDate) { setFormError('End date must be on or after start date.'); return; }
    setSaving(true); setFormError('');
    try { await erpApi.saveCustomerEquipment(form); setForm(null); setRevision((r) => r + 1); }
    catch (err) { setFormError(err instanceof Error ? err.message : 'Could not save equipment.'); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!deleting?._id || saving) return;
    setSaving(true); setFormError('');
    try { await erpApi.deleteCustomerEquipment(deleting._id); setDeleting(null); setRevision((r) => r + 1); }
    catch (err) { setFormError(err instanceof Error ? err.message : 'Could not delete equipment.'); }
    finally { setSaving(false); }
  };
  return <section className="space-y-3 sm:space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 rounded-2xl border border-white/10 bg-gradient-to-br from-[#2b2b2b] via-[#30312d] to-[#47432d] px-4 py-4 text-white sm:px-5 sm:py-7 shadow-lg shadow-black/10 sm:px-6">
      <h2 className="flex items-center gap-2 text-sm font-bold sm:text-lg"><Package className="h-5 w-5 text-[#f6d55c]" />Customer Equipment</h2>
      <button onClick={(e) => open(e)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#f6d55c] px-3 py-2.5 sm:px-5 sm:py-3 text-xs font-bold text-[#2b2b2b] shadow-md shadow-black/10 transition-colors hover:bg-[#ffe58b]"><Plus className="h-4 w-4" /><span className="sm:hidden">Add</span><span className="hidden sm:inline">ADD EQUIPMENT</span></button>
    </div>
    <div className="rounded-2xl border border-white/90 bg-white/85 p-3 shadow-sm sm:p-6">
      <div className="mb-3 flex items-center justify-between sm:hidden"><p className="text-xs font-semibold text-slate-700">Equipment list <span className="ml-1 text-[10px] font-normal text-slate-400">{total}</span></p><button onClick={() => setFiltersOpen((value) => !value)} aria-expanded={filtersOpen} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-[11px] font-medium ${filtersOpen ? 'bg-amber-50 text-amber-800' : 'text-slate-500'}`}><Filter className="h-3.5 w-3.5" />Filters</button></div>
      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:mb-7 sm:gap-3 sm:grid-cols-2 xl:grid-cols-[1.3fr_1.3fr_1fr_1fr_auto]">
        {(['hospitalName', 'equipmentName', 'brand'] as const).map((key, i) => <input key={key} className={`${field} ${filtersOpen ? 'block' : 'hidden'} col-span-2 sm:col-span-1 sm:block`} aria-label={['Hospital Name', 'Equipment Name', 'Make / Brand'][i]} placeholder={['Hospital Name', 'Equipment Name', 'Make / Brand'][i]} value={filters[key]} onChange={(e) => { setFilters((f) => ({ ...f, [key]: e.target.value })); setPage(1); }} />)}
        <CustomSelect ariaLabel="Contract type" value={filters.contractType} onChange={(value) => { setFilters((previous) => ({ ...previous, contractType: value })); setPage(1); }} options={[{ value: '', label: 'All Contract Types' }, ...TYPES.map((type) => ({ value: type, label: type }))]} />
        <button onClick={() => { setFilters(blankFilters); setPage(1); setRevision((r) => r + 1); }} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#2b2b2b] bg-[#2b2b2b] px-3 py-2 text-[10px] font-semibold text-[#f6d55c] sm:px-5 sm:py-3 sm:text-xs shadow-sm transition-colors hover:bg-[#3d3d35]"><RotateCcw className="h-4 w-4" /> RESET</button>
      </div>
      {error ? <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}<button onClick={() => setRevision((r) => r + 1)} className="ml-3 font-bold underline">Retry</button></div> : loading ? <div role="status" className="flex justify-center gap-2 py-16 text-slate-500"><Loader2 className="h-5 w-5 animate-spin" />Loading equipment…</div> : !rows.length ? <p className="py-16 text-center text-sm text-slate-500">No equipment found. Add equipment or adjust your filters.</p> : <div className="overflow-x-auto"><table className="erp-mobile-table w-full min-w-[800px] text-left text-sm">
        <thead><tr className="border-b border-slate-100 text-xs uppercase text-slate-400">{['Customer', 'Equipment', 'Details', 'Validity', 'Action'].map((title) => <th key={title} className="px-3 py-3 font-bold">{title}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row._id} className="border-b border-slate-100 last:border-0 hover:bg-amber-50/60">
          <td data-label="Customer" className="px-3 py-3"><div className="erp-mobile-value"><p className="font-bold text-slate-700">{row.hospitalName}</p><p className="mt-1 text-xs text-slate-500">{row.contactPerson || '—'}</p></div></td>
          <td data-label="Equipment" className="px-3 py-3"><div className="erp-mobile-value"><p className="font-semibold text-slate-700">{row.equipmentName}</p><p className="mt-1 text-xs text-slate-500">Make: {row.brand || '—'}</p></div></td>
          <td data-label="Details" className="px-3 py-3 text-xs leading-5 text-slate-500"><div className="erp-mobile-value">S/N: {row.serialNumber}<br />Type: {row.contractType}</div></td>
          <td data-label="Validity" className="px-3 py-3 text-xs leading-5 text-slate-500"><div className="erp-mobile-value">Start: {date(row.startDate)}<br />End: {date(row.endDate)}</div></td>
          <td data-label="Action" className="px-3 py-3"><div className="erp-mobile-value flex gap-2"><button onClick={(e) => open(e, row)} aria-label={`Edit ${row.equipmentName}`} className="rounded-lg p-2 text-[#8a6b18] hover:bg-amber-50"><Pencil className="h-4 w-4" /></button><button onClick={(e) => open(e, row, true)} aria-label={`Delete ${row.equipmentName}`} className="rounded-lg p-2 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button></div></td>
        </tr>)}</tbody>
      </table></div>}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500"><span>{total} equipment · Page {page} of {Math.max(1, Math.ceil(total / 25))}</span><div className="flex gap-2"><button aria-label="Previous page" disabled={loading || page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-200 bg-white/70 p-2 hover:border-amber-300 hover:text-[#8a6b18] disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button><button aria-label="Next page" disabled={loading || page * 25 >= total} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-200 bg-white/70 p-2 hover:border-amber-300 hover:text-[#8a6b18] disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button></div></div>
    </div>
    {modalOpen && createPortal(<div className="erp-shell fixed inset-0 z-[150] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"><div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="equipment-dialog-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
      <div className="flex items-center justify-between border-b border-amber-900/5 bg-gradient-to-r from-[#fffdf6] to-[#f7efcf] px-6 py-4"><h3 id="equipment-dialog-title" className="text-lg font-bold text-slate-800">{deleting ? 'Delete Equipment' : form?._id ? 'Edit Equipment' : 'Add Equipment'}</h3><button disabled={saving} aria-label="Close" onClick={() => { setForm(null); setDeleting(null); }} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></div>
      {deleting ? <div className="space-y-5 p-6"><p className="text-sm text-slate-600">Delete {deleting.equipmentName} ({deleting.serialNumber}) at {deleting.hospitalName}? This cannot be undone.</p>{formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}<div className="flex justify-end gap-3"><button disabled={saving} onClick={() => setDeleting(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button disabled={saving} onClick={remove} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white">{saving ? 'Deleting…' : 'Delete Equipment'}</button></div></div> : form && <form onSubmit={save} className="space-y-5 p-6"><div className="grid gap-4 sm:grid-cols-2">
        {(['hospitalName', 'contactPerson', 'equipmentName', 'brand', 'serialNumber', 'contractType', 'startDate', 'endDate'] as const).map((key, i) => <label key={key} className="space-y-1.5 text-xs font-semibold text-slate-600"><span>{['Hospital Name *', 'Contact Person', 'Equipment Name *', 'Make / Brand', 'Serial Number *', 'Contract Type *', 'Start Date *', 'End Date *'][i]}</span>{key === 'contractType' ? <CustomSelect ariaLabel="Contract type" disabled={saving} value={form[key]} onChange={(value) => setForm({ ...form, [key]: value })} options={TYPES.map((type) => ({ value: type, label: type }))} /> : <input className={field} disabled={saving} required={!['contactPerson', 'brand'].includes(key)} maxLength={250} type={key.endsWith('Date') ? 'date' : 'text'} min={key === 'endDate' ? form.startDate : undefined} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />}</label>)}
      </div>{formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}<div className="flex justify-end gap-3 border-t pt-4"><button type="button" disabled={saving} onClick={() => setForm(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button disabled={saving} className="rounded-xl bg-[#2b2b2b] px-5 py-2 text-sm font-semibold text-[#f6d55c] hover:bg-[#3d3d35]">{saving ? 'Saving…' : 'Save Equipment'}</button></div></form>}
    </div></div>, document.body)}
  </section>;
}
