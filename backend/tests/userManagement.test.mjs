import { DEFAULT_PAGE_ACCESS, ALL_PAGE_ACCESS } from '../src/pageAccess.js';
﻿import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ObjectId } from 'mongodb';
function fixture(existing = { role: 'user', password: 'hash' }) {
 const routes = {}, writes = [], sessions = [], collections = []; let guard;
 const router = { use(fn) { guard = fn; }, get(path, fn) { routes.get = fn; }, post(path, fn) { routes.post = fn; }, patch(path, fn) { routes.patch = fn; } };
 const code = readFileSync(new URL('../src/routes/userManagement.js', import.meta.url), 'utf8').replace(/^\uFEFF/, '').replace(/^import .*;\r?$/gm, '').replace('export default router;', '');
 vm.runInNewContext(code, { Router: () => router, ObjectId, Buffer, DEFAULT_PAGE_ACCESS, ALL_PAGE_ACCESS, process: { env: {} }, bcrypt: { hash: async (pw) => 'hashed:' + pw }, getDb: async () => ({ collection(name) { collections.push(name); return { aggregate(pipeline) { assert.ok(pipeline.every(stage => !stage.$unionWith)); const project=pipeline.find(s=>s.$project).$project; assert.equal(project.password, undefined); assert.ok(project.passwordSet); return { toArray: async()=>[{rows:[],total:[{count:0}]}] }; }, async findOne(query) { return query._id instanceof ObjectId ? existing : null; }, async updateOne(filter, change) { writes.push(change.$set); }, async deleteMany(query) { sessions.push(query); } }; } }) });
 return { writes, sessions, collections, async call(method, body={}, source='employees') { const res = { code: 200, status(n) { this.code = n; return this; }, json(body) { this.body = body; } }; await routes[method]({ body, query:{}, params: { source, id: new ObjectId().toString() } }, res); return res; }, allowed(role) { let allowed=false; guard({accountRole:role},{status(){return this;},json(){}},()=>{allowed=true;});return allowed;} };
}
const valid = { department:'Sales', userId:'emp1001', role:'user', status:'active', password:'password123' };
test('employee list reads employees only and never projects passwords',async()=>{const f=fixture();assert.equal((await f.call('get')).code,200);assert.deepEqual(f.collections,['employees']);});
test('standalone user creation and nonemployee edits are rejected',async()=>{const f=fixture();assert.equal((await f.call('post',valid)).code,400);assert.equal((await f.call('patch',valid,'admins')).code,400);assert.equal(f.writes.length,0);});
test('employee login update hashes password, saves department, and revokes sessions',async()=>{const f=fixture();assert.equal((await f.call('patch',valid)).code,200);assert.equal(f.writes[0].password,'hashed:password123');assert.equal(f.writes[0].loginId,'emp1001');assert.equal(f.writes[0].department,'Sales');assert.equal(f.writes[0].username,undefined);assert.equal(f.sessions.length,1);});
test('missing passwords and invalid roles fail; admins remain protected',async()=>{assert.equal((await fixture({role:'user'}).call('patch',{...valid,password:''})).code,400);assert.equal((await fixture().call('patch',{...valid,role:'hr'})).code,400);assert.equal((await fixture({role:'admin',password:'hash'}).call('patch',valid)).code,403);assert.equal(fixture().allowed('sales'),false);assert.equal(fixture().allowed('admin'),true);});

test('explicit page selections including no access are preserved',async()=>{for(const pages of [['attendance','quotation'],[]]){const f=fixture();assert.equal((await f.call('patch',{...valid,pageAccess:pages})).code,200);assert.equal(JSON.stringify(f.writes[0].pageAccess),JSON.stringify(pages));}assert.equal((await fixture().call('patch',{...valid,pageAccess:['settings']})).code,400);});
