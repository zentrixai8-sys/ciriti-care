import test from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { validateStoreItem, validateStockMovement, recordStockMovement } from './routes/storeManagement.js';
import { validateTraining, TRAINING_MODULES } from './routes/trainingVideos.js';
import { canAccess } from './access.js';
const movement = (extra={}) => validateStockMovement({requestId:'12345678-1234-1234-1234-123456789012',type:'inward',quantity:5,reference:'Invoice 123',recipient:'',notes:'',...extra});
function stock(initial=0) {
  const row={_id:new ObjectId(),quantity:initial,movements:[]}; let writes=0;
  return {row,writes:()=>writes,col:{updateOne:async(filter,update)=>{
    if(row.movements.some(m=>m.requestId===filter['movements.requestId'].$ne))return {matchedCount:0};
    if(typeof filter.stockRevision==='object'?Object.hasOwn(row,'stockRevision'):row.stockRevision!==filter.stockRevision)return {matchedCount:0};
    if(row.quantity!==filter.quantity)return {matchedCount:0};
    Object.assign(row,structuredClone(update.$set));row.movements.push(structuredClone(update.$push.movements));writes++;
    return {matchedCount:1};
  },findOne:async(filter,options)=>({...row,movements:row.movements.filter(m=>m.requestId===options.projection.movements.$elemMatch.requestId)})}};
}
test('store item validation normalizes SKU and rejects invalid minimum stock',()=>{
  assert.equal(validateStoreItem({name:'Sensor',sku:' ab-1 ',minStock:2}).sku,'AB-1');
  for(const minStock of [-1,0.5,'bad',1e10])assert.throws(()=>validateStoreItem({name:'Sensor',sku:'AB',minStock}));
  assert.throws(()=>validateStoreItem({sku:'AB'}));
});
test('movements require whole positive quantities, reason and an issue recipient',()=>{
  for(const quantity of [0,-1,1.5,NaN,1e10])assert.throws(()=>movement({quantity}));
  assert.throws(()=>movement({type:'issue'}));assert.throws(()=>movement({reference:''}));assert.throws(()=>movement({type:'invalid'}));
  assert.equal(movement({type:'issue',recipient:'Bapu'}).recipient,'Bapu');
});
test('inward, issue, outward and return keep exact balances and actor history',async()=>{
  const f=stock();let index=0;
  for(const [type,quantity,expected] of [['inward',10,10],['issue',4,6],['outward',2,4],['return',1,5]]){
    const m=movement({type,quantity,recipient:'Bapu',requestId:'movement-unique-id-'+index++});
    await recordStockMovement(f.col,f.row._id,m,'actor-id','Admin');assert.equal(f.row.quantity,expected);
  }
  assert.equal(f.row.movements.length,4);assert.equal(f.row.movements[0].createdByName,'Admin');
});
test('retrying the same entry never changes stock twice',async()=>{
  const f=stock(),m=movement();await recordStockMovement(f.col,f.row._id,m,'admin');await recordStockMovement(f.col,f.row._id,m,'admin');
  assert.equal(f.row.quantity,5);assert.equal(f.writes(),1);
  await assert.rejects(recordStockMovement(f.col,f.row._id,{...m,quantity:7},'admin'),/already recorded/);
});
test('concurrent issues cannot produce negative stock',async()=>{
  const f=stock(5);
  const results=await Promise.allSettled([0,1].map(i=>recordStockMovement(f.col,f.row._id,movement({type:'issue',quantity:4,recipient:'Staff',requestId:'concurrent-request-'+i}),'admin')));
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(f.row.quantity,1);assert.equal(f.row.movements.length,1);
});
test('training accepts a module and canonical YouTube link, rejecting other hosts',()=>{
  const url='https://www.youtube.com/watch?v=dQw4w9WgXcQ';
  assert.equal(validateTraining({module:'Dashboard',url}).url,url);
  assert.equal(validateTraining({module:'Custom module',url}).title,'Custom module');
  for(const invalid of ['javascript:alert(1)','http://youtube.com/watch?v=123','https://evil.example/video.mp4','https://youtube.com.evil.example/video','https://user:pass@youtube.com/watch?v=123','https://vimeo.com/123456'])assert.throws(()=>validateTraining({module:'Dashboard',url:invalid}));
  assert.throws(()=>validateTraining({module:'',url}));
});

test('training is readable by staff; store access follows department or explicit assignment',()=>{
  for(const role of ['admin','superadmin','employee','user','sales','hr','accounts','inventory'])assert.equal(canAccess(role,'/training-videos','GET'),true);
  assert.equal(canAccess('client','/training-videos','GET'),false);
  assert.equal(canAccess('inventory','/store-management','POST'),true);
  assert.equal(canAccess('accounts','/store-management','POST'),false);
  assert.equal(canAccess('employee','/store-management','POST',['store']),true);
  assert.equal(canAccess('employee','/store-management','POST',['attendance']),false);
});
