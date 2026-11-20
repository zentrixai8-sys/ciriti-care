import React from 'react';
import { ClipboardCheck, Eye, FileText, MapPin, Package, ShieldCheck, Truck, User, Wrench } from 'lucide-react';
import { fmtDate, fmtMoney } from './erpApi';
import { STAGE_META, formatShortDate, getOrderCounts, getWorkflowStage, type SalesOrderRow } from './orderWorkflowUtils';

export function SalesOrderCard({ row, salesperson, canApprove, needsDelivery, needsInstallation, onDetails, onApprove, onDelivery, onInstallation }: {
  row: SalesOrderRow; salesperson?: React.ReactNode; canApprove: boolean; needsDelivery: boolean; needsInstallation: boolean;
  onDetails: () => void; onApprove: () => void; onDelivery: () => void; onInstallation: () => void;
}) {
  const stage = getWorkflowStage(row), meta = STAGE_META[stage], counts = getOrderCounts(row);
  const items = Array.isArray(row.orderItems) ? row.orderItems : [];
  const number = row.orderNumber || String(row._id);
  const primary = (stage === 'pending_approval' && canApprove) || needsDelivery || needsInstallation;
  const action = 'inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-center text-xs font-bold leading-4 transition-colors sm:min-h-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500';
  return <article aria-label={`Order ${number}`} className="relative flex min-w-0 flex-col rounded-2xl border border-slate-300 bg-white shadow-sm transition-shadow hover:shadow-md focus-within:z-10">
    <header className="min-w-0 space-y-2 px-3 py-2.5">
      <div className="flex min-w-0 items-center justify-between gap-2"><button type="button" onClick={onDetails} title={number} className="min-w-0 truncate font-mono text-[10px] font-bold text-slate-600 underline-offset-2 hover:text-slate-950 hover:underline focus-visible:outline-2 focus-visible:outline-amber-500">{number}</button><span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}><span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />{meta.label}</span></div>
      <div className="flex min-w-0 items-start justify-between gap-3"><button type="button" onClick={onDetails} title={row.shippingAddress?.name || 'Customer'} className="min-w-0 text-left text-sm font-bold leading-5 text-slate-950 underline-offset-2 hover:underline"><span className="line-clamp-2 break-words">{row.shippingAddress?.name || 'Customer'}</span></button><p aria-label="Order value" className="shrink-0 text-base font-extrabold leading-5 tracking-tight text-slate-950 tabular-nums">{fmtMoney(row.totalPrice)}</p></div>
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-600">{row.shippingAddress?.city && <span title={row.shippingAddress.city} className="inline-flex min-w-0 max-w-full items-center gap-1"><MapPin className="h-3 w-3 shrink-0" /><span className="truncate">{row.shippingAddress.city}</span></span>}<span>{fmtDate(row.orderDate || row.createdAt)}</span>{row.paymentMethod && <span className="rounded-md bg-slate-100 px-1.5 py-0.5 capitalize text-slate-700">{row.paymentMethod}</span>}</div>
    </header>

    <div className="min-w-0 flex-1 border-y border-slate-200 bg-slate-50/70 px-3 py-2.5">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] font-semibold text-slate-600"><span className="inline-flex items-center gap-1.5"><Package className="h-3 w-3" />{items.length > 1 ? <button type="button" onClick={onDetails} className="min-h-6 font-bold text-slate-800 underline underline-offset-2 hover:text-amber-800">View all {items.length} products</button> : `${items.length} product`}</span>{items.length > 0 && <span>{counts.deliveredCount}/{items.length} delivered</span>}</div>
      <div className="space-y-2">{items.slice(0, 1).map((item, index) => <div key={item.itemId || index} className="min-w-0">
        <div className="flex min-w-0 items-start justify-between gap-2"><p title={item.productName} className="line-clamp-2 min-w-0 break-words text-xs font-semibold leading-4 text-slate-900">{item.productName}</p><span className="shrink-0 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-700">×{item.quantity}</span></div>
        <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-1.5 text-[10px] font-semibold leading-4">
          <span className={item.delivered ? 'text-sky-800' : 'text-slate-600'}>{item.delivered ? 'Delivered' : 'Not Delivered'}</span>
          {item.delivered && item.installationRequired && <span className={'rounded-full px-1.5 ' + (item.installationStatus === 'completed' ? 'bg-emerald-100 text-emerald-800' : item.installationStatus === 'report_generated' ? 'bg-amber-100 text-amber-800' : 'bg-violet-100 text-violet-800')}>{item.installationStatus === 'completed' ? 'Installed & Signed' : item.installationStatus === 'report_generated' ? 'Report Ready' : 'Install Pending'}</span>}
          {item.serialNumber && <span title={`S/N: ${item.serialNumber}`} className="min-w-0 max-w-full truncate rounded border border-slate-200 bg-white px-1.5 font-mono text-slate-700">S/N: {item.serialNumber}</span>}
          {item.amcEnabled && item.amcYears && <span title={`AMC valid until ${formatShortDate(item.amcEndDate)}`} className="inline-flex items-center gap-1 text-emerald-800"><ShieldCheck className="h-3 w-3" />AMC {item.amcYears}Y</span>}
        </div>
      </div>)}</div>
      {!items.length && <p className="py-2 text-xs text-slate-600">Open details to review this order.</p>}
    </div>

    <footer className="space-y-2 p-2.5">
      <div className="flex min-w-0 items-center justify-between gap-3 text-[11px]"><span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-slate-600"><User className="h-3.5 w-3.5" />Salesperson</span>{salesperson ? <div className="min-w-0 w-40 max-w-[65%]">{salesperson}</div> : <span title={row.salesPersonName || row.createdByName || 'Admin'} className="truncate font-semibold text-slate-800">{row.salesPersonName || row.createdByName || 'Admin'}</span>}</div>
      <div className={primary ? 'grid grid-cols-2 gap-2' : 'grid gap-2'}>
        <button type="button" onClick={onDetails} className={action + ' border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'}><Eye className="h-3.5 w-3.5 shrink-0" />Details &amp; Docs</button>
        {stage === 'pending_approval' && canApprove && <button type="button" onClick={onApprove} className={action + ' bg-amber-500 text-slate-950 hover:bg-amber-400'}><ClipboardCheck className="h-3.5 w-3.5 shrink-0" />Review &amp; Approve</button>}
        {needsDelivery && <button type="button" onClick={onDelivery} className={action + ' bg-sky-700 text-white hover:bg-sky-800'}><Truck className="h-3.5 w-3.5 shrink-0" />Deliver &amp; Attach POD</button>}
        {needsInstallation && <button type="button" onClick={onInstallation} className={action + ' bg-violet-700 text-white hover:bg-violet-800' + (needsDelivery ? ' col-span-2' : '')}>{counts.reportReadyCount > 0 ? <FileText className="h-3.5 w-3.5 shrink-0" /> : <Wrench className="h-3.5 w-3.5 shrink-0" />}{counts.reportReadyCount > 0 ? 'Print / Upload Signed Report' : 'Installation & AMC'}</button>}
      </div>
    </footer>
  </article>;
}
