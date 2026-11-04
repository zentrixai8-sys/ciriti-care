import { MongoClient } from 'mongodb';

// Single shared MongoDB connection, reused across requests.

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'criticare_medical';

let clientPromise;

export function getClient() {
  if (!uri) throw new Error('MONGODB_URI is not configured');
  if (!clientPromise) {
    const client = new MongoClient(uri, { maxPoolSize: 10, compressors: ['zlib'], zlibCompressionLevel: 3 });
    clientPromise = client.connect();
  }
  return clientPromise;
}

export async function getDb() {
  const client = await getClient();
  return client.db(dbName);
}
