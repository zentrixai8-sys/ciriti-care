import test from 'node:test';
import assert from 'node:assert/strict';
import { canAccess } from './access.js';

const modules = { hr: '/team', sales: '/tasks', accounts: '/billings', inventory: '/parts' };
for (const [role, own] of Object.entries(modules)) {
  test(`${role} can use its department and cannot read or write other departments`, () => {
    for (const method of ['GET', 'POST', 'PATCH', 'DELETE']) {
      assert.equal(canAccess(role, own, method), true);
      for (const [other, path] of Object.entries(modules)) {
        if (other !== role) assert.equal(canAccess(role, path, method), false);
      }
      assert.equal(canAccess(role, '/settings/notifications', method), false);
      assert.equal(canAccess(role, '/dashboard', method), role === 'sales' && method === 'GET');
    }
  });
}
test('shared lookups are read only; admin keeps access', () => {
  assert.equal(canAccess('sales', '/employees', 'GET'), true);
  assert.equal(canAccess('sales', '/employees', 'POST'), false);
  assert.equal(canAccess('accounts', '/quotations', 'GET'), true);
  assert.equal(canAccess('accounts', '/quotations', 'PATCH'), false);
  assert.equal(canAccess('inventory', '/settings/ui', 'GET'), true);
  assert.equal(canAccess('inventory', '/settings/ui', 'PATCH'), false);
  for (const path of Object.values(modules)) assert.equal(canAccess('admin', path, 'DELETE'), true);
  assert.equal(canAccess('client', '/team'), false);
});

test('employee sales order permissions follow assigned page access', () => {
  for (const role of ['employee', 'user', 'sales']) {
    assert.equal(canAccess(role, '/sales-orders', 'POST', ['so']), true);
    assert.equal(canAccess(role, '/sales-orders', 'GET', ['so']), true);
    assert.equal(canAccess(role, '/sales-orders', 'POST', ['attendance']), false);
  }
});
