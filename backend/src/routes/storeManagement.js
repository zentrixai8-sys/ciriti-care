import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { createHash } from 'node:crypto';
import { getDb } from '../db.js';
const collection='storeitems';
const text=(body,key,max=250)=>{ const value=String(body?.[key]||'').trim(); if(value.length>max)throw Error(key+' is too long.'); return value; };
export function validateStoreItem(body) {
  const item=Object.fromEntries(['name','sku','category','unit','location'].map(key=>[key,text(body,key)]));
  item.sku=item.sku.toUpperCase(); item.unit ||= 'Nos'; item.minStock=Number(body?.minStock ?? 0);
  if(!item.name || !item.sku || !Number.isSafeInteger(item.minStock) || item.minStock<0 || item.minStock>1e9)throw Error('Item name, SKU and a valid minimum stock are required.');
  return item;
}
export function validateStockMovement(body) {
  const movement={requestId:text(body,'requestId',80),type:text(body,'type',20),quantity:Number(body?.quantity),reference:text(body,'reference'),recipient:text(body,'recipient'),notes:text(body,'notes',2000)};
  if(!/^[a-zA-Z0-9-]{16,80}$/.test(movement.requestId) || !['inward','outward','issue','return'].includes(movement.type) || !Number.isSafeInteger(movement.quantity) || movement.quantity<=0 || movement.quantity>1e9)throw Error('Select a movement type and enter a positive whole quantity.');
  if(!movement.reference)throw Error('A reference or reason is required.');
  if(movement.type==='issue' && !movement.recipient)throw Error('Enter who the stock is issued to.');
  return movement;
}
export async function recordStockMovement(col,id,movement,actor,actorName = '') {
  const delta=['inward','return'].includes(movement.type)?movement.quantity:-movement.quantity;
  const saved=await col.findOneAndUpdate({_id:id,'movements.requestId':{$ne:movement.requestId},quantity:delta<0?{$gte:-delta}:{$lte:1e12-delta}},{$inc:{quantity:delta},$set:{updatedAt:new Date()},$push:{movements:{...movement,delta,createdAt:new Date(),createdBy:actor,createdByName:actorName}}},{returnDocument:'after',includeResultMetadata:false,projection:{movements:0}});
  if(saved)return saved;
  const existing=await col.findOne({_id:id},{projection:{quantity:1,movements:{$elemMatch:{requestId:movement.requestId}}}});
  if(!existing)throw Error('Item not found.');
  if(existing.movements?.length){
    const previous=existing.movements[0];
    if(['type','quantity','reference','recipient','notes'].some(key=>previous[key]!==movement[key]))throw Error('This entry was already recorded. Close the form and check history before making another entry.');
    return {quantity:existing.quantity};
  }
  throw Error(delta<0?'Insufficient stock. Refresh and try a smaller quantity.':'Stock limit exceeded.');
}
const router=Router();
router.use((req,res,next)=>['admin','superadmin','inventory','employee','user','sales'].includes(req.accountRole)?next():res.status(403).json({ok:false,error:'Your account does not have store access.'}));
router.get('/',async(req,res)=>{
  try {const col=(await getDb()).collection(collection),q=text(req.query,'q',150),match={};
    if(q)match.$or=['name','sku','category','location'].map(key=>({[key]:{$regex:q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$options:'i'}}));
    if(req.query.low==='true')match.$expr={$lte:['$quantity','$minStock']};
    const page=Math.min(10000,Math.max(1,Math.floor(Number(req.query.page)||1)));
    const [rows,total,stats]=await Promise.all([col.find(match,{projection:{movements:0}}).sort({name:1,_id:1}).skip((page-1)*25).limit(25).toArray(),col.countDocuments(match),col.aggregate([{$group:{_id:null,items:{$sum:1},units:{$sum:'$quantity'},low:{$sum:{$cond:[{$lte:['$quantity','$minStock']},1,0]}}}}]).toArray()]);
    res.json({ok:true,rows,total,page,stats:stats[0]||{items:0,units:0,low:0}});
  }catch{res.status(500).json({ok:false,error:'Could not load store items.'});}
});
router.get('/:id/history',async(req,res)=>{
  if(!ObjectId.isValid(req.params.id))return res.status(400).json({ok:false,error:'Invalid item.'});
  try{ const page=Math.min(10000,Math.max(1,Math.floor(Number(req.query.page)||1))); const [result]=await(await getDb()).collection(collection).aggregate([{$match:{_id:new ObjectId(req.params.id)}},{$unwind:'$movements'},{$sort:{'movements.createdAt':-1,'movements.requestId':1}},{$facet:{rows:[{$skip:(page-1)*25},{$limit:25},{$replaceRoot:{newRoot:'$movements'}}],total:[{$count:'count'}]}}]).toArray();res.json({ok:true,rows:result?.rows||[],total:result?.total?.[0]?.count||0,page});}
  catch{res.status(500).json({ok:false,error:'Could not load stock history.'});}
});
for(const method of ['post','patch'])router[method](method==='post'?'/':'/:id',async(req,res)=>{
  let data;try{data=validateStoreItem(req.body);}catch(error){return res.status(400).json({ok:false,error:error.message});}
  if(method==='patch'&&!ObjectId.isValid(req.params.id))return res.status(400).json({ok:false,error:'Invalid item.'});
  if(method==='post'&&!/^[a-zA-Z0-9-]{16,80}$/.test(req.body.requestId||''))return res.status(400).json({ok:false,error:'Reopen the item form and try again.'});
  try{const col=(await getDb()).collection(collection);await col.createIndex({sku:1},{unique:true});
    if(method==='post'){const id=new ObjectId(createHash('sha256').update(req.accountUserId+':'+req.body.requestId).digest('hex').slice(0,24));await col.updateOne({_id:id},{$setOnInsert:{...data,quantity:0,movements:[],createdAt:new Date(),createdBy:req.accountUserId}},{upsert:true});}
    else{ const result=await col.updateOne({_id:new ObjectId(req.params.id)},{$set:{...data,updatedAt:new Date()}});if(!result.matchedCount)return res.status(404).json({ok:false,error:'Item not found.'});}
    res.json({ok:true});
  }catch(error){res.status(error.code===11000?409:500).json({ok:false,error:error.code===11000?'This SKU already exists.':'Could not save item.'});}
});
router.post('/:id/movements',async(req,res)=>{
  if(!ObjectId.isValid(req.params.id))return res.status(400).json({ok:false,error:'Invalid item.'});
  let movement;try{movement=validateStockMovement(req.body);}catch(error){return res.status(400).json({ok:false,error:error.message});}
  try{const db=await getDb();let actorName='';
    for(const name of [process.env.MONGODB_EMPLOYEES_COLLECTION||'employees',process.env.MONGODB_USERS_COLLECTION||'users',process.env.MONGODB_ADMINS_COLLECTION||'admins']){
      const actor=await db.collection(name).findOne({_id:new ObjectId(req.accountUserId)},{projection:{name:1,fullName:1,username:1}});
      if(actor){actorName=actor.fullName||actor.name||actor.username||'';break;}
    }
    const row=await recordStockMovement(db.collection(collection),new ObjectId(req.params.id),movement,req.accountUserId,actorName);res.json({ok:true,quantity:row.quantity});}
  catch(error){res.status(error.message.startsWith('Insufficient')||error.message==='Stock limit exceeded.'||error.message.startsWith('This entry')?409:error.message==='Item not found.'?404:500).json({ok:false,error:['Item not found.','Stock limit exceeded.'].includes(error.message)||error.message.startsWith('Insufficient')||error.message.startsWith('This entry')?error.message:'Could not record stock movement.'});}
});
export default router;
