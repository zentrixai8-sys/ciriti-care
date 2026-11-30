import { ObjectId } from 'mongodb';
import { isEmployee } from './leaveChanges.js';

const IST_OFFSET = 330 * 60000;
const DAY = 86400000;
const string = input => ({ $convert: { input, to: 'string', onNull: '', onError: '' } });
const date = input => ({ $convert: { input, to: 'date', onNull: null, onError: null } });
const coordinate = input => ({ $convert: { input: { $cond: [{ $eq: [input, ''] }, null, input] }, to: 'double', onNull: null, onError: null } });

function calendarDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01' || value > '9998-12-31') throw new Error('Select a valid date.');
  const result = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(result.getTime()) || result.toISOString().slice(0, 10) !== value) throw new Error('Select a valid date.');
  return result.getTime() - IST_OFFSET;
}
export function visitGpsQuery(query) {
  const bounded = (value, fallback, max) => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Math.min(Number(value), max) : fallback;
  const month = String(query.month || '').trim();
  const from = String(query.from || '').trim(), to = String(query.to || '').trim();
  let start, end;
  if (month) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('Select a valid month.');
    if (from || to) throw new Error('Use either the month filter or a date range.');
    start = calendarDay(`${month}-01`);
    const [year, m] = month.split('-').map(Number);
    end = Date.UTC(year, m, 1) - IST_OFFSET;
  } else {
    if (from) start = calendarDay(from);
    if (to) end = calendarDay(to) + DAY;
    if (start !== undefined && end !== undefined && start >= end) throw new Error('From date must be on or before To date.');
  }
  return { page: bounded(query.page, 1, 1000000), limit: bounded(query.limit, 50, 200), month, from, to,
    start: start === undefined ? null : new Date(start), end: end === undefined ? null : new Date(end),
    mobile: String(query.mobile || '').trim().slice(0, 40), q: String(query.q || '').trim().slice(0, 250).toLowerCase() };
}

export function visitGpsScope(role, userId) {
  return { customerName: { $exists: true, $nin: ['', null] }, ...(isEmployee(role) ? { employeeId: { $in: [new ObjectId(userId), String(userId)] } } : {}) };
}

// Kept separate so the exact production calculation can be verified with virtual GPS fixtures.
// Invalid fixes break a leg; different employees and India calendar days never connect.
export function gpsDistanceStages() {
  const shift = field => ({ $shift: { output: field, by: -1, default: null } });
  const radians = input => ({ $degreesToRadians: input });
  const squareSin = input => ({ $pow: [{ $sin: { $divide: [input, 2] } }, 2] });
  return [
    { $set: { routeDay: { $dateToString: { date: '$dateTime', format: '%Y-%m-%d', timezone: 'Asia/Kolkata' } },
      _valid: { $and: [{ $ne: ['$latitude', null] }, { $ne: ['$longitude', null] }, { $gte: ['$latitude', -90] }, { $lte: ['$latitude', 90] }, { $gte: ['$longitude', -180] }, { $lte: ['$longitude', 180] }] },
    } },
    { $set: { _routeKey: { employee: '$employeeKey', day: '$routeDay' } } },
    { $setWindowFields: { partitionBy: '$_routeKey', sortBy: { dateTime: 1, _sortOrder: 1, _id: 1 }, output: {
      _previousLat: shift('$latitude'), _previousLon: shift('$longitude'), _previousValid: shift('$_valid'), previousPointId: shift('$_id'),
    } } },
    { $set: { _measured: { $and: ['$_valid', { $eq: ['$_previousValid', true] }] } } },
    { $set: { _haversine: { $cond: ['$_measured', { $add: [
      squareSin(radians({ $subtract: ['$latitude', '$_previousLat'] })),
      { $multiply: [{ $cos: radians('$_previousLat') }, { $cos: radians('$latitude') }, squareSin(radians({ $subtract: ['$longitude', '$_previousLon'] }))] },
    ] }, 0] } } },
    // Clamp floating point drift at antipodal/identical coordinates before asin.
    { $set: { _legKm: { $multiply: [2 * 6371.0088, { $asin: { $sqrt: { $min: [1, { $max: [0, '$_haversine'] }] } } }] } } },
    { $setWindowFields: { partitionBy: '$_routeKey', sortBy: { dateTime: 1, _sortOrder: 1, _id: 1 }, output: {
      dayRunningKm: { $sum: '$_legKm', window: { documents: ['unbounded', 'current'] } },
    } } },
    { $set: { distanceKm: { $cond: ['$_measured', { $round: ['$_legKm', 3] }, null] },
      distanceState: { $cond: ['$_measured', 'measured', { $cond: [{ $ne: ['$previousPointId', null] }, 'gps_gap', 'start'] }] },
      dayRunningKm: { $round: ['$dayRunningKm', 3] },
    } },
  ];
}

