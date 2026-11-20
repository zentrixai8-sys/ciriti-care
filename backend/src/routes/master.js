import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../db.js';
import { MASTER_COLLECTION, validateMasterProduct, masterProductFilter, masterAdminRow, masterCompanyExpression } from '../productMaster.js';

export function masterRouter({ database = getDb } = {}) {
  const router = Router();
  router.use((req, res, next) => ['admin', 'superadmin'].includes(req.accountRole) ? next() : res.status(403).json({ ok: false, error: 'Only administrators can manage product master and purchase prices.' }));
  router.get('/', async (req, res) => {
    const page = Math.min(10000, Math.max(1, parseInt(req.query.page, 10) || 1)), limit = 25;
    try {
      const collection = (await database()).collection(MASTER_COLLECTION), filter = masterProductFilter(req.query);
      const companyFilter = masterProductFilter({ company: req.query.company });
      const [rows, total, active, all, companies] = await Promise.all([collection.find(filter).sort({ productCode: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).toArray(), collection.countDocuments(filter), collection.countDocuments({ ...companyFilter, status: 'active' }), collection.countDocuments(companyFilter), collection.aggregate([{ $group: { _id: masterCompanyExpression(), count: { $sum: 1 } } }, { $sort: { _id: 1 } }]).toArray()]);
      res.json({ ok: true, rows: rows.map(masterAdminRow), total, page, limit, stats: { total: all, active, inactive: all - active }, companies: companies.map(row => ({ name: row._id, count: row.count })) });
    } catch { res.status(500).json({ ok: false, error: 'Could not load product master. Please try again.' }); }
  });
  for (const method of ['post', 'patch']) router[method](method === 'post' ? '/' : '/:id', async (req, res) => {
    if (method === 'patch' && !ObjectId.isValid(req.params.id)) return res.status(400).json({ ok: false, error: 'Invalid master product.' });
    const id = method === 'patch' ? new ObjectId(req.params.id) : new ObjectId();
    let fields;
    try { fields = validateMasterProduct({ ...req.body, productCode: req.body?.productCode || (method === 'post' ? 'MST-' + id.toHexString().slice(-8).toUpperCase() : '') }); }
    catch (error) { return res.status(400).json({ ok: false, error: error.message }); }
    try {
      const collection = (await database()).collection(MASTER_COLLECTION), now = new Date();
      const existing = method === 'patch' ? await collection.findOne({ _id: id }) : null;
      if (method === 'patch' && !existing) return res.status(404).json({ ok: false, error: 'Master product not found.' });
      if (method === 'post') await collection.insertOne({ _id: id, ...fields, createdBy: req.accountUserId, createdAt: now, updatedAt: now });
      else {
        const priceChange = ['purchasePrice', 'salePrice', 'gstRate'].some(key => existing[key] !== fields[key]);
        await collection.updateOne({ _id: id }, { $set: { ...fields, updatedBy: req.accountUserId, updatedAt: now }, ...(priceChange ? { $push: { priceHistory: { $each: [{ purchasePrice: existing.purchasePrice, salePrice: existing.salePrice, gstRate: existing.gstRate, newPurchasePrice: fields.purchasePrice, newSalePrice: fields.salePrice, newGstRate: fields.gstRate, changedBy: req.accountUserId, at: now }], $slice: -100 } } } : {}) });
      }
      res.status(method === 'post' ? 201 : 200).json({ ok: true, row: masterAdminRow(await collection.findOne({ _id: id })) });
    } catch (error) { res.status(error.code === 11000 ? 409 : 500).json({ ok: false, error: error.code === 11000 ? 'This product code already exists.' : 'Could not save master product. Please try again.' }); }
  });
  return router;
}
export default masterRouter();
