// Extract all website products from instrumentsData.ts and seed catalog_products collection
// Usage: npm run seed:catalog:full

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MongoClient } from 'mongodb';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'criticare_medical';
const collectionName = process.env.MONGODB_CATALOG_COLLECTION || 'catalog_products';

if (!uri) {
  console.error('MONGODB_URI is not set. Run via `npm run seed:catalog:full` from the backend folder.');
  process.exit(1);
}

// Read and parse instrumentsData.ts to extract PRODUCTS array
function extractProducts() {
  const filePath = path.join(__dirname, '../../src/data/instrumentsData.ts');

  if (!fs.existsSync(filePath)) {
    console.error(`❌ File not found: ${filePath}`);
    process.exit(1);
  }

  const content = fs.readFileSync(filePath, 'utf-8');

  // Extract the PRODUCTS array
  const match = content.match(/export const PRODUCTS: Instrument\[\]\s*=\s*(\[[\s\S]*?\]);/);
  if (!match) {
    console.error('Could not find PRODUCTS array in instrumentsData.ts');
    process.exit(1);
  }

  const arrayStr = match[1];

  // Convert TypeScript to JSON by quoting unquoted keys
  let jsonStr = arrayStr
    .replace(/\/\/.*$/gm, '')  // Remove comments
    .replace(/([{,]\s*)([a-zA-Z_$][a-zA-Z0-9_$]*)\s*:/g, '$1"$2":')  // Quote keys
    .replace(/,(\s*[}\]])/g, '$1')  // Remove trailing commas
    .replace(/:\s*undefined/g, ': null')  // Convert undefined to null
    .replace(/:\s*true/g, ': true')  // Ensure true is lowercase
    .replace(/:\s*false/g, ': false');  // Ensure false is lowercase

  try {
    const data = JSON.parse(jsonStr);
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error('JSON Parse error:', err.message);
    const pos = err.message.match(/position (\d+)/);
    if (pos) {
      const p = parseInt(pos[1]);
      console.error('Position:', p, 'Char:', JSON.stringify(jsonStr[p]));
      const start = Math.max(0, p - 50);
      console.error('Context:', jsonStr.substring(start, p + 50));
    }
    process.exit(1);
  }
}

// Transform website product to catalog product schema
function transformProduct(instrument, index) {
  return {
    productCode: `PRD${String(2000 + index).slice(-4)}`,
    productName: instrument.name || '',
    category: instrument.category || '',
    categoryId: instrument.categoryId || '',
    companyName: 'Criti Care Medical',
    description: instrument.shortDescription || '',
    fullDescription: instrument.fullDescription || '',
    features: Array.isArray(instrument.features) ? instrument.features : [],
    specifications: typeof instrument.specifications === 'object' ? instrument.specifications : {},
    suitableFor: Array.isArray(instrument.suitableFor) ? instrument.suitableFor : [],
    imageUrl: instrument.imageUrl || null,
    imageAlt: instrument.imageAlt || '',
    hsnCode: '9018',
    unitPrice: null,
    gstRate: 5,
    stock: null,
    status: 'active',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

async function seed() {
  const client = new MongoClient(uri);

  try {
    console.log('📖 Extracting website products from instrumentsData.ts...');
    const instruments = extractProducts();
    console.log(`✓ Found ${instruments.length} products`);

    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection(collectionName);

    // Clear existing products
    const deleteResult = await collection.deleteMany({});
    console.log(`✓ Cleared ${deleteResult.deletedCount} existing products`);

    // Transform and insert
    const catalogProducts = instruments.map((p, i) => transformProduct(p, i));
    const result = await collection.insertMany(catalogProducts);

    console.log(`✅ Successfully imported ${result.insertedCount} products`);
    console.log(`   Database: ${dbName}`);
    console.log(`   Collection: ${collectionName}`);
    if (catalogProducts.length > 0) {
      console.log(`   First: ${catalogProducts[0].productCode} - ${catalogProducts[0].productName}`);
      if (catalogProducts.length > 1) {
        console.log(`   Last: ${catalogProducts[catalogProducts.length - 1].productCode} - ${catalogProducts[catalogProducts.length - 1].productName}`);
      }
    }
  } catch (err) {
    console.error('❌ Failed to seed catalog:', err.message);
    if (err.stack) console.error(err.stack);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

seed();
