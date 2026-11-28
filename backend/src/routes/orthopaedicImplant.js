import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../db.js';

const router = Router();
const CASES_COL = 'ortho_implant_cases';
const ITEMS_COL = 'ortho_implant_items';

const STAGES = [
  'requested',
  'ready',
  'dispatched',
  'handover_confirmed',
  'consumed',
  'reconciled',
  'billed',
  'closed',
];

const num = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const str = (v, max = 250) => String(v ?? '').trim().slice(0, max);

const pageNum = (v) =>
  Number.isSafeInteger(Number(v)) && Number(v) > 0 ? Math.min(Number(v), 100000) : 1;

const regexEsc = (v) => str(v, 120).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function actorName(req) {
  return str(req.accountName || req.accountEmail || req.accountRole || 'Staff', 120);
}

async function nextCode(db, col, prefix) {
  const year = new Date().getFullYear();
  const count = await db.collection(col).countDocuments();
  return `${prefix}-${year}-${String(count + 1).padStart(4, '0')}`;
}

function normalizeItem(raw = {}) {
  const requestedQty = Math.max(0, num(raw.requestedQty, 1));
  const dispatchedQty = Math.max(0, num(raw.dispatchedQty, requestedQty));
  const usedQty = Math.max(0, num(raw.usedQty, 0));
  const openedUnusedQty = Math.max(0, num(raw.openedUnusedQty, 0));
  const returnedOkQty = Math.max(0, num(raw.returnedOkQty, 0));
  const damagedQty = Math.max(0, num(raw.damagedQty, 0));
  const missingQty = Math.max(0, num(raw.missingQty, 0));
  const unitPrice = Math.max(0, num(raw.unitPrice, 0));
  const gstPercent = Math.max(0, Math.min(28, num(raw.gstPercent, 5)));
  return {
    itemId: str(raw.itemId, 60),
    itemName: str(raw.itemName, 200),
    kind: ['Implant', 'Instrument Set', 'Consumable'].includes(raw.kind) ? raw.kind : 'Implant',
    batchLotNo: str(raw.batchLotNo, 80),
    serialNo: str(raw.serialNo, 80),
    expiryDate: str(raw.expiryDate, 20),
    requestedQty,
    dispatchedQty,
    usedQty,
    openedUnusedQty,
    returnedOkQty,
    damagedQty,
    missingQty,
    unitPrice,
    gstPercent,
    varianceReason: str(raw.varianceReason, 200),
  };
}

function computeBilling(items = [], discountPercent = 0) {
  let subtotal = 0;
  let gstAmount = 0;
  for (const it of items) {
    const qty = Math.max(0, num(it.usedQty, 0));
    const lineBase = qty * Math.max(0, num(it.unitPrice, 0));
    const afterDisc = lineBase * (1 - Math.max(0, Math.min(100, num(discountPercent, 0))) / 100);
    const lineGst = afterDisc * (Math.max(0, num(it.gstPercent, 5)) / 100);
    subtotal += afterDisc;
    gstAmount += lineGst;
  }
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    gstAmount: Math.round(gstAmount * 100) / 100,
    totalAmount: Math.round((subtotal + gstAmount) * 100) / 100,
  };
}

async function adjustStock(db, items = [], mode) {
  // mode: 'reserve' | 'release_reserve' | 'dispatch_consume_return'
  for (const it of items) {
    if (!it.itemId || !ObjectId.isValid(it.itemId)) continue;
    const _id = new ObjectId(it.itemId);
    if (mode === 'reserve') {
      await db.collection(ITEMS_COL).updateOne(
        { _id },
        { $inc: { reservedQty: Math.max(0, num(it.requestedQty, 0)) }, $set: { updatedAt: new Date() } }
      );
    } else if (mode === 'release_reserve') {
      const existing = await db.collection(ITEMS_COL).findOne({ _id });
      if (existing) {
        const dec = Math.min(Math.max(0, num(existing.reservedQty, 0)), Math.max(0, num(it.requestedQty, 0)));
        if (dec > 0) {
          await db.collection(ITEMS_COL).updateOne(
            { _id },
            { $inc: { reservedQty: -dec }, $set: { updatedAt: new Date() } }
          );
        }
      }
    } else if (mode === 'reconcile_restore') {
      const existing = await db.collection(ITEMS_COL).findOne({ _id });
      if (existing) {
        const decRes = Math.min(Math.max(0, num(existing.reservedQty, 0)), Math.max(0, num(it.requestedQty, 0)));
        const usedAndLost = Math.max(0, num(it.usedQty, 0)) + Math.max(0, num(it.damagedQty, 0)) + Math.max(0, num(it.missingQty, 0));
        const decStock = Math.min(Math.max(0, num(existing.stockQty, 0)), usedAndLost);
        const setFields = { updatedAt: new Date() };
        if (num(it.returnedOkQty, 0) > 0) setFields.sterilityStatus = 'Pending CSSD';
        await db.collection(ITEMS_COL).updateOne(
          { _id },
          {
            $inc: { reservedQty: -decRes, stockQty: -decStock },
            $set: setFields,
          }
        );
      }
    }
  }
}

