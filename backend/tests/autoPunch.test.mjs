import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function worker(db) {
  const code = readFileSync(new URL('../src/autoPunch.js', import.meta.url), 'utf8')
    .replace(/^import .*;\r?$/gm, '').replace(/^export /gm, '');
  const context = vm.createContext({ process: { env: {} }, Date, console, getDb: async () => db });
  vm.runInContext(code, context);
  return () => vm.runInContext('run()', context);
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
