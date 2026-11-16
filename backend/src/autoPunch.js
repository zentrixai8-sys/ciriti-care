import { getDb } from './db.js';

// Auto out-punch worker.
// When enabled in settings, every employee who punched IN today but never punched
// OUT is automatically punched out at the configured time (default 20:00 / 8 PM).
// Runs once a minute; records that already have an out-time are skipped, so each
// person is only auto-punched once.

const LOGS = process.env.MONGODB_ATTENDANCE_LOGS_COLLECTION || 'attendancelogs';
const SETTINGS = process.env.MONGODB_APP_SETTINGS_COLLECTION || 'appsettings';

const dayStart = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

let running = false;
async function run() {
  if (running) return;
  running = true;
  try {
    const db = await getDb();
    const cfgDoc = await db.collection(SETTINGS).findOne({ key: 'attendance' }, { projection: { autoOutPunch: 1 } });
    const cfg = cfgDoc?.autoOutPunch || {};
    if (!cfg.enabled) return;

    const [hh, mm] = String(cfg.time || '20:00').split(':').map(Number);
    const now = new Date();
    const target = new Date(now);
    target.setHours(hh || 20, mm || 0, 0, 0);
    if (now < target) return; // not yet the auto-punch time today

    const start = dayStart();
    const end = new Date(start.getTime() + 86400000);
    const ds = ymd(start);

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

    for (const doc of open) {
      const inTime = new Date(doc.loginDateTime || doc.inDateTime);
      const mins = Math.max(0, Math.round((target - inTime) / 60000));
      const totalHours = `${Math.floor(mins / 60)}h ${mins % 60}m`;
      await logs.updateOne({ _id: doc._id }, {
        $set: {
          logoutDateTime: target.toISOString(),
          outDateTime: target,
          status: 'completed',
          totalHours,
          autoPunchedOut: true,
          updatedAt: new Date(),
        },
      });
    }
    if (open.length) console.log(`[auto-punch] punched out ${open.length} employee(s) at ${cfg.time}`);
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
