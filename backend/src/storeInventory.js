import { createHash } from 'node:crypto';

export const STORE_MOVEMENT_TYPES = ['inward', 'outward', 'issue', 'return', 'consume', 'damage', 'supplier_return', 'transfer', 'reserve', 'release', 'adjust', 'purchase_order', 'purchase_cancel'];
export const storeToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
const key = value => createHash('sha256').update(value).digest('hex').slice(0, 32);
const normal = value => String(value || '').trim().toLowerCase();
const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
const text = (body, field, max = 250) => {
  const result = String(body?.[field] ?? '').trim();
  if (result.length > max) fail(`${field} must be ${max} characters or fewer.`);
  return result;
};
const whole = (value, label, minimum = 0, maximum = 1e9) => {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < minimum || number > maximum) fail(`Enter a valid whole ${label}.`);
  return number;
};
const validDay = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= '1900-01-01' && value <= '9998-12-31' && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const safeUrl = value => { try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; } catch { return false; } };

export function validateStoreItem(body) {
  const item = Object.fromEntries(['name', 'sku', 'category', 'unit', 'location', 'brand', 'supplierName', 'supplierPhone', 'productId'].map(field => [field, text(body, field)]));
  item.sku = item.sku.toUpperCase(); item.unit ||= 'Nos'; item.location ||= 'Main Store';
  item.minStock = whole(body?.minStock ?? 0, 'minimum stock');
  item.targetStock = whole(body?.targetStock ?? Math.max(item.minStock * 2, item.minStock + 1), 'target stock', 1);
  if (!item.name || !item.sku) fail('Item name and SKU are required.');
  if (item.targetStock <= item.minStock) fail('Target stock must be greater than minimum stock.');
  item.purchasePrice = Number(body?.purchasePrice ?? 0);
  if (!Number.isFinite(item.purchasePrice) || item.purchasePrice < 0 || item.purchasePrice > 1e9) fail('Enter a valid purchase price.');
  item.purchasePrice = Math.round(item.purchasePrice * 100) / 100;
  item.tracking = text(body, 'tracking', 20) || 'quantity';
  if (!['quantity', 'serial', 'batch'].includes(item.tracking)) fail('Select quantity, serial or batch tracking.');
  if (item.productId && !/^[a-f\d]{24}$/i.test(item.productId)) fail('Select a valid linked product.');
  if (item.supplierPhone && !/^\+?[\d ()-]{7,30}$/.test(item.supplierPhone)) fail('Enter a valid supplier phone.');
  item.imageUrl = text(body, 'imageUrl', 4000);
  if (item.imageUrl && !safeUrl(item.imageUrl)) fail('Use a secure HTTPS item image.');
  return item;
}

