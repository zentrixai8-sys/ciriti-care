import { createHash } from 'node:crypto';
import { ObjectId } from 'mongodb';

const money = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

export const WORKFLOW_STAGES = [
  'pending_approval',
  'approved',
  'partially_delivered',
  'pending_installation',
  'completed',
  'rejected',
];

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function todayIsoDate(now = new Date()) {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/**
 * Auto-calculate AMC period end date, duration in days and months for 1..5 years.
 * Contract convention: inclusive of start date, so 1 year from 2026-11-18 ends on 2027-11-17.
 */
export function calculateAmcPeriod(startDate, years) {
  if (!isValidIsoDate(startDate)) throw new Error('Enter a valid AMC start date (YYYY-MM-DD).');
  const yr = Number(years);
  if (!Number.isInteger(yr) || yr < 1 || yr > 5) {
    throw new Error('AMC duration must be between 1 and 5 years.');
  }
  const [y, m, d] = startDate.split('-').map(Number);
  const startUtc = new Date(Date.UTC(y, m - 1, d));
  // Add N years, handling Feb 29 -> Feb 28 cleanly, then subtract 1 day for inclusive contract period
  const targetYear = y + yr;
  const maxDayInMonth = new Date(Date.UTC(targetYear, m, 0)).getUTCDate();
  const clampedDay = Math.min(d, maxDayInMonth);
  const endUtc = new Date(Date.UTC(targetYear, m - 1, clampedDay));
  endUtc.setUTCDate(endUtc.getUTCDate() - 1);

  const endDate = endUtc.toISOString().slice(0, 10);
  const totalDays = Math.round((endUtc.getTime() - startUtc.getTime()) / 86400000) + 1;
  return {
    startDate,
    endDate,
    years: yr,
    months: yr * 12,
    totalDays,
  };
}

export function isValidAttachmentUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 5_000_000) return false;
  try { const parsed = new URL(trimmed); return parsed.protocol === 'https:' && !parsed.username && !parsed.password && trimmed.length <= 4000; } catch { return false; }
}

export function normalizeItem(item, index = 0) {
  const delivered = Boolean(item?.delivered);
  const installationRequired = delivered ? Boolean(item?.installationRequired) : false;
  let installationStatus = item?.installationStatus || (installationRequired ? 'pending' : 'not_required');
  if (!installationRequired) installationStatus = 'not_required';
  return {
    ...item,
    itemIndex: index,
    delivered,
    deliveredQty: delivered ? Number(item?.deliveredQty ?? item?.quantity ?? 0) : 0,
    installationRequired,
    installationStatus,
  };
}

/**
 * Derive authoritative workflowStage & legacy status from approval state + item states.
 */
export function computeOrderWorkflow(order) {
  const legacyStatus = String(order?.status || 'pending').toLowerCase();
  const approvalStatus = String(order?.approval?.status || '').toLowerCase();
  const explicitStage = String(order?.workflowStage || '').toLowerCase();
  const items = Array.isArray(order?.orderItems) ? order.orderItems.map((it, idx) => normalizeItem(it, idx)) : [];

  if (
    approvalStatus === 'rejected' ||
    explicitStage === 'rejected' ||
    ['cancelled', 'canceled', 'rejected'].includes(legacyStatus)
  ) {
    return { workflowStage: 'rejected', status: 'cancelled' };
  }

  // Legacy completed orders that predate item-level tracking
  const hasWorkflowTracking = Boolean(order?.workflowStage || order?.approval?.status || items.some((i) => i.delivered));
  if (!hasWorkflowTracking && ['delivered', 'completed', 'fulfilled'].includes(legacyStatus)) {
    return { workflowStage: 'completed', status: 'delivered' };
  }

  const isApproved =
    approvalStatus === 'approved' ||
    ['approved', 'partially_delivered', 'pending_installation', 'completed'].includes(explicitStage) ||
    (!hasWorkflowTracking && legacyStatus === 'processing');

  if (!isApproved) {
    return { workflowStage: 'pending_approval', status: 'pending' };
  }

  if (!items.length) {
    return { workflowStage: 'approved', status: 'processing' };
  }

  const deliveredCount = items.filter((i) => i.delivered).length;
  const pendingInstallCount = items.filter(
    (i) => i.delivered && i.installationRequired && i.installationStatus !== 'completed',
  ).length;

  if (deliveredCount === 0) {
    return { workflowStage: 'approved', status: 'processing' };
  }
  if (deliveredCount < items.length) {
    return { workflowStage: 'partially_delivered', status: 'processing' };
  }
  if (pendingInstallCount > 0) {
    return { workflowStage: 'pending_installation', status: 'processing' };
  }
  return { workflowStage: 'completed', status: 'delivered' };
}

