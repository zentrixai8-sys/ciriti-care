import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { createHash } from 'node:crypto';
import { getDb } from '../db.js';
export const CALL_CONFIG = {
  service: { collection: process.env.MONGODB_SERVICE_CALLS_COLLECTION || 'servicecalls', statuses: ['Open', 'Pending', 'Escalated', 'Resolved'] },
  workshop: { collection: process.env.MONGODB_WORKSHOP_CALLS_COLLECTION || 'workshopcalls', statuses: ['Waiting', 'Active', 'Hold', 'Completed'] },
};
export function validateCall(body, kind) {
  const config = CALL_CONFIG[kind];
  if (!config) throw new Error('Invalid call type.');
  const fields = { customerName: 250, contactPerson: 160, phone: 30, equipmentName: 250, serialNumber: 160, assignedTo: 160, scheduledDate: 10, description: 5000, notes: 5000, status: 30, priority: 20 };
  const data = Object.fromEntries(Object.entries(fields).map(([key, max]) => { const value = String(body[key] || '').trim(); if (value.length > max) throw new Error(key + ' is too long.'); return [key, value]; }));
  data.status ||= config.statuses[0]; data.priority ||= 'Normal';
  if (!data.customerName || !data.equipmentName || !data.description) throw new Error('Customer, equipment and issue description are required.');
  if (!config.statuses.includes(data.status) || !['Low', 'Normal', 'High', 'Urgent'].includes(data.priority)) throw new Error('Invalid status or priority.');
  if (data.phone && !/^\+?[\d\s()-]{7,30}$/.test(data.phone)) throw new Error('Enter a valid phone number.');
  if (data.scheduledDate && (!/^\d{4}-\d{2}-\d{2}$/.test(data.scheduledDate) || isNaN(new Date(data.scheduledDate).getTime()) || new Date(data.scheduledDate).toISOString().slice(0, 10) !== data.scheduledDate)) throw new Error('Enter a valid scheduled date.');
  return data;
}
export async function callBreakdown(db, kind) {
  const config = CALL_CONFIG[kind];
  const groups = await db.collection(config.collection).aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]).toArray();
  const counts = new Map(groups.map(row => [row._id, row.n]));
  return { parts: config.statuses, segments: config.statuses.map(status => counts.get(status) || 0) };
}
export function callRouter(kind) {
  const router = Router(), config = CALL_CONFIG[kind];
  router.use((req, res, next) => ['admin', 'superadmin'].includes(req.accountRole) ? next() : res.status(403).json({ ok: false, error: 'Administrator access required.' }));
  router.get('/', async (req, res) => {
    const match = {};
    const q = String(req.query.q || '').trim().slice(0, 100);
    if (q) { const literal = Array.from(q).map(c => '.^$*+?()[]{}|\\'.includes(c) ? '\\' + c : c).join(''); match.$or = ['customerName', 'equipmentName', 'serialNumber', 'assignedTo', 'contactPerson', 'description'].map(key => ({ [key]: { $regex: literal, $options: 'i' } })); }
    if (req.query.status) { if (!config.statuses.includes(String(req.query.status))) return res.status(400).json({ ok: false, error: 'Invalid status.' }); match.status = String(req.query.status); }
    const page = Math.min(10000, Math.max(1, Math.floor(Number(req.query.page) || 1)));
    try { const db = await getDb(), collection = db.collection(config.collection); const [rows, total, breakdown] = await Promise.all([collection.find(match).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 25).limit(25).toArray(), collection.countDocuments(match), callBreakdown(db, kind)]); res.json({ ok: true, rows, total, page, limit: 25, breakdown }); }
    catch { res.status(500).json({ ok: false, error: 'Could not load calls.' }); }
  });
  for (const method of ['post', 'patch']) router[method](method === 'post' ? '/' : '/:id', async (req, res) => {
    let data;
    try { data = validateCall(req.body || {}, kind); } catch (error) { return res.status(400).json({ ok: false, error: error.message }); }
    if (method === 'post' && !/^[a-zA-Z0-9-]{16,80}$/.test(req.body.requestId || '')) return res.status(400).json({ ok: false, error: 'Reopen the call form and try again.' });
    if (method === 'patch' && !ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid call.' });
    try {
      const collection = (await getDb()).collection(config.collection), now = new Date();
      if (method === 'post') { const _id = new ObjectId(createHash('sha256').update(kind + ':' + req.accountUserId + ':' + req.body.requestId).digest('hex').slice(0, 24)); await collection.updateOne({ _id }, { $setOnInsert: { ...data, createdBy: req.accountUserId, createdAt: now, updatedAt: now } }, { upsert: true }); }
      else { const result = await collection.updateOne({ _id: new ObjectId(req.params.id) }, { $set: { ...data, updatedAt: now } }); if (!result.matchedCount) return res.status(404).json({ ok: false, error: 'Call not found.' }); }
      res.json({ ok: true });
    } catch { res.status(500).json({ ok: false, error: 'Could not save call.' }); }
  });
  return router;
}