export function validateStockMovement(body) {
  const movement = Object.fromEntries(['requestId', 'type', 'reference', 'recipient', 'engineerId', 'location', 'toLocation', 'batchNumber', 'expiryDate', 'source', 'referenceKind', 'referenceId', 'purchaseOrderId', 'expectedDate'].map(field => [field, text(body, field, field === 'requestId' ? 80 : 250)]));
  movement.notes = text(body, 'notes', 2000); movement.attachmentUrl = text(body, 'attachmentUrl', 4000);
  movement.quantity = whole(body?.quantity, 'quantity', ['adjust', 'purchase_cancel'].includes(movement.type) ? 0 : 1);
  movement.serialNumbers = Array.isArray(body?.serialNumbers) ? body.serialNumbers.map(value => String(value).trim()) : [];
  if (movement.serialNumbers.length > 1000 || movement.serialNumbers.some(value => !value || value.length > 160) || new Set(movement.serialNumbers.map(normal)).size !== movement.serialNumbers.length) fail('Enter up to 1,000 distinct serial numbers.');
  if (!/^[a-zA-Z0-9-]{16,80}$/.test(movement.requestId) || !STORE_MOVEMENT_TYPES.includes(movement.type)) fail('Select a movement type and reopen the form if needed.');
  if (!movement.reference) fail('A reference or reason is required.');
  if (body?.workshopIndentAt) {
    const indentAt = new Date(body.workshopIndentAt);
    if (movement.type !== 'outward' || movement.referenceKind !== 'workshop' || !Number.isFinite(indentAt.getTime())) fail('Select a valid workshop indent for Stock OUT.');
    movement.workshopIndentAt = indentAt.toISOString();
  }
  if (body?.serviceRequestKey) {
    const key = text(body, 'serviceRequestKey', 40);
    if (movement.type !== 'outward' || movement.referenceKind !== 'service' || !/^[a-f\d-]{24,36}$/i.test(key)) fail('Select a valid service material request for Stock OUT.');
    movement.serviceRequestKey = key;
  }
  if (['outward', 'issue'].includes(movement.type) && (body?.challan || movement.workshopIndentAt || movement.serviceRequestKey)) {
    if (!movement.recipient) fail('Enter the dispatch recipient.');
    const input = body.challan || {};
    const unitPrice = input.unitPrice === '' || input.unitPrice == null ? undefined : Number(input.unitPrice);
    if (unitPrice !== undefined && (!Number.isFinite(unitPrice) || unitPrice < 0 || unitPrice > 1e9)) fail('Enter a valid challan unit price.');
    movement.challan = {
      customerName: text(input, 'customerName'),
      address: text(input, 'address', 1000),
      customerPhone: text(input, 'customerPhone', 40),
      receiverName: text(input, 'receiverName'),
      receiverPhone: text(input, 'receiverPhone', 40),
      ...(unitPrice === undefined ? {} : { unitPrice: Math.round(unitPrice * 100) / 100 }),
    };
  }
  if (['issue', 'return', 'consume'].includes(movement.type) && !movement.recipient) fail('Select who the stock is issued to / returned by.');
  if (movement.type === 'purchase_order' && !movement.recipient) fail('Enter the supplier name.');
  if (movement.engineerId && !/^[a-f\d]{24}$/i.test(movement.engineerId)) fail('Select a valid engineer.');
  if (!['', 'store', 'engineer', 'damaged'].includes(movement.source)) fail('Select a valid source.');
  if (movement.type === 'damage' && !['', 'store', 'engineer'].includes(movement.source)) fail('Damage can only be recorded from store or engineer stock.');
  if (movement.type === 'supplier_return' && !['', 'store', 'damaged'].includes(movement.source)) fail('Select store or damaged stock for a supplier return.');
  if (movement.expiryDate && !validDay(movement.expiryDate)) fail('Enter a valid expiry date.');
  if (movement.expectedDate && !validDay(movement.expectedDate)) fail('Enter a valid expected receipt date.');
  if (!['', 'manual', 'order', 'service', 'workshop'].includes(movement.referenceKind)) fail('Select a valid reference type.');
  if (movement.referenceKind && movement.referenceKind !== 'manual' && !/^[a-f\d]{24}$/i.test(movement.referenceId)) fail('Select the linked order or service call.');
  if (movement.attachmentUrl && !safeUrl(movement.attachmentUrl)) fail('Attach a secure HTTPS photo or document.');
  if (movement.type === 'transfer' && (!movement.toLocation || normal(movement.toLocation) === normal(movement.location))) fail('Select a different destination location.');
  if (movement.type === 'adjust') {
    movement.expectedRevision = whole(body?.expectedRevision, 'record revision');
    if (!movement.notes) fail('A physical-count adjustment reason is required.');
  }
  if (movement.type === 'purchase_cancel' && !movement.purchaseOrderId) fail('Select a pending purchase order.');
  return movement;
}

