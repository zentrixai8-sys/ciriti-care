import { createHash } from 'node:crypto';
import { ObjectId } from 'mongodb';

export function meetingDate(value, now = new Date()) {
  if (value == null || value === '') return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Enter a valid next meeting date.');
  const parsed = new Date(value + 'T00:00:00Z');
  if (isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) throw new Error('Enter a valid next meeting date.');
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = type => parts.find(part => part.type === type).value;
  if (value < get('year') + '-' + get('month') + '-' + get('day')) throw new Error('Next meeting date cannot be in the past.');
  const [year, month, day] = value.split('-').map(Number);
  // Match the existing Visit Plans date filter and plan creation convention.
  return new Date(year, month - 1, day);
}
export function nextMeetingPlan(visit, date, personName, contactNumber, now = new Date()) {
  return {
    _id: new ObjectId(createHash('sha256').update('next-meeting:' + String(visit._id)).digest('hex').slice(0, 24)),
    previousVisitId: String(visit._id), employeeId: visit.employeeId,
    salesPersonName: visit.salesPersonName || visit.employeeName || 'Employee',
    shift: visit.shift || 'morning', customerName: visit.customerName,
    doctorName: visit.doctorName || personName, contactNumber,
    address: visit.address || visit.city || '', city: visit.city || visit.address || '',
    purpose: 'Follow-up meeting', status: 'planned', date,
    createdAt: now, updatedAt: now,
  };
}
