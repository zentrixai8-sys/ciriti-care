import { getDb } from './db.js';

// Auto out-punch worker.
// When enabled in settings, every employee who punched IN today but never punched
// OUT is automatically punched out at the configured time (default 20:00 / 8 PM).
// Runs once a minute; records that already have an out-time are skipped, so each
// person is only auto-punched once.

const LOGS = process.env.MONGODB_ATTENDANCE_LOGS_COLLECTION || 'attendancelogs';
const SETTINGS = process.env.MONGODB_APP_SETTINGS_COLLECTION || 'appsettings';

export function autoPunchWindow(now, configuredTime = '20:00') {
  const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(configuredTime)) ? configuredTime : '20:00';
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const start = new Date(`${date}T00:00:00+05:30`);
  return { date, start, end: new Date(start.getTime() + 86400000), target: new Date(`${date}T${time}:00+05:30`), time };
}

let running = false;
async function run(now = new Date()) {
  if (running) return;
  running = true;
  try {
    const db = await getDb();
    const cfgDoc = await db.collection(SETTINGS).findOne({ key: 'attendance' }, { projection: { autoOutPunch: 1 } });
    const cfg = cfgDoc?.autoOutPunch || {};
    if (!cfg.enabled) return;

    const { target, start, end, date: ds, time } = autoPunchWindow(now, cfg.time);
    if (now < target) return;

    const logs = db.collection(LOGS);
    // Today's records (date may be stored as a Date or a YYYY-MM-DD string).
    const todays = await logs.find({
      $and: [
        { $or: [{ date: { $gte: start, $lt: end } }, { date: ds }] },
        { $or: [{ loginDateTime: { $exists: true, $nin: [null, ''] } }, { inDateTime: { $exists: true, $nin: [null, ''] } }] },
        { logoutDateTime: { $in: [null, ''] }, outDateTime: { $in: [null, ''] } },
      ],
    }, { projection: { loginDateTime: 1, inDateTime: 1, logoutDateTime: 1, outDateTime: 1, status: 1 } }).toArray();

    const open = todays.filter((d) =>
      (d.loginDateTime || d.inDateTime) &&          // punched in
      !(d.logoutDateTime || d.outDateTime) &&       // not punched out
      String(d.status || '').toLowerCase() !== 'absent');

    let punched = 0;
    for (const doc of open) {
      const inTime = new Date(doc.loginDateTime || doc.inDateTime);
      // Never invent an OUT before the IN, or use an invalid imported punch.
      if (isNaN(inTime.getTime()) || inTime > target) continue;
      const mins = Math.round((target - inTime) / 60000);
      const totalHours = `${Math.floor(mins / 60)}h ${mins % 60}m`;
      const result = await logs.updateOne({ _id: doc._id,
        logoutDateTime: { $in: [null, ''] }, outDateTime: { $in: [null, ''] },
        loginDateTime: Object.prototype.hasOwnProperty.call(doc, 'loginDateTime') ? doc.loginDateTime : { $exists: false },
        inDateTime: Object.prototype.hasOwnProperty.call(doc, 'inDateTime') ? doc.inDateTime : { $exists: false },
        status: Object.prototype.hasOwnProperty.call(doc, 'status') ? doc.status : { $exists: false },
      }, {
        $set: {
          logoutDateTime: target.toISOString(),
          outDateTime: target,
          status: 'completed',
          totalHours,
          autoPunchedOut: true,
          updatedAt: new Date(),
        },
      });
      punched += result?.modifiedCount || 0;
    }
    if (punched) console.log(`[auto-punch] punched out ${punched} employee(s) at ${time} IST`);
  } catch (err) {
    console.error('[auto-punch] error:', err);
  } finally { running = false; }
}

let worker;
export function startAutoPunchWorker() {
  if (worker) return;
  worker = setInterval(run, 60000);
  worker.unref();
  run();
}
