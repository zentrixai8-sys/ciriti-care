import { ObjectId } from 'mongodb';
import { amcDay, amcToday } from './amcManagement.js';

const customers = process.env.MONGODB_CUSTOMERS_COLLECTION || 'customers';
const orders = process.env.MONGODB_SO_COLLECTION || 'orders';
const equipment = 'customerequipments';
const string = input => ({ $trim: { input: { $convert: { input, to: 'string', onError: '', onNull: '' } } } });
const first = (...fields) => ({ $arrayElemAt: [{ $filter: { input: fields, cond: { $ne: [string('$$this'), ''] } } }, 0] });
const literal = value => String(value || '').trim().slice(0, 160).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };

export function callReference(value, label) {
  if (value == null || value === '') return null;
  if (typeof value !== 'string' || !ObjectId.isValid(value)) fail(`Select a valid ${label}.`);
  return new ObjectId(value);
}

export function callCoverage(record, today = amcToday()) {
  const type = String(record.contractType || '').trim();
  const startDate = amcDay(record.startDate), endDate = amcDay(record.endDate);
  const known = /^(?:AMC|Value AMC|CMC|Value CMC|Warranty|Extended Warranty)$/i.test(type);
  let coverageStatus = 'unknown', coverageLabel = 'Coverage not recorded';
  if (known) {
    const warranty = /warranty/i.test(type), name = warranty ? 'Warranty' : type.toUpperCase();
    if (startDate && endDate && startDate > endDate) coverageLabel = `${name}: check validity dates`;
    else if (endDate && endDate < today) { coverageStatus = 'expired'; coverageLabel = `${name} expired`; }
    else if (startDate && startDate > today) { coverageStatus = 'upcoming'; coverageLabel = `${name} starts ${startDate}`; }
    else if (startDate && endDate) { coverageStatus = 'active'; coverageLabel = warranty ? 'Under warranty' : `Under ${name}`; }
    else coverageLabel = `${name}: dates unavailable`;
  }
  return { contractType: type, startDate, endDate, coverageStatus, coverageLabel, coverageCheckedOn: today };
}

export function callCustomerPipeline(query = '') {
  const q = literal(query);
  const rawMatch = q
    ? { $match: { $or: ['hospitalName', 'name', 'fullName', 'contactPerson', 'mobile', 'phone', 'city'].map(key => ({ [key]: { $regex: q, $options: 'i' } })) } }
    : null;
  return [
    ...(rawMatch ? [rawMatch] : []),
    { $project: {
      name: string(first('$hospitalName', '$name', '$fullName', '')),
      contactPerson: string(first('$contactPerson', '$fullName', '')),
      phone: string(first('$mobile', '$phone', '')), city: string(first('$city', '')),
    } },
    { $match: { name: { $ne: '' } } },
    { $sort: { name: 1, _id: 1 } }, { $limit: 20 },
  ];
}

export function callEquipmentPipeline({ serialNumber = '', customerId, equipmentId, exact = false } = {}) {
  const q = literal(serialNumber);
  const customer = callReference(customerId, 'customer');
  const id = callReference(equipmentId, 'equipment');
  const snFilter = q
    ? { serialNumber: { $regex: exact ? `^${q}$` : q, $options: 'i' } }
    : { serialNumber: { $nin: ['', null] } };
  const custFilter = customer
    ? { $or: [{ customerId: customer }, { customerId: String(customer) }] }
    : null;
  const pipeline = [
    ...(id ? [{ $match: { _id: id } }] : []),
    ...(custFilter ? [{ $match: custFilter }] : []),
    { $match: snFilter },
    { $project: {
      customerId: 1, hospitalName: 1, contactPerson: 1, phone: 1, mobile: 1, amcContactNumber: 1, salesOrderId: 1,
      equipmentName: string(first('$equipment', '$equipmentName', '')), brand: string(first('$make', '$brand', '')),
      serialNumber: string('$serialNumber'), contractType: 1, startDate: 1, endDate: 1,
      _exact: { $cond: [{ $eq: [{ $toLower: string('$serialNumber') }, String(serialNumber).trim().toLowerCase()] }, 1, 0] },
    } },
    { $sort: { _exact: -1, serialNumber: 1, _id: 1 } },
    { $limit: 21 },
    { $lookup: { from: customers, let: { id: string('$customerId'), hospital: { $toLower: string('$hospitalName') } }, pipeline: [
      { $match: { $expr: { $or: [
        { $and: [{ $ne: ['$$id', ''] }, { $eq: [string('$_id'), '$$id'] }] },
        { $and: [{ $eq: ['$$id', ''] }, { $ne: ['$$hospital', ''] }, { $eq: [{ $toLower: string(first('$hospitalName', '$name', '$fullName', '')) }, '$$hospital'] }] },
      ] } } }, { $limit: 2 }, { $project: { hospitalName: 1, name: 1, fullName: 1, contactPerson: 1, mobile: 1, phone: 1, address: 1, email: 1 } },
    ], as: '_customers' } },
    { $set: { _customer: { $cond: [{ $eq: [{ $size: '$_customers' }, 1] }, { $arrayElemAt: ['$_customers', 0] }, {}] } } },
    { $lookup: { from: orders, localField: 'salesOrderId', foreignField: '_id', pipeline: [{ $project: { 'shippingAddress.phone': 1, 'shippingAddress.name': 1 } }, { $limit: 1 }], as: '_orders' } },
    { $project: {
      customerId: string(first('$_customer._id', '$customerId', '')),
      customerName: string(first('$_customer.hospitalName', '$_customer.name', '$_customer.fullName', '$hospitalName', { $arrayElemAt: ['$_orders.shippingAddress.name', 0] }, '')),
      contactPerson: string(first('$contactPerson', '$_customer.contactPerson', '$_customer.fullName', '')),
      customerAddress: string('$_customer.address'),
      customerEmail: string('$_customer.email'),
      phone: string(first('$amcContactNumber', '$phone', '$mobile', '$_customer.mobile', '$_customer.phone', { $arrayElemAt: ['$_orders.shippingAddress.phone', 0] }, '')),
      equipmentName: 1, brand: 1, serialNumber: 1, contractType: 1, startDate: 1, endDate: 1, _exact: 1,
    } },
  ];
  return pipeline;
}

