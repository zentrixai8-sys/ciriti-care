import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { quotationProductFilter, findQuotationProducts } from './quotationProducts.js';

test('quotation search treats punctuation literally and searches product names, codes and numeric HSN', () => {
  const filter = quotationProductFilter('  CPAP (B+)  ');
  const regex = new RegExp(filter.$and[1].$or[0].productName.$regex, 'i');
  assert.equal(regex.test('Neonatal CPAP (B+) system'), true);
  assert.equal(regex.test('CPAP BBB'), false);
  assert.ok(quotationProductFilter('9033').$and[1].$or.some(condition => condition.hsnCode === 9033));
  assert.ok(quotationProductFilter('x').$and[1].$or.length >= 3);
  assert.equal(quotationProductFilter('').productName.$type, 'string');
});

test('the quotation picker combines both product collections with usable names, prices and string HSN', async () => {
  const reads = [];
  const fixtures = {
    catalog: [{ _id: 'catalog-1', productName: 'Ventilator', productCode: 'PRD-1', hsnCode: '9018', unitPrice: null, gstRate: 5 }],
    legacy: [
      { _id: 'old-1', productName: 'KEY PANNEL', hsnCode: 9033, unitPrice: 3500, gstRate: 18 },
      { _id: 'old-2', productName: 'Ventilator', productCode: 'PRD-1', hsnCode: '9018', unitPrice: 0 },
      { _id: 'old-3', productName: '  ' },
    ],
  };
  const db = { collection: name => ({ find(filter, options) {
    const read = { name, filter, options }; reads.push(read);
    return { sort() { return this; }, limit(value) { read.limit = value; return this; }, async toArray() { return fixtures[name]; } };
  } }) };
  const rows = await findQuotationProducts(db, ['catalog', 'legacy'], '', 500);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].productName, 'KEY PANNEL');
  assert.equal(rows[0].hsnCode, '9033');
  assert.equal(rows[0].unitPrice, 3500);
  assert.equal(rows[1]._id, 'catalog-1');
  assert.equal(rows[1].unitPrice, 0);
  assert.ok(reads.every(read => read.limit === 100 && read.options.projection.productName === 1));
});

test('quotation product lookup uses its combined source while sales orders and billing retain their sources', async () => {
  const source = readFileSync(new URL('./routes/erp.js', import.meta.url), 'utf8');
  const start = source.indexOf("router.get('/products-list',");
  const end = source.indexOf('const asObjectId', start);
  let handler, quotationCall, collectionRead;
  vm.runInNewContext(source.slice(start, end), {
    router: { get: (_path, callback) => { handler = callback; } },
    COL: { catalogProducts: 'catalog', products: 'legacy' },
    MASTER_COLLECTION: 'master',
    getDb: async () => ({ collection: name => { collectionRead = name; return { find: () => ({ sort() { return this; }, limit() { return this; }, toArray: async () => [] }) }; } }),
    findQuotationProducts: async (_db, collections, q, limit) => { quotationCall = { collections: [...collections], q, limit }; return [{ _id: 'qa', productName: 'Monitor' }]; },
    console,
  });
  const call = async query => {
    const res = { status() { return this; }, json(value) { this.body = value; return this; } };
    await handler({ query }, res); return res.body;
  };
  assert.equal((await call({ source: 'quotation', q: 'mon', limit: '20' })).rows[0].productName, 'Monitor');
  assert.deepEqual(quotationCall, { collections: ['catalog', 'legacy'], q: 'mon', limit: '20' });
  await call({ source: 'catalog', q: 'mon' }); assert.equal(collectionRead, 'catalog');
  await call({ q: 'mon' }); assert.equal(collectionRead, 'legacy');
});
