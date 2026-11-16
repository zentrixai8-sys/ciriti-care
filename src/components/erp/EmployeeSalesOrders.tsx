import React, { useEffect, useState } from 'react';
import { SalesOrderForm } from './SalesOrderForm';
import { Plus, RefreshCw, Loader2, Truck } from 'lucide-react';
import { erpApi, fmtDate, fmtMoney } from './erpApi';

export function EmployeeSalesOrders() {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const load = () => {
    setLoading(true); setError('');
    erpApi.salesOrders().then((result) => setRows(result.rows)).catch(() => setError('Could not load your sales orders.')).finally(() => setLoading(false));
  };
  useEffect(load, []);
  const start = () => setOpen(true);
  return <div className="space-y-3">
    <div className="flex items-center justify-between gap-2"><p className="text-xs text-slate-500">Your orders count towards your sales targets.</p><div className="flex shrink-0 items-center gap-1"><button onClick={load} aria-label="Refresh sales orders" className="erp-refresh-icon text-slate-500"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /></button><button onClick={start} className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-[#2b2b2b] px-3 text-xs font-semibold text-[#f6d55c]"><Plus className="h-4 w-4" />New SO</button></div></div>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}
    {loading ? <Loader2 className="mx-auto my-10 h-5 w-5 animate-spin text-slate-400" /> : !rows.length ? <div className="rounded-2xl bg-white/80 p-8 text-center"><Truck className="mx-auto mb-3 h-7 w-7 text-amber-600" /><h3 className="text-sm font-semibold">No sales orders yet</h3><p className="mt-2 text-xs text-slate-500">Create your first order to start tracking sales.</p><button onClick={start} className="mt-4 rounded-xl bg-[#2b2b2b] px-4 py-2.5 text-xs font-semibold text-[#f6d55c]">Create sales order</button></div> : <div className="grid gap-3 sm:grid-cols-2">{rows.map((row) => {
      const address = row.shippingAddress as Record<string, unknown> | undefined;
      const products = row.orderItems as { productName?: string; quantity?: number }[] | undefined;
      return <article key={String(row._id)} className="min-w-0 rounded-2xl border border-white bg-white/85 p-3.5 shadow-sm"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate text-sm font-semibold text-slate-800">{String(address?.name || 'Customer')}</h3><p className="mt-1 break-all text-[9px] text-slate-400">{String(row.orderNumber || '')}</p></div><span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-medium capitalize text-amber-700">{String(row.status || 'pending')}</span></div><div className="mt-3 flex items-center justify-between"><strong className="text-lg tabular-nums">{fmtMoney(row.totalPrice)}</strong><span className="text-[10px] text-slate-500">{fmtDate(row.orderDate)}</span></div>{products?.length ? <p className="mt-2 text-[11px] leading-5 text-slate-500">{products.map((item) => `${item.productName} × ${item.quantity}`).join(', ')}</p> : null}</article>;
    })}</div>}
    {open && <SalesOrderForm onClose={() => setOpen(false)} onSaved={() => { setOpen(false); load(); }} />}
  </div>;
}