/* ───────────────────────── SUMMARY KPIs ───────────────────────── */
router.get('/summary', async (_req, res) => {
  try {
    const db = await getDb();
    const today = new Date().toISOString().slice(0, 10);
    const soon = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

    const [casesAgg, itemAgg] = await Promise.all([
      db.collection(CASES_COL).aggregate([
        {
          $group: {
            _id: null,
            totalCases: { $sum: 1 },
            requested: { $sum: { $cond: [{ $eq: ['$stage', 'requested'] }, 1, 0] } },
            ready: { $sum: { $cond: [{ $eq: ['$stage', 'ready'] }, 1, 0] } },
            dispatched: { $sum: { $cond: [{ $eq: ['$stage', 'dispatched'] }, 1, 0] } },
            handover_confirmed: { $sum: { $cond: [{ $eq: ['$stage', 'handover_confirmed'] }, 1, 0] } },
            consumed: { $sum: { $cond: [{ $eq: ['$stage', 'consumed'] }, 1, 0] } },
            reconciled: { $sum: { $cond: [{ $eq: ['$stage', 'reconciled'] }, 1, 0] } },
            billed: { $sum: { $cond: [{ $eq: ['$stage', 'billed'] }, 1, 0] } },
            closed: { $sum: { $cond: [{ $eq: ['$stage', 'closed'] }, 1, 0] } },
            exceptions: { $sum: { $cond: [{ $and: [{ $ne: ['$exceptionFlag', 'None'] }, { $ne: ['$exceptionFlag', null] }, { $ne: ['$exceptionFlag', ''] }] }, 1, 0] } },
            billedTotal: { $sum: { $ifNull: ['$billing.totalAmount', 0] } },
          },
        },
      ]).toArray(),
      db.collection(ITEMS_COL).aggregate([
        {
          $group: {
            _id: null,
            totalItems: { $sum: 1 },
            totalStock: { $sum: { $ifNull: ['$stockQty', 0] } },
            totalReserved: { $sum: { $ifNull: ['$reservedQty', 0] } },
            needsCssd: { $sum: { $cond: [{ $in: ['$sterilityStatus', ['Pending CSSD', 'Needs Sterilization', 'In CSSD']] }, 1, 0] } },
            expiringSoon: {
              $sum: {
                $cond: [
                  { $and: [{ $ne: ['$expiryDate', ''] }, { $ne: ['$expiryDate', null] }, { $lte: ['$expiryDate', soon] }, { $gte: ['$expiryDate', today] }] },
                  1,
                  0,
                ],
              },
            },
            expired: {
              $sum: {
                $cond: [
                  { $and: [{ $ne: ['$expiryDate', ''] }, { $ne: ['$expiryDate', null] }, { $lt: ['$expiryDate', today] }] },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]).toArray(),
    ]);

    res.json({
      ok: true,
      cases: {
        totalCases: 0, requested: 0, ready: 0, dispatched: 0, handover_confirmed: 0,
        consumed: 0, reconciled: 0, billed: 0, closed: 0, exceptions: 0, billedTotal: 0,
        ...(casesAgg[0] || {}),
        _id: undefined,
      },
      inventory: {
        totalItems: 0, totalStock: 0, totalReserved: 0, needsCssd: 0, expiringSoon: 0, expired: 0,
        ...(itemAgg[0] || {}),
        _id: undefined,
      },
    });
  } catch (err) {
    console.error('[ortho summary]', err);
    res.status(500).json({ ok: false, error: 'Failed to load orthopaedic implant summary.' });
  }
});

/* ───────────────────────── IMPLANT & SET INVENTORY ───────────────────────── */
router.get('/items', async (req, res) => {
  try {
    const db = await getDb();
    const q = regexEsc(req.query.q);
    const kind = str(req.query.kind, 40);
    const category = str(req.query.category, 40);
    const sterilityStatus = str(req.query.sterilityStatus, 40);
    const page = pageNum(req.query.page);
    const limit = Math.min(100, Math.max(10, num(req.query.limit, 25)));

    const filter = {};
    if (q) {
      filter.$or = ['code', 'name', 'batchLotNo', 'serialNo', 'category', 'location'].map((k) => ({
        [k]: { $regex: q, $options: 'i' },
      }));
    }
    if (kind && kind !== 'All') filter.kind = kind;
    if (category && category !== 'All') filter.category = category;
    if (sterilityStatus && sterilityStatus !== 'All') filter.sterilityStatus = sterilityStatus;

    const [rows, total] = await Promise.all([
      db.collection(ITEMS_COL).find(filter).sort({ updatedAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
      db.collection(ITEMS_COL).countDocuments(filter),
    ]);

    res.json({ ok: true, rows, total, page, limit });
  } catch (err) {
    console.error('[ortho items list]', err);
    res.status(500).json({ ok: false, error: 'Failed to load implants & instrument sets.' });
  }
});

router.post('/items', async (req, res) => {
  try {
    const b = req.body || {};
    const name = str(b.name, 200);
    if (!name) return res.status(400).json({ ok: false, error: 'Implant / Set name is required.' });
    const db = await getDb();
    const now = new Date();
    const doc = {
      code: str(b.code, 60) || `IMP-${Date.now().toString().slice(-6)}`,
      name,
      kind: ['Implant', 'Instrument Set', 'Consumable'].includes(b.kind) ? b.kind : 'Implant',
      category: str(b.category, 60) || 'Trauma',
      batchLotNo: str(b.batchLotNo, 80),
      serialNo: str(b.serialNo, 80),
      expiryDate: str(b.expiryDate, 20),
      sterilityStatus: str(b.sterilityStatus, 40) || 'Sterile',
      stockQty: Math.max(0, num(b.stockQty, 1)),
      reservedQty: 0,
      unitPrice: Math.max(0, num(b.unitPrice, 0)),
      gstPercent: Math.max(0, Math.min(28, num(b.gstPercent, 5))),
      location: str(b.location, 120) || 'Main Warehouse',
      bomItems: Array.isArray(b.bomItems) ? b.bomItems.map((x) => str(x, 120)).filter(Boolean) : [],
      notes: str(b.notes, 400),
      createdBy: actorName(req),
      createdAt: now,
      updatedAt: now,
    };
    const r = await db.collection(ITEMS_COL).insertOne(doc);
    res.status(201).json({ ok: true, row: { ...doc, _id: r.insertedId } });
  } catch (err) {
    console.error('[ortho item create]', err);
    res.status(500).json({ ok: false, error: 'Failed to create implant / set.' });
  }
});

router.patch('/items/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid item id.' });
    const b = req.body || {};
    const update = { updatedAt: new Date() };
    for (const k of ['code', 'name', 'kind', 'category', 'batchLotNo', 'serialNo', 'expiryDate', 'sterilityStatus', 'location', 'notes']) {
      if (b[k] !== undefined) update[k] = str(b[k], k === 'notes' ? 400 : 200);
    }
    if (b.stockQty !== undefined) update.stockQty = Math.max(0, num(b.stockQty, 0));
    if (b.unitPrice !== undefined) update.unitPrice = Math.max(0, num(b.unitPrice, 0));
    if (b.gstPercent !== undefined) update.gstPercent = Math.max(0, Math.min(28, num(b.gstPercent, 5)));
    if (Array.isArray(b.bomItems)) update.bomItems = b.bomItems.map((x) => str(x, 120)).filter(Boolean);

    const db = await getDb();
    const row = await db.collection(ITEMS_COL).findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: update },
      { returnDocument: 'after' }
    );
    if (!row) return res.status(404).json({ ok: false, error: 'Item not found.' });
    res.json({ ok: true, row });
  } catch (err) {
    console.error('[ortho item update]', err);
    res.status(500).json({ ok: false, error: 'Failed to update item.' });
  }
});

router.delete('/items/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid item id.' });
    const db = await getDb();
    const r = await db.collection(ITEMS_COL).deleteOne({ _id: new ObjectId(id) });
    if (!r.deletedCount) return res.status(404).json({ ok: false, error: 'Item not found.' });
    res.json({ ok: true });
  } catch (err) {
    console.error('[ortho item delete]', err);
    res.status(500).json({ ok: false, error: 'Failed to delete item.' });
  }
});

