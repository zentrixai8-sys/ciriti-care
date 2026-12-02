import React, { useEffect, useId, useState } from 'react';
import { Loader2, Upload, X, Package, Plus, History, MapPin, Building2, Phone, AlertTriangle, Wallet } from 'lucide-react';
import { erpApi, fmtMoney } from './erpApi';
import type { StockMovement, StockMovementType, StoreItem, StoreLookups, StoreReference } from './storeTypes';
import { ModuleDialog, moduleField } from './ModuleDialog';
import { LoadingSkeleton } from './LoadingSkeleton';
import { CustomSelect } from './CustomSelect';
import { cloudinaryConfigured, uploadToCloudinary } from '../../utils/cloudinary';
import { movementLabels, StockBadge, StockItemName, StockLedgerEntry, storeButton, storeDate, storeError, storePrimary, storeToday } from './storeUi';
import { downloadStoreChallan } from './storeChallanPdf';

export interface StoreMovePreset {
  type: StockMovementType; quantity?: number; engineerId?: string; recipient?: string; purchaseOrderId?: string; reference?: string;
  workshopIndent?: { callId: string; requestedAt: string; customerName: string; address?: string; phone?: string };
  serviceRequest?: { callId: string; key: string; customerName: string };
}
const blankItem = (): StoreItem => ({ requestId: crypto.randomUUID(), name: '', sku: '', brand: '', category: 'Spare Part', unit: 'Nos', location: 'Main Store', minStock: 2, targetStock: 10, quantity: 0, purchasePrice: 0, supplierName: '', supplierPhone: '', tracking: 'quantity', imageUrl: '', productId: '', stockRevision: 0 });

