import React, { useEffect, useMemo, useState } from 'react';
import {
  Truck,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  Wrench,
  Package,
  FileText,
  ExternalLink,
  Eye,
  MapPin,
  Phone,
  User,
} from 'lucide-react';
import { erpApi, fmtDate, fmtMoney, type LegacyDeliveryTask } from './erpApi';
import { resolveServerFileUrl } from '../../utils/cloudinary';
import { PaginationBar } from './PaginationBar';
import {
  STAGE_META,
  getOrderCounts,
  getWorkflowStage,
  type SalesOrderRow,
} from './orderWorkflowUtils';
import {
  OrderDeliveryModal,
  OrderDetailsModal,
  OrderInstallationModal,
} from './OrderWorkflowModals';

type DeliveryTab = 'orders' | 'tasks';
type TaskStatusFilter = 'all' | 'upcoming' | 'completed';

export function DeliveryPage({
  employee = false,
  canApprove = false,
  userName = '',
}: {
  employee?: boolean;
  canApprove?: boolean;
  userName?: string;
}) {
  const [tab, setTab] = useState<DeliveryTab>('orders');
  const [orders, setOrders] = useState<SalesOrderRow[]>([]);
  const [tasks, setTasks] = useState<LegacyDeliveryTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [taskFilter, setTaskFilter] = useState<TaskStatusFilter>('all');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [detailOrder, setDetailOrder] = useState<SalesOrderRow | null>(null);
  const [deliverOrder, setDeliverOrder] = useState<SalesOrderRow | null>(null);
  const [installOrder, setInstallOrder] = useState<SalesOrderRow | null>(null);

  const load = () => {
    setLoading(true);
    setError('');
    Promise.all([erpApi.salesOrders(), erpApi.deliveries()])
      .then(([soRes, delRes]) => {
        setOrders((soRes.rows || []) as SalesOrderRow[]);
        setTasks(delRes.rows || []);
      })
      .catch(() => setError('Could not load delivery records.'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);
  useEffect(() => {
    setPage(1);
  }, [tab, query, taskFilter]);

  const replaceOrder = (updated: SalesOrderRow) => {
    setOrders((prev) => prev.map((r) => (String(r._id) === String(updated._id) ? updated : r)));
    setDetailOrder((cur) => (cur && String(cur._id) === String(updated._id) ? updated : cur));
  };

  // Approved / In-delivery / Pending-install / Completed sales orders
  const deliveryOrders = useMemo(() => {
    return orders.filter((o) => {
      const stage = getWorkflowStage(o);
      return ['approved', 'partially_delivered', 'pending_installation', 'completed'].includes(stage);
    });
  }, [orders]);

  const readyToDeliverCount = useMemo(
    () =>
      deliveryOrders.filter((o) => {
        const s = getWorkflowStage(o);
        const c = getOrderCounts(o);
        return ['approved', 'partially_delivered', 'pending_installation'].includes(s) && (c.totalItems === 0 || c.pendingDeliveryCount > 0);
      }).length,
    [deliveryOrders],
  );

  const installPendingCount = useMemo(
    () => deliveryOrders.filter((o) => getOrderCounts(o).pendingInstallCount > 0).length,
    [deliveryOrders],
  );

  const completedOrdersCount = useMemo(
    () => deliveryOrders.filter((o) => getWorkflowStage(o) === 'completed').length,
    [deliveryOrders],
  );

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return deliveryOrders;
    return deliveryOrders.filter((row) => {
      const items = Array.isArray(row.orderItems) ? row.orderItems : [];
      return [
        row.orderNumber,
        row.shippingAddress?.name,
        row.shippingAddress?.city,
        row.shippingAddress?.phone,
        row.salesPersonName,
        ...items.map((it) => `${it.productName} ${it.serialNumber || ''}`),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [deliveryOrders, query]);

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((t) => {
      if (taskFilter === 'completed' && !t.isDeliveryCompleted) return false;
      if (taskFilter === 'upcoming' && t.isDeliveryCompleted) return false;
      if (!q) return true;
      return [
        t.hospitalName,
        t.customerName,
        t.customerPhone,
        t.customerAddress,
        t.employeeName,
        t.title,
        t.receiverName,
        ...t.items.map((i) => i.productName),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [tasks, query, taskFilter]);

  const fileLink = (folder: string, raw?: string) => {
    if (!raw) return '';
    const path = raw.includes('/') ? raw : `${folder}/${raw}`;
    return resolveServerFileUrl(path);
  };

  return (
    <section className="min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-amber-300 shadow-sm">
            <Truck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">Delivery Management</h2>
            <p className="mt-0.5 text-xs font-medium text-slate-600">
              Track approved order dispatches, attach PODs, and view all field delivery tasks
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Ready for POD', value: readyToDeliverCount, desc: 'Approved orders awaiting delivery', icon: Truck, tone: 'from-sky-500 to-indigo-600', target: 'orders' as DeliveryTab },
          { label: 'Installation Queue', value: installPendingCount, desc: 'Delivered & awaiting installation', icon: Wrench, tone: 'from-violet-600 to-purple-700', target: 'orders' as DeliveryTab },
          { label: 'Order Completed', value: completedOrdersCount, desc: 'Delivered & finalized orders', icon: CheckCircle2, tone: 'from-emerald-500 to-teal-600', target: 'orders' as DeliveryTab },
          { label: 'Delivery Tasks', value: tasks.length, desc: 'Field & legacy delivery records', icon: Package, tone: 'from-[#2b2b2b] to-black', target: 'tasks' as DeliveryTab },
        ].map(({ label, value, desc, icon: Icon, tone, target }) => (
          <button
            key={label}
            type="button"
            onClick={() => setTab(target)}
            className="relative overflow-hidden rounded-3xl border border-slate-300 bg-gradient-to-br from-white to-slate-50 px-4 py-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div aria-hidden="true" className={`absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-gradient-to-r ${tone} opacity-80`} />
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-600">{label}</p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-950">{loading ? '—' : value.toLocaleString('en-IN')}</p>
              </div>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-sm`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 border-t border-slate-200 pt-1.5 text-[11px] font-medium text-slate-600">{desc}</p>
          </button>
        ))}
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition ${
                tab === 'orders' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Truck className="h-3.5 w-3.5" />
              Order Deliveries ({deliveryOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('tasks')}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition ${
                tab === 'tasks' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              Delivery Tasks ({tasks.length})
            </button>
          </div>

          {tab === 'tasks' && (
            <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs">
              {([
                { id: 'all', label: 'All' },
                { id: 'upcoming', label: 'Pending / Transit' },
                { id: 'completed', label: 'Completed' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTaskFilter(opt.id)}
                  className={`min-h-9 rounded-xl px-3 text-xs font-semibold ${
                    taskFilter === opt.id ? 'bg-amber-500 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            aria-label="Search deliveries"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer, order, product..."
            className="min-h-11 w-full rounded-2xl border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm font-medium text-slate-900 outline-none focus:border-amber-600"
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
          {error}
        </p>
      )}

      {/* Body */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : tab === 'orders' ? (
        !filteredOrders.length ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-12 text-center">
            <Truck className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-3 text-base font-bold text-slate-900">No approved orders in delivery</h3>
            <p className="mt-1 text-xs text-slate-600">
              Once a sales order is approved, it appears here for delivery &amp; POD attachment.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-600">
                    <th className="whitespace-nowrap px-4 py-3 font-bold">Order No</th>
                    <th className="whitespace-nowrap px-4 py-3 font-bold">Customer</th>
                    <th className="whitespace-nowrap px-4 py-3 font-bold">Products</th>
                    <th className="whitespace-nowrap px-4 py-3 font-bold">Amount</th>
                    <th className="whitespace-nowrap px-4 py-3 font-bold">Stage</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.slice((page - 1) * pageSize, page * pageSize).map((row) => {
                    const stage = getWorkflowStage(row);
                    const meta = STAGE_META[stage];
                    const counts = getOrderCounts(row);
                    const items = Array.isArray(row.orderItems) ? row.orderItems : [];
                    const needsDelivery =
                      ['approved', 'partially_delivered', 'pending_installation'].includes(stage) &&
                      (counts.totalItems === 0 || counts.pendingDeliveryCount > 0);
                    return (
                      <tr key={row._id} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-bold text-slate-900">
                          {row.orderNumber || row._id}
                          <p className="mt-0.5 font-sans text-[11px] font-normal text-slate-500">{fmtDate(row.orderDate || row.createdAt)}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{row.shippingAddress?.name || 'Customer'}</p>
                          <p className="text-xs text-slate-500">
                            {[row.shippingAddress?.phone, row.shippingAddress?.city].filter(Boolean).join(' · ')}
                          </p>
                        </td>
                        <td className="max-w-[260px] px-4 py-3 text-xs text-slate-700">
                          {items.map((it) => `${it.productName} × ${it.quantity}`).join(', ') || '—'}
                          <p className="mt-1 text-[11px] font-semibold text-slate-500">
                            POD: {counts.deliveredCount}/{counts.totalItems} delivered
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-bold tabular-nums text-slate-900">
                          {fmtMoney(row.totalPrice)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                            {meta.label}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailOrder(row)}
                              className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                            >
                              <Eye className="h-3.5 w-3.5" /> Details
                            </button>
                            {needsDelivery && (
                              <button
                                type="button"
                                onClick={() => setDeliverOrder(row)}
                                className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-sky-600 px-3 text-xs font-bold text-white hover:bg-sky-700"
                              >
                                <Truck className="h-3.5 w-3.5" /> Deliver &amp; POD
                              </button>
                            )}
                            {counts.pendingInstallCount > 0 && (
                              <button
                                type="button"
                                onClick={() => setInstallOrder(row)}
                                className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-violet-600 px-3 text-xs font-bold text-white hover:bg-violet-700"
                              >
                                <Wrench className="h-3.5 w-3.5" /> Install &amp; AMC
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <PaginationBar page={page} total={filteredOrders.length} pageSize={pageSize} onPage={setPage} />
          </div>
        )
      ) : !filteredTasks.length ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-12 text-center">
          <Package className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-bold text-slate-900">No delivery tasks found</h3>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Mobile Cards */}
          <div className="grid gap-3 sm:hidden">
            {filteredTasks.slice((page - 1) * pageSize, page * pageSize).map((t) => (
              <article key={t._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900">{t.hospitalName}</h3>
                    {t.customerName && <p className="text-xs text-slate-600">{t.customerName}</p>}
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${t.isDeliveryCompleted ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                    {t.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{t.items.map((i) => `${i.productName} × ${i.quantity}`).join(', ') || t.title}</p>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                  {t.employeeName && <span><User className="mr-1 inline h-3 w-3" />{t.employeeName}</span>}
                  {t.dueDate && <span><Clock className="mr-1 inline h-3 w-3" />{fmtDate(t.dueDate)} {t.deliveryTime}</span>}
                </div>
                {(t.chalan || t.customerSignature || t.deliveryTaskPdf) && (
                  <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-2">
                    {t.chalan && <a href={fileLink('chalan', t.chalan)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700"><FileText className="h-3 w-3" />Challan</a>}
                    {t.customerSignature && <a href={fileLink('customerSignature', t.customerSignature)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">Signature</a>}
                    {t.deliveryTaskPdf && <a href={fileLink('deliveryTaskPdf', t.deliveryTaskPdf)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-1 text-[11px] font-bold text-violet-700">PDF</a>}
                  </div>
                )}
              </article>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm sm:block">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-600">
                  <th className="whitespace-nowrap px-4 py-3 font-bold">Employee</th>
                  <th className="whitespace-nowrap px-4 py-3 font-bold">Hospital / Customer</th>
                  <th className="whitespace-nowrap px-4 py-3 font-bold">Items</th>
                  <th className="whitespace-nowrap px-4 py-3 font-bold">Due Date</th>
                  <th className="whitespace-nowrap px-4 py-3 font-bold">Receiver</th>
                  <th className="whitespace-nowrap px-4 py-3 font-bold">Status</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right font-bold">Proofs / Docs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTasks.slice((page - 1) * pageSize, page * pageSize).map((t) => (
                  <tr key={t._id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3 text-xs font-bold text-slate-800">
                      {t.employeeName || '—'}
                    </td>
                    <td className="max-w-[260px] px-4 py-3">
                      <p className="font-bold text-slate-900">{t.hospitalName}</p>
                      {t.customerName && <p className="text-xs text-slate-600">{t.customerName}</p>}
                      {t.customerPhone && (
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <Phone className="h-3 w-3" /> {t.customerPhone}
                        </p>
                      )}
                      {t.customerAddress && (
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500" title={t.customerAddress}>
                          <MapPin className="mr-1 inline h-3 w-3" />
                          {t.customerAddress}
                        </p>
                      )}
                    </td>
                    <td className="max-w-[220px] px-4 py-3 text-xs text-slate-700">
                      {t.items.length ? t.items.map((i) => `${i.productName} × ${i.quantity}`).join(', ') : t.title}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-700">
                      <p className="font-semibold">{t.dueDate ? fmtDate(t.dueDate) : '—'}</p>
                      {t.deliveryTime && <p className="text-[11px] text-slate-500">{t.deliveryTime}</p>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-700">
                      {t.receiverName ? (
                        <>
                          <p className="font-semibold text-slate-900">{t.receiverName}</p>
                          {t.receiverPhone && <p className="text-[11px] text-slate-500">{t.receiverPhone}</p>}
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          t.isDeliveryCompleted
                            ? 'bg-emerald-100 text-emerald-800'
                            : t.isDeliveryStarted
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {t.chalan && (
                          <a
                            href={fileLink('chalan', t.chalan)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-100"
                          >
                            Challan <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {t.customerSignature && (
                          <a
                            href={fileLink('customerSignature', t.customerSignature)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                          >
                            Sign <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {t.deliveryTaskPdf && (
                          <a
                            href={fileLink('deliveryTaskPdf', t.deliveryTaskPdf)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-1 text-[11px] font-bold text-violet-700 hover:bg-violet-100"
                          >
                            PDF <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {!t.chalan && !t.customerSignature && !t.deliveryTaskPdf && (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar page={page} total={filteredTasks.length} pageSize={pageSize} onPage={setPage} />
        </div>
      )}

      {deliverOrder && (
        <OrderDeliveryModal
          order={deliverOrder}
          onClose={() => setDeliverOrder(null)}
          onUpdated={(updated) => {
            replaceOrder(updated);
            setDeliverOrder(null);
          }}
        />
      )}

      {installOrder && (
        <OrderInstallationModal
          order={installOrder}
          defaultEngineerName={userName}
          onClose={() => setInstallOrder(null)}
          onUpdated={(updated) => {
            replaceOrder(updated);
          }}
        />
      )}

      {detailOrder && (
        <OrderDetailsModal
          order={detailOrder}
          canApprove={canApprove}
          onClose={() => setDetailOrder(null)}
          onOpenApprove={() => {}}
          onOpenDelivery={() => {
            setDeliverOrder(detailOrder);
            setDetailOrder(null);
          }}
          onOpenInstallation={() => {
            setInstallOrder(detailOrder);
            setDetailOrder(null);
          }}
        />
      )}
    </section>
  );
}
