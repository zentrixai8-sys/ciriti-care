export function quotationProductFilter(query) {
  const text = String(query || '').trim().slice(0, 100);
  const q = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const named = { productName: { $type: 'string', $regex: '\\S' } };
  if (!q) return named;
  const matches = ['productName', 'productCode', 'hsnCode'].map(field => ({ [field]: { $regex: q, $options: 'i' } }));
  // Older product records also store HSN as a number.
  if (/^\d+$/.test(text)) matches.push({ hsnCode: Number(text) });
  return { $and: [named, { $or: matches }] };
}

export async function findQuotationProducts(db, collections, query, requestedLimit) {
  const limit = Math.min(100, Math.max(1, parseInt(requestedLimit, 10) || 50));
  const filter = quotationProductFilter(query);
  const projection = { productName: 1, productCode: 1, hsnCode: 1, unitPrice: 1, gstRate: 1 };
  const groups = await Promise.all([...new Set(collections)].map(name =>
    db.collection(name).find(filter, { projection }).sort({ productName: 1 }).limit(limit).toArray()
  ));
  const seen = new Set();
  return groups.flat().map(product => ({
    _id: product._id,
    productName: String(product.productName || '').trim(),
    productCode: String(product.productCode || '').trim(),
    hsnCode: String(product.hsnCode ?? '').trim(),
    unitPrice: Number.isFinite(Number(product.unitPrice)) ? Number(product.unitPrice) : 0,
    gstRate: Number.isFinite(Number(product.gstRate)) ? Number(product.gstRate) : 0,
  })).filter(product => {
    if (!product.productName) return false;
    const key = `${product.productName.toLowerCase()}\0${product.productCode.toLowerCase()}\0${product.hsnCode}`;
    if (seen.has(key)) return false;
    seen.add(key); return true;
  }).sort((a, b) => a.productName.localeCompare(b.productName, 'en', { sensitivity: 'base' })).slice(0, limit);
}