export function buildEmployeeOrder(body, employee, now = new Date()) {
  if (typeof body.requestId !== 'string' || !/^[a-zA-Z0-9-]{16,80}$/.test(body.requestId)) {
    throw new Error('Invalid order request. Please reopen the form.');
  }
  const customer = body.customer || {};
  const name = String(customer.name || '').trim();
  const phone = String(customer.phone || '').replace(/\D/g, '');
  if (!name || name.length > 160 || phone.length < 10 || phone.length > 15) {
    throw new Error('Enter a customer name and valid phone number.');
  }
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 100) {
    throw new Error('Add at least one item (maximum 100).');
  }
  const orderItems = body.items.map((item) => {
    const productName = String(item.productName || '').trim();
    const quantity = Number(item.quantity), unitPrice = Number(item.unitPrice), gstRate = Number(item.gstRate ?? 0);
    if (
      !productName ||
      productName.length > 200 ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      quantity > 1000000 ||
      !Number.isFinite(unitPrice) ||
      unitPrice < 0 ||
      unitPrice > 1000000000 ||
      !Number.isFinite(gstRate) ||
      gstRate < 0 ||
      gstRate > 100
    ) {
      throw new Error('Enter valid item names, quantities, prices and GST rates.');
    }
    const subtotal = money(quantity * money(unitPrice)), tax = money(subtotal * gstRate / 100);
    if (item.productId && !ObjectId.isValid(String(item.productId))) throw new Error('Select a valid product');
    return {
      ...(item.productId ? { productId: new ObjectId(String(item.productId)) } : {}),
      itemId: new ObjectId().toHexString(),
      productName,
      quantity,
      unitPrice: money(unitPrice),
      gstRate,
      subtotal,
      tax,
      total: money(subtotal + tax),
      delivered: false,
      deliveredQty: 0,
      installationRequired: false,
      installationStatus: 'not_required',
    };
  });
  const subtotal = money(orderItems.reduce((sum, item) => sum + item.subtotal, 0));
  const taxPrice = money(orderItems.reduce((sum, item) => sum + item.tax, 0));
  const totalPrice = money(subtotal + taxPrice);
  if (!Number.isSafeInteger(Math.round(totalPrice * 100)) || totalPrice <= 0) {
    throw new Error('Order total must be greater than zero.');
  }
  const _id = new ObjectId(createHash('sha256').update(`${employee.id}:${body.requestId}`).digest('hex').slice(0, 24));
  return {
    _id,
    orderNumber: `SO-${_id.toHexString().toUpperCase()}`,
    orderDate: now,
    salesPersonId: String(employee.id),
    salesPersonName: employee.name,
    createdBy: String(employee.id),
    createdByName: employee.name,
    source: 'employee',
    requestId: body.requestId,
    shippingAddress: {
      name,
      phone,
      city: String(customer.city || '').trim().slice(0, 160),
      address: String(customer.address || '').trim().slice(0, 1000),
    },
    orderItems,
    deliveries: [],
    subtotal,
    taxPrice,
    totalPrice,
    paymentMethod: ['cash', 'bank_transfer', 'credit'].includes(body.paymentMethod) ? body.paymentMethod : 'credit',
    workflowStage: 'pending_approval',
    status: 'pending',
    approval: { status: 'pending' },
    notes: String(body.notes || '').trim().slice(0, 2000),
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Stage 2: Admin approves or rejects a pending sales order.
 */
export function applyApproval(order, payload = {}, actor = {}, now = new Date()) {
  const { workflowStage } = computeOrderWorkflow(order);
  if (workflowStage !== 'pending_approval') {
    throw new Error('Only orders awaiting approval can be approved or rejected.');
  }
  const decision = String(payload.decision || '').toLowerCase();
  if (!['approved', 'rejected'].includes(decision)) {
    throw new Error('Decision must be either "approved" or "rejected".');
  }
  const note = String(payload.note || '').trim().slice(0, 1000);
  if (decision === 'rejected' && !note) {
    throw new Error('Please enter a reason for rejecting this sales order.');
  }
  const approval = {
    status: decision,
    byId: String(actor.id || ''),
    byName: String(actor.name || 'Admin'),
    at: now,
    note,
  };
  const nextOrder = { ...order, approval };
  const computed = computeOrderWorkflow(nextOrder);
  return {
    approval,
    workflowStage: computed.workflowStage,
    status: computed.status,
    updatedAt: now,
  };
}

/**
 * Stage 3: Mark selected products as delivered with POD attachment and installation requirement flag.
 */
export function applyDelivery(order, payload = {}, actor = {}, now = new Date()) {
  const { workflowStage } = computeOrderWorkflow(order);
  if (!['approved', 'partially_delivered', 'pending_installation'].includes(workflowStage)) {
    throw new Error('Order must be approved before recording delivery.');
  }
  const existingItems = Array.isArray(order.orderItems) ? order.orderItems : [];
  if (!existingItems.length) throw new Error('This order has no products to deliver.');

  const selected = Array.isArray(payload.items) ? payload.items : [];
  if (!selected.length) throw new Error('Select at least one delivered product.');

  const podUrl = String(payload.podUrl || '').trim();
  if (!isValidAttachmentUrl(podUrl)) {
    throw new Error('Attach a valid Proof of Delivery (POD) photo or PDF.');
  }
  const podName = String(payload.podName || 'POD Attachment').trim().slice(0, 200);
  const deliveredDate = payload.deliveredDate ? String(payload.deliveredDate).trim() : todayIsoDate(now);
  if (!isValidIsoDate(deliveredDate)) throw new Error('Enter a valid delivery date.');
  const challanNo = String(payload.challanNo || '').trim().slice(0, 120);
  const remarks = String(payload.remarks || '').trim().slice(0, 1000);

  const seen = new Set();
  const nextItems = existingItems.map((it) => ({ ...it }));
  const batchItemNames = [];

  for (const entry of selected) {
    const idx = Number(entry?.index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= nextItems.length) {
      throw new Error('One of the selected products is invalid.');
    }
    if (seen.has(idx)) continue;
    seen.add(idx);
    if (nextItems[idx].delivered) {
      throw new Error(`"${nextItems[idx].productName}" is already marked as delivered.`);
    }
    const installationRequired = Boolean(entry.installationRequired);
    nextItems[idx] = {
      ...nextItems[idx],
      delivered: true,
      deliveredQty: Number(nextItems[idx].quantity) || 1,
      deliveredAt: now,
      deliveredDate,
      deliveredById: String(actor.id || ''),
      deliveredBy: String(actor.name || 'Staff'),
      podUrl,
      podName,
      challanNo,
      deliveryRemarks: remarks,
      installationRequired,
      installationStatus: installationRequired ? 'pending' : 'not_required',
    };
    batchItemNames.push(nextItems[idx].productName);
  }

  const batch = {
    batchId: new ObjectId().toHexString(),
    itemIndexes: Array.from(seen),
    itemNames: batchItemNames,
    deliveredDate,
    deliveredAt: now,
    deliveredById: String(actor.id || ''),
    deliveredBy: String(actor.name || 'Staff'),
    podUrl,
    podName,
    challanNo,
    remarks,
  };

  const deliveries = [...(Array.isArray(order.deliveries) ? order.deliveries : []), batch];
  const computed = computeOrderWorkflow({ ...order, orderItems: nextItems });

  return {
    orderItems: nextItems,
    deliveries,
    workflowStage: computed.workflowStage,
    status: computed.status,
    updatedAt: now,
  };
}

/**
 * Stage 4a: Save installation details (Serial Number, Installation Date, AMC Yes/No & 1-5 year auto-calc)
 * and generate installation report number so the report can be printed & signed.
 */
export function applyInstallationDetails(order, payload = {}, actor = {}, now = new Date()) {
  if (!['partially_delivered','pending_installation'].includes(computeOrderWorkflow(order).workflowStage)) throw new Error('Only approved, delivered products can be installed.');
  const existingItems = Array.isArray(order.orderItems) ? order.orderItems : [];
  const entries = Array.isArray(payload.items) ? payload.items : [];
  if (!entries.length) throw new Error('Enter installation details for at least one product.');

  const nextItems = existingItems.map((it) => ({ ...it }));
  const orderSuffix = String(order.orderNumber || order._id || 'ORD').replace(/[^A-Z0-9]/gi, '').slice(-6).toUpperCase();

  for (const entry of entries) {
    const idx = Number(entry?.index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= nextItems.length) {
      throw new Error('Invalid product selected for installation.');
    }
    const item = nextItems[idx];
    if (!item.delivered || !item.installationRequired) {
      throw new Error(`"${item.productName}" is not queued for installation.`);
    }
    if (item.installationStatus === 'completed') {
      throw new Error(`Installation for "${item.productName}" is already finalized.`);
    }

    const serialNumbers = Array.isArray(entry.serialNumbers) ? entry.serialNumbers.map(v => String(v).trim()) : [String(entry.serialNumber || '').trim()];
    if (serialNumbers.length !== Number(item.quantity) || serialNumbers.some(v => !v || v.length > 160) || new Set(serialNumbers.map(v => v.toLowerCase())).size !== serialNumbers.length) throw new Error('Enter one unique serial number per unit of ' + item.productName + '.');
    const otherSerials = nextItems.filter((_, i) => i !== idx).flatMap(other => other.serialNumbers || (other.serialNumber ? String(other.serialNumber).split(',').map(s => s.trim()) : []));
    if (serialNumbers.some(serial => otherSerials.some(other => String(other).toLowerCase() === serial.toLowerCase()))) throw new Error('Serial numbers must be unique across this order.');
    const serialNumber = serialNumbers.join(', ');
    const installationDate = entry.installationDate ? String(entry.installationDate).trim() : todayIsoDate(now);
    if (!isValidIsoDate(installationDate)) {
      throw new Error(`Enter a valid installation date for "${item.productName}".`);
    }
    const installedBy = String(entry.installedBy || actor.name || '').trim().slice(0, 120);
    const siteLocation = String(entry.siteLocation || '').trim().slice(0, 160);
    const installationNotes = String(entry.installationNotes || '').trim().slice(0, 1000);

    const amcEnabled = Boolean(entry.amcEnabled);
    let amcYears = null;
    let amcStartDate = '';
    let amcEndDate = '';
    let amcDays = 0;
    let amcAnnualRate = 0;
    let amcTotalAmount = 0;

    if (amcEnabled) {
      const start = entry.amcStartDate ? String(entry.amcStartDate).trim() : installationDate;
      const calc = calculateAmcPeriod(start, entry.amcYears);
      amcYears = calc.years;
      amcStartDate = calc.startDate;
      amcEndDate = calc.endDate;
      amcDays = calc.totalDays;
      const rate = Number(entry.amcAnnualRate ?? 0);
      if (!Number.isFinite(rate) || rate < 0 || rate > 100000000) {
        throw new Error(`Enter a valid annual AMC amount for "${item.productName}".`);
      }
      amcAnnualRate = money(rate);
      amcTotalAmount = money(amcAnnualRate * amcYears);
    }

    const reportNumber = item.reportNumber || `INST-${orderSuffix}-${idx + 1}`;
    nextItems[idx] = {
      ...item,
      serialNumber,
      serialNumbers,
      installationDate,
      installedBy,
      siteLocation,
      installationNotes,
      amcEnabled,
      amcYears,
      amcStartDate,
      amcEndDate,
      amcDays,
      amcAnnualRate,
      amcTotalAmount,
      reportNumber,
      reportGeneratedAt: now,
      reportGeneratedBy: String(actor.name || 'Staff'),
      installationStatus: 'report_generated',
    };
  }

  const computed = computeOrderWorkflow({ ...order, orderItems: nextItems });
  return {
    orderItems: nextItems,
    workflowStage: computed.workflowStage,
    status: computed.status,
    updatedAt: now,
  };
}

/**
 * Stage 4b (Final): Attach signed installation report & mark installation finalized.
 */
export function applyInstallationFinalize(order, payload = {}, actor = {}, now = new Date()) {
  if (!['partially_delivered','pending_installation'].includes(computeOrderWorkflow(order).workflowStage)) throw new Error('Only approved, delivered products can be installed.');
  const existingItems = Array.isArray(order.orderItems) ? order.orderItems : [];
  const itemIndexes = Array.isArray(payload.itemIndexes) ? payload.itemIndexes.map(Number) : [];
  if (!itemIndexes.length) throw new Error('Select at least one installed product to finalize.');

  const signedReportUrl = String(payload.signedReportUrl || '').trim();
  if (!isValidAttachmentUrl(signedReportUrl)) {
    throw new Error('Attach the signed installation report (photo or PDF) to finalize.');
  }
  const signedReportName = String(payload.signedReportName || 'Signed Installation Report').trim().slice(0, 200);
  const customerSignatory = String(payload.customerSignatory || '').trim().slice(0, 160);
  const finalizeRemarks = String(payload.finalizeRemarks || '').trim().slice(0, 1000);

  const nextItems = existingItems.map((it) => ({ ...it }));
  const finalizedItems = [];

  for (const idx of new Set(itemIndexes)) {
    if (!Number.isInteger(idx) || idx < 0 || idx >= nextItems.length) {
      throw new Error('Invalid product selected for finalization.');
    }
    const item = nextItems[idx];
    if (!item.delivered || !item.installationRequired) {
      throw new Error(`"${item.productName}" does not require installation.`);
    }
    if (!item.serialNumber || !item.reportNumber || item.installationStatus !== 'report_generated') {
      throw new Error(`Save serial number & installation details for "${item.productName}" before finalizing.`);
    }
    if (item.installationStatus === 'completed') {
      throw new Error(`Installation for "${item.productName}" is already completed.`);
    }
    nextItems[idx] = {
      ...item,
      signedReportUrl,
      signedReportName,
      customerSignatory,
      finalizeRemarks,
      installationStatus: 'completed',
      installationCompletedAt: now,
      installationCompletedById: String(actor.id || ''),
      installationCompletedBy: String(actor.name || 'Staff'),
    };
    finalizedItems.push(nextItems[idx]);
  }

  const computed = computeOrderWorkflow({ ...order, orderItems: nextItems });
  return {
    orderItems: nextItems,
    finalizedItems,
    workflowStage: computed.workflowStage,
    status: computed.status,
    updatedAt: now,
  };
}

export function targetActualPipeline(metric, start, end, employeeId) {
  const date = { $convert: { input: { $ifNull: ['$orderDate', '$createdAt'] }, to: 'date', onError: null, onNull: null } };
  const conditions = [
    { $gte: [date, start] }, { $lt: [date, end] },
    ...['$status', '$approvalStatus', '$workflowStage'].map(field => ({
      $not: [{ $in: [{ $toLower: { $ifNull: [field, ''] } }, ['cancelled', 'canceled', 'rejected']] }],
    })),
  ];
  if (employeeId) conditions.push({ $eq: [{ $convert: { input: '$salesPersonId', to: 'string', onError: '', onNull: '' } }, String(employeeId)] });
  const pipeline = [{ $match: { $expr: { $and: conditions } } }];
  if (metric === 'clients') return [...pipeline, { $group: { _id: { $ifNull: ['$user', '$shippingAddress.phone'] } } }, { $match: { _id: { $nin: [null, ''] } } }, { $count: 'n' }];
  return [...pipeline, { $group: { _id: null, total: { $sum: { $ifNull: ['$totalPrice', '$subtotal'] } } } }];
}
