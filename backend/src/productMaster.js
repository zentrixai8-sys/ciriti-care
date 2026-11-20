export const MASTER_COLLECTION = process.env.MONGODB_MASTER_COLLECTION || 'master';
const invalid = message => { throw Object.assign(new Error(message), { status: 400 }); };
const companyRules = [
  ['FISHER & PAYKEL', 'FISHER\\s*&\\s*PAYKEL'], ['CONTEC MEDICAL', 'CONTEC\\s+MEDICAL'],
  ['YONKER', 'YONKER'], ['PLENUM TEK', 'PLENUM\\s+TEK'], ['ZEAL MEDICAL', 'ZEAL\\s+MEDICAL'],
  ['LIFE LINE', 'LIFE\\s+LINE'], ['MAQUET', 'MAQUET'], ['PHILIPS', 'PHILIPS'],
  ['GE MEDICAL', 'GE\\s+MEDICAL'], ['MEDINAIN', 'MEDINAIN'],
].map(([name, pattern]) => ({ name, pattern: '^(?:REFURBISHED\\s+)?' + pattern + '(?:\\s|$)' }));
const companyText = value => String(value || '').trim().replace(/\s+/g, ' ').toUpperCase();
// Legacy imports have no company field. Only explicit, recognised company names
// in their product titles are grouped; an explicit company field takes priority.
export function masterCompany(row) {
  if (typeof row.companyName === 'string') return companyText(row.companyName);
  const title = companyText(row.productName);
  return companyRules.find(rule => new RegExp(rule.pattern, 'i').test(title))?.name || '';
}
export function masterCompanyExpression() {
  return { $cond: [{ $eq: [{ $type: '$companyName' }, 'string'] }, { $reduce: { input: { $regexFindAll: { input: '$companyName', regex: '\\S+' } }, initialValue: '', in: { $concat: ['$$value', { $cond: [{ $eq: ['$$value', ''] }, '', ' '] }, { $toUpper: '$$this.match' }] } } },
    { $switch: { branches: companyRules.map(rule => ({ case: { $regexMatch: { input: { $trim: { input: { $ifNull: ['$productName', ''] } } }, regex: rule.pattern, options: 'i' } }, then: rule.name })), default: '' } },
  ] };
}
export function validateMasterProduct(body) {
  const text = (key, max, required = false) => {
    const value = String(body?.[key] ?? '').trim();
    if ((required && !value) || value.length > max) invalid(`Enter a valid ${key} (up to ${max} characters).`);
    return value;
  };
  const price = key => {
    const raw = body?.[key];
    if (raw === '' || raw == null || !Number.isFinite(Number(raw)) || Number(raw) < 0 || Number(raw) > 1e12) invalid(`Enter a valid ${key}.`);
    return Math.round(Number(raw) * 100) / 100;
  };
  const productName = text('productName', 500, true), productCode = text('productCode', 60, true).toUpperCase(), hsnCode = text('hsnCode', 30, true);
  const specifications = (Array.isArray(body.specifications) ? body.specifications : String(body.specifications || '').split(/\r?\n/)).map(line => String(line).trim()).filter(Boolean);
  if (specifications.length > 200 || specifications.join('\n').length > 20000) invalid('Specifications must be 20,000 characters or fewer.');
  const gstRate = Number(body.gstRate);
  if (body.gstRate === '' || body.gstRate == null || !Number.isFinite(gstRate) || gstRate < 0 || gstRate > 100) invalid('Enter a valid GST percentage.');
  const status = body.status || 'active';
  if (!['active', 'inactive'].includes(status)) invalid('Select active or inactive status.');
  return { productCode, productName, ...(Object.hasOwn(body || {}, 'companyName') ? { companyName: companyText(text('companyName', 160)) } : {}), hsnCode, specifications, description: specifications.join('\n'), purchasePrice: price('purchasePrice'), salePrice: price('salePrice'), gstRate, status, currency: 'INR' };
}
export function masterProductFilter(query = {}) {
  const filter = {};
  if (['active', 'inactive'].includes(query.status)) filter.status = query.status;
  if (query.company) filter.$expr = { $eq: [masterCompanyExpression(), query.company === '__unassigned__' ? '' : companyText(String(query.company).slice(0, 160))] };
  const q = String(query.q || '').trim().slice(0, 150).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (q) filter.$or = ['productName', 'productCode', 'companyName', 'hsnCode', 'description', 'specifications'].map(key => ({ [key]: { $regex: q, $options: 'i' } }));
  return filter;
}
export function masterAdminRow(row) {
  return { _id: String(row._id), productCode: row.productCode, productName: row.productName, companyName: masterCompany(row), hsnCode: row.hsnCode, specifications: row.specifications || [], description: row.description || '', purchasePrice: row.purchasePrice, salePrice: row.salePrice, gstRate: row.gstRate, status: row.status || 'active', currency: 'INR', createdAt: row.createdAt, updatedAt: row.updatedAt, sourceFile: row.source?.fileName || '', sourceRow: row.source?.rowStart || null };
}
