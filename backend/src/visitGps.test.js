import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { getDb, getClient } from './db.js';
import { gpsDistanceStages, visitGpsPipeline, visitGpsQuery, visitGpsScope } from './visitGps.js';

test('month and date filters use inclusive India calendar days, including leap years', () => {
  const nov = visitGpsQuery({ month: '2026-11' });
  assert.equal(nov.start.toISOString(), '2026-10-31T18:30:00.000Z');
  assert.equal(nov.end.toISOString(), '2026-11-30T18:30:00.000Z');
  const dec = visitGpsQuery({ month: '2026-12' });
  assert.equal(dec.end.toISOString(), '2026-12-31T18:30:00.000Z');
  const leap = visitGpsQuery({ from: '2028-02-29', to: '2028-02-29' });
  assert.equal(leap.end - leap.start, 86400000);
  assert.equal(visitGpsQuery({}).start, null);
});

test('invalid months, impossible dates, mixed periods and reversed ranges are rejected', () => {
  for (const input of [{ month: '2026-13' }, { month: '2026-1' }, { month: '2026-11', from: '2026-11-01' }, { month: '0090-01' }, { from: '2026-02-30' }, { from: '2026-11-20', to: '2026-11-01' }]) assert.throws(() => visitGpsQuery(input));
  const request = visitGpsQuery({ page: '-1', limit: '999999', q: '  Hospital.*  ' });
  assert.equal(request.page, 1); assert.equal(request.limit, 200); assert.equal(request.q, 'hospital.*');
});

test('employees can only measure their own routes, including legacy string employee IDs', () => {
  const userId = new ObjectId().toString();
  for (const role of ['employee', 'sales', 'user']) {
    const scope = visitGpsScope(role, userId);
    assert.equal(scope.employeeId.$in[0].toString(), userId);
    assert.equal(scope.employeeId.$in[1], userId);
  }
  assert.equal(visitGpsScope('admin', userId).employeeId, undefined);
});

test('pagination and text search apply after the full daily route calculation', () => {
  const options = visitGpsQuery({ month: '2026-11', page: '2', q: 'company.*', mobile: '9999999999' });
  const pipeline = visitGpsPipeline(options, { visits: 'visits', employees: 'employees' }, visitGpsScope('admin', ''));
  const last = pipeline.at(-1).$facet;
  assert.equal(last.rows.find(stage => stage.$skip !== undefined).$skip, 50);
  assert.equal(last.rows.find(stage => stage.$limit !== undefined).$limit, 50);
  assert.ok(last.rows[0].$match.$expr);
  assert.equal(last.summary[0].$match.$expr, undefined);
  assert.equal(last.summary[0].$match.mobileNumber, '9999999999');
  assert.equal(pipeline.filter(stage => stage.$setWindowFields).length, 2);
  assert.deepEqual(pipeline[0].$match.customerName.$nin, ['', null]);
});

// Integration tests use virtual documents only; no fixtures are inserted or real records changed.
const databaseAvailable = !!process.env.MONGODB_URI;
const point = (_id, employeeKey, dateTime, latitude, longitude, source = 'Check In') => ({ _id, employeeKey, dateTime: new Date(dateTime), latitude, longitude, source, _sortOrder: source === 'Check Out' ? 1 : 0, name: employeeKey, mobileNumber: '9999999999' });
async function calculate(points, options = {}) {
  const query = visitGpsQuery(options);
  const pipeline = visitGpsPipeline(query, { visits: 'visits', employees: 'employees' }, {});
  const normalizedStart = pipeline.findIndex(stage => stage.$replaceWith === '$points') + 1;
  const db = await getDb();
  const result = await db.command({ aggregate: 1, pipeline: [{ $documents: points }, ...pipeline.slice(normalizedStart)], cursor: { batchSize: 100 }, maxTimeMS: 15000 });
  return result.cursor.firstBatch[0];
}
after(async () => { if (databaseAvailable) await (await getClient()).close(); });

test('GPS distance adds check-in → checkout → next check-in, separated by employee and day', { skip: !databaseAvailable }, async () => {
  const result = await calculate([
    point('a1', 'A', '2026-11-17T03:30Z', 0, 0), point('a2', 'A', '2026-11-17T04:30Z', 0, 1, 'Check Out'),
    point('a3', 'A', '2026-11-17T05:30Z', 0, 2), point('a4', 'A', '2026-11-17T06:30Z', 0, 3, 'Check Out'),
    point('b1', 'B', '2026-11-17T04:00Z', 10, 10), point('b2', 'B', '2026-11-17T05:00Z', 10, 11, 'Check Out'),
    point('a5', 'A', '2026-11-18T03:30Z', 0, 50), point('a6', 'A', '2026-11-18T04:30Z', 0, 51, 'Check Out'),
  ], { month: '2026-11' });
  const rows = new Map(result.rows.map(row => [row._id, row]));
  assert.equal(rows.get('a1').distanceKm, null);
  assert.equal(rows.get('a5').dayRunningKm, 0);
  assert.equal(rows.get('b1').distanceKm, null, 'Same phone must not join different employees');
  assert.ok(Math.abs(rows.get('a3').distanceKm - 111.195) < 0.001);
  assert.ok(Math.abs(rows.get('a4').dayRunningKm - 333.585) < 0.001);
  assert.ok(Math.abs(result.summary[0].distanceKm - (4 * 111.195080 + 109.505584)) < 0.002);
  assert.equal(result.summary[0].employees, 2); assert.equal(result.summary[0].days, 2);
});

