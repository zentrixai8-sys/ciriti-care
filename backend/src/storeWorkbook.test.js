import test from 'node:test';
import assert from 'node:assert/strict';
import {zipSync,strToU8} from 'fflate';
import {planStoreWorkbook} from './storeWorkbook.js';
import {summarizeStoreItem,validateStockMovement,applyStockMovement} from './storeInventory.js';
function workbook({duplicate=false,quantity='10',sold='3',conflict=false}={}){
  const datasets={Items:[['ItemID','ItemName','MinStock'],['A','Device A','2'],...(duplicate?[['A',conflict?'Different device':'Device A','2']]:[])],Purchase:[['Date','ItemID','ItemName','Qty','PurchasePrice','Supplier','Total'],['46112','A','Device A',quantity,'1,500','Supplier','incorrect cached value'],['46112','B','Purchase-only device','2','500','Supplier','1000']],Sales:[['Date','ItemID','ItemName','Qty','SalePrice','Customer','Total','Company'],['46113','A','Device A',sold,'2000','Hospital','0','Brand']]};
  const files={'xl/workbook.xml':strToU8('<workbook><sheets>'+Object.keys(datasets).map((name,i)=>`<sheet name="${name}" r:id="rId${i+1}"/>`).join('')+'</sheets></workbook>'),'xl/_rels/workbook.xml.rels':strToU8('<Relationships>'+Object.keys(datasets).map((_,i)=>`<Relationship Id="rId${i+1}" Target="worksheets/sheet${i+1}.xml"/>`).join('')+'</Relationships>')};
  Object.values(datasets).forEach((rows,i)=>{files[`xl/worksheets/sheet${i+1}.xml`]=strToU8('<worksheet>'+rows.map((cells,r)=>`<row r="${r+1}">`+cells.map((v,c)=>`<c r="${String.fromCharCode(65+c)}${r+1}" t="inlineStr"><is><t>${v}</t></is></c>`).join('')+'</row>').join('')+'</worksheet>');});
  return zipSync(files);
}
test('stock workbook combines item and transaction sheets, deduplicates identical IDs and preserves chronological history',()=>{
  const plan=planStoreWorkbook(workbook({duplicate:true})),a=plan.records.find(r=>r.sku==='A'),b=plan.records.find(r=>r.sku==='B');
  assert.equal(plan.records.length,2);assert.equal(plan.summary.duplicateItemRows,1);assert.equal(a.quantity,7);assert.equal(b.quantity,2);assert.equal(a.purchasePrice,1500);assert.equal(a.supplierName,'Supplier');assert.equal(a.movements.length,2);assert.deepEqual(a.movements.map(e=>e.delta),[10,-3]);assert.equal(a.movements[0].totalAmount,15000);assert.equal(a.movements[1].recipient,'Hospital');assert.equal(a.movements[0].createdAt.toISOString(),'2026-03-30T18:30:00.000Z');assert.equal(summarizeStoreItem(a).availableQuantity,7);assert.equal(plan.summary.sourceClosing,9);
});
test('negative source balances are retained with an explicit warning and never produce invented stock',()=>{
  const plan=planStoreWorkbook(workbook({quantity:'1',sold:'3'})),a=plan.records.find(r=>r.sku==='A');
  assert.equal(a.quantity,0);assert.equal(a.importSource.closingQuantity,-2);assert.equal(a.movements[1].afterQuantity,-2);assert.match(a.importWarning,/missing opening stock/);assert.equal(plan.summary.warnings[0].shortfall,2);assert.equal(summarizeStoreItem(a).availableQuantity,0);
  const adjustment=validateStockMovement({requestId:'verified-count-00001',type:'adjust',quantity:4,location:'Main Store',expectedRevision:0,reference:'Import reconciliation',notes:'Verified physical count after workbook import'});
  const reconciled=applyStockMovement(a,adjustment,'admin','Admin');assert.equal(reconciled.state.quantity,4);assert.equal(reconciled.state.importWarning,'');assert.ok(reconciled.state.importReconciledAt);assert.equal(a.importSource.closingQuantity,-2);
});
test('invalid transactions and conflicting duplicate items abort the plan; repeated plans retain stable import identities',()=>{
  assert.throws(()=>planStoreWorkbook(workbook({quantity:'bad'})));assert.throws(()=>planStoreWorkbook(workbook({quantity:'1.5'})));assert.throws(()=>planStoreWorkbook(workbook({duplicate:true,conflict:true})),/Conflicting/);
  const bytes=workbook(),first=planStoreWorkbook(bytes),second=planStoreWorkbook(bytes);assert.deepEqual(first.records.map(r=>r.importSource.key),second.records.map(r=>r.importSource.key));assert.deepEqual(first.records[0].movements.map(r=>r.requestId),second.records[0].movements.map(r=>r.requestId));
  const movement=validateStockMovement({requestId:'test-outward-00001',type:'outward',quantity:2,reference:'Delivery'});const next=applyStockMovement(first.records[0],movement,'admin','Admin');assert.equal(next.state.quantity,5);
});
