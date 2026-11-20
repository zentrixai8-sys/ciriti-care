import { MASTER_COLLECTION } from './productMaster.js';
const fail = message => { throw Object.assign(new Error(message), { status: 400 }); };
const round = amount => Math.round((amount + Number.EPSILON) * 100) / 100;

export async function quotationMasterSnapshots(db, items, products, defaultGst) {
  if (items.length > 500) fail('A quotation can have up to 500 product lines.');
  const ids = items.filter(item => item.productId).map(item => item.productId);
  const records = ids.length ? await db.collection(MASTER_COLLECTION).find({ _id: { $in: ids } }, { projection: { productCode: 1, productName: 1, hsnCode: 1, salePrice: 1, gstRate: 1, specifications: 1, status: 1, updatedAt: 1 } }).toArray() : [];
  const masters = new Map(records.map(row => [String(row._id), row]));
  const result = products.map((product, index) => {
    const input = items[index], master = masters.get(String(input.productId));
    if (input.productSource === 'master' && !master) fail('A selected master product no longer exists. Select the product again.');
    if (master?.status === 'inactive') fail(`Master product ${master.productName} is inactive. Select an active product.`);
    const price = input.priceProvided ? Number(input.price) : Number(master?.salePrice || 0);
    const gstRate = input.gstRate == null || input.gstRate === '' ? Number(master?.gstRate ?? defaultGst) : Number(input.gstRate);
    if (!Number.isFinite(price) || price < 0 || price > 1e12 || !Number.isFinite(input.quantity) || input.quantity <= 0 || input.quantity > 1e6) fail('Enter valid product quantities and prices.');
    if (input.quantity * price > 1e12) fail('The total value of a product line is too large.');
    if (!Number.isFinite(gstRate) || gstRate < 0 || gstRate > 100) fail('Enter a valid GST percentage for each product.');
    const row = { ...product, price: round(price), gstRate, total: round(input.quantity * round(price)) };
    if (master) Object.assign(row, {
      productName: master.productName, hsnCode: master.hsnCode, productSource: 'master', specifications: [...(master.specifications || [])],
      masterSnapshot: { masterId: master._id, productCode: master.productCode, productName: master.productName, hsnCode: master.hsnCode, specifications: [...(master.specifications || [])], salePrice: master.salePrice, gstRate: master.gstRate, updatedAt: master.updatedAt },
    });
    return row;
  });
  const subTotal = round(result.reduce((sum, row) => sum + row.total, 0));
  const rates = [...new Set(result.map(row => row.gstRate))];
  const taxAmount = rates.length === 1 ? round(subTotal * rates[0] / 100) : round(result.reduce((sum, row) => sum + round(row.total * row.gstRate / 100), 0));
  return { products: result, subTotal, taxAmount, gstPercentage: rates.length === 1 ? rates[0] : null, ...(rates.length > 1 ? { mixedGstRates: true, gstRates: rates } : {}) };
}