export async function findCallCustomers(db, query) {
  const rows = await db.collection(customers).aggregate(callCustomerPipeline(query)).toArray();
  return rows.map(row => ({ ...row, _id: String(row._id) }));
}

export async function findCallEquipment(db, query = {}, today = amcToday()) {
  const records = await db.collection(equipment).aggregate(callEquipmentPipeline(query)).toArray();
  const rows = records.map(({ _exact, ...row }) => ({ ...row, _id: String(row._id), customerId: ObjectId.isValid(String(row.customerId || '')) ? String(row.customerId) : '', ...callCoverage(row, today) }));
  const exactRows = rows.filter(row => row.serialNumber.toLowerCase() === String(query.serialNumber || '').trim().toLowerCase());
  return { rows: rows.slice(0, 20), hasMore: rows.length > 20, exactMatchId: exactRows.length === 1 ? exactRows[0]._id : null };
}

// Persist product/contract details from the register, never from browser-supplied badges.
export async function resolveCallEquipment(db, body, data, existing = null, today = amcToday()) {
  const requestedCustomer = callReference(body.customerId, 'customer');
  const requestedEquipment = callReference(body.equipmentId, 'equipment');
  let selected = null;
  if (requestedEquipment) {
    selected = (await findCallEquipment(db, { equipmentId: String(requestedEquipment) }, today)).rows[0];
    if (!selected && String(existing?.equipmentId || '') === String(requestedEquipment) && existing?.equipmentDetails &&
        existing.serialNumber === data.serialNumber && String(existing.customerId || '') === String(requestedCustomer || '')) {
      return { ...data, customerId: existing.customerId || null, equipmentId: existing.equipmentId, equipmentDetails: existing.equipmentDetails };
    }
    if (!selected) fail('Registered equipment was not found. Clear the equipment selection to enter details manually.');
    if (selected.serialNumber.toLowerCase() !== data.serialNumber.toLowerCase()) fail('Serial number changed. Select the matching equipment again.');
    if (requestedCustomer && selected.customerId !== String(requestedCustomer)) fail('This equipment belongs to a different customer.');
  } else if (data.serialNumber) {
    const result = await findCallEquipment(db, { serialNumber: data.serialNumber, customerId: requestedCustomer ? String(requestedCustomer) : '', exact: true }, today);
    if (result.rows.length > 1) fail('More than one equipment record matches this S/N. Select the correct equipment from the list.', 409);
    selected = result.rows[0] || null;
    if (!selected && requestedCustomer) {
      const registered = await findCallEquipment(db, { serialNumber: data.serialNumber, exact: true }, today);
      if (registered.rows.length) fail('This S/N is registered to another customer. Clear the customer and select the matching equipment.');
    }
  }
  if (selected) {
    return {
      ...data, customerId: selected.customerId ? new ObjectId(selected.customerId) : null,
      equipmentId: new ObjectId(selected._id), customerName: selected.customerName || data.customerName,
      customerAddress: selected.customerAddress || '',
      customerEmail: selected.customerEmail || '',
      equipmentName: selected.equipmentName || data.equipmentName, serialNumber: selected.serialNumber,
      contactPerson: Object.hasOwn(body, 'contactPerson') ? data.contactPerson : selected.contactPerson,
      phone: Object.hasOwn(body, 'phone') ? data.phone : selected.phone,
      equipmentDetails: selected,
    };
  }
  let customer = null;
  if (requestedCustomer) {
    customer = await db.collection(customers).findOne({ _id: requestedCustomer }, { projection: { hospitalName: 1, fullName: 1, name: 1, contactPerson: 1, mobile: 1, phone: 1, address: 1, email: 1 } });
    if (!customer) fail('Customer was not found. Select the customer again.');
  }
  return {
    ...data, customerId: requestedCustomer, equipmentId: null, equipmentDetails: null,
    customerName: customer?.hospitalName || customer?.name || customer?.fullName || data.customerName,
    customerAddress: String(customer?.address || ''),
    customerEmail: String(customer?.email || ''),
    contactPerson: Object.hasOwn(body, 'contactPerson') ? data.contactPerson : customer?.contactPerson || customer?.fullName || '',
    phone: Object.hasOwn(body, 'phone') ? data.phone : String(customer?.mobile || customer?.phone || ''),
  };
}
