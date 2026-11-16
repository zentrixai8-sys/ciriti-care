import { recoverEnquiryPush } from '../pushQueue.js';
import { Router } from 'express';
import { getDb } from '../db.js';

// Website enquiry route.
//
// POST /api/enquiry  — body: { name, organization, phone, email, product, quantity, message, reference }
//   201 { ok: true, id }
//   400 bad input · 500 server error
//
// Inserts one document into the existing (already-live) `WebEnquiry` collection.
// It ONLY inserts — no indexes, validators or schema changes are touched.

const COLLECTION = process.env.MONGODB_ENQUIRY_COLLECTION || 'WebEnquiry';

const router = Router();

router.post('/enquiry', async (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  const phone = String(b.phone || '').trim();

  // Same required fields the form enforces (Name + Phone).
  if (!name || !phone) {
    return res.status(400).json({ ok: false, error: 'Name and phone are required' });
  }

  const quantityRaw = String(b.quantity ?? '').trim();
  const quantityNum = Number(quantityRaw);

  const doc = {
    name,
    organization: String(b.organization || '').trim(),
    phone,
    email: String(b.email || '').trim(),
    product: String(b.product || '').trim(),
    quantity: Number.isFinite(quantityNum) && quantityRaw !== '' ? quantityNum : quantityRaw,
    message: String(b.message || '').trim(),
    reference: String(b.reference || '').trim(),
    source: 'website',
    followUpStatus: 'new',
    pushPending: true,
    createdAt: new Date(),
  };

  try {
    const db = await getDb();
    const result = await db.collection(COLLECTION).insertOne(doc);
    try {
      await recoverEnquiryPush(db, { ...doc, _id: result.insertedId });
    } catch (err) {
      // Enquiry is saved; the worker retries the pending alert without asking the visitor to resubmit.
      console.error('[push] Enquiry notification pending retry:', err.message);
    }
    return res.status(201).json({ ok: true, id: result.insertedId });
  } catch (err) {
    console.error('[enquiry] error:', err);
    return res.status(500).json({ ok: false, error: 'Could not submit enquiry. Please try again.' });
  }
});

export default router;
