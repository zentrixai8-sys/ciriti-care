import { createHash } from 'node:crypto';
import { unzipSync, strFromU8 } from 'fflate';
import { validateStoreItem } from './storeInventory.js';
const hash = text => createHash('sha256').update(text).digest('hex');
const decode = text => text.replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n,16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');
const attr = (text,key) => decode(text.match(new RegExp(`\\b${key}="([^"]*)"`))?.[1] || '');
const runs = text => [...text.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m=>decode(m[1])).join('');
const key = value => String(value || '').trim().toUpperCase();
function number(value, label, whole = false) {
  const raw=String(value ?? '').trim().replace(/[,₹\s]/g,'');
  const n=raw===''?0:Number(raw);
  if(!Number.isFinite(n)||n<0||(whole&&!Number.isSafeInteger(n)))throw new Error(`Invalid ${label}.`);
  return whole?n:Math.round(n*100)/100;
}
function excelDate(value) {
  const serial=Number(value);
  if(!Number.isFinite(serial)||serial<1||serial>2958465)throw new Error(`Invalid transaction date ${value}.`);
  // Excel date-only cells describe an Indian calendar day, rather than a UTC instant.
  return new Date((Math.floor(serial)-25569)*86400000-330*60000);
}
export function readStoreWorkbook(buffer) {
  if(buffer.length>25*1024*1024)throw new Error('Workbook is too large.');
  const zip=unzipSync(buffer,{filter:file=>/^xl\/(workbook.xml|_rels\/workbook.xml.rels|sharedStrings.xml|worksheets\/sheet\d+.xml)$/.test(file.name)&&file.originalSize<=20*1024*1024});
  const xml=name=>zip[name]?strFromU8(zip[name]):'';
  const shared=[...xml('xl/sharedStrings.xml').matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map(m=>runs(m[1]));
  const links=[...xml('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b([^>]+)>/g)].map(m=>({id:attr(m[1],'Id'),target:attr(m[1],'Target')}));
  return [...xml('xl/workbook.xml').matchAll(/<sheet\b([^>]+)>/g)].map(m=>{
    const name=attr(m[1],'name'),target=links.find(link=>link.id===attr(m[1],'r:id'))?.target;
    const data=xml(target?.startsWith('/')?target.slice(1):'xl/'+target);
    if(!data)throw new Error(`Could not read sheet ${name}.`);
    return{name,rows:[...data.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)].map(row=>{
      const cells={};
      for(const match of row[2].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)){
        const column=attr(match[1],'r').replace(/\d/g,''),raw=match[2].match(/<v>([\s\S]*?)<\/v>/)?.[1],type=attr(match[1],'t');
        const value=type==='s'?shared[Number(raw)]:type==='inlineStr'?runs(match[2]):decode(raw||'');
        if(value==null)throw new Error('Invalid workbook shared string.');
        if(value.trim())cells[column]=value;
      }
      return{row:Number(attr(row[1],'r')),cells};
    })};
  });
}
export function planStoreWorkbook(buffer, fileName='medical_stock_management_v2.xlsx', now=new Date()) {
  const sheets=readStoreWorkbook(buffer),fileHash=hash(buffer),items=new Map(),duplicates=[];
  const sheet=name=>{const value=sheets.find(s=>s.name===name);if(!value)throw new Error(`Missing ${name} sheet.`);return value;};
  for(const[name,headings]of[['Items',['ItemID','ItemName','MinStock']],['Purchase',['Date','ItemID','ItemName','Qty','PurchasePrice','Supplier','Total']],['Sales',['Date','ItemID','ItemName','Qty','SalePrice','Customer','Total']]]){
    const row=sheet(name).rows[0]?.cells;
    if(!row||headings.some((heading,i)=>row[String.fromCharCode(65+i)]?.trim()!==heading))throw new Error(`Unexpected headings in ${name}.`);
  }
  const ensure=(sku,name)=>{
    if(!items.has(sku))items.set(sku,{sku,name:!name||name.startsWith('#')?sku:name.trim(),minStock:0,purchasePrice:0,supplierName:'',brand:'',sourceRows:[],events:[],fromItems:false});
    return items.get(sku);
  };
  for(const row of sheet('Items').rows.slice(1)){
    const c=row.cells;if(!c.A?.trim())continue;
    const sku=key(c.A),minStock=number(c.C,`minimum stock at Items row ${row.row}`,true),item=ensure(sku,c.B);
    if(item.fromItems){if(item.name!==String(c.B||sku).trim()||item.minStock!==minStock)throw new Error(`Conflicting duplicate ItemID ${sku}.`);duplicates.push(sku);}
    item.fromItems=true;item.minStock=minStock;item.sourceRows.push({sheet:'Items',row:row.row});
  }
  let purchased=0,sold=0,purchaseRows=0,saleRows=0;
  for(const name of ['Purchase','Sales'])for(const row of sheet(name).rows.slice(1)){
    const c=row.cells;if(!c.B?.trim())continue;
    const sku=key(c.B),item=ensure(sku,c.C),quantity=number(c.D,`${name} quantity row ${row.row}`,true),unitPrice=number(c.E,`${name} price row ${row.row}`),createdAt=excelDate(c.A);
    item.sourceRows.push({sheet:name,row:row.row});
    if(name==='Purchase'){purchaseRows++;purchased+=quantity;if(!item.latestPurchaseAt||createdAt>=item.latestPurchaseAt){item.purchasePrice=unitPrice;item.supplierName=c.F?.trim()||item.supplierName;item.latestPurchaseAt=createdAt;}}
    else{saleRows++;sold+=quantity;item.brand=c.H?.trim()||item.brand;}
    if(quantity)item.events.push({requestId:hash(fileHash+':'+name+':'+row.row).slice(0,40),type:name==='Purchase'?'inward':'outward',quantity,delta:name==='Purchase'?quantity:-quantity,reference:`Excel ${name} row ${row.row}`,recipient:c.F?.trim()||'',notes:`Imported ${name.toLowerCase()}; unit rate INR ${unitPrice}; total INR ${Math.round(quantity*unitPrice*100)/100}${c.H?' · '+c.H.trim():''}`,location:'Main Store',createdAt,createdBy:'workbook-import',createdByName:'Workbook import',unitPrice,totalAmount:Math.round(quantity*unitPrice*100)/100,sourceSheet:name,sourceRow:row.row});
  }
  const warnings=[],records=[];
  for(const item of items.values()){
    const fields=validateStoreItem({...item,category:'Imported medical stock',unit:'Units',location:'Main Store',targetStock:Math.max(item.minStock*2,item.minStock+1),tracking:'quantity'});
    let balance=0;
    item.events.sort((a,b)=>a.createdAt-b.createdAt||(a.type===b.type?0:a.type==='inward'?-1:1)||a.sourceRow-b.sourceRow);
    for(const event of item.events){event.beforeQuantity=balance;balance+=event.delta;event.afterQuantity=balance;event.afterAvailable=balance;}
    const importWarning=balance<0?`Workbook closing stock ${balance}. Verify missing opening stock / purchases; available stock is held at 0 pending reconciliation.`:'';
    if(importWarning)warnings.push({sku:item.sku,closingStock:balance,shortfall:-balance});
    const quantity=Math.max(0,balance),bucket=hash(item.sku+':opening').slice(0,32);
    records.push({...fields,quantity,stockRevision:0,hasStockActivity:item.events.length>0,buckets:quantity?{[bucket]:{location:'Main Store',quantity,reserved:0,batchNumber:'',expiryDate:'',serialNumber:''}}:{},holders:{},damaged:{},reservations:{},serialRegistry:{},purchaseOrders:[],movements:item.events,createdAt:now,updatedAt:now,createdBy:'workbook-import',importWarning,importSource:{key:'medical-stock-v2:'+item.sku,fileName,sha256:fileHash,closingQuantity:balance,rows:item.sourceRows,fromItems:item.fromItems}});
  }
  return{records,sheets,fileHash,summary:{items:records.length,duplicateItemRows:duplicates.length,purchaseRows,saleRows,purchased,sold,sourceClosing:purchased-sold,available:records.reduce((n,r)=>n+r.quantity,0),warnings}};
}