function bucketId(bucket) { return key([normal(bucket.location), normal(bucket.batchNumber), bucket.expiryDate || '', normal(bucket.serialNumber)].join('\u0000')); }
function addBuckets(target, allocation, location) {
  for (const part of allocation) {
    const bucket = { location, batchNumber: part.batchNumber || '', expiryDate: part.expiryDate || '', serialNumber: part.serialNumber || '', quantity: part.quantity, reserved: 0 };
    const id = bucketId(bucket);
    if (target[id]) target[id].quantity += bucket.quantity; else target[id] = bucket;
  }
}
const expired = (bucket, today) => !!bucket.expiryDate && bucket.expiryDate < today;
const sum = buckets => Object.values(buckets || {}).reduce((total, bucket) => total + bucket.quantity, 0);
function takeBuckets(buckets, quantity, movement, today, { allowExpired = false, reserve = false, anyLocation = false } = {}) {
  let remaining = quantity;
  const wanted = new Set(movement.serialNumbers.map(normal));
  const entries = Object.entries(buckets).filter(([, bucket]) => (anyLocation || normal(bucket.location) === normal(movement.location)) && (!movement.batchNumber || normal(bucket.batchNumber) === normal(movement.batchNumber)) && (!movement.expiryDate || bucket.expiryDate === movement.expiryDate) && (!wanted.size || wanted.has(normal(bucket.serialNumber))) && (allowExpired || !expired(bucket, today)))
    .sort(([a, x], [b, y]) => (x.expiryDate || '9999').localeCompare(y.expiryDate || '9999') || a.localeCompare(b));
  const allocation = [];
  for (const [id, bucket] of entries) {
    const amount = Math.min(remaining, bucket.quantity - (bucket.reserved || 0));
    if (amount <= 0) continue;
    allocation.push({ ...bucket, quantity: amount, bucketId: id });
    if (reserve) bucket.reserved = (bucket.reserved || 0) + amount; else bucket.quantity -= amount;
    remaining -= amount;
    if (!remaining) break;
  }
  if (remaining) fail('Insufficient stock at this location, or the selected serial/batch is unavailable, reserved or expired.', 409);
  return allocation;
}
function stateOf(record) {
  const state = { buckets: structuredClone(record.buckets || {}), holders: structuredClone(record.holders || {}), damaged: structuredClone(record.damaged || {}), reservations: structuredClone(record.reservations || {}), serialRegistry: structuredClone(record.serialRegistry || {}), purchaseOrders: structuredClone(record.purchaseOrders || []) };
  if (!Object.keys(state.buckets).length && record.quantity > 0) addBuckets(state.buckets, [{ quantity: record.quantity }], record.location || 'Main Store');
  return state;
}
export function summarizeStoreItem(record, today = storeToday()) {
  const state = stateOf(record);
  const quantity = sum(state.buckets), reservedQuantity = Object.values(state.buckets).reduce((n, b) => n + (b.reserved || 0), 0);
  const expiredQuantity = Object.values(state.buckets).filter(b => expired(b, today)).reduce((n, b) => n + b.quantity, 0);
  const availableQuantity = Object.values(state.buckets).filter(b => !expired(b, today)).reduce((n, b) => n + b.quantity - (b.reserved || 0), 0);
  const pendingQuantity = state.purchaseOrders.filter(order => ['ordered', 'part_received'].includes(order.status)).reduce((n, order) => n + order.quantity - order.received, 0);
  const minStock = Number(record.minStock) || 0, targetStock = Number(record.targetStock) || Math.max(minStock * 2, minStock + 1);
  return { quantity, reservedQuantity, availableQuantity, expiredQuantity, pendingQuantity,
    engineerQuantity: Object.values(state.holders).reduce((n, holder) => n + sum(holder.buckets), 0), damagedQuantity: sum(state.damaged),
    stockStatus: availableQuantity === 0 ? 'out' : availableQuantity <= minStock ? 'low' : availableQuantity < targetStock ? 'medium' : 'high',
    targetStock, reorderQuantity: Math.max(0, targetStock - availableQuantity - pendingQuantity), stockValue: Math.round(quantity * (Number(record.purchasePrice) || 0) * 100) / 100,
  };
}
const fingerprint = movement => key(JSON.stringify(Object.fromEntries(Object.entries(movement).filter(([name]) => name !== 'referenceLabel').sort(([a], [b]) => a.localeCompare(b)))));

