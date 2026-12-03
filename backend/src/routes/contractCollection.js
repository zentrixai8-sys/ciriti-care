import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../db.js';

const router = Router();
const COL = 'contract_collection_calls';

/**
 * Contract Collection Call — three stage-wise steps with a reschedule loop:
 *
 *   1. Plan Visit by Own      → stage 'planned'
 *   2. Visit Customer / Site  → stage 'visited'
 *   3. Outcome                → 'Close'      → stage 'closed'
 *                             → 'Reschedule' → back to stage 'planned' (next cycle)
 */
const NEXT_STAGE = { planned: 'visited', visited: 'closed' };
const STAGE_FILTERS = { planned: ['planned'], visited: ['visited'], closed: ['closed'] };

const PRIORITIES = ['Normal', 'Urgent', 'Critical'];
const PAY_MODES = ['None', 'Cash', 'Cheque', 'NEFT / RTGS', 'UPI', 'Adjustment'];
const OUTCOMES = ['Close', 'Reschedule'];

const num = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const money = (v, fallback = 0) => Math.max(0, Math.round(num(v, fallback) * 100) / 100);
const str = (v, max = 250) => String(v ?? '').trim().slice(0, max);
const pageNum = (v) =>
  Number.isSafeInteger(Number(v)) && Number(v) > 0 ? Math.min(Number(v), 100000) : 1;
const regexEsc = (v) => str(v, 120).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isoDate = (v) => {
  const t = str(v, 20);
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : '';
};
const clockTime = (v) => {
  const t = str(v, 10);
  return /^\d{2}:\d{2}$/.test(t) ? t : '';
};

function actorName(req) {
  return str(req.accountName || req.accountEmail || req.accountRole || 'Staff', 120);
}

async function nextCode(db, prefix) {
  const year = new Date().getFullYear();
  const count = await db.collection(COL).countDocuments();
  return `${prefix}-${year}-${String(count + 1).padStart(4, '0')}`;
}

/* ───────────────────────── SUMMARY KPIs ───────────────────────── */
router.get('/summary', async (_req, res) => {
  try {
    const db = await getDb();
    const today = new Date().toISOString().slice(0, 10);

    const [agg] = await db.collection(COL).aggregate([
      {
        $group: {
          _id: null,
          totalCalls: { $sum: 1 },
          planned: { $sum: { $cond: [{ $eq: ['$stage', 'planned'] }, 1, 0] } },
          visited: { $sum: { $cond: [{ $eq: ['$stage', 'visited'] }, 1, 0] } },
          closed: { $sum: { $cond: [{ $eq: ['$stage', 'closed'] }, 1, 0] } },
          rescheduled: { $sum: { $cond: [{ $gt: [{ $ifNull: ['$cycle', 1] }, 1] }, 1, 0] } },
          overdue: {
            $sum: {
              $cond: [
                { $and: [
                  { $ne: ['$stage', 'closed'] },
                  { $ne: ['$plannedVisitDate', ''] },
                  { $lt: ['$plannedVisitDate', today] },
                ] },
                1, 0,
              ],
            },
          },
          outstandingTotal: { $sum: { $ifNull: ['$outstandingAmount', 0] } },
          collectedTotal: { $sum: { $ifNull: ['$totalCollected', 0] } },
        },
      },
    ]).toArray();

    res.json({
      ok: true,
      summary: {
        totalCalls: 0, planned: 0, visited: 0, closed: 0, rescheduled: 0,
        overdue: 0, outstandingTotal: 0, collectedTotal: 0,
        ...(agg || {}),
        _id: undefined,
      },
    });
  } catch (err) {
    console.error('[collection summary]', err);
    res.status(500).json({ ok: false, error: 'Failed to load collection call summary.' });
  }
});

