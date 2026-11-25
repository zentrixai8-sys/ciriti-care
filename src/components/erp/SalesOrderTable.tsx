import React from 'react';
import { ClipboardCheck, Eye, FileText, Truck, Wrench } from 'lucide-react';
import { fmtDate, fmtMoney } from './erpApi';
import { STAGE_META, getOrderCounts, getWorkflowStage, type SalesOrderRow } from './orderWorkflowUtils';

export function SalesOrderTable({ rows, salespersonCell, canApprove, isNeedsDelivery, isNeedsInstallation, onDetails, onApprove, onDelivery, onInstallation }: {
  rows: SalesOrderRow[];
  salespersonCell?: (row: SalesOrderRow) => React.ReactNode;
  canApprove: boolean;
  isNeedsDelivery: (row: SalesOrderRow) => boolean;
  isNeedsInstallation: (row: SalesOrderRow) => boolean;
  onDetails: (row: SalesOrderRow) => void;
  onApprove: (row: SalesOrderRow) => void;
  onDelivery: (row: SalesOrderRow) => void;
  onInstallation: (row: SalesOrderRow) => void;
}) {
  const small = 'inline-flex min-h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500';
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-300 bg-white shadow-sm">
      <table className="w-full min-w-[1100px] text-left text-sm">
        <thead className="border-b border-slate-300 bg-slate-100 text-xs font-bold text-slate-900">
          <tr>
            {['Order No', 'Customer', 'Date', 'Products', 'Value', 'Stage', 'Salesperson', 'Actions'].map(label => <th key={label} className="whitespace-nowrap p-3">{label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => {
            const stage = getWorkflowStage(row), meta = STAGE_META[stage], counts = getOrderCounts(row);
            const items = Array.isArray(row.orderItems) ? row.orderItems : [];
            const number = row.orderNumber || String(row._id);
            const needsDelivery = isNeedsDelivery(row), needsInstallation = isNeedsInstallation(row);
            return (
              <tr key={String(row._id)} className="border-b border-slate-200 last:border-0 hover:bg-amber-50/40">
                <td className="whitespace-nowrap p-3 font-mono text-[11px] font-bold text-slate-700">{number}</td>
                <td className="max-w-[220px] p-3">
                  <button type="button" onClick={() => onDetails(row)} className="line-clamp-2 break-words text-left font-bold text-slate-950 underline-offset-2 hover:underline">{row.shippingAddress?.name || 'Customer'}</button>
                  {row.shippingAddress?.city && <p className="mt-0.5 text-[11px] text-slate-600">{row.shippingAddress.city}</p>}
                </td>
                <td className="whitespace-nowrap p-3 text-xs text-slate-700">{fmtDate(row.orderDate || row.createdAt)}{row.paymentMethod && <span className="ml-2 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] capitalize text-slate-700">{row.paymentMethod}</span>}</td>
                <td className="max-w-[260px] p-3">
                  <p className="text-xs font-semibold text-slate-900">{items.length} {items.length === 1 ? 'product' : 'products'}{items.length > 0 && <span className="ml-2 font-medium text-slate-600">{counts.deliveredCount}/{items.length} delivered</span>}</p>
                  {items[0] && <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-600" title={items[0].productName}>{items[0].productName}{items.length > 1 ? ` +${items.length - 1} more` : ''}</p>}
                </td>
                <td className="whitespace-nowrap p-3 text-right font-extrabold tabular-nums text-slate-950">{fmtMoney(row.totalPrice)}</td>
                <td className="whitespace-nowrap p-3"><span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}><span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />{meta.label}</span></td>
                <td className="max-w-[180px] p-3 text-xs">{salespersonCell ? salespersonCell(row) : <span className="font-semibold text-slate-800">{row.salesPersonName || row.createdByName || 'Admin'}</span>}</td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => onDetails(row)} className={small + ' border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'}><Eye className="h-3.5 w-3.5" />Details</button>
                    {stage === 'pending_approval' && canApprove && <button type="button" onClick={() => onApprove(row)} className={small + ' bg-amber-500 text-slate-950 hover:bg-amber-400'}><ClipboardCheck className="h-3.5 w-3.5" />Approve</button>}
                    {needsDelivery && <button type="button" onClick={() => onDelivery(row)} className={small + ' bg-sky-700 text-white hover:bg-sky-800'}><Truck className="h-3.5 w-3.5" />Deliver</button>}
                    {needsInstallation && <button type="button" onClick={() => onInstallation(row)} className={small + ' bg-violet-700 text-white hover:bg-violet-800'}>{counts.reportReadyCount > 0 ? <FileText className="h-3.5 w-3.5" /> : <Wrench className="h-3.5 w-3.5" />}{counts.reportReadyCount > 0 ? 'Signed report' : 'Install & AMC'}</button>}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
