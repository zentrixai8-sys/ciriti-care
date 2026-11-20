import fs from 'node:fs/promises';
import path from 'node:path';
import {getDb,getClient} from '../src/db.js';
import {planStoreWorkbook} from '../src/storeWorkbook.js';
const args=process.argv.slice(2),input=args[args.indexOf('--input')+1];
if(!args.includes('--input')||!input||input.startsWith('--'))throw new Error('Usage: import-store.mjs --input workbook.xlsx [--apply]');
const buffer=await fs.readFile(input),plan=planStoreWorkbook(buffer,path.basename(input));
const summary={...plan.summary,mode:args.includes('--apply')?'apply':'dry-run'};
if(args.includes('--apply'))try{
  const db=await getDb(),collection=db.collection('storeitems');
  const existing=await collection.find({sku:{$in:plan.records.map(r=>r.sku)}},{projection:{sku:1,'importSource.key':1}}).toArray();
  for(const row of existing)if(row.importSource?.key!=='medical-stock-v2:'+row.sku)throw new Error(`Existing SKU ${row.sku} requires manual matching. No stock was changed.`);
  await collection.createIndex({sku:1},{unique:true});
  await db.collection('storeimports').updateOne({_id:plan.fileHash},{$setOnInsert:{fileName:path.basename(input),originalWorkbook:buffer,sheets:plan.sheets,summary:plan.summary,createdAt:new Date()},$set:{status:'importing'}},{upsert:true});
  const result=await collection.bulkWrite(plan.records.map(record=>({updateOne:{filter:{sku:record.sku},update:{$setOnInsert:record},upsert:true}})),{ordered:true});
  await db.collection('storeimports').updateOne({_id:plan.fileHash},{$set:{status:'complete',completedAt:new Date()}});
  Object.assign(summary,{inserted:result.upsertedCount,existing:result.matchedCount,modified:result.modifiedCount});
}finally{await(await getClient()).close();}
console.log(JSON.stringify(summary,null,2));
