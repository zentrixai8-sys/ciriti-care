import React, { useCallback, useId, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { erpApi, type CallRecord, type ProductOption } from './erpApi';
import type { CallKind, CallCustomerOption, CallEquipmentOption, CallAssignee } from './callTypes';
import { ModuleDialog, moduleField } from './ModuleDialog';
import { CustomSelect } from './CustomSelect';
import { CallLookup } from './CallLookup';
import { CallCoverageBadge, CallEquipmentDetails } from './CallEquipmentDetails';

const statuses = { service: ['Open', 'Pending', 'Escalated', 'Resolved'], workshop: ['Waiting', 'Active', 'Hold', 'Completed'] };
const CATEGORY_OPTIONS = [
  { value: '', label: 'Select category' },
  { value: 'FUJI PMS', label: 'FUJI PMS (PMS)' },
  { value: 'MEDICAL EQUIPMENTS', label: 'MEDICAL EQUIPMENTS (MEDIEQUIPS)' },
  { value: 'ORTHO IMPLANTS', label: 'ORTHO IMPLANTS (ORTHO)' },
  { value: 'SERVICE', label: 'SERVICE (SERVICE)' },
  { value: 'FUJI BREAK DOWN CALL', label: 'FUJI BREAK DOWN CALL (FUJI BD)' },
  { value: 'CONTRACT COLLECTION', label: 'CONTRACT COLLECTION (FUJI)' },
  { value: 'FUJI INSTALLATION', label: 'FUJI INSTALLATION (FUJI NEW INSTALLATION)' },
];
export function CallForm({ kind, initial, canManage, onClose, onSaved }: { kind: CallKind; initial: CallRecord; canManage: boolean; onClose: () => void; onSaved: () => void }) {
  const id = useId();
  const [form, setForm] = useState<CallRecord>(() => ({
    ...initial,
    assignedTo: initial.assignedTo || (initial.assignmentStatus === 'pending_acceptance' ? initial.pendingAssigneeName || '' : ''),
    assignedToId: initial.assignedToId || (initial.assignmentStatus === 'pending_acceptance' ? initial.pendingAssigneeId || null : null),
  })), [busy, setBusy] = useState(false), [error, setError] = useState(''), [lookingUp, setLookingUp] = useState(false);
  const customers = useCallback((query: string) => erpApi.callCustomers(kind, query), [kind]);
  const assignees = useCallback((query: string) => erpApi.callAssignees(query), []);
  const equipment = useCallback((serialNumber: string) => erpApi.callEquipment(kind, { serialNumber, ...(form.customerId ? { customerId: form.customerId } : {}) }), [kind, form.customerId]);
  const equipmentOptions = useCallback(async (query: string) => {
    const res = await erpApi.searchProducts(query);
    return { rows: res.rows || [] };
  }, []);
  const set = (key: keyof CallRecord, value: string) => setForm(old => ({ ...old, [key]: value }));
  const changeCustomer = (customerName: string) => setForm(old => ({
    ...old, customerName, customerId: null, equipmentId: null, equipmentDetails: null,
    equipmentName: old.equipmentId ? '' : old.equipmentName, serialNumber: old.equipmentId ? '' : old.serialNumber,
    contactPerson: old.customerId ? '' : old.contactPerson, phone: old.customerId ? '' : old.phone,
  }));
  const pickCustomer = (customer: CallCustomerOption) => setForm(old => ({
    ...old, customerId: customer._id, customerName: customer.name, contactPerson: customer.contactPerson, phone: customer.phone,
    equipmentId: null, equipmentDetails: null, equipmentName: old.equipmentId ? '' : old.equipmentName, serialNumber: old.equipmentId ? '' : old.serialNumber,
  }));
  const changeSerial = (serialNumber: string) => setForm(old => ({ ...old, serialNumber, equipmentId: null, equipmentDetails: null, equipmentName: old.equipmentId ? '' : old.equipmentName }));
  const pickEquipment = (item: CallEquipmentOption) => setForm(old => ({
    ...old, equipmentId: item._id, equipmentDetails: item, serialNumber: item.serialNumber,
    customerId: item.customerId || null, customerName: item.customerName || old.customerName,
    equipmentName: item.equipmentName || old.equipmentName,
    contactPerson: old.customerId && old.customerId === item.customerId ? old.contactPerson || item.contactPerson : item.contactPerson || old.contactPerson,
    phone: old.customerId && old.customerId === item.customerId ? old.phone || item.phone : item.phone || old.phone,
  }));
  const clearEquipment = () => setForm(old => ({ ...old, equipmentId: null, equipmentDetails: null, serialNumber: '', equipmentName: '' }));
  const save = async (event: React.FormEvent) => {
    event.preventDefault(); if (busy || lookingUp) return;
    if (kind === 'service' && canManage && form.assignedTo.trim() && !form.assignedToId) { setError('Select a sales person from the search results, or clear the assignment.'); return; }
    setBusy(true); setError('');
    try { await erpApi.saveCall(kind, form); onSaved(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not save call.'); }
    finally { setBusy(false); }
  };
  return <ModuleDialog title={kind === 'service' ? initial._id ? 'Assign / update service request' : 'Raise service request' : initial._id ? 'Update workshop call' : 'Raise workshop ticket'} busy={busy} onClose={onClose} footer={<>
    {error && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    <div className="flex items-center justify-between gap-3">
      <p className="hidden text-[11px] text-slate-600 sm:block">{lookingUp ? 'Checking equipment...' : form.equipmentId ? 'Product details will be saved with this call.' : 'Choose a customer and look up the equipment S/N.'}</p>
      <div className="ml-auto flex gap-2"><button type="button" disabled={busy} onClick={onClose} className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 disabled:opacity-50">Cancel</button><button type="submit" form={id} disabled={busy || lookingUp} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50">{busy || lookingUp ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{busy ? 'Saving...' : lookingUp ? 'Checking S/N...' : kind === 'service' ? initial._id ? 'Save request' : 'Submit request' : initial._id ? 'Save call' : 'Submit ticket'}</button></div>
    </div></>}>
    <form id={id} onSubmit={save} className="space-y-4">
      {kind === 'service' && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium leading-5 text-slate-800">{canManage ? 'Assign this request to an employee or sales person. They will see it in their Service Calls.' : 'Your request will be sent to the admin for assignment. You can track its status here.'}</p>}
      {kind === 'workshop' && !initial._id && <p className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">An admin will assign this ticket. The selected engineer must accept it before starting work.</p>}
      {kind === 'service' && !canManage && !initial._id && <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3"><input type="checkbox" checked={!!form.requestSelfAssign} onChange={event => setForm(old => ({ ...old, requestSelfAssign: event.target.checked }))} className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600" /><span className="text-xs font-medium leading-5 text-emerald-900"><span className="font-bold">Assign this to me</span><br />The admin will get an approval request. Once approved, it is assigned to you and you can update its progress.</span></label>}
      <fieldset disabled={busy} className="grid min-w-0 gap-4 sm:grid-cols-2">
        <div className="min-w-0 sm:col-span-2"><CallLookup<CallCustomerOption> label="Customer / hospital" required value={form.customerName} onChange={changeCustomer} onSelect={pickCustomer} load={customers} disabled={busy} placeholder="Search or select a customer" emptyText="No matching customer. You can enter the customer name manually." optionLabel={customer => `${customer.name}${customer.city ? `, ${customer.city}` : ''}`} renderOption={customer => <><span className="block break-words text-sm font-semibold text-slate-900">{customer.name}</span><span className="mt-0.5 block text-xs text-slate-600">{[customer.city, customer.contactPerson, customer.phone].filter(Boolean).join(' · ')}</span></>} />{form.customerId && <button type="button" disabled={busy} onClick={() => changeCustomer('')} className="mt-1 min-h-7 text-[11px] font-semibold text-slate-600 underline">Clear customer</button>}</div>
        <div className="min-w-0 sm:col-span-2"><CallLookup<CallEquipmentOption> label="Serial number (S/N)" value={form.serialNumber} onChange={changeSerial} onSelect={pickEquipment} load={equipment} disabled={busy} maxLength={160} autoResolve lookupWhileClosed={!form.equipmentId} onSearching={setLookingUp} placeholder="Enter S/N to find registered equipment" emptyText={form.customerId ? 'No registered equipment matches this S/N for the selected customer. Enter equipment details manually, or clear the customer to search all records.' : 'No registered equipment matches this S/N. Enter the equipment details manually.'} optionLabel={item => `${item.serialNumber}: ${item.equipmentName}, ${item.customerName}`} renderOption={item => <div className="space-y-1"><div className="flex flex-wrap items-start justify-between gap-1.5"><span className="min-w-0 flex-1 break-all text-xs font-bold text-slate-900">S/N: {item.serialNumber}</span><CallCoverageBadge equipment={item} /></div><p className="break-words text-sm font-semibold text-slate-800">{item.equipmentName || 'Equipment'}</p><p className="break-words text-xs text-slate-600">{[item.customerName, item.brand].filter(Boolean).join(' · ')}</p></div>} /></div>
        {form.equipmentDetails && <div className="sm:col-span-2"><CallEquipmentDetails equipment={form.equipmentDetails} onClear={clearEquipment} disabled={busy} /></div>}
        <div className="min-w-0 sm:col-span-2">
          <CallLookup<ProductOption>
            label="Equipment"
            required
            value={form.equipmentName}
            onChange={value => set('equipmentName', value)}
            onSelect={item => set('equipmentName', item.productName)}
            load={equipmentOptions}
            disabled={busy}
            placeholder="Search or enter equipment / product name"
            emptyText="No matching product found. You can enter the equipment name manually."
            optionLabel={item => `${item.productName}${item.productCode ? ` (${item.productCode})` : ''}`}
            renderOption={item => (
              <>
                <span className="block break-words text-sm font-semibold text-slate-900">{item.productName}</span>
                {item.productCode && <span className="mt-0.5 block text-xs text-slate-600">Code: {item.productCode}</span>}
              </>
            )}
          />
        </div>
        {kind === 'service' && canManage && <div className="min-w-0 sm:col-span-2"><CallLookup<CallAssignee> label="Assign sales person" value={form.assignedTo} onChange={assignedTo => setForm(old => ({ ...old, assignedTo, assignedToId: null }))} onSelect={person => setForm(old => ({ ...old, assignedTo: person.name, assignedToId: person._id }))} load={assignees} disabled={busy} placeholder="Search and select an employee / sales person" emptyText="No active employees match this search." optionLabel={person => person.name} renderOption={person => <><span className="block text-sm font-semibold text-slate-900">{person.name}</span><span className="mt-1 block text-xs text-slate-600">{[person.empCode, person.department].filter(Boolean).join(' · ')}</span></>} /><div className="mt-1 flex flex-wrap items-center gap-3">{form.assignedTo && <button type="button" disabled={busy} onClick={() => setForm(old => ({ ...old, assignedTo: '', assignedToId: null }))} className="min-h-7 text-xs font-semibold text-slate-600 underline">Clear assignment</button>}{kind === 'service' && initial.assignmentStatus === 'pending_acceptance' && <span className="text-[11px] font-semibold text-amber-800">Waiting for {initial.pendingAssigneeName || 'user'} to accept</span>}{kind === 'service' && !!form.assignedToId && <span className="text-[11px] font-medium text-slate-600">User will receive a notification to accept this call.</span>}</div></div>}
        <label className="min-w-0 text-xs font-semibold text-slate-800">Contact person<input maxLength={160} value={form.contactPerson} onChange={event => set('contactPerson', event.target.value)} placeholder="Customer contact" className={moduleField} /></label>
        <label className="min-w-0 text-xs font-semibold text-slate-800">Phone<input type="tel" maxLength={30} value={form.phone} onChange={event => set('phone', event.target.value)} placeholder="Contact number" className={moduleField} /></label>
        {kind === 'service' && <label className="min-w-0 text-xs font-semibold text-slate-800">Scheduled date<input type="date" value={form.scheduledDate} onChange={event => set('scheduledDate', event.target.value)} className={moduleField} /></label>}
        {kind === 'service' && canManage && <div><p className="mb-1 text-xs font-semibold text-slate-800">Status</p><CustomSelect ariaLabel="Call status" value={form.status} onChange={value => set('status', value)} disabled={busy} options={statuses[kind].map(value => ({ value, label: value }))} /></div>}
        {kind === 'service' && <div><p className="mb-1 text-xs font-semibold text-slate-800">Category</p><CustomSelect ariaLabel="Service category" value={form.category || ''} onChange={value => set('category', value)} disabled={busy} options={CATEGORY_OPTIONS} placeholder="Select category" /></div>}
        <div><p className="mb-1 text-xs font-semibold text-slate-800">Priority</p><CustomSelect ariaLabel="Call priority" value={form.priority} onChange={value => set('priority', value)} disabled={busy} options={['Low', 'Normal', 'High', 'Urgent'].map(value => ({ value, label: value }))} /></div>
        <label className="text-xs font-semibold text-slate-800 sm:col-span-2">Issue description *<textarea required maxLength={5000} rows={3} value={form.description} onChange={event => set('description', event.target.value)} placeholder="Describe the equipment issue" className={moduleField + ' resize-y'} /></label>
        {kind === 'workshop' && <>
          <label className="min-w-0 text-xs font-semibold text-slate-800">Receipt / inward reference<input maxLength={160} value={form.receiptReference || ''} onChange={event => set('receiptReference', event.target.value)} className={moduleField} /></label>
          <label className="min-w-0 text-xs font-semibold text-slate-800 sm:col-span-2">Equipment condition at receipt<textarea maxLength={500} rows={2} value={form.receivedCondition || ''} onChange={event => set('receivedCondition', event.target.value)} placeholder="Condition and accessories received" className={moduleField} /></label>
        </>}
      </fieldset>
    </form>
  </ModuleDialog>;
}