test('missing and invalid fixes break legs; India midnight resets running even within one UTC date', { skip: !databaseAvailable }, async () => {
  const result = await calculate([
    point('a1', 'A', '2026-11-17T03:30Z', 0, 0), point('a2', 'A', '2026-11-17T04:30Z', null, null, 'Check Out'),
    point('a3', 'A', '2026-11-17T05:30Z', 0, 2), point('a4', 'A', '2026-11-17T06:30Z', 0, 3, 'Check Out'),
    point('b1', 'B', '2026-11-17T18:29Z', 20, 20), point('b2', 'B', '2026-11-17T18:31Z', 30, 30),
    point('c1', 'C', '2026-11-17T03:30Z', 999, 80),
  ]);
  const rows = new Map(result.rows.map(row => [row._id, row]));
  assert.equal(rows.has('a2'), false); assert.equal(rows.has('c1'), false);
  assert.equal(rows.get('a3').distanceState, 'gps_gap'); assert.equal(rows.get('a3').dayRunningKm, 0);
  assert.equal(rows.get('b2').distanceKm, null);
  assert.ok(Math.abs(result.summary[0].distanceKm - 111.195) < 0.001);
  assert.equal(result.summary[0].skippedPoints, 2);
});

test('monthly totals are independent of pagination and stop search, with exact IST month boundaries', { skip: !databaseAvailable }, async () => {
  const points = Array.from({ length: 60 }, (_, i) => point(`p${String(i).padStart(2, '0')}`, 'A', new Date(Date.UTC(2026, 10, 17, 3, i)).toISOString(), 0, i / 1000));
  points.push(point('old', 'A', '2026-10-31T18:29Z', 0, 80), point('next', 'A', '2026-11-30T18:30Z', 0, 90));
  const first = await calculate(points, { month: '2026-11', page: '1' });
  const second = await calculate(points, { month: '2026-11', page: '2' });
  const search = await calculate(points, { month: '2026-11', q: 'no matching stop' });
  assert.equal(first.rows.length, 50); assert.equal(second.rows.length, 10); assert.equal(first.total[0].count, 60);
  assert.equal(first.summary[0].distanceKm, second.summary[0].distanceKm);
  assert.equal(search.rows.length, 0); assert.equal(search.summary[0].distanceKm, first.summary[0].distanceKm);
  assert.ok(Math.abs(first.summary[0].distanceKm - 6.56051) < 0.002);
  assert.equal(second.rows.at(-1).distanceState, 'start');
});

test('identical and antipodal GPS points remain finite and zero coordinates remain valid', { skip: !databaseAvailable }, async () => {
  const db = await getDb();
  const result = await db.command({ aggregate: 1, pipeline: [{ $documents: [
    point('p1', 'A', '2026-11-17T03:30Z', 0, 0), point('p2', 'A', '2026-11-17T04:30Z', 0, 0), point('p3', 'A', '2026-11-17T05:30Z', 0, 180),
  ] }, ...gpsDistanceStages(), { $sort: { _id: 1 } }], cursor: {} });
  assert.equal(result.cursor.firstBatch[1].distanceKm, 0);
  assert.ok(Math.abs(result.cursor.firstBatch[2].distanceKm - 20015.114) < 0.002);
});

test('visit normalization adds arrival and in-transit samples to the daily route', { skip: !databaseAvailable }, async () => {
  const pipeline = visitGpsPipeline(visitGpsQuery({}), { visits: 'visits', employees: 'employees' }, {});
  const start = pipeline.findIndex(stage => stage.$set?._checkout);
  const at = minute => new Date(Date.UTC(2026, 10, 17, 4, minute));
  const db = await getDb();
  const result = await db.command({ aggregate: 1, pipeline: [{ $documents: [{
    _id: new ObjectId(), employeeId: new ObjectId(), customerName: 'Test visit', salesPersonName: 'Test employee',
    departDateTime: at(0), departLatitude: 0, departLongitude: 0,
    arriveDateTime: at(20), arriveLatitude: 0, arriveLongitude: 1,
    outDateTime: at(30), outLatitude: 0, outLongitude: 1,
    track: [
      { at: at(10), lat: 1, lon: 0 },
      { at: at(25), lat: 50, lon: 50 },
    ],
  }] }, ...pipeline.slice(start)], cursor: {}, maxTimeMS: 15000 });
  const [route] = result.cursor.firstBatch;
  assert.deepEqual(route.rows.map(row => row.source), ['Check Out', 'Arrival', 'Route GPS', 'Check In']);
  assert.ok(Math.abs(route.summary[0].distanceKm - 268.445) < 0.002);
});
