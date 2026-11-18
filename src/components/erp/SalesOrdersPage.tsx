import { CustomSelect } from './CustomSelect';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Truck,
  Plus,
  Search,
  IndianRupee,
  Clock,
  CheckCircle2,
  ClipboardCheck,
  Wrench,
  Eye,
  FileText,
  ShieldCheck,
  XCircle,
  RefreshCw,
  Package,
  MapPin,
  User,
} from 'lucide-react';
import { type Column } from './DataTable';
import { erpApi, fmtDate, fmtMoney } from './erpApi';
import { SalesOrderForm } from './SalesOrderForm';
import {
  STAGE_META,
  formatShortDate,
  getOrderCounts,
  getWorkflowStage,
  type SalesOrderRow,
} from './orderWorkflowUtils';
import {
  OrderApprovalModal,
  OrderDeliveryModal,
  OrderDetailsModal,
  OrderInstallationModal,
} from './OrderWorkflowModals';

type PipelineTab = 'all' | 'pending_approval' | 'delivery' | 'installation' | 'completed' | 'rejected';

export function SalesOrdersPage({
  columns,
  employee = false,
  canCreate = false,
  canApprove,
  userName = '',
}: {
  columns: Column[];
  employee?: boolean;
  canCreate?: boolean;
  canApprove?: boolean;
  userName?: string;
}) {
  const isApprover = canApprove ?? !employee;
  const [rows, setRows] = useState<SalesOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<PipelineTab>('all');

  // Active workflow modals
  const [detailOrder, setDetailOrder] = useState<SalesOrderRow | null>(null);
  const [approveOrder, setApproveOrder] = useState<SalesOrderRow | null>(null);
  const [deliverOrder, setDeliverOrder] = useState<SalesOrderRow | null>(null);
  const [installOrder, setInstallOrder] = useState<SalesOrderRow | null>(null);

  // Pull the SalesPersonCell column renderer from ErpApp if available (for Admin salesperson reassignment)
  const salesPersonCol = useMemo(
    () => (!employee ? columns.find((c) => c.key === 'salesPersonId') : undefined),
    [columns, employee],
  );

  const load = () => {
    setLoading(true);
    setError('');
    erpApi
      .salesOrders()
      .then((result) => setRows((result.rows || []) as SalesOrderRow[]))
      .catch(() => setError('Could not load sales orders.'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const replaceRow = (updated: SalesOrderRow) => {
    setRows((prev) => prev.map((r) => (String(r._id) === String(updated._id) ? updated : r)));
    setDetailOrder((cur) => (cur && String(cur._id) === String(updated._id) ? updated : cur));
  };

  // Stage classifiers
  const isPendingApproval = (r: SalesOrderRow) => getWorkflowStage(r) === 'pending_approval';
  const isNeedsDelivery = (r: SalesOrderRow) => {
    const s = getWorkflowStage(r);
    if (!['approved', 'partially_delivered', 'pending_installation'].includes(s)) return false;
    const c = getOrderCounts(r);
    return c.totalItems === 0 || c.pendingDeliveryCount > 0;
  };
  const isNeedsInstallation = (r: SalesOrderRow) => getOrderCounts(r).pendingInstallCount > 0;
  const isCompleted = (r: SalesOrderRow) => getWorkflowStage(r) === 'completed';
  const isRejected = (r: SalesOrderRow) => getWorkflowStage(r) === 'rejected';

  const tabCounts = useMemo(
    () => ({
      all: rows.length,
      pending_approval: rows.filter(isPendingApproval).length,
      delivery: rows.filter(isNeedsDelivery).length,
      installation: rows.filter(isNeedsInstallation).length,
      completed: rows.filter(isCompleted).length,
      rejected: rows.filter(isRejected).length,
    }),
    [rows],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (tab === 'pending_approval' && !isPendingApproval(row)) return false;
      if (tab === 'delivery' && !isNeedsDelivery(row)) return false;
      if (tab === 'installation' && !isNeedsInstallation(row)) return false;
      if (tab === 'completed' && !isCompleted(row)) return false;
      if (tab === 'rejected' && !isRejected(row)) return false;
      if (!q) return true;
      const items = Array.isArray(row.orderItems) ? row.orderItems : [];
      const haystack = [
        row.orderNumber,
        row.shippingAddress?.name,
        row.shippingAddress?.city,
        row.shippingAddress?.phone,
        row.salesPersonName,
        row.createdByName,
        row.status,
        getWorkflowStage(row),
        ...items.map((it) => `${it.productName} ${it.serialNumber || ''} ${it.reportNumber || ''}`),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, tab, query]);

  const totalOrderValue = useMemo(
    () => rows.filter((r) => !isRejected(r)).reduce((sum, r) => sum + (Number(r.totalPrice) || 0), 0),
    [rows],
  );

  const tiles = [
    {
      label: 'Pending Approval',
      value: tabCounts.pending_approval.toLocaleString('en-IN'),
      description: 'Awaiting admin sign-off',
      icon: Clock,
      tone: 'from-amber-500 to-orange-600',
      targetTab: 'pending_approval' as PipelineTab,
    },
    {
      label: 'Delivery Queue',
      value: tabCounts.delivery.toLocaleString('en-IN'),
      description: 'Approved & ready for POD',
      icon: Truck,
      tone: 'from-sky-500 to-indigo-600',
      targetTab: 'delivery' as PipelineTab,
    },
    {
      label: 'Installation Stage',
      value: tabCounts.installation.toLocaleString('en-IN'),
      description: 'Serial, AMC & signed report',
      icon: Wrench,
      tone: 'from-violet-600 to-purple-700',
      targetTab: 'installation' as PipelineTab,
    },
    {
      label: 'Completed (Final)',
      value: tabCounts.completed.toLocaleString('en-IN'),
      description: 'Delivered & finalized',
      icon: CheckCircle2,
      tone: 'from-emerald-500 to-teal-600',
      targetTab: 'completed' as PipelineTab,
    },
    {
      label: 'Active Order Value',
      value: fmtMoney(totalOrderValue),
      description: `${rows.length} total orders`,
      icon: IndianRupee,
      tone: 'from-[#2b2b2b] to-black',
      targetTab: 'all' as PipelineTab,
    },
  ];

  const pipelineTabs: { id: PipelineTab; label: string; count: number; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'all', label: 'All Orders', count: tabCounts.all, icon: Package },
    { id: 'pending_approval', label: '1. Approval', count: tabCounts.pending_approval, icon: ClipboardCheck },
    { id: 'delivery', label: '2. Delivery (POD)', count: tabCounts.delivery, icon: Truck },
    { id: 'installation', label: '3. Installation & AMC', count: tabCounts.installation, icon: Wrench },
    { id: 'completed', label: '4. Completed', count: tabCounts.completed, icon: CheckCircle2 },
    { id: 'rejected', label: 'Rejected', count: tabCounts.rejected, icon: XCircle },
  ];

  return (
    <div className="min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-amber-300 shadow-sm">
            <Truck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              {employee ? 'My Orders — Order to Delivery' : 'Order to Delivery Pipeline'}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-slate-600">
              Create SO → Admin Approval → Product Delivery &amp; POD → Installation, Serial &amp; AMC → Signed Report Finalization
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            disabled={loading}
            title="Refresh orders"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#2b2b2b] px-4 text-sm font-semibold text-white shadow-sm hover:bg-black sm:px-5"
            >
              <Plus className="h-4 w-4 text-amber-300" />
              Create Sales Order
            </button>
          )}
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="erp-summary-grid grid grid-cols-2 gap-3 lg:grid-cols-5">
        {tiles.map(({ label, value, description, icon: Icon, tone, targetTab }) => (
          <button
            type="button"
            key={label}
            onClick={() => setTab(targetTab)}
            className={`erp-directory-stat relative overflow-hidden rounded-3xl border bg-gradient-to-br from-white to-slate-50 px-4 py-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
              tab === targetTab && targetTab !== 'all' ? 'border-slate-900 ring-1 ring-slate-900' : 'border-slate-300'
            }`}
          >
            <div aria-hidden="true" className={`absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-gradient-to-r ${tone} opacity-80`} />
            <div className="relative flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-600">{label}</p>
                <p className="mt-1.5 break-words text-xl font-bold tabular-nums tracking-tight text-slate-950 sm:text-2xl">
                  {loading || error ? '—' : value}
                </p>
              </div>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-sm`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="relative mt-2 border-t border-slate-200 pt-1.5 text-[11px] font-medium text-slate-600">{description}</p>
          </button>
        ))}
      </div>

      {/* Stage Tabs + Search Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Order workflow stage filter"
          className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs"
        >
          {pipelineTabs.map(({ id, label, count, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(id)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            aria-label="Search sales orders"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order, customer, product, serial..."
            className="min-h-11 w-full rounded-2xl border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm font-medium text-slate-900 shadow-xs placeholder:text-slate-500 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
          {error}
          <button type="button" onClick={load} className="ml-2 font-bold underline">
            Try again
          </button>
        </p>
      )}

      {/* Order Pipeline Cards */}
      {loading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="animate-pulse rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-4">
                <div className="h-5 w-48 rounded bg-slate-200" />
                <div className="h-6 w-28 rounded-full bg-slate-200" />
              </div>
              <div className="mt-4 h-12 w-full rounded-xl bg-slate-100" />
              <div className="mt-4 flex justify-between">
                <div className="h-4 w-40 rounded bg-slate-100" />
                <div className="h-9 w-36 rounded-xl bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      ) : !filtered.length ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-10 text-center">
          <Truck className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-bold text-slate-900">No orders in this stage</h3>
          <p className="mt-1 text-xs text-slate-600">
            {query
              ? 'Try clearing your search query or switching pipeline tabs.'
              : tab === 'all' && canCreate
              ? 'Create your first sales order to start the Order-to-Delivery workflow.'
              : 'Orders will appear here automatically as they progress through each stage.'}
          </p>
          {tab === 'all' && canCreate && !query && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-black"
            >
              <Plus className="h-4 w-4" />
              Create Sales Order
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map((row) => {
            const stage = getWorkflowStage(row);
            const meta = STAGE_META[stage];
            const counts = getOrderCounts(row);
            const items = Array.isArray(row.orderItems) ? row.orderItems : [];
            const needsDelivery = isNeedsDelivery(row);
            const needsInstall = isNeedsInstallation(row);

            return (
              <article
                key={String(row._id)}
                className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_4px_18px_-8px_rgba(15,23,42,0.12)] transition hover:border-slate-300 hover:shadow-[0_12px_28px_-12px_rgba(15,23,42,0.18)]"
              >
                {/* Top Strip */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-3.5">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-slate-900">
                        {row.orderNumber || String(row._id)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                        {meta.label}
                      </span>
                      {counts.pendingInstallCount > 0 && stage !== 'pending_installation' && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-700">
                          <Wrench className="h-3 w-3" />
                          {counts.pendingInstallCount} Install Pending
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="font-bold text-slate-900">{row.shippingAddress?.name || 'Customer'}</span>
                      {row.shippingAddress?.city && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {row.shippingAddress.city}
                        </span>
                      )}
                      <span>Order Date: {fmtDate(row.orderDate || row.createdAt)}</span>
                      {row.paymentMethod && <span className="capitalize">Payment: {row.paymentMethod}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {salesPersonCol?.render ? (
                      <div className="hidden sm:block" onClick={(e) => e.stopPropagation()}>
                        <p className="mb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Salesperson</p>
                        {salesPersonCol.render(row.salesPersonId, row)}
                      </div>
                    ) : (
                      <div className="hidden text-right sm:block">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Created By</p>
                        <p className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                          <User className="h-3 w-3 text-slate-400" />
                          {row.salesPersonName || row.createdByName || 'Admin'}
                        </p>
                      </div>
                    )}

                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Order Value</p>
                      <p className="text-lg font-extrabold tabular-nums text-slate-950">{fmtMoney(row.totalPrice)}</p>
                    </div>
                  </div>
                </div>

                {/* Product Fulfillment Breakdown */}
                <div className="space-y-3 px-5 py-4">
                  <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                    {items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-slate-900 line-clamp-1" title={item.productName}>
                            {item.productName}
                          </p>
                          <span className="shrink-0 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-700 ring-1 ring-slate-200">
                            ×{item.quantity}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.delivered ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-800 ring-1 ring-sky-200">
                              <Truck className="h-2.5 w-2.5" />
                              Delivered
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              Not Delivered
                            </span>
                          )}

                          {item.delivered && item.installationRequired && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                item.installationStatus === 'completed'
                                  ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                                  : item.installationStatus === 'report_generated'
                                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                                  : 'bg-violet-50 text-violet-800 ring-1 ring-violet-200'
                              }`}
                            >
                              <Wrench className="h-2.5 w-2.5" />
                              {item.installationStatus === 'completed'
                                ? 'Installed & Signed'
                                : item.installationStatus === 'report_generated'
                                ? 'Report Ready'
                                : 'Install Pending'}
                            </span>
                          )}

                          {item.serialNumber && (
                            <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 ring-1 ring-slate-200">
                              SN: {item.serialNumber}
                            </span>
                          )}

                          {item.amcEnabled && item.amcYears && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                              <ShieldCheck className="h-2.5 w-2.5" />
                              AMC {item.amcYears}Y (till {formatShortDate(item.amcEndDate)})
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Direct Stage Actions */}
                  <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-3">
                    {/* Contextual Stage Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailOrder(row)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details &amp; Docs
                      </button>

                      {stage === 'pending_approval' && isApprover && (
                        <button
                          type="button"
                          onClick={() => setApproveOrder(row)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-3.5 text-xs font-bold text-white shadow-xs hover:from-amber-600 hover:to-orange-700"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" />
                          Review &amp; Approve
                        </button>
                      )}

                      {needsDelivery && (
                        <button
                          type="button"
                          onClick={() => setDeliverOrder(row)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 px-3.5 text-xs font-bold text-white shadow-xs hover:from-sky-700 hover:to-indigo-700"
                        >
                          <Truck className="h-3.5 w-3.5" />
                          Deliver &amp; Attach POD
                        </button>
                      )}

                      {needsInstall && (
                        <button
                          type="button"
                          onClick={() => setInstallOrder(row)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-700 px-3.5 text-xs font-bold text-white shadow-xs hover:from-violet-700 hover:to-purple-800"
                        >
                          {counts.reportReadyCount > 0 ? (
                            <>
                              <FileText className="h-3.5 w-3.5" />
                              Print / Upload Signed Report
                            </>
                          ) : (
                            <>
                              <Wrench className="h-3.5 w-3.5" />
                              Installation &amp; AMC
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Stage 1: Create Sales Order Modal */}
      {createOpen && (
        <SalesOrderForm
          onClose={() => setCreateOpen(false)}
          onSaved={() => {
            setCreateOpen(false);
            setQuery('');
            setTab('pending_approval');
            load();
          }}
        />
      )}

      {/* Stage 2: Admin Approval Modal */}
      {approveOrder && (
        <OrderApprovalModal
          order={approveOrder}
          onClose={() => setApproveOrder(null)}
          onUpdated={(updated) => {
            replaceRow(updated);
            setApproveOrder(null);
          }}
        />
      )}

      {/* Stage 3: Delivery & POD Modal */}
      {deliverOrder && (
        <OrderDeliveryModal
          order={deliverOrder}
          onClose={() => setDeliverOrder(null)}
          onUpdated={(updated) => {
            replaceRow(updated);
            setDeliverOrder(null);
          }}
        />
      )}

      {/* Stage 4 & Final: Installation, Serial No, AMC (1-5yr) & Signed Report Modal */}
      {installOrder && (
        <OrderInstallationModal
          order={installOrder}
          defaultEngineerName={userName}
          onClose={() => setInstallOrder(null)}
          onUpdated={(updated) => {
            replaceRow(updated);
          }}
        />
      )}

      {/* Order Journey Details Modal */}
      {detailOrder && (
        <OrderDetailsModal
          order={detailOrder}
          canApprove={isApprover}
          onClose={() => setDetailOrder(null)}
          onOpenApprove={() => {
            setApproveOrder(detailOrder);
            setDetailOrder(null);
          }}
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
    </div>
  );
}