/* ───────────────────────── 7-STAGE CASES ───────────────────────── */
router.get('/cases', async (req, res) => {
  try {
    const db = await getDb();
    const q = regexEsc(req.query.q);
    const stage = str(req.query.stage, 40);
    const priority = str(req.query.priority, 30);
    const exceptionOnly = req.query.exception === 'true';
    const page = pageNum(req.query.page);
    const limit = Math.min(100, Math.max(10, num(req.query.limit, 20)));

    const filter = {};
    if (q) {
      filter.$or = ['caseNo', 'hospitalName', 'surgeonName', 'challanNo', 'invoiceNo', 'deliveryExecutive', 'surgeryType'].map((k) => ({
        [k]: { $regex: q, $options: 'i' },
      }));
    }
    if (stage && stage !== 'all') filter.stage = stage;
    if (priority && priority !== 'All') filter.priority = priority;
    if (exceptionOnly) filter.exceptionFlag = { $nin: ['None', '', null] };

    const [rows, total] = await Promise.all([
      db.collection(CASES_COL).find(filter).sort({ updatedAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
      db.collection(CASES_COL).countDocuments(filter),
    ]);

    res.json({ ok: true, rows, total, page, limit });
  } catch (err) {
    console.error('[ortho cases list]', err);
    res.status(500).json({ ok: false, error: 'Failed to load orthopaedic cases.' });
  }
});

// Stage 1: Request Received via Call -> Create Ticket & Reserve Stock
router.post('/cases', async (req, res) => {
  try {
    const b = req.body || {};
    const hospitalName = str(b.hospitalName, 200);
    const surgeonName = str(b.surgeonName, 160);
    if (!hospitalName || !surgeonName) {
      return res.status(400).json({ ok: false, error: 'Hospital name and surgeon name are required.' });
    }
    const db = await getDb();
    const now = new Date();
    const caseNo = await nextCode(db, CASES_COL, 'ORT');
    const items = Array.isArray(b.items) ? b.items.map(normalizeItem).filter((i) => i.itemName) : [];

    const doc = {
      caseNo,
      stage: 'requested',
      hospitalName,
      customerId: str(b.customerId, 60),
      surgeonName,
      surgeonPhone: str(b.surgeonPhone, 30),
      surgeryType: str(b.surgeryType, 80) || 'Trauma',
      surgeryDate: str(b.surgeryDate, 20),
      surgeryTime: str(b.surgeryTime, 20),
      priority: ['Normal', 'Urgent', 'Emergency'].includes(b.priority) ? b.priority : 'Normal',
      supplyMode: ['Loaner / Consignment', 'Direct Sale'].includes(b.supplyMode) ? b.supplyMode : 'Loaner / Consignment',
      callNotes: str(b.callNotes, 500),
      requestedBy: str(b.requestedBy, 120) || actorName(req),
      items,
      readiness: {},
      dispatch: {},
      handover: {},
      consumption: {},
      reconciliation: {},
      billing: { ...computeBilling(items, 0), paymentStatus: 'Pending', paidAmount: 0, creditDays: 30 },
      exceptionFlag: 'None',
      exceptionNote: '',
      timeline: [{ stage: 'requested', action: 'Request ticket created & stock reserved', by: actorName(req), at: now.toISOString(), note: str(b.callNotes, 250) }],
      createdAt: now,
      updatedAt: now,
    };

    const r = await db.collection(CASES_COL).insertOne(doc);
    await adjustStock(db, items, 'reserve');
    res.status(201).json({ ok: true, row: { ...doc, _id: r.insertedId } });
  } catch (err) {
    console.error('[ortho case create]', err);
    res.status(500).json({ ok: false, error: 'Failed to create implant request.' });
  }
});

// Advance / Update Stage (Stages 2..7 + Exceptions)
router.patch('/cases/:id/stage', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid case id.' });

    const db = await getDb();
    const existing = await db.collection(CASES_COL).findOne({ _id: new ObjectId(id) });
    if (!existing) return res.status(404).json({ ok: false, error: 'Case not found.' });

    const b = req.body || {};
    const targetStage = str(b.stage, 40);
    const now = new Date();
    const by = actorName(req);
    const update = { updatedAt: now };
    let note = str(b.note, 300);

    if (Array.isArray(b.items)) {
      update.items = b.items.map(normalizeItem).filter((i) => i.itemName);
    }
    const items = update.items || existing.items || [];

    // Handle exception / reschedule without forcing stage forward
    if (b.exceptionFlag !== undefined) {
      update.exceptionFlag = str(b.exceptionFlag, 60) || 'None';
      update.exceptionNote = str(b.exceptionNote, 300);
      if (b.rescheduledDate) update.surgeryDate = str(b.rescheduledDate, 20);
      note = note || `Exception updated: ${update.exceptionFlag}`;
    }

    if (targetStage && STAGES.includes(targetStage)) {
      update.stage = targetStage;

      if (targetStage === 'ready') {
        update.readiness = {
          sterilizationVerified: Boolean(b.sterilizationVerified ?? true),
          cssdBatchNo: str(b.cssdBatchNo, 80),
          qcCheckedBy: str(b.qcCheckedBy, 120) || by,
          kitChecklistComplete: Boolean(b.kitChecklistComplete ?? true),
          serialLotLocked: true,
          qcNotes: str(b.qcNotes, 300),
          preparedAt: now.toISOString(),
        };
        note = note || 'Asset readiness, sterility & serial/lot lock verified';
      } else if (targetStage === 'dispatched') {
        const challanNo = existing.challanNo || (await nextCode(db, CASES_COL, 'DC-ORT'));
        update.challanNo = challanNo;
        update.deliveryExecutive = str(b.deliveryExecutive, 120);
        update.dispatch = {
          challanNo,
          deliveryExecutive: str(b.deliveryExecutive, 120),
          deliveryPhone: str(b.deliveryPhone, 30),
          vehicleRoute: str(b.vehicleRoute, 120),
          dropOffPoint: str(b.dropOffPoint, 120) || 'OT / Central Sterile',
          sealedBoxCount: Math.max(1, num(b.sealedBoxCount, 1)),
          dispatchedAt: now.toISOString(),
        };
        note = note || `Dispatched via ${update.dispatch.deliveryExecutive || 'Field Staff'} (${challanNo})`;
      } else if (targetStage === 'handover_confirmed') {
        update.handover = {
          receiverName: str(b.receiverName, 120),
          receiverRole: str(b.receiverRole, 60) || 'OT Staff',
          receiverPhone: str(b.receiverPhone, 30),
          boxSealVerified: Boolean(b.boxSealVerified ?? true),
          trayCount: Math.max(1, num(b.trayCount, 1)),
          handoverOtp: str(b.handoverOtp, 20),
          proofPhotoUrl: str(b.proofPhotoUrl, 500),
          signedChallanUrl: str(b.signedChallanUrl, 500),
          handoverConfirmedAt: now.toISOString(),
        };
        if (existing.exceptionFlag === 'Unconfirmed Handover') update.exceptionFlag = 'None';
        note = note || `Handover confirmed by ${update.handover.receiverName || 'Hospital Staff'}`;
      } else if (targetStage === 'consumed') {
        update.consumption = {
          patientRef: str(b.patientRef, 80),
          surgeonConfirmed: Boolean(b.surgeonConfirmed ?? true),
          surgeryNotes: str(b.surgeryNotes, 400),
          loggedBy: by,
          loggedAt: now.toISOString(),
        };
        update.billing = {
          ...(existing.billing || {}),
          ...computeBilling(items, existing.billing?.discountPercent || 0),
        };
        note = note || 'Post-surgery implant consumption & batch traceability logged';
      } else if (targetStage === 'reconciled') {
        const totalDispatched = items.reduce((s, i) => s + num(i.dispatchedQty, 0), 0);
        const totalUsed = items.reduce((s, i) => s + num(i.usedQty, 0), 0);
        const totalReturnedOk = items.reduce((s, i) => s + num(i.returnedOkQty, 0), 0);
        const totalDamaged = items.reduce((s, i) => s + num(i.damagedQty, 0), 0);
        const totalMissing = items.reduce((s, i) => s + num(i.missingQty, 0), 0);
        const balanced = totalDispatched === totalUsed + totalReturnedOk + totalDamaged + totalMissing;

        update.reconciliation = {
          returnPickupBy: str(b.returnPickupBy, 120) || by,
          reSterilizationStatus: str(b.reSterilizationStatus, 60) || 'Pending CSSD',
          totalDispatched,
          totalUsed,
          totalReturnedOk,
          totalDamaged,
          totalMissing,
          balanced,
          reconciledAt: now.toISOString(),
        };
        if (totalMissing > 0 || totalDamaged > 0) {
          update.exceptionFlag = totalMissing > 0 ? 'Missing Tray/Part' : 'Damaged Seal/Item';
        } else if (['Missing Tray/Part', 'Damaged Seal/Item'].includes(existing.exceptionFlag)) {
          update.exceptionFlag = 'None';
        }
        if (!existing.reconciliation?.stockRestored) {
          await adjustStock(db, items, 'reconcile_restore');
          update.reconciliation.stockRestored = true;
        }
        note = note || `Return & reconciliation logged (Used: ${totalUsed}, Returned OK: ${totalReturnedOk})`;
      } else if (targetStage === 'billed') {
        const invoiceNo = existing.invoiceNo || (await nextCode(db, CASES_COL, 'INV-ORT'));
        const discountPercent = num(b.discountPercent, existing.billing?.discountPercent || 0);
        const creditDays = Math.max(0, num(b.creditDays, existing.billing?.creditDays || 30));
        const totals = computeBilling(items, discountPercent);
        const paidAmount = Math.max(0, num(b.paidAmount, existing.billing?.paidAmount || 0));
        const paymentStatus = paidAmount >= totals.totalAmount && totals.totalAmount > 0 ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Pending';
        update.invoiceNo = invoiceNo;
        update.billing = {
          invoiceNo,
          rateContractApplied: str(b.rateContractApplied, 120) || 'Standard Hospital Rate',
          discountPercent,
          creditDays,
          ...totals,
          paidAmount,
          paymentStatus,
          paymentRef: str(b.paymentRef, 120),
          billedAt: now.toISOString(),
        };
        note = note || `GST Invoice ${invoiceNo} generated (₹${totals.totalAmount})`;
      } else if (targetStage === 'closed') {
        update.closedAt = now.toISOString();
        update.closedBy = by;
        if (b.paidAmount !== undefined || b.paymentStatus) {
          const prev = existing.billing || {};
          const paidAmount = b.paidAmount !== undefined ? num(b.paidAmount, prev.paidAmount || 0) : (prev.paidAmount || 0);
          update.billing = {
            ...prev,
            paidAmount,
            paymentStatus: str(b.paymentStatus, 30) || (paidAmount >= (prev.totalAmount || 0) ? 'Paid' : 'Partial'),
            paymentRef: str(b.paymentRef, 120) || prev.paymentRef || '',
          };
        }
        note = note || 'Case financially settled & closed';
      }
    }

    const timelineEntry = {
      stage: update.stage || existing.stage,
      action: note || 'Case updated',
      by,
      at: now.toISOString(),
      note: str(b.exceptionNote, 200),
    };

    const row = await db.collection(CASES_COL).findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: update, $push: { timeline: timelineEntry } },
      { returnDocument: 'after' }
    );
    res.json({ ok: true, row });
  } catch (err) {
    console.error('[ortho case stage]', err);
    res.status(500).json({ ok: false, error: 'Failed to update case stage.' });
  }
});

router.delete('/cases/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid case id.' });
    const db = await getDb();
    const existing = await db.collection(CASES_COL).findOne({ _id: new ObjectId(id) });
    if (!existing) return res.status(404).json({ ok: false, error: 'Case not found.' });
    if (!existing.reconciliation?.stockRestored && existing.stage !== 'closed') {
      await adjustStock(db, existing.items || [], 'release_reserve');
    }
    await db.collection(CASES_COL).deleteOne({ _id: new ObjectId(id) });
    res.json({ ok: true });
  } catch (err) {
    console.error('[ortho case delete]', err);
    res.status(500).json({ ok: false, error: 'Failed to delete case.' });
  }
});

export default router;
