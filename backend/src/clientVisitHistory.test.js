import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseLegacyDateTime,
  buildLegacySalesTaskMatch,
  mapLegacySalesTaskToHistory,
} from './routes/clientVisitHistory.js';

test('parseLegacyDateTime parses Indian locale strings into IST Date objects', () => {
  const dt = parseLegacyDateTime('29/4/2026, 11:06:58 am');
  assert.ok(dt instanceof Date);
  assert.equal(dt.toISOString(), '2026-04-29T05:36:58.000Z');

  const pm = parseLegacyDateTime('3/11/2026, 3:46:40 pm');
  assert.ok(pm instanceof Date);
  assert.equal(pm.toISOString(), '2026-11-03T10:16:40.000Z');
});

test('buildLegacySalesTaskMatch matches hospital, doctor, and phone across schemas', () => {
  const filter = buildLegacySalesTaskMatch(
    {
      customerName: 'KALPVRIKSH HOSPITAL',
      doctorName: 'Dr. Satpal Singh',
      contactNumber: '9755660524',
    },
    'admin',
    'admin1',
  );
  assert.ok(Array.isArray(filter.$or));
  assert.ok(filter.$or.length >= 5);
});

test('mapLegacySalesTaskToHistory converts salestasks doc to ClientVisitHistory format', () => {
  const mapped = mapLegacySalesTaskToHistory(
    {
      _id: '69f1984ae291dc93659822ae',
      employeeId: 'emp1',
      title: 'agarwal hospital',
      customerName: 'Siddharth Agrawal',
      customerPhone: '9109918210',
      isStartedTime: '3/11/2026, 3:46:27 pm',
      isEndedTime: '3/11/2026, 3:46:40 pm',
      isTaskCompleted: true,
      status: 'Completed Task',
      remarkAndDate: [{ remark: 'no requirement' }],
      locationName: 'Raipur, CG',
    },
    new Map([['emp1', 'SUMIT KUMAR']]),
  );

  assert.equal(mapped.source, 'salestasks');
  assert.equal(mapped.employeeName, 'SUMIT KUMAR');
  assert.equal(mapped.personName, 'Siddharth Agrawal');
  assert.equal(mapped.contactNumber, '9109918210');
  assert.equal(mapped.stayDuration, '13s');
  assert.equal(mapped.discussionPoint, 'no requirement');
  assert.equal(mapped.status, 'completed');
});