export function applyStockMovement(record, raw, actorId, actorName = '', now = new Date()) {
  const movement = { ...raw, serialNumbers: [...raw.serialNumbers] }, today = storeToday(now), before = summarizeStoreItem(record, today), state = stateOf(record);
  const location = movement.location || record.location || 'Main Store'; movement.location = location;
  const holderKey = key(movement.engineerId || normal(movement.recipient));
  const serialKey = serial => key(normal(serial));
  const track = record.tracking || 'quantity';
  const type = movement.type;
  if (track !== 'serial' && movement.serialNumbers.length) fail('This item is not tracked by serial number.');
  if (track !== 'batch' && (movement.batchNumber || movement.expiryDate)) fail('Batch and expiry fields require batch tracking.');
  if (type === 'transfer' && normal(location) === normal(movement.toLocation)) fail('Source and destination locations must differ.');
  const holder = () => { const current = state.holders[holderKey]; if (!current) fail('No issued stock is held by this engineer.', 409); return current; };
  let allocations = [];
  const registry = (status, parts = allocations, destination = location) => { for (const part of parts) if (part.serialNumber) state.serialRegistry[serialKey(part.serialNumber)] = { serialNumber: part.serialNumber, status, location: destination, updatedAt: now }; };
  if (track === 'serial' && !['purchase_order', 'purchase_cancel'].includes(type) && movement.serialNumbers.length !== movement.quantity) fail('Enter one distinct serial number for each unit.');
  if (type === 'inward') {
    if (track === 'batch' && (!movement.batchNumber || !movement.expiryDate)) fail('Batch number and expiry date are required.');
    if (movement.expiryDate && movement.expiryDate < today) fail('New inward stock cannot already be expired.');
    if (track === 'serial') for (const serial of movement.serialNumbers) if (state.serialRegistry[serialKey(serial)] && state.serialRegistry[serialKey(serial)].status !== 'supplier_return') fail(`Serial ${serial} has already been registered. Use the return process for issued stock.`, 409);
    allocations = track === 'serial' ? movement.serialNumbers.map(serialNumber => ({ serialNumber, quantity: 1 })) : [{ batchNumber: movement.batchNumber, expiryDate: movement.expiryDate, quantity: movement.quantity }];
    if (movement.purchaseOrderId) {
      const order = state.purchaseOrders.find(order => order.id === movement.purchaseOrderId && ['ordered', 'part_received'].includes(order.status));
      if (!order || movement.quantity > order.quantity - order.received) fail('Receipt exceeds the pending purchase-order quantity, or the order is closed.', 409);
      order.received += movement.quantity; order.status = order.received === order.quantity ? 'received' : 'part_received';
    }
    addBuckets(state.buckets, allocations, location); registry('available');
  } else if (['issue', 'outward', 'reserve', 'transfer'].includes(type)) {
    if (type === 'reserve' && (movement.referenceKind !== 'order' || !movement.referenceId)) fail('A linked Sales Order is required to reserve stock.');
    const reservationId = key(movement.referenceId || movement.reference);
    const reservation = state.reservations[reservationId];
    if (type === 'outward' && movement.referenceKind === 'order' && reservation && reservation.quantity > 0) {
      let needed = movement.quantity;
      for (const [id, held] of Object.entries(reservation.allocations)) {
        const bucket = state.buckets[id];
        if (!bucket || normal(bucket.location) !== normal(location) || (movement.serialNumbers.length && !movement.serialNumbers.map(normal).includes(normal(bucket.serialNumber))) || (movement.batchNumber && normal(bucket.batchNumber) !== normal(movement.batchNumber))) continue;
        if (expired(bucket, today)) fail('Reserved stock has expired. Release it before selecting another batch.', 409);
        const amount = Math.min(needed, held);
        if (!amount) continue;
        allocations.push({ ...bucket, quantity: amount, bucketId: id }); bucket.reserved -= amount; bucket.quantity -= amount; reservation.allocations[id] -= amount; reservation.quantity -= amount; needed -= amount;
        if (!needed) break;
      }
      if (needed) fail('This order does not have enough reserved stock at the selected location.', 409);
    } else {
      allocations = takeBuckets(state.buckets, movement.quantity, movement, today, { reserve: type === 'reserve' });
    }
    if (type === 'issue') {
      state.holders[holderKey] ||= { name: movement.recipient, engineerId: movement.engineerId, buckets: {} };
      addBuckets(state.holders[holderKey].buckets, allocations, 'Engineer stock'); registry('issued', allocations, movement.recipient);
    }
    if (type === 'outward') registry('dispatched');
    if (type === 'reserve') {
      state.reservations[reservationId] ||= { orderId: movement.referenceId, reference: movement.reference, quantity: 0, allocations: {} };
      const saved = state.reservations[reservationId]; saved.quantity += movement.quantity;
      for (const allocation of allocations) saved.allocations[allocation.bucketId] = (saved.allocations[allocation.bucketId] || 0) + allocation.quantity;
      registry('reserved');
    }
    if (type === 'transfer') { addBuckets(state.buckets, allocations, movement.toLocation); registry('available', allocations, movement.toLocation); }
  } else if (type === 'release') {
    const reservation = state.reservations[key(movement.referenceId || movement.reference)];
    if (!reservation || reservation.quantity < movement.quantity) fail('Not enough reserved quantity for this order.', 409);
    let needed = movement.quantity;
    for (const [id, held] of Object.entries(reservation.allocations)) {
      const bucket = state.buckets[id];
      if (!bucket || normal(bucket.location) !== normal(location) || (movement.serialNumbers.length && !movement.serialNumbers.map(normal).includes(normal(bucket.serialNumber)))) continue;
      const amount = Math.min(needed, held); if (!amount) continue;
      allocations.push({ ...bucket, quantity: amount }); bucket.reserved -= amount; reservation.allocations[id] -= amount; reservation.quantity -= amount; needed -= amount;
      if (!needed) break;
    }
    if (needed) fail('Not enough reserved stock at this location.', 409);
    registry('available');
  } else if (['return', 'consume'].includes(type)) {
    allocations = takeBuckets(holder().buckets, movement.quantity, movement, today, { anyLocation: true, allowExpired: type === 'return' });
    if (type === 'return') { addBuckets(state.buckets, allocations, location); registry('available'); } else registry('consumed', allocations, movement.recipient);
  } else if (type === 'damage' || type === 'supplier_return') {
    const origin = type === 'damage' ? movement.source === 'engineer' ? holder().buckets : state.buckets : movement.source === 'store' ? state.buckets : state.damaged;
    allocations = takeBuckets(origin, movement.quantity, movement, today, { anyLocation: movement.source === 'engineer', allowExpired: true });
    if (type === 'damage') { addBuckets(state.damaged, allocations, location); registry('damaged'); } else registry('supplier_return');
  } else if (type === 'purchase_order') {
    if (movement.expectedDate && movement.expectedDate < today) fail('Expected receipt date cannot be in the past.');
    state.purchaseOrders.push({ id: movement.requestId, supplier: movement.recipient, reference: movement.reference, quantity: movement.quantity, received: 0, expectedDate: movement.expectedDate, status: 'ordered', createdAt: now, createdByName: actorName });
  } else if (type === 'purchase_cancel') {
    const purchase = state.purchaseOrders.find(order => order.id === movement.purchaseOrderId && ['ordered', 'part_received'].includes(order.status));
    if (!purchase) fail('This purchase order is already closed.', 409);
    purchase.status = 'cancelled'; purchase.cancelledAt = now;
  } else if (type === 'adjust') {
    if (movement.expectedRevision !== (record.stockRevision || 0)) fail('Stock changed since this count was opened. Reload before entering the physical count.', 409);
    if (track === 'batch' && (!movement.batchNumber || !movement.expiryDate)) fail('Select the batch and expiry date being counted.');
    const matching = Object.entries(state.buckets).filter(([, b]) => normal(b.location) === normal(location) && (track !== 'batch' || (normal(b.batchNumber) === normal(movement.batchNumber) && b.expiryDate === movement.expiryDate)));
    if (track === 'serial') {
      const actual = new Set(movement.serialNumbers.map(normal));
      for (const [id, bucket] of matching) {
        if (!actual.has(normal(bucket.serialNumber))) { if (bucket.reserved) fail('Physical count cannot remove reserved serial numbers.', 409); allocations.push({ ...bucket }); bucket.quantity = 0; registry('count_missing', [{ ...bucket }]); }
      }
      for (const serialNumber of movement.serialNumbers) {
        const found = matching.find(([, b]) => normal(b.serialNumber) === normal(serialNumber) && b.quantity > 0);
        if (found) continue;
        const existing = state.serialRegistry[serialKey(serialNumber)];
        if (existing && !(existing.status === 'count_missing' && normal(existing.location) === normal(location))) fail(`Serial ${serialNumber} belongs to another stock state/location. Use transfer or return.`, 409);
        addBuckets(state.buckets, [{ serialNumber, quantity: 1 }], location); registry('available', [{ serialNumber }]);
      }
    } else {
      const current = matching.reduce((n, [, b]) => n + b.quantity, 0), reserved = matching.reduce((n, [, b]) => n + (b.reserved || 0), 0);
      if (movement.quantity < reserved) fail('Physical stock cannot be lower than reserved stock. Release reservations first.', 409);
      if (movement.quantity > current) addBuckets(state.buckets, [{ quantity: movement.quantity - current, batchNumber: movement.batchNumber, expiryDate: movement.expiryDate }], location);
      else if (movement.quantity < current) allocations = takeBuckets(state.buckets, current - movement.quantity, movement, today, { allowExpired: true });
    }
  }
  const after = summarizeStoreItem({ ...record, ...state }, today);
  if (after.quantity > 1e12 || after.quantity < 0 || after.reservedQuantity > after.quantity || Object.values(state.buckets).some(b => b.quantity < 0 || b.reserved < 0 || b.reserved > b.quantity)) fail('Stock balance limit exceeded.', 409);
  if (Object.keys(state.buckets).length > 10000 || Object.keys(state.serialRegistry).length > 30000) fail('Tracking capacity reached for this item. Contact the administrator.');
  const event = { ...movement, allocations: allocations.map(({ quantity, serialNumber, batchNumber, expiryDate, location: sourceLocation }) => ({ quantity, serialNumber: serialNumber || '', batchNumber: batchNumber || '', expiryDate: expiryDate || '', location: sourceLocation || location })),
    delta: after.quantity - before.quantity, beforeQuantity: before.quantity, afterQuantity: after.quantity, afterAvailable: after.availableQuantity,
    fingerprint: fingerprint(raw), createdAt: now, createdBy: actorId, createdByName: actorName,
  };
  if (movement.challan) event.challan = { ...movement.challan, itemName: record.name, sku: record.sku, unit: record.unit };
  return { state: { ...state, ...(type === 'adjust' ? { importWarning: '', importReconciledAt: now } : {}), quantity: after.quantity, reservedQuantity: after.reservedQuantity, engineerQuantity: after.engineerQuantity, damagedQuantity: after.damagedQuantity, hasStockActivity: !!record.hasStockActivity || !['purchase_order', 'purchase_cancel'].includes(type), stockRevision: (record.stockRevision || 0) + 1, updatedAt: now }, event };
}

