import React, { useEffect, useState } from 'react';
import {
  ArrowLeft, Bell, Building2, CheckCircle2, FileText, Mail, MapPin,
  Navigation, Package, Pencil, Phone, Receipt, ShieldCheck, ShoppingCart,
} from 'lucide-react';
import { erpApi, fmtDate, fmtMoney, type Customer, type CustomerHistoryResponse } from './erpApi';
import { LoadingSkeleton } from './LoadingSkeleton';
import { AddSerialInline } from './AddSerialInline';

type DetailTab = 'products' | 'billings' | 'orders' | 'visits' | 'quotations' | 'equipment';

export const CustomerDetailView: React.FC<{
  customer: Customer;
  onBack: () => void;
  onEdit: (c: Customer) => void;
}> = ({ customer, onBack, onEdit }) => {
  const [data, setData] = useState<CustomerHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<DetailTab>('products');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    erpApi.customerHistory(customer._id)
      .then((res) => { if (active) setData(res); })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Failed to load customer history'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [customer._id]);

  const s = data?.summary;
  const c = data?.customer || customer;

  return (
    <div className="space-y-4 pb-10">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-sm hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Customers
        </button>
        <button
          type="button"
          onClick={() => onEdit(c)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow hover:bg-black"
        >
          <Pencil className="h-3.5 w-3.5" /> Edit Customer
        </button>
      </div>

      {/* Customer Profile Banner */}
      <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 p-5 text-white shadow-md sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-300 text-base font-black text-slate-950">
              {(c.name || '?').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-black tracking-tight sm:text-2xl">{c.name}</h1>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${c.status === 'inactive' ? 'bg-slate-600 text-slate-200' : 'bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-400/40'}`}>
                  {c.status || 'active'}
                </span>
              </div>
              {c.contactPerson && <p className="mt-0.5 text-xs text-slate-300">Contact: {c.contactPerson}</p>}
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-200">
                {c.mobile && <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-amber-300" /> {c.mobile}</span>}
                {c.email && <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5 text-amber-300" /> {c.email}</span>}
                {c.gstin && <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5 text-amber-300" /> GSTIN: {c.gstin}</span>}
              </div>
              {(c.address || c.city) && (
                <p className="mt-1.5 flex items-start gap-1 text-xs text-slate-300">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>{[c.address, c.city, c.district, c.state, c.pincode].filter(Boolean).join(', ')}</span>
                </p>
              )}
            </div>
          </div>
          {c.createdAt && (
            <span className="rounded-xl bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-slate-200">
              Customer since {fmtDate(c.createdAt)}
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton layout="cards" rows={4} label="Loading full customer history" />
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">{error}</div>
      ) : s && (
        <>
          {/* 6 KPI Summary Cards */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Revenue (Orders)</p>
              <p className="mt-1 text-lg font-black tabular-nums text-emerald-700">{fmtMoney(s.totalRevenue)}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{s.totalOrders} sales orders</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Billed</p>
              <p className="mt-1 text-lg font-black tabular-nums text-slate-900">{fmtMoney(s.totalBilled)}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{s.totalBills} bills · Due {fmtMoney(s.totalPending)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Products Bought</p>
              <p className="mt-1 text-lg font-black tabular-nums text-indigo-700">{s.totalProductsQty}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{s.uniqueProductsCount} unique products</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Visits</p>
              <p className="mt-1 text-lg font-black tabular-nums text-teal-700">{s.totalVisits}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{s.completedVisits} completed</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Quotations</p>
              <p className="mt-1 text-lg font-black tabular-nums text-amber-700">{s.totalQuotations}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Quotes sent</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Equipment & Calls</p>
              <p className="mt-1 text-lg font-black tabular-nums text-slate-900">{s.totalEquipment} / {s.totalServiceCalls}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Assets / Service calls</p>
            </div>
          </div>

          {/* Sub-section Tabs */}
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
            {[
              { key: 'products', label: `Products Purchased (${data?.productsPurchased.length || 0})`, icon: Package },
              { key: 'billings', label: `Bills & Invoices (${data?.billings.length || 0})`, icon: Receipt },
              { key: 'orders', label: `Sales Orders (${data?.orders.length || 0})`, icon: ShoppingCart },
              { key: 'visits', label: `Visits & Follow-ups (${data?.visits.length || 0})`, icon: Navigation },
              { key: 'quotations', label: `Quotations (${data?.quotations.length || 0})`, icon: FileText },
              { key: 'equipment', label: `Equipment & Calls (${(data?.equipment.length || 0) + (data?.calls.length || 0)})`, icon: ShieldCheck },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key as DetailTab)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  tab === key ? 'bg-slate-900 text-white shadow' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            {tab === 'products' && (
              !data?.productsPurchased.length ? (
                <p className="py-10 text-center text-xs font-semibold text-slate-500">No purchased products recorded for this customer yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2.5">Product Name</th>
                        <th className="px-3 py-2.5 text-center">Total Qty</th>
                        <th className="px-3 py-2.5 text-center">Orders</th>
                        <th className="px-3 py-2.5 text-right">Total Revenue</th>
                        <th className="px-3 py-2.5 text-right">Last Purchased</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.productsPurchased.map((p) => (
                        <tr key={p.productName}>
                          <td className="px-3 py-2.5 font-bold text-slate-900">{p.productName}</td>
                          <td className="px-3 py-2.5 text-center font-bold text-indigo-700">{p.qty}</td>
                          <td className="px-3 py-2.5 text-center">{p.orderCount}</td>
                          <td className="px-3 py-2.5 text-right font-bold tabular-nums text-emerald-700">{fmtMoney(p.revenue)}</td>
                          <td className="px-3 py-2.5 text-right text-slate-500">{p.lastBoughtAt ? fmtDate(p.lastBoughtAt) : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {tab === 'billings' && (
              !data?.billings.length ? (
                <p className="py-10 text-center text-xs font-semibold text-slate-500">No bills / invoices found for this customer.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2.5">Bill / Invoice No</th>
                        <th className="px-3 py-2.5">Date</th>
                        <th className="px-3 py-2.5 text-right">Total Amount</th>
                        <th className="px-3 py-2.5 text-right">Paid</th>
                        <th className="px-3 py-2.5 text-right">Pending</th>
                        <th className="px-3 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.billings.map((b) => (
                        <tr key={b._id}>
                          <td className="px-3 py-2.5 font-bold text-slate-900">{b.billNo}</td>
                          <td className="px-3 py-2.5 text-slate-600">{b.date ? fmtDate(b.date) : '—'}</td>
                          <td className="px-3 py-2.5 text-right font-bold tabular-nums">{fmtMoney(b.totalAmount)}</td>
                          <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-emerald-700">{fmtMoney(b.paidAmount)}</td>
                          <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-rose-700">{fmtMoney(b.pendingAmount)}</td>
                          <td className="px-3 py-2.5"><span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold">{b.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {tab === 'orders' && (
              !data?.orders.length ? (
                <p className="py-10 text-center text-xs font-semibold text-slate-500">No sales orders found for this customer.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2.5">Order No</th>
                        <th className="px-3 py-2.5">Date</th>
                        <th className="px-3 py-2.5">Salesperson</th>
                        <th className="px-3 py-2.5">Products</th>
                        <th className="px-3 py-2.5 text-right">Amount</th>
                        <th className="px-3 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.orders.map((o) => (
                        <tr key={o._id}>
                          <td className="px-3 py-2.5 font-bold text-slate-900">{o.orderNo}</td>
                          <td className="px-3 py-2.5 text-slate-600">{o.date ? fmtDate(o.date) : '—'}</td>
                          <td className="px-3 py-2.5 text-slate-700">{o.salesPerson || '—'}</td>
                          <td className="px-3 py-2.5 text-slate-600">{(o.items || []).map((i) => `${String(i.productName || i.name || '')} (x${String(i.quantity || i.qty || 1)})`).join(', ') || '—'}</td>
                          <td className="px-3 py-2.5 text-right font-bold tabular-nums text-emerald-700">{fmtMoney(o.amount)}</td>
                          <td className="px-3 py-2.5"><span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold">{o.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {tab === 'visits' && (
              !data?.visits.length ? (
                <p className="py-10 text-center text-xs font-semibold text-slate-500">No visits or follow-up plans recorded for this customer.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2.5">Date / Type</th>
                        <th className="px-3 py-2.5">Salesperson</th>
                        <th className="px-3 py-2.5">Person Met</th>
                        <th className="px-3 py-2.5">Discussion / Purpose</th>
                        <th className="px-3 py-2.5">Next Meeting</th>
                        <th className="px-3 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.visits.map((v) => (
                        <tr key={v._id}>
                          <td className="px-3 py-2.5">
                            <p className="font-bold text-slate-900">{v.date ? fmtDate(v.date) : '—'}</p>
                            <p className="text-[10px] text-slate-400">{v.source}</p>
                          </td>
                          <td className="px-3 py-2.5 font-medium text-slate-800">{v.salesPerson || '—'}</td>
                          <td className="px-3 py-2.5 text-slate-700">{v.personMet || '—'}{v.phone ? ` (${v.phone})` : ''}</td>
                          <td className="px-3 py-2.5 text-slate-600">{v.discussionPoint || v.purpose || '—'}</td>
                          <td className="px-3 py-2.5 text-slate-600">{v.nextMeetingDate ? fmtDate(v.nextMeetingDate) : '—'}</td>
                          <td className="px-3 py-2.5">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${v.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                              {v.status === 'Completed' && <CheckCircle2 className="h-3 w-3" />} {v.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {tab === 'quotations' && (
              !data?.quotations.length ? (
                <p className="py-10 text-center text-xs font-semibold text-slate-500">No quotations sent to this customer.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2.5">Quotation No</th>
                        <th className="px-3 py-2.5">Date</th>
                        <th className="px-3 py-2.5">Salesperson</th>
                        <th className="px-3 py-2.5">Products</th>
                        <th className="px-3 py-2.5 text-right">Value</th>
                        <th className="px-3 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.quotations.map((q) => (
                        <tr key={q._id}>
                          <td className="px-3 py-2.5 font-bold text-slate-900">{q.quotationNo}</td>
                          <td className="px-3 py-2.5 text-slate-600">{q.date ? fmtDate(q.date) : '—'}</td>
                          <td className="px-3 py-2.5 text-slate-700">{q.salesPerson || '—'}</td>
                          <td className="px-3 py-2.5 text-slate-600">{q.products.join(', ') || `${q.itemsCount} items`}</td>
                          <td className="px-3 py-2.5 text-right font-bold tabular-nums">{fmtMoney(q.grandTotal)}</td>
                          <td className="px-3 py-2.5"><span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold">{q.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {tab === 'equipment' && (
              <div className="space-y-5">
                <div>
                  <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                    <ShieldCheck className="h-4 w-4 text-teal-600" /> Installed Equipment & AMC ({data?.equipment.length || 0})
                  </h4>
                  {!data?.equipment.length ? (
                    <p className="text-xs text-slate-500">No registered equipment for this customer.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                          <tr>
                            <th className="px-3 py-2">Equipment</th>
                            <th className="px-3 py-2">Brand</th>
                            <th className="px-3 py-2">Serial No</th>
                            <th className="px-3 py-2">Contract</th>
                            <th className="px-3 py-2">Validity</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {data.equipment.map((eq) => (
                            <tr key={eq._id}>
                              <td className="px-3 py-2 font-bold text-slate-900">{eq.equipmentName}</td>
                              <td className="px-3 py-2">{eq.brand || '—'}</td>
                              <td className="px-3 py-2 font-mono">{eq.serialNumber || (eq._id ? <AddSerialInline label="Add S/N" onSave={async (sn) => { await erpApi.updateEquipmentSerialNumber(eq._id!, sn); setData(prev => prev ? { ...prev, equipment: prev.equipment.map(x => x._id === eq._id ? { ...x, serialNumber: sn } : x) } : prev); }} /> : '—')}</td>
                              <td className="px-3 py-2">{eq.contractType || '—'}</td>
                              <td className="px-3 py-2 text-slate-600">{eq.startDate ? fmtDate(eq.startDate) : '—'} → {eq.endDate ? fmtDate(eq.endDate) : '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                    <Bell className="h-4 w-4 text-amber-600" /> Service Calls ({data?.calls.length || 0})
                  </h4>
                  {!data?.calls.length ? (
                    <p className="text-xs text-slate-500">No service calls logged for this customer.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                          <tr>
                            <th className="px-3 py-2">Equipment</th>
                            <th className="px-3 py-2">Assigned To</th>
                            <th className="px-3 py-2">Date</th>
                            <th className="px-3 py-2">Issue</th>
                            <th className="px-3 py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {data.calls.map((cl) => (
                            <tr key={cl._id}>
                              <td className="px-3 py-2 font-bold text-slate-900">{cl.equipmentName || '—'} {cl.serialNumber ? `(${cl.serialNumber})` : cl._id ? <div className="mt-1 font-normal"><AddSerialInline label="Add S/N" onSave={async (sn) => { await erpApi.updateServiceCallSerialNumber(cl._id!, sn); setData(prev => prev ? { ...prev, calls: prev.calls.map(x => x._id === cl._id ? { ...x, serialNumber: sn } : x) } : prev); }} /></div> : null}</td>
                              <td className="px-3 py-2">{cl.assignedTo || 'Unassigned'}</td>
                              <td className="px-3 py-2 text-slate-600">{cl.date ? fmtDate(cl.date) : '—'}</td>
                              <td className="px-3 py-2 text-slate-600">{cl.description || '—'}</td>
                              <td className="px-3 py-2"><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold">{cl.status}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
