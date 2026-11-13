import { randomBytes } from 'node:crypto';
import { MongoClient } from 'mongodb';
import bcrypt from 'bcryptjs';

const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || 'criticare_medical');
  const names = [process.env.MONGODB_USERS_COLLECTION || 'users', process.env.MONGODB_ADMINS_COLLECTION || 'admins', process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees'];
  for (const role of ['hr', 'sales', 'accounts', 'inventory']) {
    const email = `${role}@criticare.com`;
    let existing;
    for (const collection of names) {
      existing = await db.collection(collection).findOne({ email });
      if (existing) break;
    }
    if (existing) { console.log(JSON.stringify({ email, skipped: true, reason: 'Existing account preserved' })); continue; }
    const password = randomBytes(12).toString('base64url') + '!7a';
    await db.collection(names[1]).insertOne({ email, name: `${role.toUpperCase()} Department`, role, password: await bcrypt.hash(password, 12), status: 'active', createdAt: new Date(), updatedAt: new Date() });
    console.log(JSON.stringify({ email, password, role }));
  }
} finally { await client.close(); }
