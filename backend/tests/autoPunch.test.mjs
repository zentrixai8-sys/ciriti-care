import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { autoPunchWindow } from '../src/autoPunch.js';

function worker(db) {
  const code = readFileSync(new URL('../src/autoPunch.js', import.meta.url), 'utf8')
    .replace(/^import .*;\r?$/gm, '').replace(/^export /gm, '');
  const context = vm.createContext({ process: { env: {} }, Date, console, getDb: async () => db });
  vm.runInContext(code, context);
  return (now) => { context.testNow = now; return vm.runInContext('run(testNow)', context); };
}

test('overlapping auto-punch ticks do not duplicate database reads', async () => {
  let release;
  let reads = 0;
  const run = worker({ collection() { return { findOne() { reads++; return new Promise((resolve) => { release = resolve; }); } }; } });
  const first = run();
  await Promise.resolve();
  await run();
  assert.equal(reads, 1);
  release({ autoOutPunch: { enabled: false } });
  await first;
});

test('auto-punch fetches only necessary fields and resets after a disabled tick', async () => {
  let reads = 0;
  const run = worker({ collection() { return { async findOne(query, options) {
    reads++;
    assert.equal(query.key, 'attendance');
    assert.equal(options.projection.autoOutPunch, 1);
    return { autoOutPunch: { enabled: false } };
  } }; } });
  await run();
  await run();
  assert.equal(reads, 2);
});

test('20:00 means 8 PM India time independently of the server timezone', () => {
  const window = autoPunchWindow(new Date('2026-11-16T14:29:59Z'), '20:00');
  assert.equal(window.date, '2026-11-16');
  assert.equal(window.target.toISOString(), '2026-11-16T14:30:00.000Z');
  assert.equal(window.start.toISOString(), '2026-11-15T18:30:00.000Z');
  assert.equal(window.end.toISOString(), '2026-11-16T18:30:00.000Z');
  assert.equal(autoPunchWindow(new Date('2026-11-16T19:00:00Z'), '20:00').date, '2026-11-17');
  assert.equal(autoPunchWindow(new Date('2026-11-16T14:30:00Z'), '00:00').target.toISOString(), '2026-11-15T18:30:00.000Z');
});

function attendanceWorker(records, { racing = false } = {}) {
  const writes = []; let reads = 0;
  const run = worker({ collection(name) {
    if (name === 'appsettings') return { async findOne() { return { autoOutPunch: { enabled: true, time: '20:00' } }; } };
    return {
      find() { reads++; return { toArray: async () => records }; },
      async updateOne(filter, update) {
        assert.deepEqual(Array.from(filter.outDateTime.$in), [null, '']);
        assert.deepEqual(Array.from(filter.logoutDateTime.$in), [null, '']);
        if (racing) return { modifiedCount: 0 };
        writes.push({ filter, update }); return { modifiedCount: 1 };
      },
    };
  } });
  return { run, writes, reads: () => reads };
}

test('worker does not punch early and writes exactly 20:00 IST after the deadline', async () => {
  const f = attendanceWorker([{ _id: 'open', inDateTime: new Date('2026-11-16T10:40:00Z'), loginDateTime: null, status: 'present' }]);
  await f.run(new Date('2026-11-16T14:29:59Z')); assert.equal(f.reads(), 0);
  await f.run(new Date('2026-11-16T14:30:01Z'));
  assert.equal(f.writes.length, 1);
  assert.equal(f.writes[0].update.$set.outDateTime.toISOString(), '2026-11-16T14:30:00.000Z');
  assert.equal(f.writes[0].update.$set.totalHours, '3h 50m');
  assert.equal(f.writes[0].filter.loginDateTime, null);
  assert.equal(f.writes[0].update.$set.autoPunchedOut, true);
});

test('late, invalid, absent and manually checked-out punches are skipped', async () => {
  const f = attendanceWorker([
    { _id: 'late', inDateTime: '2026-11-16T14:31:00Z' },
    { _id: 'invalid', inDateTime: 'invalid' },
    { _id: 'absent', inDateTime: '2026-11-16T04:30:00Z', status: 'Absent' },
    { _id: 'manual', inDateTime: '2026-11-16T04:30:00Z', outDateTime: '2026-11-16T13:00:00Z' },
  ]);
  await f.run(new Date('2026-11-16T15:00:00Z')); assert.equal(f.writes.length, 0);
});

test('a manual checkout that races the worker is not overwritten', async () => {
  const f = attendanceWorker([{ _id: 'racing', inDateTime: '2026-11-16T04:30:00Z', status: 'present' }], { racing: true });
  await f.run(new Date('2026-11-16T14:31:00Z')); assert.equal(f.writes.length, 0);
});
