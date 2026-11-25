import { calculateAmcPeriod, isValidIsoDate } from './salesOrders.js';

export const AMC_OUTCOMES = ['contacted', 'callback', 'no_answer', 'not_interested', 'other'];
export const amcToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
export function amcDay(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}
export function amcStatus(endDate, today = amcToday()) {
  const day = amcDay(endDate);
  if (!day) return 'missing_dates';
  const remaining = Math.round((Date.parse(day) - Date.parse(today)) / 86400000);
  return remaining < 0 ? 'expired' : remaining <= 30 ? 'near_expiry' : 'active';
}
const text = (value, max) => {
  if (typeof value !== 'string' || value.trim().length > max) throw new Error(`Enter text of ${max} characters or fewer.`);
  return value.trim();
};
export function validateAmcAction(body, action, now = new Date()) {
  if (!body || !Number.isSafeInteger(body.revision) || body.revision < 0) throw new Error('Reload this AMC record before saving.');
  if (!/^[a-zA-Z0-9-]{16,100}$/.test(body.requestId || '')) throw new Error('A valid request ID is required.');
  const notes = text(body.notes ?? '', 4000);
  if (action === 'renew') {
    if (!isValidIsoDate(body.startDate) || body.startDate < '1900-01-01' || body.startDate > '9994-12-31') throw new Error('Enter a renewal start date between 1900 and 9994.');
    const period = calculateAmcPeriod(body.startDate, body.years);
    return { ...period, notes };
  }
  if (!AMC_OUTCOMES.includes(body.outcome)) throw new Error('Select a valid call result.');
  if (!notes) throw new Error('Add a discussion note or call result.');
  const followUpOn = body.followUpOn || '';
  if (followUpOn && (!isValidIsoDate(followUpOn) || followUpOn < amcToday(now))) throw new Error('Select today or a future callback date.');
  if (body.outcome === 'callback' && !followUpOn) throw new Error('Choose the next callback date.');
  if (body.outcome === 'not_interested' && followUpOn) throw new Error('Remove the callback date for a closed follow-up.');
  const contactNumber = text(body.contactNumber ?? '', 40);
  if (contactNumber && !/^\+?[\d ()-]{7,40}$/.test(contactNumber)) throw new Error('Enter a valid contact number.');
  if (contactNumber && (contactNumber.replace(/\D/g, '').length < 7 || contactNumber.replace(/\D/g, '').length > 15)) throw new Error('Enter a valid contact number.');
  return { outcome: body.outcome, notes, followUpOn, contactNumber };
}

// The contract change and its audit event are one atomic write on the source equipment.
// Revision + source timestamps also protect against concurrent equipment directory edits.
export async function saveAmcAction(collection, record, body, action, actor, now = new Date()) {
  if ((record.amcEvents || []).some(event => event.requestId === body.requestId)) return { duplicate: true };
  if ((record.amcRevision || 0) !== body.revision) throw Object.assign(new Error('This AMC was updated by someone else. Close this form and reload the record.'), { status: 409 });
  const data = validateAmcAction(body, action, now);
  const initial = record.amcInitialContract || { startDate: amcDay(record.startDate), endDate: amcDay(record.endDate), recordedAt: record.createdAt || null };
  const event = { requestId: body.requestId, type: action, at: now, actorId: actor.id, actorName: actor.name, notes: data.notes };
  const changes = { amcInitialContract: initial, updatedAt: now, amcRevision: body.revision + 1 };
  if (action === 'renew') {
    const oldEnd = amcDay(record.endDate);
    if (oldEnd && data.startDate <= oldEnd) throw Object.assign(new Error('The renewed AMC must start after the current contract ends.'), { status: 400 });
    Object.assign(event, { previousStartDate: amcDay(record.startDate), previousEndDate: oldEnd, startDate: data.startDate, endDate: data.endDate, years: data.years });
    Object.assign(changes, { startDate: new Date(data.startDate), endDate: new Date(data.endDate), amcYears: data.years, amcStage: 'renewed', amcFollowUpOn: '', amcLastContactAt: now });
  } else {
    Object.assign(event, data);
    Object.assign(changes, { amcStage: data.outcome, amcFollowUpOn: data.followUpOn, amcLastContactAt: now });
    if (data.contactNumber) changes.amcContactNumber = data.contactNumber;
  }
  const filter = {
    _id: record._id, contractType: record.contractType,
    amcRevision: Object.hasOwn(record, 'amcRevision') ? record.amcRevision : { $exists: false },
    updatedAt: Object.hasOwn(record, 'updatedAt') ? record.updatedAt : { $exists: false },
    endDate: record.endDate ?? null,
    'amcEvents.requestId': { $ne: body.requestId },
  };
  const result = await collection.updateOne(filter, { $set: changes, $push: { amcEvents: event } });
  if (!result.matchedCount) {
    const repeated = await collection.findOne({ _id: record._id, 'amcEvents.requestId': body.requestId }, { projection: { _id: 1 } });
    if (repeated) return { duplicate: true };
    throw Object.assign(new Error('The record changed while saving. Close this form and reload before trying again.'), { status: 409 });
  }
  return { duplicate: false };
}
