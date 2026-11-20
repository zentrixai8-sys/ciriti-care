import fs from 'node:fs/promises';
import path from 'node:path';
import { getDb, getClient } from '../src/db.js';
import { MASTER_COLLECTION } from '../src/productMaster.js';
import { parseMasterWorkbook } from '../src/masterWorkbook.js';

const args = process.argv.slice(2), input = args[args.indexOf('--input') + 1];
if (!args.includes('--input') || !input || input.startsWith('--')) throw new Error('Usage: node --env-file=.env scripts/import-master.mjs --input "PRODUCTS DETAILS.xlsx" [--apply] [--update-existing]');
const parsed = parseMasterWorkbook(await fs.readFile(input), path.basename(input));
const summary = { collection: MASTER_COLLECTION, products: parsed.products.length, specificationLines: parsed.specificationLines, sheets: parsed.sheets, mode: args.includes('--apply') ? 'apply' : 'dry-run', sha256: parsed.fileHash };
if (args.includes('--apply')) {
  try {
    const db = await getDb(), collection = db.collection(MASTER_COLLECTION), now = new Date();
    const conflicts = await collection.find({ productCode: { $in: parsed.products.map(row => row.productCode) } }, { projection: { productCode: 1, importKey: 1 } }).toArray();
    for (const row of conflicts) if (!parsed.products.some(product => product.productCode === row.productCode && product.importKey === row.importKey)) throw new Error(`Product code ${row.productCode} already belongs to another master record. No import was applied.`);
    await collection.createIndex({ productCode: 1 }, { unique: true });
    await collection.createIndex({ importKey: 1 }, { unique: true, partialFilterExpression: { importKey: { $type: 'string' } } });
    const result = await collection.bulkWrite(parsed.products.map(product => ({ updateOne: {
      filter: { importKey: product.importKey },
      update: args.includes('--update-existing') ? { $set: { ...product, updatedAt: now }, $setOnInsert: { createdAt: now } } : { $setOnInsert: { ...product, createdAt: now, updatedAt: now } },
      upsert: true,
    } })), { ordered: true });
    Object.assign(summary, { inserted: result.upsertedCount, matched: result.matchedCount, modified: result.modifiedCount });
  } finally { await (await getClient()).close(); }
}
console.log(JSON.stringify(summary, null, 2));
