import { ObjectId } from 'mongodb';
import { visitGpsPipeline, visitGpsQuery } from './visitGps.js';
import { targetActualPipeline } from './salesOrders.js';

export const REPORT_COLLECTIONS = {
  employees: process.env.MONGODB_EMPLOYEES_COLLECTION || 'employees',
  visits: process.env.MONGODB_VISITS_COLLECTION || 'visits',
  followUps: process.env.MONGODB_FOLLOW_UPS_COLLECTION || 'followups',
  expenses: process.env.MONGODB_EXPENSES_COLLECTION || 'employeeexpenses',
  orders: process.env.MONGODB_SO_COLLECTION || 'orders',
  targets: process.env.MONGODB_TARGETS_COLLECTION || 'targets',
  attendance: process.env.MONGODB_ATTENDANCE_LOGS_COLLECTION || 'attendancelogs',
  tasks: process.env.MONGODB_TASKS_COLLECTION || 'onetimetasks',
  quotations: process.env.MONGODB_QUOTATIONS_COLLECTION || 'quotations',
};
const col = (key, label, format = 'text') => ({ key, label, format });
export const REPORTS = {
  travel: { title: 'Travel report', notes: ['Daily GPS estimate uses departure, recorded route points, arrival and checkout. Different employees and India calendar days never connect.', 'Distance is a straight-line GPS estimate, not road mileage. Missing GPS fixes are flagged and break the route.'], columns: [col('date', 'Date', 'date'), col('employee', 'Employee'), col('empCode', 'Employee code'), col('distanceKm', 'Travel (straight-line km)', 'distance'), col('visits', 'Visits', 'number'), col('gpsPoints', 'GPS points', 'number'), col('skippedPoints', 'Missing GPS fixes', 'number'), col('coverage', 'GPS coverage')] },
  visits: { title: 'Visit plan & completion report', notes: ['Shows planned customer visits, completed visits, pending/in-progress visits and completion rate for the selected month.', 'Employees can download this PDF/Excel report and submit it directly to management.'], columns: [col('date', 'Date', 'date'), col('employee', 'Employee'), col('empCode', 'Employee code'), col('planned', 'Visits planned', 'number'), col('completed', 'Completed', 'number'), col('pending', 'Pending', 'number'), col('completionRate', 'Completion %', 'percent'), col('customers', 'Hospitals / clients')] },
  expenses: { title: 'Expense report', notes: ['Includes submitted claims, including rejected claims. Paid, awaiting payment and rejected amounts are shown separately.'], columns: [col('date', 'Date', 'date'), col('employee', 'Employee'), col('empCode', 'Employee code'), col('items', 'Expense items'), col('amount', 'Amount (INR)', 'money'), col('status', 'Status'), col('paymentMethod', 'Payment method'), col('location', 'Location')] },
  sales: { title: 'Monthly sales report', notes: ['Sales means booked order value, including GST; pending approval is included. Cancelled and rejected orders are excluded.', 'Orders without a salesperson appear as Unassigned in the admin report.'], columns: [col('employee', 'Salesperson'), col('empCode', 'Employee code'), col('orders', 'Orders', 'number'), col('sales', 'Order value (INR)', 'money'), col('pending', 'Pending approval', 'number'), col('delivered', 'Delivered orders', 'number')] },
  'customer-sales': { title: 'Customer-wise product sales', notes: ['Detailed breakdown of what product went to which customer, quantity, order date, value (INR) and salesperson.', 'Cancelled and rejected orders are excluded.'], columns: [col('date', 'Order date', 'date'), col('customer', 'Customer / hospital'), col('phone', 'Phone'), col('city', 'City'), col('orderNumber', 'Order #'), col('product', 'Product'), col('qty', 'Qty', 'number'), col('amount', 'Amount (INR)', 'money'), col('employee', 'Salesperson'), col('deliveryStatus', 'Status')] },
  targets: { title: 'Target vs achievement', notes: ['Current assigned target settings are applied to the selected period. Historical target revisions are not stored.', 'Actuals cover the full labelled target period. Daily / weekly / monthly / yearly targets remain separate. Future periods and periods before assignment are omitted.'], columns: [col('employee', 'Employee / scope'), col('metric', 'Metric'), col('period', 'Frequency'), col('from', 'Period from', 'date'), col('to', 'Period to', 'date'), col('target', 'Target', 'decimal'), col('actual', 'Achievement', 'decimal'), col('remaining', 'Remaining', 'decimal'), col('progress', 'Progress (%)', 'percent'), col('status', 'Status')] },
  performance: { title: 'Employee performance', notes: ['Attendance counts distinct days with a punch or present / completed / half-day status.', 'Tasks assigned and tasks completed are separate monthly measures; completed tasks can have been assigned earlier. Sales excludes cancelled and rejected orders.'], columns: [col('employee', 'Employee'), col('empCode', 'Employee code'), col('attendance', 'Attendance days', 'number'), col('visits', 'Visits completed', 'number'), col('tasksAssigned', 'Tasks assigned', 'number'), col('tasksCompleted', 'Tasks completed', 'number'), col('quotations', 'Quotations', 'number'), col('orders', 'Orders', 'number'), col('sales', 'Order value (INR)', 'money'), col('distanceKm', 'Travel (straight-line km)', 'distance'), col('expenses', 'Expenses (INR)', 'money')] },
};
const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
export const reportAdmin = role => ['admin', 'superadmin'].includes(role);
export function reportOptions(kind, query, role, userId, now = new Date()) {
  if (!reportAdmin(role) && !['employee', 'user', 'sales'].includes(role)) fail('Reports are available to employees and administrators.', 403);
  if (!Object.hasOwn(REPORTS, kind)) fail('Unknown report.', 404);
  if (kind === 'performance' && !reportAdmin(role)) fail('Only an administrator can view employee performance.', 403);
  const month = String(query.month || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit' }).format(now));
  let period;
  try { period = visitGpsQuery({ month }); } catch (error) { fail(error.message); }
  const employeeId = String(reportAdmin(role) ? query.employeeId || '' : userId || '');
  if ((employeeId && !/^[a-f\d]{24}$/i.test(employeeId)) || (!reportAdmin(role) && !employeeId)) fail('Invalid employee.');
  const page = Math.max(1, Math.min(1000000, Math.floor(Number(query.page) || 1)));
  return { ...period, employeeId, page, export: query.export === 'true', now };
}
const str = input => ({ $convert: { input, to: 'string', onError: '', onNull: '' } });
const num = (input, fallback = 0) => ({ $convert: { input, to: 'double', onError: fallback, onNull: fallback } });
const date = input => ({ $convert: { input, to: 'date', onError: null, onNull: null } });
const day = input => ({ $dateToString: { date: input, format: '%Y-%m-%d', timezone: 'Asia/Kolkata' } });
const idMatch = (field, options) => options.employeeId ? { [field]: { $in: [new ObjectId(options.employeeId), options.employeeId] } } : {};
const periodMatch = (field, options) => ({ [field]: { $gte: options.start, $lt: options.end } });
const names = (id, collections) => [
  { $set: { _employeeId: { $convert: { input: id, to: 'objectId', onError: null, onNull: null } } } },
  { $lookup: { from: collections.employees, localField: '_employeeId', foreignField: '_id', pipeline: [{ $project: { username: 1, name: 1, empCode: 1 } }], as: '_staff' } },
  { $set: { employee: { $ifNull: [{ $arrayElemAt: ['$_staff.username', 0] }, { $ifNull: [{ $arrayElemAt: ['$_staff.name', 0] }, { $ifNull: ['$employee', 'Unknown employee'] }] }] }, empCode: { $ifNull: [{ $arrayElemAt: ['$_staff.empCode', 0] }, ''] } } },
];
export function travelReportBase(options, collections = REPORT_COLLECTIONS) {
  const scope = { customerName: { $exists: true, $nin: ['', null] }, ...idMatch('employeeId', options) };
  const pipeline = visitGpsPipeline(options, collections, scope).slice(0, -1);
  return [...pipeline, { $group: { _id: { employee: '$employeeKey', date: '$routeDay' }, employee: { $first: '$name' }, distanceKm: { $sum: '$_legKm' }, visits: { $addToSet: '$visitId' }, gpsPoints: { $sum: { $cond: ['$_valid', 1, 0] } }, skippedPoints: { $sum: { $cond: ['$_valid', 0, 1] } } } },
    ...names('$_id.employee', collections),
    { $project: { _id: 0, employeeId: '$_id.employee', date: '$_id.date', employee: 1, empCode: 1, distanceKm: { $round: ['$distanceKm', 3] }, visits: { $size: '$visits' }, gpsPoints: 1, skippedPoints: 1, coverage: { $cond: [{ $eq: ['$gpsPoints', 0] }, 'No valid GPS', { $cond: [{ $gt: ['$skippedPoints', 0] }, 'Incomplete GPS', 'Recorded GPS'] }] } } },
  ];
}
export function expenseReportBase(options, collections = REPORT_COLLECTIONS) {
  return [{ $match: idMatch('employeeId', options) }, { $set: { _date: date('$date'), _items: { $cond: [{ $isArray: '$expenseList' }, '$expenseList', []] } } }, { $match: periodMatch('_date', options) },
    { $set: { amount: num('$grandTotal', null), _itemAmount: { $sum: { $map: { input: '$_items', as: 'item', in: num('$$item.amount') } } } } },
    { $set: { amount: { $ifNull: ['$amount', '$_itemAmount'] }, employee: { $ifNull: ['$salesPersonName', 'Unknown employee'] }, status: { $switch: { branches: ['Pending', 'Approved', 'Rejected', 'Paid'].map(status => ({ case: { $eq: [{ $toLower: str('$status') }, status.toLowerCase()] }, then: status })), default: 'Unreviewed' } } } },
    { $match: { amount: { $gt: 0 } } }, ...names('$employeeId', collections),
    { $project: { _id: { $toString: '$_id' }, employeeId: str('$employeeId'), date: day('$_date'), employee: 1, empCode: 1, amount: { $round: ['$amount', 2] }, status: 1, paymentMethod: { $ifNull: ['$paymentMethod', 'Not recorded'] }, location: { $ifNull: ['$locationName', ''] }, items: { $reduce: { input: '$_items', initialValue: '', in: { $concat: ['$$value', { $cond: [{ $eq: ['$$value', ''] }, '', '; '] }, str('$$this.name'), ' (INR ', str(num('$$this.amount')), ')'] } } } } },
  ];
}
export function salesFacts(options) {
  return [targetActualPipeline('amount', options.start, options.end, options.employeeId || null)[0],
    { $match: { 'approval.status': { $ne: 'rejected' }, workflowStage: { $ne: 'rejected' } } },
    { $project: { employeeId: str('$salesPersonId'), employee: { $ifNull: ['$salesPersonName', 'Unassigned'] }, amount: num({ $ifNull: ['$totalPrice', '$subtotal'] }), date: date({ $ifNull: ['$orderDate', '$createdAt'] }), client: { $cond: [{ $ne: [str('$user'), ''] }, { $concat: ['user:', str('$user')] }, { $cond: [{ $ne: [str('$shippingAddress.phone'), ''] }, { $concat: ['phone:', str('$shippingAddress.phone')] }, ''] }] }, delivered: { $in: [{ $toLower: str('$status') }, ['delivered', 'completed']] }, pending: { $or: [{ $eq: ['$approval.status', 'pending'] }, { $eq: ['$workflowStage', 'pending_approval'] }, { $eq: [{ $toLower: str('$status') }, 'pending'] }] } } },
  ];
}
export function salesReportBase(options, collections = REPORT_COLLECTIONS) {
  return [...salesFacts(options), { $group: { _id: '$employeeId', employee: { $first: '$employee' }, orders: { $sum: 1 }, sales: { $sum: '$amount' }, pending: { $sum: { $cond: ['$pending', 1, 0] } }, delivered: { $sum: { $cond: ['$delivered', 1, 0] } } } },
    ...names('$_id', collections), { $project: { _id: 0, employeeId: '$_id', employee: 1, empCode: 1, orders: 1, sales: { $round: ['$sales', 2] }, pending: 1, delivered: 1 } }];
}
const summarySpec = {
  travel: [['distanceKm', 'Travel (straight-line km)', 'distance'], ['visits', 'Visits', 'number'], ['skippedPoints', 'Missing GPS fixes', 'number']],
  visits: [['planned', 'Visits planned', 'number'], ['completed', 'Completed', 'number'], ['pending', 'Pending', 'number'], ['completionRate', 'Completion rate', 'percent']],
  expenses: [['amount', 'Total claimed', 'money'], ['paid', 'Paid', 'money'], ['pending', 'Awaiting payment', 'money'], ['rejected', 'Rejected', 'money']],
  sales: [['sales', 'Booked order value', 'money'], ['orders', 'Orders', 'number'], ['delivered', 'Delivered orders', 'number']],
  'customer-sales': [['sales', 'Total value', 'money'], ['qty', 'Units sold', 'number'], ['orders', 'Orders', 'number'], ['customers', 'Customers', 'number']],
  performance: [['employees', 'Employees', 'number'], ['sales', 'Booked order value', 'money'], ['distanceKm', 'Travel (straight-line km)', 'distance']],
  targets: [['targets', 'Target periods', 'number'], ['met', 'Targets met', 'number'], ['progress', 'Average progress', 'percent']],
};
function summary(kind, data) { return summarySpec[kind].map(([key, label, format]) => ({ key, label, format, value: Math.round((Number(data?.[key]) || 0) * 1000) / 1000 })); }
export function reportFacet(kind, options) {
  const totals = { _id: null };
  for (const [key] of summarySpec[kind]) totals[key] = { $sum: '$' + key };
  if (kind === 'expenses') for (const [key, statuses] of [['paid', ['Paid']], ['pending', ['Approved', 'Pending', 'Unreviewed']], ['rejected', ['Rejected']]]) totals[key] = { $sum: { $cond: [{ $in: ['$status', statuses] }, '$amount', 0] } };
  return { $facet: { rows: [{ $sort: kind === 'travel' || kind === 'expenses' ? { date: -1, employee: 1, employeeId: 1, _id: 1 } : { sales: -1, employee: 1, employeeId: 1 } }, { $skip: options.export ? 0 : (options.page - 1) * 25 }, { $limit: options.export ? 10001 : 25 }], total: [{ $count: 'n' }], summary: [{ $group: totals }] } };
}
const aggregate = (db, name, pipeline) => db.collection(name).aggregate(pipeline, { allowDiskUse: true, maxTimeMS: 20000 }).toArray();
export async function simpleReport(db, kind, options, collections = REPORT_COLLECTIONS) {
  const bases = { travel: [collections.visits, travelReportBase], expenses: [collections.expenses, expenseReportBase], sales: [collections.orders, salesReportBase] };
  const [collection, base] = bases[kind];
  const [result] = await aggregate(db, collection, [...base(options, collections), reportFacet(kind, options)]);
  return { rows: result?.rows || [], total: result?.total?.[0]?.n || 0, summary: summary(kind, result?.summary?.[0]) };
}
const round = n => Math.round((Number(n) || 0) * 100) / 100;
function arrayReport(kind, rows, options, totals) {
  return { total: rows.length, rows: options.export ? rows.slice(0, 10001) : rows.slice((options.page - 1) * 25, options.page * 25), summary: summary(kind, totals) };
}
async function grouped(db, name, pipeline) {
  const rows = await aggregate(db, name, [...pipeline, { $limit: 10001 }]);
  if (rows.length > 10000) fail('Too many employees or groups. Select one employee.', 413);
  return rows;
}
export async function performanceReport(db, options, c = REPORT_COLLECTIONS) {
  const own = field => ({ $match: idMatch(field, options) });
  const perEmployee = field => ({ $group: { _id: str(field), count: { $sum: 1 } } });
  const [staff, attendance, visits, assigned, completed, quotes, sales, travel, expenses] = await Promise.all([
    db.collection(c.employees).find(options.employeeId ? { _id: new ObjectId(options.employeeId) } : {}, { projection: { username: 1, name: 1, empCode: 1 } }).limit(10001).toArray(),
    grouped(db, c.attendance, [own('employeeId'), { $set: { _date: date('$date'), _in: date({ $ifNull: ['$loginDateTime', '$inDateTime'] }) } }, { $match: periodMatch('_date', options) }, { $match: { $or: [{ _in: { $ne: null } }, { status: { $in: ['present', 'completed', 'half-day', 'half_day'] } }] } }, { $group: { _id: { employee: str('$employeeId'), day: day('$_date') } } }, { $group: { _id: '$_id.employee', count: { $sum: 1 } } }]),
    grouped(db, c.visits, [own('employeeId'), { $match: { customerName: { $exists: true, $nin: ['', null] } } }, { $set: { _date: date({ $ifNull: ['$outDateTime', '$checkoutDateTime'] }) } }, { $match: periodMatch('_date', options) }, perEmployee('$employeeId')]),
    grouped(db, c.tasks, [own('assignedToId'), { $set: { _date: date('$createdAt') } }, { $match: periodMatch('_date', options) }, perEmployee('$assignedToId')]),
    grouped(db, c.tasks, [own('assignedToId'), { $match: { status: 'completed' } }, { $set: { _date: date('$completedAt') } }, { $match: periodMatch('_date', options) }, perEmployee('$assignedToId')]),
    grouped(db, c.quotations, [own('employeeId'), { $set: { _date: date({ $ifNull: ['$quotationDate', '$createdAt'] }) } }, { $match: periodMatch('_date', options) }, perEmployee('$employeeId')]),
    grouped(db, c.orders, salesReportBase(options, c)),
    grouped(db, c.visits, [...travelReportBase(options, c), { $group: { _id: '$employeeId', distanceKm: { $sum: '$distanceKm' } } }]),
    grouped(db, c.expenses, [...expenseReportBase(options, c), { $group: { _id: '$employeeId', amount: { $sum: '$amount' } } }]),
  ]);
  if (staff.length > 10000) fail('Select one employee to narrow this report.', 413);
  const records = new Map(staff.map(row => [String(row._id), { employeeId: String(row._id), employee: row.username || row.name || 'Employee', empCode: row.empCode || '', attendance: 0, visits: 0, tasksAssigned: 0, tasksCompleted: 0, quotations: 0, orders: 0, sales: 0, distanceKm: 0, expenses: 0 }]));
  const add = (rows, field, value = 'count') => rows.forEach(row => { const id = String(row._id || row.employeeId || ''); if (!/^[a-f\d]{24}$/i.test(id)) return; if (!records.has(id)) records.set(id, { employeeId: id, employee: row.employee || 'Former / unknown employee', empCode: '', attendance: 0, visits: 0, tasksAssigned: 0, tasksCompleted: 0, quotations: 0, orders: 0, sales: 0, distanceKm: 0, expenses: 0 }); records.get(id)[field] = field === 'distanceKm' ? Math.round((Number(row[value]) || 0) * 1000) / 1000 : round(row[value]); });
  add(attendance, 'attendance'); add(visits, 'visits'); add(assigned, 'tasksAssigned'); add(completed, 'tasksCompleted'); add(quotes, 'quotations'); add(sales, 'orders', 'orders'); add(sales, 'sales', 'sales'); add(travel, 'distanceKm', 'distanceKm'); add(expenses, 'expenses', 'amount');
  const rows = [...records.values()].sort((a, b) => b.sales - a.sales || a.employee.localeCompare(b.employee) || a.employeeId.localeCompare(b.employeeId));
  return arrayReport('performance', rows, options, { employees: rows.length, sales: rows.reduce((n, r) => n + r.sales, 0), distanceKm: rows.reduce((n, r) => n + r.distanceKm, 0) });
}

const OFFSET = 330 * 60000, DAY = 86400000;
export function targetWindow(period, instant) {
  const d = new Date(new Date(instant).getTime() + OFFSET); d.setUTCHours(0, 0, 0, 0);
  if (period === 'weekly') d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  if (period === 'monthly') d.setUTCDate(1);
  if (period === 'yearly') d.setUTCMonth(0, 1);
  const end = new Date(d);
  if (period === 'yearly') end.setUTCFullYear(end.getUTCFullYear() + 1);
  else if (period === 'monthly') end.setUTCMonth(end.getUTCMonth() + 1);
  else end.setUTCDate(end.getUTCDate() + (period === 'weekly' ? 7 : 1));
  return { start: new Date(d.getTime() - OFFSET), end: new Date(end.getTime() - OFFSET) };
}
export async function targetReport(db, options, c = REPORT_COLLECTIONS) {
  const docs = await db.collection(c.targets).find(idMatch('employeeId', options)).limit(1001).toArray();
  if (docs.length > 1000) fail('Select one employee to narrow the target report.', 413);
  const windows = [];
  for (const doc of docs) {
    if (!['daily', 'weekly', 'monthly', 'yearly'].includes(doc.period) || !['amount', 'clients'].includes(doc.metric)) continue;
    for (let window = targetWindow(doc.period, options.start); window.start < options.end; window = targetWindow(doc.period, window.end)) {
      if (window.start > options.now || (doc.createdAt && new Date(doc.createdAt) >= window.end)) continue;
      windows.push({ doc, ...window });
      if (windows.length > 10000) fail('Too many target periods. Select one employee.', 413);
    }
  }
  const facts = new Map();
  if (windows.length) {
    const start = new Date(Math.min(...windows.map(w => w.start.getTime()))), end = new Date(Math.max(...windows.map(w => w.end.getTime())));
    const rows = await aggregate(db, c.orders, [...salesFacts({ ...options, start, end }), { $group: { _id: { employee: '$employeeId', day: day('$date'), client: '$client' }, amount: { $sum: '$amount' } } }, { $limit: 100001 }]);
    if (rows.length > 100000) fail('Too much activity. Select one employee.', 413);
    for (const row of rows) for (const period of ['daily', 'weekly', 'monthly', 'yearly']) {
      const window = targetWindow(period, row._id.day + 'T00:00:00+05:30');
      for (const employeeId of new Set([row._id.employee || '', ''])) {
        const key = `${employeeId}|${period}|${window.start.toISOString()}`;
        if (!facts.has(key)) facts.set(key, { amount: 0, clients: new Set() });
        const fact = facts.get(key); fact.amount += row.amount; if (row._id.client) fact.clients.add(row._id.client);
      }
    }
  }
  const staff = await db.collection(c.employees).find(options.employeeId ? { _id: new ObjectId(options.employeeId) } : {}, { projection: { username: 1, name: 1 } }).limit(10001).toArray();
  const names = new Map(staff.map(e => [String(e._id), e.username || e.name]));
  const dayString = date => new Date(date.getTime() + OFFSET).toISOString().slice(0, 10);
  const rows = windows.map(({ doc, start, end }) => {
    const employeeId = String(doc.employeeId || ''), fact = facts.get(`${employeeId}|${doc.period}|${start.toISOString()}`), target = round(doc.target), actual = round(doc.metric === 'amount' ? fact?.amount : fact?.clients.size), progress = target > 0 ? round(actual / target * 100) : 0;
    return { employeeId, employee: employeeId ? names.get(employeeId) || doc.employeeName || 'Employee' : 'Company-wide', metric: doc.metric === 'amount' ? 'Order amount (INR)' : 'Unique clients', period: doc.period, from: dayString(start), to: dayString(new Date(end.getTime() - DAY)), target, actual, remaining: round(Math.max(0, target - actual)), progress, status: actual >= target && target > 0 ? 'Achieved' : 'In progress' };
  }).sort((a, b) => a.employee.localeCompare(b.employee) || a.from.localeCompare(b.from) || a.metric.localeCompare(b.metric));
  return arrayReport('targets', rows, options, { targets: rows.length, met: rows.filter(r => r.status === 'Achieved').length, progress: rows.length ? rows.reduce((n, r) => n + r.progress, 0) / rows.length : 0 });
}
export async function visitsReport(db, options, c = REPORT_COLLECTIONS) {
  const rows = await aggregate(db, c.followUps, [
    { $match: idMatch('employeeId', options) },
    { $set: {
      _date: date({ $ifNull: ['$date', '$createdAt'] }),
      _completed: {
        $or: [
          { $in: [{ $toLower: str('$status') }, ['completed', 'done']] },
          { $eq: ['$isCompleted', true] },
          { $ne: [date('$completedAt'), null] },
        ],
      },
      _empKey: str('$employeeId'),
      _company: str({ $ifNull: ['$companyName', { $ifNull: ['$customerName', '$hospitalName'] }] }),
    } },
    { $match: periodMatch('_date', options) },
    { $group: {
      _id: { employee: '$_empKey', date: day('$_date') },
      planned: { $sum: 1 },
      completed: { $sum: { $cond: ['$_completed', 1, 0] } },
      customerList: { $addToSet: '$_company' },
      employee: { $first: { $ifNull: ['$salesPersonName', '$employeeName'] } },
    } },
    ...names('$_id.employee', c),
    { $project: {
      _id: 0,
      employeeId: '$_id.employee',
      date: '$_id.date',
      employee: 1,
      empCode: 1,
      planned: 1,
      completed: 1,
      pending: { $max: [0, { $subtract: ['$planned', '$completed'] }] },
      completionRate: { $cond: [{ $gt: ['$planned', 0] }, { $round: [{ $multiply: [{ $divide: ['$completed', '$planned'] }, 100] }, 1] }, 0] },
      customers: {
        $reduce: {
          input: { $slice: [{ $filter: { input: '$customerList', cond: { $ne: ['$$this', ''] } } }, 6] },
          initialValue: '',
          in: { $concat: ['$$value', { $cond: [{ $eq: ['$$value', ''] }, '', ', '] }, '$$this'] },
        },
      },
    } },
    { $sort: { date: -1, employee: 1, employeeId: 1 } },
    { $limit: 10001 },
  ]);
  const planned = rows.reduce((n, r) => n + (Number(r.planned) || 0), 0);
  const completed = rows.reduce((n, r) => n + (Number(r.completed) || 0), 0);
  const pending = Math.max(0, planned - completed);
  const completionRate = planned > 0 ? Math.round((completed / planned) * 1000) / 10 : 0;
  return arrayReport('visits', rows, options, { planned, completed, pending, completionRate });
}

export async function customerSalesReport(db, options, c = REPORT_COLLECTIONS) {
  const match = {
    'approval.status': { $ne: 'rejected' },
    workflowStage: { $ne: 'rejected' },
    status: { $nin: ['cancelled', 'rejected', 'Cancelled', 'Rejected'] },
    ...idMatch('salesPersonId', options),
  };
  const allRows = await aggregate(db, c.orders, [
    { $match: match },
    { $set: { _date: date({ $ifNull: ['$orderDate', '$createdAt'] }) } },
    { $match: periodMatch('_date', options) },
    {
      $set: {
        _items: {
          $cond: [
            { $gt: [{ $size: { $ifNull: ['$orderItems', []] } }, 0] },
            '$orderItems',
            [{ productName: 'Order item', quantity: 1, total: { $ifNull: ['$totalPrice', '$subtotal'] }, delivered: false }],
          ],
        },
      },
    },
    { $unwind: '$_items' },
    ...names('$salesPersonId', c),
    {
      $project: {
        _id: 0,
        orderId: { $toString: '$_id' },
        date: day('$_date'),
        customer: {
          $ifNull: [
            '$shippingAddress.name',
            { $ifNull: ['$customerName', { $ifNull: ['$shippingAddress.fullName', 'Customer'] }] },
          ],
        },
        phone: { $ifNull: ['$shippingAddress.phone', { $ifNull: ['$customerPhone', ''] }] },
        city: { $ifNull: ['$shippingAddress.city', ''] },
        orderNumber: { $ifNull: ['$orderNumber', ''] },
        product: { $ifNull: ['$_items.productName', { $ifNull: ['$_items.name', 'Product'] }] },
        qty: num('$_items.quantity', 1),
        amount: { $round: [num({ $ifNull: ['$_items.total', { $ifNull: ['$_items.subtotal', 0] }] }), 2] },
        employee: { $ifNull: ['$salesPersonName', '$employee'] },
        deliveryStatus: {
          $cond: [
            {
              $or: [
                { $eq: ['$_items.delivered', true] },
                { $in: [{ $toLower: str('$status') }, ['delivered', 'completed']] },
                { $eq: ['$workflowStage', 'completed'] },
              ],
            },
            'Delivered',
            {
              $cond: [
                { $eq: ['$workflowStage', 'pending_installation'] },
                'Pending Installation',
                {
                  $cond: [
                    { $eq: ['$workflowStage', 'partially_delivered'] },
                    'Partially Delivered',
                    {
                      $cond: [
                        { $eq: ['$approval.status', 'pending'] },
                        'Pending Approval',
                        'Approved',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      },
    },
    { $sort: { date: -1, customer: 1, orderNumber: 1, product: 1 } },
    { $limit: 10001 },
  ]);

  const total = allRows.length;
  const startIdx = options.export ? 0 : (options.page - 1) * 25;
  const limit = options.export ? 10001 : 25;
  const rows = allRows.slice(startIdx, startIdx + limit);
  const sales = allRows.reduce((n, r) => n + (Number(r.amount) || 0), 0);
  const qty = allRows.reduce((n, r) => n + (Number(r.qty) || 0), 0);
  const orders = new Set(allRows.map((r) => r.orderId)).size;
  const customers = new Set(allRows.map((r) => String(r.customer || '').trim().toLowerCase()).filter(Boolean)).size;
  return { rows, total, summary: summary('customer-sales', { sales, qty, orders, customers }) };
}

export async function buildReport(db, kind, options, collections = REPORT_COLLECTIONS) {
  const result = kind === 'performance'
    ? await performanceReport(db, options, collections)
    : kind === 'targets'
      ? await targetReport(db, options, collections)
      : kind === 'visits'
        ? await visitsReport(db, options, collections)
        : kind === 'customer-sales'
          ? await customerSalesReport(db, options, collections)
          : await simpleReport(db, kind, options, collections);
  if (options.export && result.total > 10000) fail('Export is limited to 10,000 rows. Select one employee.', 413);
  return { ok: true, kind, month: options.month, employeeId: options.employeeId, ...REPORTS[kind], ...result, page: options.page, limit: options.export ? 10000 : 25, generatedAt: new Date().toISOString() };
}
