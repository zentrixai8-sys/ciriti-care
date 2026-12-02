import { ObjectId } from 'mongodb';
import { storeToday } from './storeInventory.js';
const vals = input => ({ $map: { input: { $objectToArray: { $ifNull: [input, {}] } }, as: 'entry', in: '$$entry.v' } });
const bucketSum = (input, field = 'quantity') => ({ $sum: { $map: { input, as: 'bucket', in: { $ifNull: [`$$bucket.${field}`, 0] } } } });
export const storePage = value => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Math.min(Number(value), 100000) : 1;
export const literalStoreSearch = value => String(value || '').trim().slice(0, 200).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function storeMatch(query) {
  const q = literalStoreSearch(query.q), match = {};
  if (q) match.$or = ['name', 'sku', 'brand', 'category', 'location', 'supplierName'].map(field => ({ [field]: { $regex: q, $options: 'i' } }));
  if (query.category) match.category = String(query.category).slice(0, 250);
  if (query.supplier) match.supplierName = String(query.supplier).slice(0, 250);
  return match;
}
export function storePeriod(month) {
  if (!month) return {};
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(month)) || month < '1900-01' || month > '9998-12') throw Object.assign(new Error('Select a valid month.'), { status: 400 });
  const [year, m] = String(month).split('-').map(Number), offset = 330 * 60000;
  return { $gte: new Date(Date.UTC(year, m - 1, 1) - offset), $lt: new Date(Date.UTC(year, m, 1) - offset) };
}
export function stockSummaryStages(today = storeToday()) {
  return [
    { $set: { _buckets: vals('$buckets'), _holders: vals('$holders'), _damaged: vals('$damaged'), minStock: { $ifNull: ['$minStock', 0] } } },
    { $set: { _buckets: { $cond: [{ $eq: [{ $size: '$_buckets' }, 0] }, [{ quantity: { $ifNull: ['$quantity', 0] }, reserved: 0, expiryDate: '' }], '$_buckets'] },
      targetStock: { $ifNull: ['$targetStock', { $max: [{ $multiply: ['$minStock', 2] }, { $add: ['$minStock', 1] }] }] },
    } },
    { $set: { quantity: bucketSum('$_buckets'), reservedQuantity: bucketSum('$_buckets', 'reserved'),
      expiredQuantity: bucketSum({ $filter: { input: '$_buckets', as: 'bucket', cond: { $and: [{ $ne: [{ $ifNull: ['$$bucket.expiryDate', ''] }, ''] }, { $lt: ['$$bucket.expiryDate', today] }] } } }),
      availableQuantity: { $sum: { $map: { input: '$_buckets', as: 'bucket', in: { $cond: [{ $or: [{ $eq: [{ $ifNull: ['$$bucket.expiryDate', ''] }, ''] }, { $gte: ['$$bucket.expiryDate', today] }] }, { $subtract: ['$$bucket.quantity', { $ifNull: ['$$bucket.reserved', 0] }] }, 0] } } } },
      engineerQuantity: { $sum: { $map: { input: '$_holders', as: 'holder', in: bucketSum(vals('$$holder.buckets')) } } },
      damagedQuantity: bucketSum('$_damaged'),
      pendingQuantity: { $sum: { $map: { input: { $filter: { input: { $ifNull: ['$purchaseOrders', []] }, as: 'order', cond: { $in: ['$$order.status', ['ordered', 'part_received']] } } }, as: 'order', in: { $subtract: ['$$order.quantity', '$$order.received'] } } } },
    } },
    { $set: { stockStatus: { $switch: { branches: [
      { case: { $eq: ['$availableQuantity', 0] }, then: 'out' }, { case: { $lte: ['$availableQuantity', '$minStock'] }, then: 'low' }, { case: { $lt: ['$availableQuantity', '$targetStock'] }, then: 'medium' },
    ], default: 'high' } }, reorderQuantity: { $max: [0, { $subtract: ['$targetStock', { $add: ['$availableQuantity', '$pendingQuantity'] }] }] },
      stockValue: { $round: [{ $multiply: ['$quantity', { $ifNull: ['$purchasePrice', 0] }] }, 2] }, stockRevision: { $ifNull: ['$stockRevision', 0] },
    } },
    { $project: { _buckets: 0, _holders: 0, _damaged: 0 } },
  ];
}
export function storeItemsPipeline(query) {
  const status = query.level || (query.low === 'true' ? 'low' : 'all');
  const filter = status === 'all' ? {} : status === 'low' ? { stockStatus: { $in: ['out', 'low'] } } : status === 'reorder' ? { reorderQuantity: { $gt: 0 }, stockStatus: { $in: ['out', 'low'] } } : { stockStatus: status };
  return [{ $match: storeMatch(query) }, { $project: { movements: 0, serialRegistry: 0 } }, ...stockSummaryStages(), { $facet: {
    rows: [{ $match: filter }, { $sort: { name: 1, _id: 1 } }, { $skip: (storePage(query.page) - 1) * 25 }, { $limit: 25 }, { $project: { buckets: 0, holders: 0, damaged: 0, reservations: 0, purchaseOrders: 0 } }],
    total: [{ $match: filter }, { $count: 'n' }],
    stats: [{ $group: { _id: null, items: { $sum: 1 }, units: { $sum: '$quantity' }, available: { $sum: '$availableQuantity' }, reserved: { $sum: '$reservedQuantity' }, engineer: { $sum: '$engineerQuantity' }, damaged: { $sum: '$damagedQuantity' }, expired: { $sum: '$expiredQuantity' }, value: { $sum: '$stockValue' },
      low: { $sum: { $cond: [{ $in: ['$stockStatus', ['out', 'low']] }, 1, 0] } }, high: { $sum: { $cond: [{ $eq: ['$stockStatus', 'high'] }, 1, 0] } },
      reorder: { $sum: { $cond: [{ $and: [{ $in: ['$stockStatus', ['out', 'low']] }, { $gt: ['$reorderQuantity', 0] }] }, 1, 0] } },
    } }],
  } }];
}
export function storeMovementsPipeline(query, statsOnly = false) {
  const match = storeMatch(query); if (query.itemId) { if (!ObjectId.isValid(query.itemId)) throw Object.assign(new Error('Invalid item.'), { status: 400 }); match._id = new ObjectId(query.itemId); }
  const range = storePeriod(query.month), period = Object.keys(range).length ? { 'movements.createdAt': range } : {};
  const type = query.type ? { 'movements.type': String(query.type).slice(0, 40) } : {};
  if (query.workshopIndentAt) {
    const indentAt = new Date(query.workshopIndentAt);
    if (!ObjectId.isValid(query.referenceId) || !Number.isFinite(indentAt.getTime())) throw Object.assign(new Error('Invalid workshop indent.'), { status: 400 });
    Object.assign(period, { 'movements.referenceId': query.referenceId, 'movements.referenceKind': 'workshop', 'movements.type': 'outward', 'movements.workshopIndentAt': indentAt.toISOString() });
    match.movements = { $elemMatch: { referenceId: query.referenceId, referenceKind: 'workshop', type: 'outward', workshopIndentAt: indentAt.toISOString() } };
  }
  if (query.serviceRequestKey) {
    const key = query.serviceRequestKey;
    if (typeof key !== 'string' || !/^[a-f\d-]{24,36}$/i.test(key)) throw Object.assign(new Error('Invalid service material request.'), { status: 400 });
    const link = { referenceKind: 'service', type: 'outward', serviceRequestKey: key };
    Object.assign(period, { 'movements.referenceKind': link.referenceKind, 'movements.type': link.type, 'movements.serviceRequestKey': key });
    match.movements = { $elemMatch: link };
  }
  const stages = [{ $match: match }, { $project: { name: 1, sku: 1, unit: 1, movements: 1 } }, { $unwind: '$movements' }, { $match: period }];
  const stats = { $group: { _id: null, inward: { $sum: { $max: [0, '$movements.delta'] } }, outward: { $sum: { $max: [0, { $multiply: [-1, '$movements.delta'] }] } },
    consumed: { $sum: { $cond: [{ $eq: ['$movements.type', 'consume'] }, '$movements.quantity', 0] } },
    issued: { $sum: { $cond: [{ $eq: ['$movements.type', 'issue'] }, '$movements.quantity', 0] } }, returned: { $sum: { $cond: [{ $eq: ['$movements.type', 'return'] }, '$movements.quantity', 0] } },
  } };
  if (statsOnly) return [...stages, stats];
  return [...stages, { $facet: { stats: [stats], total: [{ $match: type }, { $count: 'n' }], rows: [{ $match: type }, { $sort: { 'movements.createdAt': -1, _id: 1, 'movements.requestId': -1 } }, { $skip: (storePage(query.page) - 1) * 25 }, { $limit: 25 },
    { $replaceWith: { $mergeObjects: ['$movements', { itemId: { $toString: '$_id' }, itemName: '$name', sku: '$sku', unit: '$unit' }] } },
  ] } }];
}
export const EMPTY_STORE_STATS = { items: 0, units: 0, available: 0, reserved: 0, engineer: 0, damaged: 0, expired: 0, value: 0, low: 0, high: 0, reorder: 0 };
export const EMPTY_STORE_FLOW = { inward: 0, outward: 0, consumed: 0, issued: 0, returned: 0 };