export function visitGpsPipeline(options, { visits, employees }, scope) {
  const period = options.start || options.end ? { dateTime: { ...(options.start ? { $gte: options.start } : {}), ...(options.end ? { $lt: options.end } : {}) } } : {};
  const mobile = options.mobile && options.mobile !== 'all' ? { mobileNumber: options.mobile } : {};
  const search = options.q ? { $expr: { $or: ['mobileNumber', 'name', 'customerName', 'address'].map(field => ({ $gte: [{ $indexOfCP: [{ $toLower: string('$' + field) }, options.q] }, 0] })) } } : {};
  const listing = { ...mobile, ...search, _valid: true };
  const point = (kind, lat, lon, address, at, source, order, index = '') => ({
    _id: { $concat: [{ $toString: '$_id' }, '-' + kind, index] }, visitId: { $toString: '$_id' },
    employeeKey: { $cond: [{ $ne: [string('$employeeId'), ''] }, string('$employeeId'), { $concat: ['unassigned-', { $toString: '$_id' }] }] },
    mobileNumber: string({ $arrayElemAt: ['$_e.phone', 0] }),
    name: { $ifNull: [{ $arrayElemAt: ['$_e.username', 0] }, { $ifNull: ['$salesPersonName', ''] }] }, customerName: '$customerName',
    latitude: coordinate(lat), longitude: coordinate(lon), address: { $ifNull: [address, ''] }, dateTime: date(at),
    source, _sortOrder: order,
  });
  const checkout = (current, legacy) => ({ $cond: ['$outDateTime', current, legacy] });
  const checkoutTime = checkout('$outDateTime', '$_checkout.checkoutDateTime');
  const trackPoint = index => ({ $arrayElemAt: ['$_track', index] });
  const trackPoints = { $map: {
    input: { $range: [0, { $size: '$_track' }] }, as: 'index',
    in: { $let: { vars: { ping: trackPoint('$index') }, in:
      point('track-', '$ping.lat', '$ping.lon', '', '$ping.at', 'Route GPS', 1, string('$index')),
    } },
  } };
  return [
    { $match: scope },
    { $project: { employeeId: 1, customerName: 1, salesPersonName: 1, departLatitude: 1, departLongitude: 1, departAddress: 1, departDateTime: 1, outDateTime: 1, outLatitude: 1, outLongitude: 1, outAddress: 1, arriveDateTime: 1, arriveLatitude: 1, arriveLongitude: 1, arriveAddress: 1, track: 1 } },
    { $set: { _employeeObjectId: { $convert: { input: '$employeeId', to: 'objectId', onNull: null, onError: null } }, _legacyIds: ['$_id', { $toString: '$_id' }] } },
    { $lookup: { from: employees, localField: '_employeeObjectId', foreignField: '_id', pipeline: [{ $project: { username: 1, phone: 1 } }], as: '_e' } },
    { $lookup: { from: visits, localField: '_legacyIds', foreignField: 'visitId', pipeline: [
      { $match: { customerName: { $in: [null, ''] } } }, { $project: { latitude: 1, longitude: 1, address: 1, checkoutDateTime: 1 } }, { $sort: { _id: -1 } }, { $limit: 1 },
    ], as: '_legacy' } },
    { $set: { _checkout: { $arrayElemAt: ['$_legacy', 0] } } },
    { $set: { _track: { $cond: [{ $isArray: '$track' }, '$track', []] } } },
    { $set: { _track: { $filter: { input: '$_track', as: 'ping', cond: {
      $let: { vars: { at: date('$ping.at'), depart: date('$departDateTime'), end: { $ifNull: [date('$arriveDateTime'), date(checkoutTime)] } },
        in: { $and: [{ $ne: ['$at', null] }, { $ne: ['$depart', null] }, { $gt: ['$at', '$depart'] },
          { $or: [{ $eq: ['$end', null] }, { $lt: ['$at', '$end'] }] }] },
      },
    } } } } },
    { $project: { points: { $concatArrays: [[
      point('in', '$departLatitude', '$departLongitude', '$departAddress', '$departDateTime', 'Check In', 0),
      point('arrive', '$arriveLatitude', '$arriveLongitude', '$arriveAddress', '$arriveDateTime', 'Arrival', 2),
      point('out', checkout('$outLatitude', '$_checkout.latitude'), checkout('$outLongitude', '$_checkout.longitude'), checkout('$outAddress', '$_checkout.address'), checkoutTime, 'Check Out', 3),
    ], trackPoints] } } },
    { $unwind: '$points' }, { $replaceWith: '$points' },
    { $match: { dateTime: { $ne: null } } }, { $match: period },
    ...gpsDistanceStages(),
    { $facet: {
      mobiles: [{ $match: { mobileNumber: { $ne: '' }, _valid: true } }, { $group: { _id: '$mobileNumber' } }, { $sort: { _id: 1 } }],
      rows: [{ $match: listing }, { $sort: { dateTime: -1, _sortOrder: -1, _id: -1 } }, { $skip: (options.page - 1) * options.limit }, { $limit: options.limit },
        { $project: { _previousLat: 0, _previousLon: 0, _previousValid: 0, _valid: 0, _measured: 0, _haversine: 0, _legKm: 0, _routeKey: 0, _sortOrder: 0 } }],
      total: [{ $match: listing }, { $count: 'count' }],
      // Search only narrows the displayed stops. Route totals retain all stops in the selected mobile/date period.
      summary: [{ $match: mobile }, { $group: { _id: null, distanceKm: { $sum: '$_legKm' },
        gpsPoints: { $sum: { $cond: ['$_valid', 1, 0] } }, legs: { $sum: { $cond: ['$_measured', 1, 0] } },
        skippedPoints: { $sum: { $cond: ['$_valid', 0, 1] } },
        staff: { $addToSet: { $cond: ['$_valid', '$employeeKey', null] } }, days: { $addToSet: { $cond: ['$_valid', '$routeDay', null] } },
      } }, { $project: { _id: 0, distanceKm: { $round: ['$distanceKm', 3] }, gpsPoints: 1, legs: 1, skippedPoints: 1,
        employees: { $size: { $setDifference: ['$staff', [null]] } }, days: { $size: { $setDifference: ['$days', [null]] } },
      } }],
      employeeDistances: [{ $match: { ...mobile, _valid: true } }, { $group: { _id: '$employeeKey', name: { $first: '$name' }, mobileNumber: { $first: '$mobileNumber' }, distanceKm: { $sum: '$_legKm' }, gpsPoints: { $sum: 1 } } },
        { $sort: { distanceKm: -1, _id: 1 } }, { $limit: 100 }, { $set: { distanceKm: { $round: ['$distanceKm', 3] } } }],
    } },
  ];
}

export const EMPTY_GPS_SUMMARY = { distanceKm: 0, gpsPoints: 0, legs: 0, employees: 0, days: 0, skippedPoints: 0 };
