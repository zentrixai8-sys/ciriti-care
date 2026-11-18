import test from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { workflowAccess, saveWorkflowChange } from './orderWorkflowPersistence.js';
import { buildEmployeeOrder, applyApproval, applyDelivery, applyInstallationDetails, applyInstallationFinalize } from './salesOrders.js';
const actor={id:new ObjectId().toString(),name:'Sales'};
const make=()=>buildEmployeeOrder({requestId:'workflow-123456789012',customer:{name:'Hospital',phone:'9876543210'},items:[{productName:'Monitor',quantity:2,unitPrice:1000,gstRate:18}]},actor);
const proof='https://res.cloudinary.com/demo/image/upload/proof.pdf';
function delivered(){let order=make();Object.assign(order,applyApproval(order,{decision:'approved'}));Object.assign(order,applyDelivery(order,{items:[{index:0,installationRequired:true}],podUrl:proof}));return order;}
test('only admins approve and other employees cannot read or mutate an order',()=>{
  const order=make();assert(workflowAccess('admin','other',order,'approval'));
  assert(!workflowAccess('sales',actor.id,order,'approval'));
  assert(workflowAccess('sales',actor.id,order,'delivery'));
  assert(!workflowAccess('sales','someone-else',order));
  assert(!workflowAccess('accounts',actor.id,order,'delivery'));
});
test('proof is mandatory; unapproved deliveries and missing reports cannot be finalized',()=>{
  assert.throws(()=>applyDelivery(make(),{items:[{index:0}],podUrl:proof}));
  const order=delivered();assert.throws(()=>applyDelivery(order,{items:[{index:0}],podUrl:proof}));
  assert.throws(()=>applyInstallationFinalize(order,{itemIndexes:[0],signedReportUrl:proof}));
});
test('multi-unit installation requires distinct serials and mandatory signed proof',()=>{
  const order=delivered();assert.throws(()=>applyInstallationDetails(order,{items:[{index:0,serialNumber:'ONLY-ONE'}]}));
  assert.throws(()=>applyInstallationDetails(order,{items:[{index:0,serialNumbers:['same','SAME']}]}));
  Object.assign(order,applyInstallationDetails(order,{items:[{index:0,serialNumbers:['SN1','SN2'],amcEnabled:true,amcYears:5,amcStartDate:'2026-11-18'}]}));
  assert.equal(order.orderItems[0].amcEndDate,'2031-11-17');
  assert.equal(order.workflowStage,'pending_installation');
  assert.throws(()=>applyInstallationFinalize(order,{itemIndexes:[0]}));
  Object.assign(order,applyInstallationFinalize(order,{itemIndexes:[0],signedReportUrl:proof}));
  assert.equal(order.workflowStage,'completed');assert.equal(order.status,'delivered');
});
test('AMC must be 1 through 5 years and proof cannot be unsafe or inline data',()=>{
  const order=delivered();for(const years of [0,6,1.5])assert.throws(()=>applyInstallationDetails(order,{items:[{index:0,serialNumbers:['SN1','SN2'],amcEnabled:true,amcYears:years}]}));
  for(const podUrl of ['javascript:alert(1)','data:application/pdf;base64,AAAA','http://unsafe.example/proof.pdf'])assert.throws(()=>applyDelivery({...make(),approval:{status:'approved'}},{items:[{index:0}],podUrl}));
});
test('atomic save rejects stale updates and keeps a workflow audit event',async()=>{
  const order=make();const patch=applyApproval(order,{decision:'approved'},actor);let writes=0;
  const collection={updateOne:async(filter,update)=>{assert(filter.workflowRevision.$exists===false);assert.equal(update.$inc.workflowRevision,1);assert.equal(update.$push.workflowEvents.actorId,actor.id);return{matchedCount:writes++===0?1:0};}};
  await saveWorkflowChange(collection,order,patch,'approval',actor);
  await assert.rejects(saveWorkflowChange(collection,order,patch,'approval',actor),error=>error.status===409);
});
