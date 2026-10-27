// Seed catalog_products collection with website products
// Usage: npm run seed:catalog (from backend folder)
// Or: node --env-file=.env scripts/seed-catalog.mjs

import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'criticare_medical';
const collectionName = process.env.MONGODB_CATALOG_COLLECTION || 'catalog_products';

if (!uri) {
  console.error('MONGODB_URI is not set. Run via `npm run seed:catalog` from the backend folder.');
  process.exit(1);
}

// Website products data - minimal version
const websiteProducts = [
  {
    productName: "Cardiolabs Cvent-1200T ICU Mechanical Ventilator",
    category: "ICU Mechanical Ventilators",
    description: "High-performance Adult-Paediatric-Neonatal ICU ventilator with Swiss CMOSens flow sensors, heated exhalation valve, and quiet medical air compressor.",
    hsnCode: "9018",
    status: "active",
  },
  {
    productName: "Plenumtek PT-Volux Advanced Infusion Pump",
    category: "Infusion Pumps",
    description: "Volumetric infusion pump with dual-channel capability for synchronized multi-drug delivery in ICU and perioperative settings.",
    hsnCode: "9018",
    status: "active",
  },
  {
    productName: "Crest Syringe Pump Series",
    category: "Syringe Pumps",
    description: "Precise micro-infusion pump for neonatal and pediatric critical care with integrated alarm systems.",
    hsnCode: "9018",
    status: "active",
  },
  {
    productName: "Calibration Workstation",
    category: "Calibration & Testing",
    description: "Precision calibration equipment for medical devices and infusion systems.",
    hsnCode: "9018",
    status: "active",
  },
  {
    productName: "ECG Monitor Pro 12-Lead",
    category: "Monitoring Equipment",
    description: "High-resolution 12-lead ECG monitor with wireless connectivity and cloud integration.",
    hsnCode: "9018",
    status: "active",
  },
  {
    productName: "Blood Pressure Monitoring Station",
    category: "Patient Monitoring",
    description: "Continuous non-invasive blood pressure monitoring system for ICU and operating room.",
    hsnCode: "9018",
    status: "active",
  },
  {
    productName: "Pulse Oximetry System",
    category: "Monitoring Equipment",
    description: "Advanced SpO2 and pulse rate monitoring with multi-patient capability.",
    hsnCode: "9018",
    status: "active",
  },
  {
    productName: "Temperature Monitoring Probe",
    category: "Monitoring Equipment",
    description: "Rapid response temperature sensor for patient core temperature monitoring.",
    hsnCode: "9018",
    status: "active",
  },
  {
    productName: "Respiration Rate Monitor",
    category: "Monitoring Equipment",
    description: "Non-invasive respiratory rate measurement system with trend analysis.",
    hsnCode: "9018",
    status: "active",
  },
  {
    productName: "Patient Data Management System",
    category: "Digital Health",
    description: "Integrated platform for collecting, storing, and analyzing patient vital signs and medical history.",
    hsnCode: "8471",
    status: "active",
  },
];

const client = new MongoClient(uri);

try {
  await client.connect();
  const db = client.db(dbName);
  const collection = db.collection(collectionName);

  // Clear existing products
  const deleteResult = await collection.deleteMany({});
  console.log(`✓ Cleared ${deleteResult.deletedCount} existing products`);

  // Add product code and timestamps
  const now = new Date();
  const productsToInsert = websiteProducts.map((p, i) => ({
    ...p,
    productCode: `PRD${String(1000 + i).slice(-4)}`,
    companyName: 'Criti Care Medical',
    unitPrice: null,
    gstRate: 5,
    stock: null,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }));

  const result = await collection.insertMany(productsToInsert);
  console.log(`✅ Successfully imported ${result.insertedCount} products to ${collectionName}`);
  console.log(`   Database: ${dbName}`);
  console.log(`   Collection: ${collectionName}`);
} catch (err) {
  console.error('Failed to seed catalog:', err.message);
  process.exitCode = 1;
} finally {
  await client.close();
}
