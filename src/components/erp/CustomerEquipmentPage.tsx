import { LoadingSkeleton } from './LoadingSkeleton';
import { lockScroll } from '../../utils/smoothScroll';
import { DirectoryStat } from './DirectoryStat';
import { CustomSelect } from './CustomSelect';
import { ModuleDialog, moduleField } from './ModuleDialog';
import { AddSerialInline } from './AddSerialInline';
import React, { useEffect, useId, useRef, useState } from 'react';
import { Building2, Tag, Plus, Pencil, Trash2, RotateCcw, Check, Loader2, Package, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { erpApi, type CustomerEquipment } from './erpApi';

const TYPES = ['AMC', 'CMC', 'Value CMC', 'Warranty', 'Extended Warranty'];
const empty: CustomerEquipment = { hospitalName: '', contactPerson: '', equipmentName: '', brand: '', serialNumber: '', contractType: 'AMC', startDate: '', endDate: '' };
const blankFilters = { hospitalName: '', equipmentName: '', brand: '', serialNumber: '', contractType: '' };
const field = 'w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100';
const date = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split('-').reverse().join('/') : '—';

export function CustomerEquipmentPage() {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState(blankFilters);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<CustomerEquipment[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<{ hospitals: number; brands: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState<CustomerEquipment | null>(null);
  const [deleting, setDeleting] = useState<CustomerEquipment | null>(null);
  const [saving, setSaving] = useState(false);
  const [revision, setRevision] = useState(0);
  const request = useRef(0);
  const formId = useId();
  const modalOpen = !!form || !!deleting;
  useEffect(() => {
    const id = ++request.current;
    setLoading(true); setError('');
    const timer = window.setTimeout(() => {
      erpApi.customerEquipment({ ...filters, page: String(page) })
        .then((data) => { if (id !== request.current) return; setRows(data.rows); setTotal(data.total); setSummary(data.summary || null); if (page > 1 && !data.rows.length) setPage(Math.max(1, Math.ceil(data.total / 25))); })
        .catch((err) => { if (id === request.current) setError(err.message || 'Could not load equipment.'); })
        .finally(() => { if (id === request.current) setLoading(false); });
    }, [filters.hospitalName, filters.equipmentName, filters.brand, filters.serialNumber].some(value => value.trim()) ? 300 : 0);
    return () => { clearTimeout(timer); ++request.current; };
  }, [filters, page, revision]);
  useEffect(() => {
    if (!modalOpen) return;
    return lockScroll();
  }, [modalOpen]);
  const open = (_event: React.MouseEvent<HTMLButtonElement>, row?: CustomerEquipment, remove = false) => {
    setFormError('');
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
  return <section className="equipment-directory min-w-0 space-y-4 sm:space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="rounded-lg bg-white p-2 ring-1 ring-slate-200"><Package className="h-6 w-6 text-slate-800" /></span><div><h2 className="text-base font-bold text-slate-900 sm:text-lg">Equipment directory</h2><p className="mt-1 text-xs font-medium text-slate-600">{loading ? 'Loading equipment...' : total.toLocaleString('en-IN') + ' equipment records'}</p></div></div><button type="button" onClick={(e) => open(e)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#2b2b2b] px-4 text-sm font-semibold text-white hover:bg-black sm:px-5"><Plus className="h-4 w-4" />Add Equipment</button></div>
    <div className="erp-summary-grid grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
      <DirectoryStat loading={loading} label="Total equipment" value={loading || error ? '—' : total.toLocaleString('en-IN')} icon={Package} description="Equipment matching your filters" />
      <DirectoryStat loading={loading} label="Hospitals / customers" value={loading || error || !summary ? '—' : summary.hospitals.toLocaleString('en-IN')} icon={Building2} tone="from-emerald-500 to-green-600" description="Customers with registered equipment" />
      <DirectoryStat loading={loading} label="Brands" value={loading || error || !summary ? '—' : summary.brands.toLocaleString('en-IN')} icon={Tag} tone="from-slate-600 to-slate-800" description="Equipment makes in your directory" />
    </div>
    <div className="space-y-4">
      <div className="mb-3 flex items-center justify-between sm:hidden"><p className="text-xs font-semibold text-slate-700">Equipment list <span className="ml-1 text-[10px] font-normal text-slate-700">{total}</span></p><button onClick={() => setFiltersOpen((value) => !value)} aria-expanded={filtersOpen} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-[11px] font-medium ${filtersOpen ? 'bg-amber-50 text-amber-800' : 'text-slate-700'}`}><Filter className="h-3.5 w-3.5" />Filters</button></div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_1fr_1fr_auto]">
        {(['hospitalName', 'equipmentName', 'brand'] as const).map((key, i) => <input key={key} className={`${field} ${filtersOpen ? 'block' : 'hidden'} col-span-2 sm:col-span-1 sm:block`} aria-label={['Hospital Name', 'Equipment Name', 'Make / Brand'][i]} placeholder={['Hospital Name', 'Equipment Name', 'Make / Brand'][i]} value={filters[key]} onChange={(e) => { setFilters((f) => ({ ...f, [key]: e.target.value })); setPage(1); }} />)}
        <input className={`${field} col-span-2 sm:col-span-1`} aria-label="Search serial number" placeholder="Search S/N number" maxLength={250} value={filters.serialNumber} onChange={(e) => { setFilters((f) => ({ ...f, serialNumber: e.target.value })); setPage(1); }} />
        <CustomSelect ariaLabel="Contract type" value={filters.contractType} onChange={(value) => { setFilters((previous) => ({ ...previous, contractType: value })); setPage(1); }} options={[{ value: '', label: 'All Contract Types' }, ...TYPES.map((type) => ({ value: type, label: type }))]} />
        <button onClick={() => { setFilters(blankFilters); setPage(1); setRevision((r) => r + 1); }} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#2b2b2b] bg-[#2b2b2b] px-3 py-2 text-[10px] font-semibold text-[#f6d55c] sm:px-5 sm:py-3 sm:text-xs shadow-sm transition-colors hover:bg-[#3d3d35]"><RotateCcw className="h-4 w-4" /> RESET</button>
      </div>
      {error ? <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}<button onClick={() => setRevision((r) => r + 1)} className="ml-3 font-bold underline">Retry</button></div> : loading ? <LoadingSkeleton layout="cards" rows={6} label="Loading equipment" /> : !rows.length ? <p className="py-16 text-center text-sm text-slate-700">No equipment found. Add equipment or adjust your filters.</p> : <><div className="grid min-w-0 gap-3 sm:hidden">{rows.map(row => <article key={row._id} className="min-w-0 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm"><div className="flex items-start gap-3"><span className="rounded-xl bg-slate-100 p-2 text-slate-800"><Package className="h-5 w-5" /></span><div className="min-w-0 flex-1"><h3 className="break-words text-sm font-bold text-slate-950">{row.equipmentName}</h3><p className="mt-1 break-words text-xs font-semibold text-slate-700">{row.hospitalName}</p></div></div><div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-600">Serial number</p>{row.serialNumber ? <p className="mt-1 break-all text-sm font-semibold text-slate-950">{row.serialNumber}</p> : row._id ? <div className="mt-1"><AddSerialInline label="Add S/N" onSave={async (sn) => { await erpApi.updateEquipmentSerialNumber(row._id!, sn); setRevision((r) => r + 1); }} /></div> : <p className="mt-1 text-sm font-semibold text-slate-500">—</p>}</div><dl className="mt-3 grid grid-cols-2 gap-3 text-xs">{[['Contact', row.contactPerson], ['Make / Brand', row.brand], ['Start date', date(row.startDate)], ['End date', date(row.endDate)]].map(([label,value]) => <div key={label} className="min-w-0"><dt className="font-medium text-slate-600">{label}</dt><dd className="mt-1 break-words font-semibold text-slate-900">{value || '?'}</dd></div>)}</dl><div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3"><span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">{row.contractType || 'No contract'}</span><div className="flex gap-2"><button type="button" onClick={e => open(e,row)} aria-label={`Edit ${row.equipmentName}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-400 px-3 text-xs font-semibold text-slate-900"><Pencil className="h-4 w-4" />Edit</button><button type="button" onClick={e => open(e,row,true)} aria-label={`Delete ${row.equipmentName}`} className="flex h-11 w-11 items-center justify-center rounded-xl border border-red-300 bg-red-50 text-red-700"><Trash2 className="h-4 w-4" /></button></div></div></article>)}</div><div className="hidden overflow-x-auto rounded-2xl border border-slate-300 bg-white shadow-sm sm:block"><table className="erp-mobile-table w-full min-w-[800px] text-left text-sm">
        <thead><tr className="border-b border-slate-300 bg-slate-100 text-xs uppercase text-slate-800">{['Customer', 'Equipment', 'Details', 'Validity', 'Action'].map((title) => <th key={title} className="px-3 py-3 font-bold">{title}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row._id} className="border-b border-slate-300 last:border-0 even:bg-slate-50/70 hover:bg-amber-50/60">
          <td data-label="Customer" className="px-3 py-3"><div className="erp-mobile-value"><p className="font-bold text-slate-900">{row.hospitalName}</p><p className="mt-1 text-xs font-medium text-slate-700">{row.contactPerson || '—'}</p></div></td>
          <td data-label="Equipment" className="px-3 py-3"><div className="erp-mobile-value"><p className="font-semibold text-slate-900">{row.equipmentName}</p><p className="mt-1 text-xs font-medium text-slate-700">Make: {row.brand || '—'}</p></div></td>
          <td data-label="Details" className="px-3 py-3 text-xs font-medium leading-5 text-slate-700"><div className="erp-mobile-value">{row.serialNumber ? <>S/N: {row.serialNumber}</> : row._id ? <AddSerialInline label="Add S/N" onSave={async (sn) => { await erpApi.updateEquipmentSerialNumber(row._id!, sn); setRevision((r) => r + 1); }} /> : 'S/N: —'}<br />Type: {row.contractType}</div></td>
          <td data-label="Validity" className="px-3 py-3 text-xs font-medium leading-5 text-slate-700"><div className="erp-mobile-value">Start: {date(row.startDate)}<br />End: {date(row.endDate)}</div></td>
          <td data-label="Action" className="px-3 py-3"><div className="erp-mobile-value flex gap-2"><button onClick={(e) => open(e, row)} aria-label={`Edit ${row.equipmentName}`} className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-amber-900 hover:bg-amber-100"><Pencil className="h-4 w-4" /></button><button onClick={(e) => open(e, row, true)} aria-label={`Delete ${row.equipmentName}`} className="rounded-lg border border-red-300 bg-red-50 p-2 text-red-700 hover:bg-red-100"><Trash2 className="h-4 w-4" /></button></div></td>
        </tr>)}</tbody>
      </table></div></>}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-300 pt-4 text-xs text-slate-700"><span>{total} equipment · Page {page} of {Math.max(1, Math.ceil(total / 25))}</span><div className="flex gap-2"><button aria-label="Previous page" disabled={loading || page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-300 bg-white/70 p-2 hover:border-amber-300 hover:text-[#8a6b18] disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button><button aria-label="Next page" disabled={loading || page * 25 >= total} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-300 bg-white/70 p-2 hover:border-amber-300 hover:text-[#8a6b18] disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button></div></div>
    </div>
    {modalOpen && <ModuleDialog title={deleting ? 'Delete Equipment' : form?._id ? 'Edit Equipment' : 'Add Equipment'} busy={saving} onClose={() => { setForm(null); setDeleting(null); }} compact={!!deleting} footer={<>
      {formError && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{formError}</p>}
      <div className="flex items-center justify-between gap-3">
        <p className="hidden text-xs font-medium text-slate-600 sm:block">{deleting ? 'Equipment record' : '* Required fields'}</p>
        <div className="ml-auto flex gap-2">
          <button type="button" disabled={saving} onClick={() => { setForm(null); setDeleting(null); }} className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 disabled:opacity-50">Cancel</button>
          {deleting ? <button type="button" disabled={saving} onClick={remove} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}{saving ? 'Deleting...' : 'Delete Equipment'}</button> : <button type="submit" form={formId} disabled={saving} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{saving ? 'Saving...' : 'Save Equipment'}</button>}
        </div>
      </div>
    </>}>
      {deleting ? <p className="text-sm leading-6 text-slate-800">Delete <strong>{deleting.equipmentName}</strong> ({deleting.serialNumber}) at {deleting.hospitalName}? This cannot be undone.</p> : form && <form id={formId} onSubmit={save} className="space-y-5">
        <fieldset disabled={saving} className="min-w-0 space-y-5">
          {([
            { title: 'Hospital & contact', fields: [['hospitalName', 'Hospital Name', 'Hospital / customer name'], ['contactPerson', 'Contact Person', 'Name of contact person']] },
            { title: 'Equipment details', fields: [['equipmentName', 'Equipment Name', 'Product / equipment name'], ['brand', 'Make / Brand', 'Equipment make or brand'], ['serialNumber', 'Serial Number', 'Equipment serial number']] },
          ] as const).map(group => <section key={group.title} className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-sm font-bold text-slate-900">{group.title}</h3><div className="grid min-w-0 gap-4 sm:grid-cols-2">{group.fields.map(([key, label, placeholder]) => <label key={key} className={'block min-w-0 text-xs font-semibold text-slate-800' + (key === 'serialNumber' ? ' sm:col-span-2' : '')}>{label}{key !== 'contactPerson' && key !== 'brand' && ' *'}<input className={moduleField} required={key !== 'contactPerson' && key !== 'brand'} maxLength={250} value={form[key]} placeholder={placeholder} onChange={event => setForm({ ...form, [key]: event.target.value })} /></label>)}</div></section>)}
          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="mb-3 text-sm font-bold text-slate-900">Coverage & validity</h3>
            <div className="min-w-0"><p className="mb-1 text-xs font-semibold text-slate-800">Contract Type *</p><CustomSelect ariaLabel="Equipment contract type" constrainMenu disabled={saving} value={form.contractType} placeholder="Select contract type" onChange={value => setForm({ ...form, contractType: value })} options={TYPES.map(type => ({ value: type, label: type }))} /></div>
            <div className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2">{(['startDate', 'endDate'] as const).map(key => <label key={key} className="block min-w-0 text-xs font-semibold text-slate-800">{key === 'startDate' ? 'Start Date *' : 'End Date *'}<input className={moduleField + ' min-w-0'} required type="date" min={key === 'endDate' ? form.startDate : undefined} value={form[key]} onChange={event => setForm({ ...form, [key]: event.target.value })} /></label>)}</div>
          </section>
        </fieldset>
      </form>}
    </ModuleDialog>}
  </section>;
}