export async function recordStockMovement(col, id, movement, actor, actorName = '') {
  for (let attempt = 0; attempt < 4; attempt++) {
    const projection = Object.fromEntries(['name', 'sku', 'category', 'unit', 'location', 'brand', 'tracking', 'supplierName', 'supplierPhone', 'purchasePrice', 'minStock', 'targetStock', 'quantity', 'hasStockActivity', 'stockRevision', 'buckets', 'holders', 'damaged', 'reservations', 'serialRegistry', 'purchaseOrders'].map(field => [field, 1]));
    const record = await col.findOne({ _id: id }, { projection: { ...projection, movements: { $elemMatch: { requestId: movement.requestId } } } });
    if (!record) fail('Item not found.', 404);
    if (record.movements?.length) {
      const previous = record.movements[0];
      if (previous.fingerprint ? previous.fingerprint !== fingerprint(movement) : ['type', 'quantity', 'reference', 'recipient', 'notes'].some(field => previous[field] !== movement[field])) fail('This entry was already recorded with different details. Close the form and check history.', 409);
      return { ...summarizeStoreItem(record), movement: previous, duplicate: true };
    }
    const { state, event } = applyStockMovement(record, movement, actor, actorName);
    const result = await col.updateOne({ _id: id, stockRevision: Object.hasOwn(record, 'stockRevision') ? record.stockRevision : { $exists: false }, quantity: record.quantity, 'movements.requestId': { $ne: movement.requestId } }, { $set: state, $push: { movements: event } });
    if (result.matchedCount) return { ...summarizeStoreItem({ ...record, ...state }), movement: event, duplicate: false };
  }
  fail('Stock changed while saving. Reload and try again.', 409);
}
