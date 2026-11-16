import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const source = fs.readFileSync(new URL('../src/components/erp/usePullToRefresh.ts', import.meta.url), 'utf8');
const code = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 });
function setup({ mobile = true } = {}) {
  const handlers = new Map(), state = [];
  let cleanup, calls = 0, finish;
  const request = new Promise((resolve) => { finish = resolve; });
  class Element {
    scrollTop = 0;
    position = 'static';
    parentElement = null;
    closest() { return null; }
    addEventListener(name, fn) { handlers.set(name, fn); }
    removeEventListener(name) { handlers.delete(name); }
  }
  const element = new Element(), target = new Element(); target.parentElement = element;
  const exports = {};
  new Function('require', 'exports', 'window', 'Element', 'getComputedStyle', code)(() => ({
    useState: (initial) => { const index = state.length; state.push(initial); return [initial, (value) => { state[index] = value; }]; },
    useEffect: (effect) => { cleanup = effect(); },
  }), exports, { matchMedia: () => ({ matches: mobile }) }, Element, (node) => ({ position: node.position }));
  exports.usePullToRefresh({ current: element }, () => { calls++; return request; }, 'page');
  const event = (x, y, other = {}) => ({ target, touches: [{ clientX: x, clientY: y }], cancelable: true, preventDefault() { this.prevented = true; }, ...other });
  return { handlers, state, element, target, cleanup: () => cleanup(), finish, calls: () => calls,
    start: (x = 0, y = 0) => handlers.get('touchstart')(event(x, y)),
    move: (x, y, other) => { const e = event(x, y, other); handlers.get('touchmove')(e); return e; },
    end: () => handlers.get('touchend')(),
  };
}

test('a full downward pull refreshes on release once and shows loading until done', async () => {
  const h = setup(); h.start();
  assert.equal(h.move(0, 160).prevented, true);
  assert.ok(h.state[0] >= 56); h.end();
  assert.equal(h.calls(), 1); assert.equal(h.state[1], true);
  h.start(); h.move(0, 180); h.end(); assert.equal(h.calls(), 1);
  h.finish(); await new Promise(setImmediate); assert.equal(h.state[1], false);
  h.cleanup(); assert.equal(h.handlers.size, 0);
});
test('short pulls, horizontal swipes and cancelled gestures do not refresh', () => {
  const h = setup(); h.start(); h.move(0, 50); h.end();
  h.start(); h.move(70, 10); h.move(70, 180); h.end();
  h.start(); h.move(0, 160); h.handlers.get('touchcancel')(); h.end();
  assert.equal(h.calls(), 0); h.cleanup();
});
test('desktop, scrolled pages, nested scrollers, dialogs and inputs are excluded', () => {
  const desktop = setup({ mobile: false }); desktop.start(); desktop.move(0, 180); desktop.end(); assert.equal(desktop.calls(), 0); desktop.cleanup();
  const h = setup();
  h.element.scrollTop = 10; h.start(); h.move(0, 180); h.end();
  h.element.scrollTop = 0; h.target.scrollTop = 10; h.start(); h.move(0, 180); h.end();
  h.target.scrollTop = 0; h.target.position = 'fixed'; h.start(); h.move(0, 180); h.end();
  h.target.position = 'static'; h.target.closest = () => ({}); h.start(); h.move(0, 180); h.end();
  assert.equal(h.calls(), 0); h.cleanup();
});
test('noncancelable and multitouch moves abandon the gesture', () => {
  const h = setup(); h.start(); h.move(0, 180, { cancelable: false }); h.end();
  h.start(); h.move(0, 180, { touches: [{ clientX: 0, clientY: 180 }, { clientX: 10, clientY: 190 }] }); h.end();
  assert.equal(h.calls(), 0); h.cleanup();
});
