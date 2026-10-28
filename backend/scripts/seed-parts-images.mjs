// Upload part images to Cloudinary and match with database records
// Usage: npm run seed:parts:images

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import FormData from 'form-data';
import fetch from 'node-fetch';
import { MongoClient } from 'mongodb';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'criticare_medical';
const collectionName = process.env.MONGODB_CATALOG_COLLECTION || 'catalog_products';
const partsCollectionName = process.env.MONGODB_PRODUCT_PARTS_COLLECTION || 'productparts';

const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_UPLOAD_PRESET = process.env.CLOUDINARY_UPLOAD_PRESET;

if (!uri || !CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
  console.error('❌ Missing environment variables:');
  console.error('   MONGODB_URI:', !!uri);
  console.error('   CLOUDINARY_CLOUD_NAME:', !!CLOUDINARY_CLOUD_NAME);
  console.error('   CLOUDINARY_UPLOAD_PRESET:', !!CLOUDINARY_UPLOAD_PRESET);
  process.exit(1);
}

// Extract part name from filename (e.g., "01-power-supply-unit.png" -> "POWER SUPPLY UNIT")
function getPartNameFromFilename(filename) {
  const name = filename
    .replace(/\d+-/, '')  // Remove leading number
    .replace(/\.[^.]+$/, '')  // Remove extension
    .replace(/-/g, ' ')  // Replace hyphens with spaces
    .toUpperCase();  // Convert to uppercase
  return name;
}

// Upload image to Cloudinary
async function uploadImageToCloudinary(filePath, partName) {
  try {
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath));
    form.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    form.append('folder', 'criticare/parts');
    form.append('public_id', partName.replace(/\s+/g, '-').toLowerCase());

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      { method: 'POST', body: form }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Upload failed: ${error}`);
    }

    const data = await response.json();
    return data.secure_url;
  } catch (err) {
    throw new Error(`Failed to upload ${path.basename(filePath)}: ${err.message}`);
  }
}

// Fuzzy match to find similar part names
function fuzzyMatch(filename, parts) {
  const searchName = getPartNameFromFilename(filename).toLowerCase();
  let bestMatch = null;
  let bestScore = 0;

  for (const part of parts) {
    const partNameLower = (part.partName || '').toLowerCase();

    // Exact match
    if (partNameLower === searchName) return part;

    // Contains match
    if (partNameLower.includes(searchName) || searchName.includes(partNameLower)) {
      return part;
    }

    // Partial word match
    const searchWords = searchName.split(/\s+/);
    const partWords = partNameLower.split(/\s+/);
    const matches = searchWords.filter(w => partWords.some(pw => pw.includes(w) || w.includes(pw)));
    const score = matches.length / Math.max(searchWords.length, partWords.length);

    if (score > bestScore) {
      bestScore = score;
      bestMatch = part;
    }
  }

  return bestScore > 0.4 ? bestMatch : null;
}

async function seed() {
  const client = new MongoClient(uri);

  try {
    console.log('📁 Reading part images...');
    const imagesDir = path.join(__dirname, '../../parts image');

    if (!fs.existsSync(imagesDir)) {
      console.error('❌ Parts image folder not found at:', imagesDir);
      process.exit(1);
    }

    const imageFiles = fs.readdirSync(imagesDir)
      .filter(f => /\.(png|jpg|jpeg|webp|gif)$/i.test(f))
      .sort();

    console.log(`✓ Found ${imageFiles.length} part images`);

    await client.connect();
    const db = client.db(dbName);
    const partsCollection = db.collection(partsCollectionName);

    // Fetch all parts
    const allParts = await partsCollection.find({}).toArray();
    console.log(`✓ Loaded ${allParts.length} parts from database`);

    let updated = 0;
    let notFound = 0;

    // Upload and match images
    for (const imageFile of imageFiles) {
      const filePath = path.join(imagesDir, imageFile);
      const fileSize = fs.statSync(filePath).size / 1024; // KB

      console.log(`\n🔄 Processing: ${imageFile} (${fileSize.toFixed(1)} KB)`);

      // Match filename to part name
      const matchedPart = fuzzyMatch(imageFile, allParts);

      if (!matchedPart) {
        console.log(`   ⚠️  No matching part found. Trying generic upload...`);
        notFound++;
        continue;
      }

      // Skip if already has image
      if (matchedPart.imageUrl) {
        console.log(`   ✓ Already has image, skipping`);
        continue;
      }

      // Upload to Cloudinary
      console.log(`   📤 Uploading to Cloudinary...`);
      const imageUrl = await uploadImageToCloudinary(filePath, matchedPart.partName);
      console.log(`   ✅ Uploaded: ${imageUrl}`);

      // Update part with image URL
      const result = await partsCollection.updateOne(
        { _id: matchedPart._id },
        { $set: { imageUrl, updatedAt: new Date() } }
      );

      if (result.modifiedCount === 1) {
        console.log(`   ✓ Updated: ${matchedPart.partName}`);
        updated++;
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log(`✅ Image upload complete!`);
    console.log(`   Total images: ${imageFiles.length}`);
    console.log(`   Updated parts: ${updated}`);
    console.log(`   Not found: ${notFound}`);
    console.log(`   Collection: ${partsCollectionName}`);
    console.log('='.repeat(60));
  } catch (err) {
    console.error('❌ Error:', err.message);
    if (err.stack) console.error(err.stack);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

seed();
