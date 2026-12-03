import { useEffect, useState } from 'react';
import { ArrowUpRight, Package } from 'lucide-react';
import { erpApi, type CallRecord } from './erpApi';
import { CallLookup } from './CallLookup';
import { ModuleDialog } from './ModuleDialog';
import { StoreMovementDialog, type StoreMovePreset } from './StoreForms';
import type { StockMovement, StoreItem, StoreLookups } from './storeTypes';
import { StockLedgerEntry, storeButton, storeError, storePrimary, storeTime } from './storeUi';

const searchStock = async (q: string) => {
  const { rows } = await erpApi.storeItems({ q, page: '1' });
  return { rows: rows.filter((item): item is StoreItem & { _id: string } => Boolean(item._id)) };
};

export function WorkshopStoreIndents({ lookups, onStockSaved }: { lookups: StoreLookups; onStockSaved: (message?: string) => void }) {
  const [rows, setRows] = useState<CallRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<CallRecord | null>(null);

  useEffect(() => {
    let active = true;
    let latest = 0;
    const load = () => {
      const request = ++latest;
      erpApi.calls('workshop', { view: 'spares', page: String(page) }).then(result => {
        if (!active || request !== latest) return;
        const lastPage = Math.max(1, Math.ceil(result.total / 25));
        if (page > lastPage) { setPage(lastPage); return; }
        setRows(result.rows);
        setTotal(result.total);
        setError('');
      }).catch(error => { if (active && request === latest) setError(storeError(error)); })
        .finally(() => { if (active && request === latest) setLoading(false); });
    };
    load();
    const poll = window.setInterval(() => { if (!document.hidden) load(); }, 15000);
    return () => { active = false; window.clearInterval(poll); };
  }, [page, revision]);

  return <section className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50/70 p-4 shadow-sm">
    <div className="flex items-center gap-2">
      <Package aria-hidden="true" className="h-5 w-5 text-amber-900" />
      <h3 className="text-sm font-bold text-amber-950">Workshop Material / Spare-Parts Requests</h3>
      {!loading && !error && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">{total} pending</span>}
    </div>
    {error ? <p role="alert" className="text-xs text-red-800">{error} <button type="button" className="font-bold underline" onClick={() => setRevision(value => value + 1)}>Retry</button></p>
      : loading ? <p role="status" className="text-xs text-slate-600">Loading workshop indents…</p>
      : !rows.length ? <p className="text-xs text-slate-600">No pending workshop indents.</p>
      : <div className="grid gap-2.5 md:grid-cols-2">{rows.map(call => (
        <div key={call._id} className="flex flex-col justify-between gap-2 rounded-xl border border-amber-200 bg-white p-3">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-950">{call.customerName}</p>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">Requested</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-600">Engineer: <strong className="text-slate-800">{call.assignedTo || '—'}</strong>{call.equipmentName ? ` · ${call.equipmentName}` : ''}</p>
            <p className="mt-2 whitespace-pre-wrap break-words rounded bg-slate-50 px-2 py-1.5 text-xs font-medium text-slate-800">{call.workshop?.partsIndent?.items}</p>
          </div>
          <div className="flex justify-end pt-1">
            <button type="button" onClick={() => setSelected(call)} className={storePrimary + ' !min-h-9 !px-3 !text-xs'}>
              <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
              Record Stock OUT
            </button>
          </div>
        </div>
      ))}</div>}
    {total > 25 && <div className="flex items-center justify-between gap-2 text-xs">
      <button type="button" disabled={page === 1} onClick={() => setPage(value => value - 1)} className={storeButton}>Previous</button>
      <span>Page {page} of {Math.ceil(total / 25)}</span>
      <button type="button" disabled={page * 25 >= total} onClick={() => setPage(value => value + 1)} className={storeButton}>Next</button>
    </div>}
    {selected?._id && selected.workshop?.partsIndent?.requestedAt && <StoreRequestDispatchDialog
      customerName={selected.customerName} equipmentName={selected.equipmentName}
      recipient={selected.assignedTo || selected.contactPerson || selected.customerName}
      items={selected.workshop.partsIndent.items} requestedAt={selected.workshop.partsIndent.requestedAt}
      link={{ workshopIndent: { callId: selected._id, requestedAt: selected.workshop.partsIndent.requestedAt, customerName: selected.customerName, address: selected.customerAddress, phone: selected.phone } }}
      lookups={lookups} onClose={() => setSelected(null)} onStockSaved={onStockSaved}
      onRelease={() => { setSelected(null); setRevision(value => value + 1); onStockSaved('Workshop indent released.'); }}
    />}
  </section>;
}

export function StoreRequestDispatchDialog({ customerName, equipmentName, recipient, items, requestedAt, link, requestId, lookups, onClose, onStockSaved, onRelease }: {
  customerName: string; equipmentName?: string; recipient: string; items: string; requestedAt?: string;
  link: Pick<StoreMovePreset, 'workshopIndent' | 'serviceRequest'>;
  requestId?: string; lookups: StoreLookups; onClose: () => void;
  onStockSaved: (message?: string) => void; onRelease: () => void;
}) {
  const [query, setQuery] = useState('');
  const [item, setItem] = useState<(StoreItem & { _id: string }) | null>(null);
  const [stockOut, setStockOut] = useState<{ itemId: string; preset: StoreMovePreset } | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [revision, setRevision] = useState(0);
  const [releasing, setReleasing] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const serviceKey = link.serviceRequest?.key;
  const callId = link.workshopIndent?.callId || link.serviceRequest?.callId || '';
  const indentAt = link.workshopIndent?.requestedAt;
  const reference = `${serviceKey ? 'Service' : 'Workshop'} #${callId.slice(-8).toUpperCase()}`;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setHistoryError('');
    erpApi.storeMovements({ referenceId: callId, ...(serviceKey ? { serviceRequestKey: serviceKey } : { workshopIndentAt: indentAt || '' }), page: String(page) }).then(result => {
      if (!active) return;
      setMovements(result.rows);
      setTotal(result.total);
    }).catch(error => { if (active) setHistoryError(storeError(error)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [callId, indentAt, serviceKey, page, revision]);

  const openStockOut = () => {
    if (!item) return;
    setStockOut({ itemId: item._id, preset: {
      type: 'outward', recipient, reference, ...link,
    } });
  };
  const release = async () => {
    if (releasing || !total || loading || historyError || !window.confirm('Finish issuing this request? Record Stock OUT for all items before continuing.')) return;
    setReleasing(true);
    setError('');
    try {
      if (serviceKey && requestId) await erpApi.issueServiceMaterialRequest(requestId, serviceKey);
      else await erpApi.workshopAction(callId, { action: 'receive_parts', workshopIndentAt: indentAt || '', notes: `Stock OUT recorded for ${reference}` });
      onRelease();
    } catch (error) { setError(storeError(error)); }
    finally { setReleasing(false); }
  };

  return <>
    <ModuleDialog title={serviceKey ? 'Service call material request' : 'Workshop spare-parts indent'} busy={releasing} onClose={onClose} footer={
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} disabled={releasing} className={storeButton}>Close</button>
        <button type="button" disabled={releasing || loading || !!historyError || !total} onClick={() => void release()} className={storePrimary}>{serviceKey ? 'Finish issue' : 'Finish release'}</button>
      </div>
    }>
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <h3 className="text-sm font-bold text-slate-900">{customerName}</h3>
          <p className="text-xs text-slate-700">{[equipmentName, recipient, requestedAt && storeTime(requestedAt)].filter(Boolean).join(' · ')}</p>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-900">{items}</p>
        </div>
        <div className="grid items-end gap-2 sm:grid-cols-[1fr_auto]">
          <CallLookup label="Store item" value={query} load={searchStock} disabled={releasing}
            onChange={value => { setQuery(value); setItem(null); }} onSelect={value => { setItem(value); setQuery(value.name); }}
            placeholder="Search item name or SKU" emptyText="No matching stock items."
            optionLabel={value => `${value.name}, ${value.sku}`}
            renderOption={value => <><span className="block text-sm font-semibold">{value.name}</span><span className="block text-xs text-slate-600">{value.sku} · {value.availableQuantity ?? 0} {value.unit} available</span></>} />
          <button type="button" disabled={!item || releasing} onClick={openStockOut} className={storePrimary}><ArrowUpRight className="h-4 w-4" aria-hidden="true" /> Stock OUT</button>
        </div>
        {message && <p role="status" className="text-xs font-medium text-emerald-800">{message}</p>}
        {error && <p role="alert" className="text-xs text-red-800">{error}</p>}
        <div className="space-y-2">
          <h4 className="text-sm font-bold text-slate-900">Stock OUT entries</h4>
          {historyError ? <p role="alert" className="text-xs text-red-800">{historyError} <button type="button" onClick={() => setRevision(value => value + 1)} className="font-bold underline">Retry</button></p>
            : loading ? <p role="status" className="text-xs text-slate-600">Loading entries…</p>
            : !movements.length ? <p className="text-xs text-slate-600">Record Stock OUT for each item before finishing the release.</p>
            : movements.map(movement => <StockLedgerEntry key={movement.itemId + movement.requestId} movement={movement} showItem />)}
          {total > 25 && <div className="flex items-center justify-between gap-2 text-xs">
            <button type="button" disabled={page === 1} onClick={() => setPage(value => value - 1)} className={storeButton}>Previous</button>
            <span>Page {page} of {Math.ceil(total / 25)}</span>
            <button type="button" disabled={page * 25 >= total} onClick={() => setPage(value => value + 1)} className={storeButton}>Next</button>
          </div>}
        </div>
      </div>
    </ModuleDialog>
    {stockOut && <StoreMovementDialog itemId={stockOut.itemId} preset={stockOut.preset} lookups={lookups} canAdjust={false}
      onClose={() => setStockOut(null)} onSaved={message => {
        setStockOut(null);
        setItem(null);
        setQuery('');
        setLoading(true);
        setPage(1);
        setRevision(value => value + 1);
        setMessage(message || 'Stock OUT recorded.');
        onStockSaved(message);
      }} />}
  </>;
}
