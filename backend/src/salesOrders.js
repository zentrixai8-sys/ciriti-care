import { createHash } from 'node:crypto';
import { ObjectId } from 'mongodb';

const money = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
export function buildEmployeeOrder(body, employee, now = new Date()) {
  if (typeof body.requestId !== 'string' || !/^[a-zA-Z0-9-]{16,80}$/.test(body.requestId)) throw new Error('Invalid order request. Please reopen the form.');
  const customer = body.customer || {};
  const name = String(customer.name || '').trim();
  const phone = String(customer.phone || '').replace(/\D/g, '');
  if (!name || name.length > 160 || phone.length < 10 || phone.length > 15) throw new Error('Enter a customer name and valid phone number.');
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 100) throw new Error('Add at least one item (maximum 100).');
  const orderItems = body.items.map((item) => {
    const productName = String(item.productName || '').trim();
    const quantity = Number(item.quantity), unitPrice = Number(item.unitPrice), gstRate = Number(item.gstRate ?? 0);
    if (!productName || productName.length > 200 || !Number.isFinite(quantity) || quantity <= 0 || quantity > 1000000 || !Number.isFinite(unitPrice) || unitPrice < 0 || unitPrice > 1000000000 || !Number.isFinite(gstRate) || gstRate < 0 || gstRate > 100) throw new Error('Enter valid item names, quantities, prices and GST rates.');
    const subtotal = money(quantity * money(unitPrice)), tax = money(subtotal * gstRate / 100);
    if (item.productId && !ObjectId.isValid(String(item.productId))) throw new Error('Select a valid product');
    return { ...(item.productId ? { productId: new ObjectId(String(item.productId)) } : {}), productName, quantity, unitPrice: money(unitPrice), gstRate, subtotal, tax, total: money(subtotal + tax) };
  });
  const subtotal = money(orderItems.reduce((sum, item) => sum + item.subtotal, 0));
  const taxPrice = money(orderItems.reduce((sum, item) => sum + item.tax, 0));
  const totalPrice = money(subtotal + taxPrice);
  if (!Number.isSafeInteger(Math.round(totalPrice * 100)) || totalPrice <= 0) throw new Error('Order total must be greater than zero.');
  const _id = new ObjectId(createHash('sha256').update(`${employee.id}:${body.requestId}`).digest('hex').slice(0, 24));
  return {
    _id, orderNumber: `SO-${_id.toHexString().toUpperCase()}`, orderDate: now,
    salesPersonId: String(employee.id), salesPersonName: employee.name,
    createdBy: String(employee.id), source: 'employee', requestId: body.requestId,
    shippingAddress: { name, phone, city: String(customer.city || '').trim().slice(0, 160), address: String(customer.address || '').trim().slice(0, 1000) },
    orderItems, subtotal, taxPrice, totalPrice,
    paymentMethod: ['cash', 'bank_transfer', 'credit'].includes(body.paymentMethod) ? body.paymentMethod : 'credit',
    status: 'pending', notes: String(body.notes || '').trim().slice(0, 2000), createdAt: now, updatedAt: now,
  };
}

export function targetActualPipeline(metric, start, end, employeeId) {
  const date = { $convert: { input: { $ifNull: ['$orderDate', '$createdAt'] }, to: 'date', onError: null, onNull: null } };
  const conditions = [
    { $gte: [date, start] }, { $lt: [date, end] },
    { $not: [{ $in: [{ $toLower: { $ifNull: ['$status', ''] } }, ['cancelled', 'canceled']] }] },
  ];
  if (employeeId) conditions.push({ $eq: [{ $convert: { input: '$salesPersonId', to: 'string', onError: '', onNull: '' } }, String(employeeId)] });
  const pipeline = [{ $match: { $expr: { $and: conditions } } }];
  if (metric === 'clients') return [...pipeline, { $group: { _id: { $ifNull: ['$user', '$shippingAddress.phone'] } } }, { $match: { _id: { $nin: [null, ''] } } }, { $count: 'n' }];
  return [...pipeline, { $group: { _id: null, total: { $sum: { $ifNull: ['$totalPrice', '$subtotal'] } } } }];
}