/* ───────────────────────── LIST ───────────────────────── */
router.get('/calls', async (req, res) => {
  try {
    const db = await getDb();
    const q = regexEsc(req.query.q);
    const stage = str(req.query.stage, 40);
    const priority = str(req.query.priority, 30);
    const overdueOnly = req.query.overdue === 'true';
    const page = pageNum(req.query.page);
    const limit = Math.min(100, Math.max(10, num(req.query.limit, 20)));

    const filter = {};
    if (q) {
      filter.$or = ['callNo', 'customerName', 'contactPerson', 'contractRef', 'invoiceRef', 'assignedTo', 'location']
        .map((k) => ({ [k]: { $regex: q, $options: 'i' } }));
    }
    if (stage && stage !== 'all') filter.stage = { $in: STAGE_FILTERS[stage] || [stage] };
    if (priority && priority !== 'All') filter.priority = priority;
    if (overdueOnly) {
      filter.stage = { $ne: 'closed' };
      filter.plannedVisitDate = { $lt: new Date().toISOString().slice(0, 10), $ne: '' };
    }

    const [rows, total] = await Promise.all([
      db.collection(COL).find(filter).sort({ updatedAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
      db.collection(COL).countDocuments(filter),
    ]);

    res.json({ ok: true, rows, total, page, limit });
  } catch (err) {
    console.error('[collection list]', err);
    res.status(500).json({ ok: false, error: 'Failed to load collection calls.' });
  }
});

/* ───────────────────────── STAGE 1 — PLAN VISIT ───────────────────────── */
router.post('/calls', async (req, res) => {
  try {
    const b = req.body || {};
    const customerName = str(b.customerName, 200);
    const plannedVisitDate = isoDate(b.plannedVisitDate);
    if (!customerName) return res.status(400).json({ ok: false, error: 'Customer / client name is required.' });
    if (!plannedVisitDate) return res.status(400).json({ ok: false, error: 'A planned visit date is required.' });

    const db = await getDb();
    const now = new Date();
    const callNo = await nextCode(db, 'CC');
    const by = actorName(req);

    const doc = {
      callNo,
      stage: 'planned',
      cycle: 1,
      // Stage 1 — Plan Visit by Own
      customerName,
      customerId: str(b.customerId, 60),
      contactPerson: str(b.contactPerson, 160),
      phone: str(b.phone, 30),
      contractRef: str(b.contractRef, 80),
      invoiceRef: str(b.invoiceRef, 80),
      outstandingAmount: money(b.outstandingAmount, 0),
      dueDate: isoDate(b.dueDate),
      plannedVisitDate,
      plannedVisitTime: clockTime(b.plannedVisitTime),
      location: str(b.location, 300),
      assignedTo: str(b.assignedTo, 120) || by,
      priority: PRIORITIES.includes(b.priority) ? b.priority : 'Normal',
      planNotes: str(b.planNotes, 500),
      plannedBy: by,
      plannedAt: now.toISOString(),
      // filled in later stages
      visit: {},
      outcome: {},
      totalCollected: 0,
      cycles: [],
      timeline: [{
        stage: 'planned', cycle: 1, action: `Collection visit planned for ${plannedVisitDate}`,
        by, at: now.toISOString(), note: str(b.planNotes, 250),
      }],
      createdAt: now,
      updatedAt: now,
    };

    const r = await db.collection(COL).insertOne(doc);
    res.status(201).json({ ok: true, row: { ...doc, _id: r.insertedId } });
  } catch (err) {
    console.error('[collection create]', err);
    res.status(500).json({ ok: false, error: 'Failed to plan the collection visit.' });
  }
});

/* ───────────── STAGE 2 & 3 — VISIT, THEN CLOSE OR RESCHEDULE ───────────── */
router.patch('/calls/:id/stage', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid call id.' });

    const db = await getDb();
    const existing = await db.collection(COL).findOne({ _id: new ObjectId(id) });
    if (!existing) return res.status(404).json({ ok: false, error: 'Collection call not found.' });

    const b = req.body || {};
    const targetStage = str(b.stage, 40);
    if (targetStage && NEXT_STAGE[existing.stage] !== targetStage) {
      return res.status(409).json({ ok: false, error: 'Only the next collection stage is available.' });
    }

    const now = new Date();
    const by = actorName(req);
    const cycle = Math.max(1, num(existing.cycle, 1));
    const update = { updatedAt: now };
    let note = str(b.note, 300);
    let nextStage = targetStage;

    if (targetStage === 'visited') {
      const visitDate = isoDate(b.visitDate);
      const metPerson = str(b.metPerson, 160);
      if (!visitDate) return res.status(400).json({ ok: false, error: 'Enter the actual visit date.' });
      if (!metPerson) return res.status(400).json({ ok: false, error: 'Enter who you met at the customer / site.' });

      const amountCollected = money(b.amountCollected, 0);
      const paymentMode = PAY_MODES.includes(b.paymentMode) ? b.paymentMode : 'None';
      if (amountCollected > 0 && paymentMode === 'None') {
        return res.status(400).json({ ok: false, error: 'Select the payment mode for the amount collected.' });
      }

      update.stage = 'visited';
      update.visit = {
        visitDate,
        visitTime: clockTime(b.visitTime),
        visitedBy: str(b.visitedBy, 120) || by,
        metPerson,
        metDesignation: str(b.metDesignation, 120),
        siteConfirmed: Boolean(b.siteConfirmed),
        discussionSummary: str(b.discussionSummary, 800),
        amountCollected,
        paymentMode,
        paymentRef: str(b.paymentRef, 80),
        receiptNo: str(b.receiptNo, 80),
        proofPhotoUrl: str(b.proofPhotoUrl, 500),
        visitRemarks: str(b.visitRemarks, 500),
        loggedBy: by,
        loggedAt: now.toISOString(),
      };
      update.totalCollected = money(num(existing.totalCollected, 0) + amountCollected);
      note = note || `Visit logged${amountCollected > 0 ? ` · collected ₹${amountCollected}` : ' · no collection'}`;

    } else if (targetStage === 'closed') {
      const outcome = OUTCOMES.includes(b.outcome) ? b.outcome : '';
      if (!outcome) return res.status(400).json({ ok: false, error: 'Select whether to close or reschedule this call.' });

      if (outcome === 'Reschedule') {
        /* ── Reschedule: archive this cycle and loop back to Stage 1 ── */
        const newDate = isoDate(b.newVisitDate);
        const reason = str(b.rescheduleReason, 400);
        if (!newDate) return res.status(400).json({ ok: false, error: 'Enter the new planned visit date.' });
        if (!reason) return res.status(400).json({ ok: false, error: 'Enter why this visit is being rescheduled.' });

        nextStage = 'planned';
        update.stage = 'planned';
        update.cycle = cycle + 1;
        update.plannedVisitDate = newDate;
        update.plannedVisitTime = clockTime(b.newVisitTime);
        update.planNotes = reason;
        update.plannedBy = by;
        update.plannedAt = now.toISOString();
        update.visit = {};
        update.outcome = {};
        update.cycles = [
          ...(Array.isArray(existing.cycles) ? existing.cycles : []),
          {
            cycle,
            plannedVisitDate: existing.plannedVisitDate || '',
            plannedVisitTime: existing.plannedVisitTime || '',
            visit: existing.visit || {},
            outcome: 'Reschedule',
            rescheduleReason: reason,
            commitmentDate: isoDate(b.commitmentDate),
            newVisitDate: newDate,
            decidedBy: str(b.decidedBy, 120) || by,
            decidedAt: now.toISOString(),
          },
        ];
        note = `Rescheduled to ${newDate} — cycle ${cycle + 1} planned`;

      } else {
        /* ── Close: collection complete ── */
        const finalCollected = money(b.finalCollected, num(existing.totalCollected, 0));
        update.stage = 'closed';
        update.totalCollected = finalCollected;
        update.closedAt = now.toISOString();
        update.closedBy = str(b.closedBy, 120) || by;
        update.outcome = {
          outcome: 'Close',
          finalCollected,
          balanceRemaining: money(Math.max(0, num(existing.outstandingAmount, 0) - finalCollected)),
          closureDate: isoDate(b.closureDate) || now.toISOString().slice(0, 10),
          closedBy: str(b.closedBy, 120) || by,
          closingRemarks: str(b.closingRemarks, 500),
          decidedAt: now.toISOString(),
        };
        update.cycles = [
          ...(Array.isArray(existing.cycles) ? existing.cycles : []),
          {
            cycle,
            plannedVisitDate: existing.plannedVisitDate || '',
            plannedVisitTime: existing.plannedVisitTime || '',
            visit: existing.visit || {},
            outcome: 'Close',
            decidedBy: str(b.closedBy, 120) || by,
            decidedAt: now.toISOString(),
          },
        ];
        note = `Collection complete — closed with ₹${finalCollected} collected`;
      }
    }

    // Standalone edit of the planned visit (no stage advance)
    if (!targetStage && (b.plannedVisitDate !== undefined || b.planNotes !== undefined)) {
      if (b.plannedVisitDate !== undefined) {
        const d = isoDate(b.plannedVisitDate);
        if (!d) return res.status(400).json({ ok: false, error: 'Enter a valid planned visit date.' });
        update.plannedVisitDate = d;
      }
      if (b.plannedVisitTime !== undefined) update.plannedVisitTime = clockTime(b.plannedVisitTime);
      if (b.planNotes !== undefined) update.planNotes = str(b.planNotes, 500);
      note = note || 'Visit plan updated';
    }

    const timelineEntry = {
      stage: nextStage || existing.stage,
      cycle: update.cycle || cycle,
      action: note || 'Collection call updated',
      by,
      at: now.toISOString(),
      note: str(b.note, 200),
    };

    const row = await db.collection(COL).findOneAndUpdate(
      { _id: new ObjectId(id), stage: existing.stage },
      { $set: update, $push: { timeline: timelineEntry } },
      { returnDocument: 'after' }
    );
    if (!row) return res.status(409).json({ ok: false, error: 'The call stage changed. Reopen it and try again.' });
    res.json({ ok: true, row });
  } catch (err) {
    console.error('[collection stage]', err);
    res.status(500).json({ ok: false, error: 'Failed to update the collection call.' });
  }
});

router.delete('/calls/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) return res.status(400).json({ ok: false, error: 'Invalid call id.' });
    const db = await getDb();
    const r = await db.collection(COL).deleteOne({ _id: new ObjectId(id) });
    if (!r.deletedCount) return res.status(404).json({ ok: false, error: 'Collection call not found.' });
    res.json({ ok: true });
  } catch (err) {
    console.error('[collection delete]', err);
    res.status(500).json({ ok: false, error: 'Failed to delete the collection call.' });
  }
});

export default router;