// Cloudinary free plan has limited storage and bandwidth, so store photos are resized to 1280px and re-encoded as JPEG.
async function shrinkImage(file: File): Promise<File> {
  if (file.type === 'image/gif' || file.type === 'image/svg+xml' || file.size <= 300 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) { bitmap.close(); return file; }
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

// Stored URL gets Cloudinary's auto format/quality and a 1280px cap, so every view downloads less.
function optimizedImageUrl(url: string) {
  return url.includes('/image/upload/') && !url.includes('/image/upload/f_auto') ? url.replace('/image/upload/', '/image/upload/f_auto,q_auto,c_limit,w_1280/') : url;
}

function StoreAttachment({ value, onChange, onBusy, imageOnly = false }: { value: string; onChange: (url: string) => void; onBusy: (busy: boolean) => void; imageOnly?: boolean }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    if (file.size > 10 * 1024 * 1024 || !(file.type.startsWith('image/') || (!imageOnly && file.type === 'application/pdf'))) { setError('Choose an image or PDF up to 10 MB.'); return; }
    if (!cloudinaryConfigured()) { setError('File uploads are unavailable. You can paste a secure file link below.'); return; }
    setBusy(true); onBusy(true); setError('');
    try {
      // Free-plan savings: shrink large photos in the browser, and deliver images through Cloudinary's auto-format/quality transform.
      const isImage = file.type.startsWith('image/');
      const upload = isImage ? await shrinkImage(file) : file;
      const result = await uploadToCloudinary(upload, { folder: 'criticare/store' });
      onChange(isImage ? optimizedImageUrl(result.url) : result.url);
    }
    catch { setError('Upload failed. Try again or paste a secure file link.'); }
    finally { setBusy(false); onBusy(false); }
  };
  return <div className="space-y-2"><div className="flex flex-wrap items-center gap-2"><label className={storeButton + ' cursor-pointer'}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{imageOnly ? 'Upload item image' : 'Attach photo / PDF'}<input disabled={busy} type="file" accept={imageOnly ? 'image/*' : 'image/*,application/pdf'} className="sr-only" onChange={upload} /></label>{value && <><a href={value} target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-800 underline">View file</a><button type="button" aria-label="Remove attachment" onClick={() => onChange('')} className="rounded-lg p-2 text-red-700"><X className="h-4 w-4" /></button></>}</div>{error && <p role="alert" className="text-xs font-medium text-red-800">{error}</p>}</div>;
}

export function StoreItemDialog({ initial, lookups, onClose, onSaved }: { initial?: StoreItem; lookups: StoreLookups; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<StoreItem>(() => ({ ...blankItem(), ...initial })), [busy, setBusy] = useState(false), [uploading, setUploading] = useState(false), [error, setError] = useState('');
  const id = useId(); const disabled = busy || uploading;
  const set = <K extends keyof StoreItem>(key: K, value: StoreItem[K]) => setForm(previous => ({ ...previous, [key]: value }));
  const save = async (event: React.FormEvent) => {
    event.preventDefault(); if (disabled) return; setBusy(true); setError('');
    try { await erpApi.saveStoreItem(form); onSaved(); } catch (error) { setError(storeError(error)); } finally { setBusy(false); }
  };
  return <ModuleDialog title={initial?._id ? 'Edit stock item' : 'Add stock item'} busy={disabled} onClose={onClose} footer={<div className="flex justify-end gap-2"><button type="button" disabled={disabled} onClick={onClose} className={storeButton}>Cancel</button><button type="submit" form={id} disabled={disabled} className={storePrimary}>{disabled && <Loader2 className="h-4 w-4 animate-spin" />}Save item</button></div>}>
    <form id={id} onSubmit={save} className="space-y-5"><fieldset disabled={disabled} className="grid min-w-0 gap-4 sm:grid-cols-2">
      {([{ key: 'name', label: 'Item name *', required: true }, { key: 'sku', label: 'SKU / barcode / item code *', required: true }, { key: 'brand', label: 'Make / brand' }, { key: 'category', label: 'Category' }, { key: 'unit', label: 'Unit *', required: true }, { key: 'location', label: 'Default store / rack *', required: true }] as const).map(field => <label key={field.key} className="min-w-0 text-xs font-semibold text-slate-800">{field.label}<input required={'required' in field} maxLength={250} value={String(form[field.key] || '')} onChange={event => set(field.key, event.target.value)} className={moduleField} list={field.key === 'category' ? id + '-categories' : field.key === 'location' ? id + '-locations' : undefined} /></label>)}
      <datalist id={id + '-categories'}>{Array.from(new Set(['Equipment', 'Spare Part', 'Consumable', ...lookups.categories])).map(value => <option key={value} value={value} />)}</datalist><datalist id={id + '-locations'}>{lookups.locations.map(value => <option key={value} value={value} />)}</datalist>
      <label className="text-xs font-semibold text-slate-800">Minimum stock *<input required type="number" min={0} max={1e9} step={1} value={form.minStock} onChange={event => set('minStock', Number(event.target.value))} className={moduleField} /><span className="mt-1 block text-[11px] font-medium text-red-800">At or below this quantity: RED / low stock.</span></label>
      <label className="text-xs font-semibold text-slate-800">Target stock *<input required type="number" min={form.minStock + 1} max={1e9} step={1} value={form.targetStock} onChange={event => set('targetStock', Number(event.target.value))} className={moduleField} /><span className="mt-1 block text-[11px] font-medium text-emerald-900">At or above this quantity: GREEN / sufficient.</span></label>
      <label className="text-xs font-semibold text-slate-800">Purchase cost / unit (₹)<input type="number" min={0} max={1e9} step="0.01" value={form.purchasePrice} onChange={event => set('purchasePrice', Number(event.target.value))} className={moduleField} /></label>
      <div><p className="mb-1 text-xs font-semibold text-slate-800">Stock tracking</p><CustomSelect ariaLabel="Stock tracking" disabled={!!initial?.hasStockActivity || (initial?.quantity || 0) > 0} value={form.tracking || 'quantity'} onChange={value => set('tracking', value as StoreItem['tracking'])} options={[{ value: 'quantity', label: 'Quantity only' }, { value: 'serial', label: 'Individual serial numbers' }, { value: 'batch', label: 'Batch number & expiry' }]} /></div>
      <label className="text-xs font-semibold text-slate-800">Preferred supplier<input maxLength={250} value={form.supplierName || ''} onChange={event => set('supplierName', event.target.value)} className={moduleField} /></label>
      <label className="text-xs font-semibold text-slate-800">Supplier phone<input type="tel" maxLength={30} value={form.supplierPhone || ''} onChange={event => set('supplierPhone', event.target.value)} className={moduleField} /></label>
      <div className="sm:col-span-2"><p className="mb-1 text-xs font-semibold text-slate-800">Linked catalog product (optional)</p><CustomSelect ariaLabel="Linked catalog product" value={form.productId || ''} onChange={value => set('productId', value)} options={[{ value: '', label: 'Independent store item' }, ...lookups.products.map(product => ({ value: product._id, label: `${product.productName}${product.productCode ? ' · ' + product.productCode : ''}` }))]} /></div>
    </fieldset>
    <StoreAttachment imageOnly value={form.imageUrl || ''} onChange={url => set('imageUrl', url)} onBusy={setUploading} />
    {!initial?._id && <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-medium text-slate-700">New items start at zero. Record an inward entry with an opening-stock or supplier invoice reference to add quantity.</p>}
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    </form>
  </ModuleDialog>;
}

export function StoreMovementDialog({ itemId, preset, lookups, canAdjust, onClose, onSaved }: { itemId: string; preset: StoreMovePreset; lookups: StoreLookups; canAdjust: boolean; onClose: () => void; onSaved: (message?: string) => void }) {
  const id = useId();
  const [item, setItem] = useState<StoreItem | null>(null), [loading, setLoading] = useState(true), [error, setError] = useState(''), [busy, setBusy] = useState(false), [uploading, setUploading] = useState(false), [retry, setRetry] = useState(0);
  const indent = preset.workshopIndent;
  const serviceRequest = preset.serviceRequest;
  const linkedRequest = indent || serviceRequest;
  const [form, setForm] = useState<StockMovement>(() => ({
    requestId: crypto.randomUUID(), type: preset.type, quantity: preset.quantity ?? 1, reference: preset.reference || '',
    recipient: preset.recipient || '', engineerId: preset.engineerId || '', purchaseOrderId: preset.purchaseOrderId || '',
    notes: '', location: '', toLocation: '', source: preset.type === 'supplier_return' ? 'damaged' : 'store',
    serialNumbers: [], referenceKind: indent ? 'workshop' : serviceRequest ? 'service' : ['reserve', 'release'].includes(preset.type) ? 'order' : 'manual',
    referenceId: linkedRequest?.callId || '', workshopIndentAt: indent?.requestedAt, serviceRequestKey: serviceRequest?.key,
    challan: linkedRequest ? { customerName: linkedRequest.customerName, address: indent?.address, customerPhone: indent?.phone, receiverName: preset.recipient } : undefined,
    expectedDate: '', expiryDate: '', batchNumber: '', attachmentUrl: '', expectedRevision: 0,
  }));
  const [referenceSearch, setReferenceSearch] = useState(''), [references, setReferences] = useState<StoreReference[]>([]), [referenceError, setReferenceError] = useState('');
  const [serialText, setSerialText] = useState('');
  const disabled = busy || uploading;
  const set = <K extends keyof StockMovement>(key: K, value: StockMovement[K]) => setForm(previous => ({ ...previous, [key]: value }));
  useEffect(() => {
    let active = true; setLoading(true); setError('');
    erpApi.storeItem(itemId).then(result => { if (!active) return; setItem(result.row); const order = result.row.purchaseOrders?.find(order => order.id === preset.purchaseOrderId); setForm(previous => ({ ...previous, location: result.row.location || 'Main Store', expectedRevision: result.row.stockRevision || 0, quantity: preset.quantity ?? (preset.type === 'purchase_order' ? Math.max(1, result.row.reorderQuantity || 0) : preset.type === 'adjust' ? Object.values(result.row.buckets || {}).filter(bucket => bucket.location.toLowerCase() === (result.row.location || 'Main Store').toLowerCase()).reduce((total, bucket) => total + bucket.quantity, 0) : order ? order.quantity - order.received : previous.quantity), recipient: preset.recipient || order?.supplier || (preset.type === 'purchase_order' ? result.row.supplierName : '') || previous.recipient })); })
      .catch(error => { if (active) setError(storeError(error)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [itemId, retry]);
  useEffect(() => {
    let active = true; setReferences([]); setReferenceError('');
    if (linkedRequest || !form.referenceKind || form.referenceKind === 'manual' || ['purchase_order', 'purchase_cancel'].includes(form.type)) return;
    const timer = setTimeout(() => { erpApi.storeReferences(form.referenceKind!, referenceSearch).then(result => { if (active) setReferences(result.rows); }).catch(error => { if (active) setReferenceError(storeError(error)); }); }, referenceSearch ? 250 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [linkedRequest, form.referenceKind, form.type, referenceSearch]);
  const changeType = (type: string) => { setSerialText(''); setForm(previous => ({ ...previous, type: type as StockMovementType, referenceKind: ['reserve', 'release'].includes(type) ? 'order' : 'manual', referenceId: '', source: type === 'supplier_return' ? 'damaged' : 'store', purchaseOrderId: '', serialNumbers: [], batchNumber: '', expiryDate: '', expectedRevision: item?.stockRevision || 0 })); };
  const generatesChallan = form.type === 'outward' || form.type === 'issue';
  const save = async (event: React.FormEvent) => {
    event.preventDefault(); if (disabled || !item) return; setBusy(true); setError('');
    try {
      const result = await erpApi.stockMovement(itemId, { ...form, challan: generatesChallan ? form.challan || {} : undefined });
      if (!generatesChallan) {
        onSaved();
        return;
      }
      try {
        await downloadStoreChallan(result.movement);
        onSaved('Stock saved and delivery challan generated. You can download it again from History.');
      } catch {
        onSaved('Stock saved. Open History to download the delivery challan.');
      }
    } catch (error) { setError(storeError(error)); } finally { setBusy(false); }
  };
  const type = form.type, isPurchase = type === 'purchase_order' || type === 'purchase_cancel';
  const usesEngineer = ['issue', 'return', 'consume'].includes(type) || (type === 'damage' && form.source === 'engineer');
  const holders = Object.values(item?.holders || {}).filter(holder => Object.values(holder.buckets).some(bucket => bucket.quantity > 0));
  const engineerOptions = type === 'issue' ? [{ value: '', label: 'Other / enter name' }, ...lookups.employees.map(employee => ({ value: employee._id, label: employee.name + (employee.empCode ? ` · ${employee.empCode}` : '') }))] : [{ value: '', label: 'Select an engineer holding this item' }, ...holders.map(holder => ({ value: holder.engineerId || 'manual:' + holder.name, label: `${holder.name} · ${Object.values(holder.buckets).reduce((n, b) => n + b.quantity, 0)} ${item?.unit || ''}` }))];
  const pendingOrders = item?.purchaseOrders?.filter(order => ['ordered', 'part_received'].includes(order.status)) || [];
  const matchingHolder = holders.find(holder => form.engineerId ? holder.engineerId === form.engineerId : holder.name === form.recipient);
  const serialCandidates = Object.values(usesEngineer && type !== 'issue' ? matchingHolder?.buckets || {} : form.source === 'damaged' ? item?.damaged || {} : item?.buckets || {}).filter(bucket => bucket.quantity > 0 && (usesEngineer && type !== 'issue' || bucket.location.toLowerCase() === (form.location || '').toLowerCase()) && (type === 'release' ? bucket.reserved > 0 : bucket.quantity > bucket.reserved)).map(bucket => bucket.serialNumber).filter((serial): serial is string => !!serial);
  const onHand = item?.quantity || 0;
  const affectsStoreOut = ['outward', 'issue'].includes(type) || type === 'damage' && form.source !== 'engineer' || type === 'supplier_return' && form.source === 'store';
  const preview = type === 'inward' || type === 'return' ? onHand + form.quantity : affectsStoreOut ? onHand - form.quantity : onHand;
  return <ModuleDialog title={movementLabels[type] || 'Stock entry'} busy={disabled} onClose={onClose} footer={<div className="flex justify-end gap-2"><button type="button" disabled={disabled} onClick={onClose} className={storeButton}>Cancel</button><button type="submit" form={id} disabled={disabled || loading || !item} className={storePrimary}>{disabled && <Loader2 className="h-4 w-4 animate-spin" />}{isPurchase ? type === 'purchase_order' ? 'Record supplier order' : 'Cancel pending order' : type === 'adjust' ? 'Approve stock count' : 'Record entry'}</button></div>}>
    {loading ? <LoadingSkeleton layout="details" rows={3} label="Loading stock balance" /> : !item ? <p role="alert" className="text-sm text-red-800">{error}<button type="button" onClick={() => setRetry(value => value + 1)} className="ml-2 underline">Retry</button></p> : <form id={id} onSubmit={save} className="space-y-4">
      <div className="rounded-xl border border-slate-300 bg-slate-50 p-3"><StockItemName item={item} /><div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate-700"><span>Store: {item.quantity} {item.unit}</span><span>Available: {item.availableQuantity} {item.unit}</span><span>Reserved: {item.reservedQuantity || 0}</span><span>With engineers: {item.engineerQuantity || 0}</span></div></div>
      <fieldset disabled={disabled} className="space-y-4">
        <div><p className="mb-1 text-xs font-semibold text-slate-800">Entry type</p><CustomSelect ariaLabel="Stock movement type" disabled={Boolean(linkedRequest)} value={type} onChange={changeType} options={Object.entries(movementLabels).filter(([value]) => !['item_created', 'item_updated'].includes(value) && (canAdjust || value !== 'adjust') && (pendingOrders.length > 0 || value !== 'purchase_cancel')).map(([value, label]) => ({ value, label }))} /></div>
        {type === 'damage' && <div><p className="mb-1 text-xs font-semibold text-slate-800">Damaged stock is currently with</p><CustomSelect ariaLabel="Damage source" value={form.source || 'store'} onChange={value => set('source', value)} options={[{ value: 'store', label: 'Store' }, { value: 'engineer', label: 'Engineer' }]} /></div>}
        {type === 'supplier_return' && <div><p className="mb-1 text-xs font-semibold text-slate-800">Return from</p><CustomSelect ariaLabel="Supplier return source" value={form.source || 'damaged'} onChange={value => set('source', value)} options={[{ value: 'damaged', label: 'Damaged / quarantine stock' }, { value: 'store', label: 'Store stock (including expired)' }]} /></div>}
        {usesEngineer && <><div><p className="mb-1 text-xs font-semibold text-slate-800">Engineer *</p><CustomSelect ariaLabel="Stock engineer" value={form.engineerId || (type !== 'issue' && form.recipient ? 'manual:' + form.recipient : '')} onChange={value => { const employee = lookups.employees.find(employee => employee._id === value), holder = holders.find(holder => holder.engineerId === value || 'manual:' + holder.name === value); setForm(previous => ({ ...previous, engineerId: value.startsWith('manual:') ? '' : value, recipient: employee?.name || holder?.name || '', serialNumbers: [] })); }} options={engineerOptions} /></div>{type === 'issue' && !form.engineerId && <label className="block text-xs font-semibold text-slate-800">Engineer / recipient name *<input required maxLength={250} value={form.recipient} onChange={event => set('recipient', event.target.value)} className={moduleField} /></label>}</>}
        {(type === 'inward' && pendingOrders.length > 0 || type === 'purchase_cancel') && <div><p className="mb-1 text-xs font-semibold text-slate-800">{type === 'purchase_cancel' ? 'Pending supplier order *' : 'Receive against supplier order (optional)'}</p><CustomSelect ariaLabel="Pending supplier order" value={form.purchaseOrderId || ''} onChange={value => { const order = pendingOrders.find(order => order.id === value); setForm(previous => ({ ...previous, purchaseOrderId: value, ...(order ? { quantity: order.quantity - order.received, recipient: order.supplier } : {}) })); }} options={[{ value: '', label: 'Select an order / independent receipt' }, ...pendingOrders.map(order => ({ value: order.id, label: `${order.reference} · ${order.supplier} · Pending ${order.quantity - order.received}` }))]} /></div>}
        {type !== 'purchase_cancel' && <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-800">{type === 'adjust' ? 'Actual counted quantity *' : 'Quantity *'}<input required type="number" min={type === 'adjust' ? 0 : 1} max={1e9} step={1} value={form.quantity} onChange={event => set('quantity', Number(event.target.value))} className={moduleField} /></label>{!isPurchase && <label className="min-w-0 text-xs font-semibold text-slate-800">{type === 'return' ? 'Return to store / rack *' : 'Store / rack *'}<input required maxLength={250} list={id + '-locations'} value={form.location} onChange={event => set('location', event.target.value)} className={moduleField} /></label>}</div>}
        <datalist id={id + '-locations'}>{Array.from(new Set([...lookups.locations, ...Object.values(item.buckets || {}).map(bucket => bucket.location)])).map(location => <option key={location} value={location} />)}</datalist>
        {type === 'transfer' && <label className="block text-xs font-semibold text-slate-800">Destination store / rack *<input required maxLength={250} list={id + '-locations'} value={form.toLocation} onChange={event => set('toLocation', event.target.value)} className={moduleField} /></label>}
        {item.tracking === 'serial' && !isPurchase && <label className="block text-xs font-semibold text-slate-800">{type === 'adjust' ? 'All serial numbers physically present at this location *' : 'Serial numbers · one per unit *'}<textarea required={form.quantity > 0} rows={3} maxLength={160000} value={serialText} onChange={event => { setSerialText(event.target.value); set('serialNumbers', event.target.value.split(/[\n,]+/).map(value => value.trim()).filter(Boolean)); }} className={moduleField} placeholder="One serial number per line" /><span className="mt-1 block text-[11px] text-slate-600">{form.serialNumbers?.length || 0} serials selected for {form.quantity} units.</span>{type !== 'inward' && type !== 'adjust' && serialCandidates.length > 0 && <button type="button" className={storeButton + ' mt-2'} onClick={() => { const values = serialCandidates.slice(0, form.quantity); set('serialNumbers', values); setSerialText(values.join('\n')); }}>Fill from available serials</button>}</label>}
        {item.tracking === 'batch' && !isPurchase && (type === 'inward' || type === 'adjust' ? <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-800">Batch number *<input required maxLength={250} value={form.batchNumber} onChange={event => set('batchNumber', event.target.value)} className={moduleField} /></label><label className="text-xs font-semibold text-slate-800">Expiry date *<input required type="date" min={type === 'inward' ? storeToday() : undefined} max="9998-12-31" value={form.expiryDate} onChange={event => set('expiryDate', event.target.value)} className={moduleField} /></label></div> : <div><p className="mb-1 text-xs font-semibold text-slate-800">Batch selection</p><CustomSelect ariaLabel="Batch selection" value={form.batchNumber ? JSON.stringify([form.batchNumber, form.expiryDate]) : ''} onChange={value => { const [batchNumber, expiryDate] = value ? JSON.parse(value) : ['', '']; setForm(previous => ({ ...previous, batchNumber, expiryDate })); }} options={[{ value: '', label: 'Automatic · earliest valid expiry first' }, ...Array.from(new Map(Object.values(usesEngineer && type !== 'issue' ? matchingHolder?.buckets || {} : form.source === 'damaged' ? item.damaged || {} : item.buckets || {}).filter(bucket => bucket.quantity > 0).map(bucket => [JSON.stringify([bucket.batchNumber, bucket.expiryDate]), { value: JSON.stringify([bucket.batchNumber, bucket.expiryDate]), label: `${bucket.batchNumber} · Exp ${storeDate(bucket.expiryDate)}` }])).values())]} /></div>)}
        {!usesEngineer && type !== 'purchase_cancel' && <label className="block text-xs font-semibold text-slate-800">{type === 'purchase_order' ? 'Supplier name *' : type === 'inward' ? 'Received from / supplier' : type === 'outward' ? 'Dispatch recipient *' : 'Customer / supplier / recipient'}<input required={type === 'purchase_order' || type === 'outward'} maxLength={250} value={form.recipient} onChange={event => set('recipient', event.target.value)} className={moduleField} /></label>}
        {type === 'purchase_order' && <label className="block text-xs font-semibold text-slate-800">Expected receipt date<input type="date" min={storeToday()} max="9998-12-31" value={form.expectedDate} onChange={event => set('expectedDate', event.target.value)} className={moduleField} /><span className="mt-1 block text-[11px] text-slate-600">Record an order placed with the supplier. Incoming stock is added only after a receipt entry.</span></label>}
        {generatesChallan && <fieldset className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-2">
          <legend className="px-1 text-xs font-bold text-slate-800">Delivery challan details</legend>
          {([
            ['customerName', 'Customer name', 250], ['customerPhone', 'Customer phone', 40],
            ['receiverName', 'Receiver name', 250], ['receiverPhone', 'Receiver phone', 40],
          ] as const).map(([key, label, maxLength]) => (
            <label key={key} className="text-xs font-semibold text-slate-800">{label}
              <input maxLength={maxLength} value={form.challan?.[key] || ''} onChange={event => set('challan', { ...form.challan, [key]: event.target.value })} className={moduleField} />
            </label>
          ))}
          <label className="text-xs font-semibold text-slate-800 sm:col-span-2">Delivery address
            <textarea rows={2} maxLength={1000} value={form.challan?.address || ''} onChange={event => set('challan', { ...form.challan, address: event.target.value })} className={moduleField} />
          </label>
          <label className="text-xs font-semibold text-slate-800">Unit price (optional)
            <input type="number" inputMode="decimal" min={0} max={1e9} step={0.01} value={form.challan?.unitPrice ?? ''} onChange={event => set('challan', { ...form.challan, unitPrice: event.target.value === '' ? undefined : Number(event.target.value) })} className={moduleField} />
          </label>
        </fieldset>}
        {linkedRequest && <p className="rounded-lg bg-slate-100 p-3 text-xs font-semibold text-slate-800">Linked to {indent ? "workshop indent" : "service material request"} for {linkedRequest.customerName}</p>}
        {!linkedRequest && !isPurchase && <><div><p className="mb-1 text-xs font-semibold text-slate-800">Link to</p><CustomSelect ariaLabel="Stock reference type" disabled={['reserve', 'release'].includes(type)} value={form.referenceKind || 'manual'} onChange={value => { setForm(previous => ({ ...previous, referenceKind: value, referenceId: '' })); setReferenceSearch(''); }} options={[{ value: 'manual', label: 'Manual reference' }, { value: 'order', label: 'Sales Order' }, { value: 'service', label: 'Service Call' }, { value: 'workshop', label: 'Workshop Call' }]} /></div>{form.referenceKind !== 'manual' && <div className="space-y-2"><input aria-label="Search stock reference" value={referenceSearch} onChange={event => setReferenceSearch(event.target.value)} placeholder="Search order number or customer..." maxLength={200} className={moduleField + ' !mt-0'} /><CustomSelect ariaLabel="Linked stock reference" value={form.referenceId || ''} onChange={value => set('referenceId', value)} options={[{ value: '', label: 'Select linked order / call' }, ...references.map(reference => ({ value: reference._id, label: `${reference.label} · ${reference.status.replace(/_/g, ' ')}` }))]} />{referenceError && <p role="alert" className="text-xs text-red-800">{referenceError}</p>}</div>}</>}
        <label className="block text-xs font-semibold text-slate-800">{type === 'purchase_order' ? 'Purchase order / order reference *' : type === 'inward' ? 'Invoice / receipt / reason *' : 'Reference / reason *'}<input required maxLength={250} value={form.reference} onChange={event => set('reference', event.target.value)} className={moduleField} /></label>
        <label className="block text-xs font-semibold text-slate-800">{type === 'adjust' ? 'Adjustment reason *' : 'Notes'}<textarea required={type === 'adjust'} maxLength={2000} rows={3} value={form.notes} onChange={event => set('notes', event.target.value)} className={moduleField} /></label>
      </fieldset>
      <StoreAttachment value={form.attachmentUrl || ''} onChange={url => set('attachmentUrl', url)} onBusy={setUploading} />
      <p className={`rounded-xl border p-3 text-sm font-semibold ${preview < 0 ? 'border-red-200 bg-red-50 text-red-800' : 'border-emerald-200 bg-emerald-50 text-emerald-950'}`}>{type === 'adjust' ? 'Physical count applies to the selected location / batch; reserved stock is protected.' : isPurchase ? 'This entry does not change on-hand stock.' : `Store on-hand after entry: ${preview} ${item.unit}`}</p>
      {error && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}<button type="button" onClick={() => setRetry(value => value + 1)} className="mt-2 block font-bold underline">Reload current balance</button></div>}
    </form>}
  </ModuleDialog>;
}

export function StoreHistoryDialog({ item, onClose }: { item: StoreItem; onClose: () => void }) {
  const [rows, setRows] = useState<StockMovement[]>([]), [total, setTotal] = useState(0), [page, setPage] = useState(1), [loading, setLoading] = useState(true), [error, setError] = useState(''), [revision, setRevision] = useState(0);
  useEffect(() => { let active = true; setLoading(true); setError(''); erpApi.stockHistory(item._id!, page).then(result => { if (active) { setRows(result.rows); setTotal(result.total); } }).catch(error => { if (active) setError(storeError(error)); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [item._id, page, revision]);
  return <ModuleDialog title="Complete stock history" onClose={onClose}><div className="space-y-4"><StockItemName item={item} />{error ? <p role="alert" className="text-sm text-red-800">{error}<button type="button" onClick={() => setRevision(value => value + 1)} className="ml-2 underline">Retry</button></p> : loading ? <LoadingSkeleton layout="list" rows={3} label="Loading stock history" /> : !rows.length ? <p className="py-8 text-center text-sm text-slate-700">No entries yet.</p> : rows.map(movement => <StockLedgerEntry key={movement.requestId} movement={{ ...movement, unit: item.unit }} />)}{total > 25 && <div className="flex items-center justify-between gap-2 text-xs font-semibold"><button type="button" disabled={loading || page === 1} onClick={() => setPage(value => value - 1)} className={storeButton}>Previous</button><span>{page} / {Math.ceil(total / 25)}</span><button type="button" disabled={loading || page * 25 >= total} onClick={() => setPage(value => value + 1)} className={storeButton}>Next</button></div>}</div></ModuleDialog>;
}

export function StoreDetailsDialog({ itemId, onClose, onMove, onHistory }: { itemId: string; onClose: () => void; onMove: (preset: StoreMovePreset) => void; onHistory: (item: StoreItem) => void }) {
  const [item, setItem] = useState<StoreItem | null>(null), [error, setError] = useState(''), [retry, setRetry] = useState(0);
  useEffect(() => { let active = true; setItem(null); setError(''); erpApi.storeItem(itemId).then(result => { if (active) setItem(result.row); }).catch(error => { if (active) setError(storeError(error)); }); return () => { active = false; }; }, [itemId, retry]);
  const quantity = (value?: number) => (value ?? 0).toLocaleString('en-IN');
  const available = item?.availableQuantity ?? item?.quantity ?? 0;
  const target = item?.targetStock || Math.max((item?.minStock || 0) * 2, (item?.minStock || 0) + 1);
  const low = available <= (item?.minStock || 0);
  const buckets = Object.values(item?.buckets || {}).filter(bucket => bucket.quantity > 0);
  return <ModuleDialog title="Stock item details" onClose={onClose} footer={item && !error ? <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end"><button type="button" className={storeButton + ' !min-h-11'} onClick={() => onHistory(item)}><History className="h-4 w-4 shrink-0" />Complete history</button><button type="button" className={storePrimary + ' !text-xs sm:!text-sm'} onClick={() => onMove({ type: 'inward' })}><Plus className="h-4 w-4 shrink-0" />Stock entry</button></div> : undefined}>
    {error ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-900">{error}<button type="button" className="ml-3 font-bold underline" onClick={() => setRetry(value => value + 1)}>Retry</button></div> : !item ? <LoadingSkeleton layout="details" rows={3} label="Loading stock details" /> : <div className="min-w-0 space-y-4">
    <section className="overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-sm">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3 bg-gradient-to-br from-slate-50 via-white to-amber-50/60 p-4"><div className="flex min-w-0 flex-1 basis-full items-start gap-3 sm:basis-0"><span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">{item.imageUrl ? <img src={item.imageUrl} alt="" className="h-full w-full object-contain" /> : <Package className="h-7 w-7 text-slate-700" />}</span><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-600">Inventory item</p><h3 className="mt-1 break-words text-xl font-bold leading-tight text-slate-950">{item.name}</h3><p className="mt-2 break-all font-mono text-xs font-semibold text-slate-700">SKU · {item.sku}</p></div></div><StockBadge level={item.stockStatus} /></div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-200 px-4 py-3 text-xs font-semibold text-slate-700"><span className="inline-flex min-w-0 items-center gap-1.5 break-words"><MapPin className="h-3.5 w-3.5 shrink-0" />{item.location || 'Main Store'}</span>{item.brand && <span className="break-words">{item.brand}</span>}<span className="capitalize">{item.tracking || 'quantity'} tracking</span></div>
    </section>
    {item.importWarning && <div role="status" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold leading-5 text-red-900"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><p>{item.importWarning}</p></div>}
    <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3">
      <div className={'col-span-2 min-w-0 rounded-2xl border p-4 sm:col-span-1 ' + (low ? 'border-rose-200 bg-rose-50' : 'border-emerald-200 bg-emerald-50')}><p className={'text-xs font-bold ' + (low ? 'text-rose-900' : 'text-emerald-900')}>Available stock</p><p className={'mt-2 break-words text-3xl font-bold tabular-nums ' + (low ? 'text-rose-950' : 'text-emerald-950')}>{quantity(available)} <span className="text-xs font-semibold">{item.unit}</span></p><div aria-hidden="true" className="mt-3 h-1.5 overflow-hidden rounded-full bg-white"><div className={'h-full rounded-full ' + (low ? 'bg-rose-600' : 'bg-emerald-600')} style={{ width: `${Math.min(100, Math.max(0, available / target * 100))}%` }} /></div></div>
      <div className="min-w-0 rounded-2xl border border-slate-300 bg-white p-4"><p className="text-xs font-bold text-slate-700">Store on hand</p><p className="mt-2 break-words text-2xl font-bold tabular-nums text-slate-950">{quantity(item.quantity)}</p><p className="mt-1 text-xs font-semibold text-slate-600">{item.unit}</p></div>
      <div className="min-w-0 rounded-2xl border border-amber-200 bg-amber-50/60 p-4"><p className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800"><Wallet className="h-3.5 w-3.5" />Stock value</p><p className="mt-2 break-words text-xl font-bold tabular-nums tracking-tight text-slate-950">{fmtMoney(item.stockValue)}</p><p className="mt-1 text-xs font-semibold text-slate-600">Cost {fmtMoney(item.purchasePrice)} / {item.unit}</p></div>
    </div>
    <section className="overflow-hidden rounded-2xl border border-slate-300 bg-white"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-bold text-slate-950">Stock breakdown</h3><p className="text-[11px] font-semibold text-slate-600">Minimum {quantity(item.minStock)} · Target {quantity(target)}</p></div><dl className="grid grid-cols-2 gap-px bg-slate-200 sm:grid-cols-3">{[
      { label: 'Reserved', value: item.reservedQuantity, warning: false }, { label: 'With engineers', value: item.engineerQuantity, warning: false }, { label: 'Pending purchase', value: item.pendingQuantity, warning: false },
      { label: 'Damaged / quarantine', value: item.damagedQuantity, warning: (item.damagedQuantity || 0) > 0 }, { label: 'Expired in store', value: item.expiredQuantity, warning: (item.expiredQuantity || 0) > 0 }, { label: 'To reorder', value: item.reorderQuantity, warning: (item.reorderQuantity || 0) > 0 },
    ].map(({ label, value, warning }) => <div key={label} className={'min-w-0 px-4 py-3 ' + (warning ? 'bg-rose-50' : 'bg-white')}><dt className={'text-[11px] font-semibold leading-4 ' + (warning ? 'text-rose-800' : 'text-slate-600')}>{label}</dt><dd className={'mt-1 text-xl font-bold tabular-nums ' + (warning ? 'text-rose-900' : 'text-slate-950')}>{quantity(value)}</dd></div>)}</dl></section>
    <div className="grid min-w-0 gap-3 sm:grid-cols-2"><section className="min-w-0 rounded-2xl border border-slate-300 bg-white p-4"><h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">Item information</h3><dl className="mt-3 space-y-2.5 text-xs">{[['Category', item.category || 'Not recorded'], ['Make / brand', item.brand || 'Not recorded'], ['Unit', item.unit]].map(([label, value]) => <div key={label} className="flex min-w-0 justify-between gap-4"><dt className="shrink-0 font-medium text-slate-600">{label}</dt><dd className="min-w-0 break-words text-right font-semibold text-slate-900">{value}</dd></div>)}</dl></section><section className="min-w-0 rounded-2xl border border-slate-300 bg-white p-4"><h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600"><Building2 className="h-3.5 w-3.5" />Supplier</h3><p className="mt-3 break-words text-sm font-bold text-slate-950">{item.supplierName || 'No preferred supplier'}</p>{item.supplierPhone && <a href={'tel:' + item.supplierPhone.replace(/[^\d+]/g, '')} className="mt-2 inline-flex min-h-9 items-center gap-2 break-all text-xs font-semibold text-blue-800 underline"><Phone className="h-3.5 w-3.5 shrink-0" />{item.supplierPhone}</a>}</section></div>
    <section className="rounded-2xl border border-slate-300 bg-white p-4"><div className="mb-3 flex items-center justify-between gap-2"><h3 className="inline-flex items-center gap-2 text-sm font-bold text-slate-950"><MapPin className="h-4 w-4 text-slate-600" />Locations, serials & batches</h3>{buckets.length > 0 && <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700">{buckets.length}</span>}</div><div className="space-y-2">{buckets.map((bucket, i) => <div key={i} className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"><div className="flex min-w-0 justify-between gap-2"><p className="min-w-0 break-words font-bold text-slate-900">{bucket.location}</p><p className="shrink-0 font-bold text-slate-900">{quantity(bucket.quantity)} {item.unit}</p></div>{bucket.serialNumber && <p className="mt-1 break-all text-slate-700">S/N: {bucket.serialNumber}</p>}{bucket.batchNumber && <p className="mt-1 break-all text-slate-700">Batch: {bucket.batchNumber}</p>}{bucket.expiryDate && <p className={`mt-1 font-semibold ${bucket.expiryDate < storeToday() ? 'text-red-800' : 'text-slate-700'}`}>Expiry: {storeDate(bucket.expiryDate)}</p>}{bucket.reserved > 0 && <p className="mt-1 font-semibold text-blue-800">Reserved: {bucket.reserved}</p>}</div>)}{!buckets.length && <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-4"><Package className="h-7 w-7 shrink-0 text-slate-400" /><p className="text-xs font-semibold text-slate-700">No store stock at present.</p></div>}</div></section>
    {Object.values(item.holders || {}).some(holder => Object.values(holder.buckets).some(b => b.quantity > 0)) && <div><h3 className="mb-2 text-sm font-bold text-slate-950">Engineer stock</h3>{Object.values(item.holders || {}).filter(holder => Object.values(holder.buckets).some(b => b.quantity > 0)).map((holder, i) => <div key={i} className="mb-2 rounded-xl border border-slate-200 bg-slate-50 p-3"><p className="text-sm font-bold">{holder.name} · {Object.values(holder.buckets).reduce((n, b) => n + b.quantity, 0)} {item.unit}</p><div className="mt-2 flex flex-wrap gap-2"><button className={storeButton} onClick={() => onMove({ type: 'return', engineerId: holder.engineerId, recipient: holder.name })}>Unused return</button><button className={storeButton} onClick={() => onMove({ type: 'consume', engineerId: holder.engineerId, recipient: holder.name })}>Record used</button></div></div>)}</div>}
    {Object.values(item.damaged || {}).some(bucket => bucket.quantity > 0) && <div className="rounded-xl border border-red-200 bg-red-50 p-3"><p className="text-sm font-bold text-red-900">Damaged / quarantine</p>{Object.values(item.damaged || {}).filter(bucket => bucket.quantity > 0).map((bucket, i) => <p key={i} className="mt-1 break-words text-xs text-red-900">{bucket.location} · {bucket.serialNumber || bucket.batchNumber || item.name} · Qty {bucket.quantity}</p>)}<button className={storeButton + ' mt-3'} onClick={() => onMove({ type: 'supplier_return' })}>Return to supplier</button></div>}
    {!!item.purchaseOrders?.length && <div><h3 className="mb-2 text-sm font-bold text-slate-950">Supplier purchase orders</h3>{item.purchaseOrders.map(order => <div key={order.id} className="mb-2 rounded-xl border border-slate-200 p-3 text-xs"><p className="font-bold">{order.reference} · {order.supplier}</p><p className="mt-1">Ordered {order.quantity} · Received {order.received} · {order.status.replace(/_/g, ' ')}</p>{['ordered', 'part_received'].includes(order.status) && <div className="mt-2 flex gap-2"><button className={storeButton} onClick={() => onMove({ type: 'inward', purchaseOrderId: order.id, quantity: order.quantity - order.received, recipient: order.supplier })}>Receive stock</button><button className={storeButton + ' !text-red-800'} onClick={() => onMove({ type: 'purchase_cancel', purchaseOrderId: order.id, quantity: 0 })}>Cancel balance</button></div>}</div>)}</div>}
  </div>}</ModuleDialog>;
}
