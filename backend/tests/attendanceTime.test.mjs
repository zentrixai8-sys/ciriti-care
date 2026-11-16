import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ObjectId } from 'mongodb';
const trusted = '2026-11-16T20:00:00.000Z';
class ServerDate extends Date { constructor(...args) { super(...(args.length ? args : [trusted])); } }
async function punch(type) {
 const writes = []; let handler, query;
 const existing = type === 'checkout' ? { inDateTime: new Date('2026-11-16T19:00:00Z') } : null;
 const code = readFileSync(new URL('../src/routes/erp.js', import.meta.url), 'utf8');
 const start = code.indexOf("router.post('/attendance/mark'");
 const end = code.indexOf('// List attendance logs', start);
 vm.runInNewContext(code.slice(start,end), { Date:ServerDate, ObjectId, console, COL:{ attendanceLogs:'logs', employees:'employees' }, attendanceDay: (now) => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(now), pushSession(){}, emitNotification:async()=>{}, router:{post(path,middleware,fn){handler=fn;}}, getDb:async()=>({collection(name){return {async findOne(q){if(name==='employees') return {username:'Test'};query=q;return existing;},async updateOne(q,change){writes.push(change.$set);}};}}) });
 const res={code:200,status(n){this.code=n;return this;},json(data){this.body=data;}};
 await handler({pushUserId:new ObjectId().toString(),body:{type,latitude:21,longitude:81,accuracy:10,address:'Test',date:'2099-01-01',inDateTime:'2099-01-01T00:00:00Z',outDateTime:'2099-01-01T00:00:00Z'}},res);
 return {res,writes,query};
}
test('check-in ignores device timestamps and uses server instant and India calendar date',async()=>{const {res,writes,query}=await punch('checkin');assert.equal(res.code,200);assert.equal(res.body.time.toISOString(),trusted);assert.equal(writes[0].inDateTime.toISOString(),trusted);assert.equal(query.date,'2026-11-17');});
test('check-out ignores injected dates and uses server timestamp',async()=>{const {res,writes}=await punch('checkout');assert.equal(res.code,200);assert.equal(writes[0].outDateTime.toISOString(),trusted);});
