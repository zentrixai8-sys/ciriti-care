// Create or update a login user in MongoDB with a bcrypt-hashed password.
//
// Usage (reads env from backend/.env):
//   npm run seed -- <email> <password> [name] [role]
// or:
//   node --env-file=.env scripts/seed-user.mjs <email> <password> [name] [role]
//
// Example:
//   npm run seed -- admin@criticare.com Secret123 "Admin" admin

import bcrypt from 'bcryptjs';
import { MongoClient } from 'mongodb';

const [, , email, password, name = '', role = 'client'] = process.argv;

if (!email || !password) {
  console.error('Usage: npm run seed -- <email> <password> [name] [role]');
  process.exit(1);
}

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'criticare_medical';
const collection = process.env.MONGODB_USERS_COLLECTION || 'users';

if (!uri) {
  console.error('MONGODB_URI is not set. Run via `npm run seed -- ...` from the backend folder.');
  process.exit(1);
}

const client = new MongoClient(uri);
try {
  await client.connect();
  const users = client.db(dbName).collection(collection);
  await users.createIndex({ email: 1 }, { unique: true });

  const passwordHash = await bcrypt.hash(password, 10);
  const normalisedEmail = email.trim().toLowerCase();

  await users.updateOne(
    { email: normalisedEmail },
    { $set: { email: normalisedEmail, passwordHash, name, role, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
    { upsert: true }
  );

  console.log(`✅ User ready: ${normalisedEmail} (role: ${role})`);
} catch (err) {
  console.error('Failed to seed user:', err.message);
  process.exitCode = 1;
} finally {
  await client.close();
}
