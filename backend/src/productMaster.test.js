import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { zipSync, strToU8 } from 'fflate';
import { ObjectId } from 'mongodb';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { parseMasterWorkbook } from './masterWorkbook.js';
import { validateMasterProduct, masterProductFilter, masterCompany, masterCompanyExpression, masterAdminRow } from './productMaster.js';
import { getDb, getClient } from './db.js';
import { masterRouter } from './routes/master.js';
import { quotationMasterSnapshots } from './quotationMaster.js';
import { findQuotationProducts } from './quotationProducts.js';

const valid = { productCode: 'MST-0001', productName: 'Sample medical device', hsnCode: '9018', specifications: ['Main specification', 'Included accessory'], purchasePrice: 100000, salePrice: 125000, gstRate: 5, status: 'active' };
function workbook(rows) {
  const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const sheet = '<worksheet><sheetData>' + rows.map((row,index)=>`<row r="${index+1}">`+Object.entries(row).map(([key,value])=>`<c r="${key}${index+1}" t="inlineStr"><is><t>${escape(value)}</t></is></c>`).join('')+'</row>').join('')+'</sheetData></worksheet>';
  return zipSync({ 'xl/workbook.xml':strToU8('<workbook><sheets><sheet name="Sheet1" r:id="rId1"/></sheets></workbook>'), 'xl/_rels/workbook.xml.rels':strToU8('<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>'), 'xl/worksheets/sheet1.xml':strToU8(sheet) });
}
const headings = { A:'S NO', B:'PRODUCT NAME', C:'SPECIFICATION', D:'HSN NO', E:'GST %', F:'PURCHASE PRICE', G:'SALE PRICE' };

test('company fields are editable and canonical while legacy company grouping only uses explicit known names', () => {
  assert.equal(validateMasterProduct({ ...valid, companyName: '  north   medical  ' }).companyName, 'NORTH MEDICAL');
  assert.equal(Object.hasOwn(validateMasterProduct(valid), 'companyName'), false);
  assert.throws(() => validateMasterProduct({ ...valid, companyName: 'x'.repeat(161) }));
  for (const [productName, expected] of [['FISHER & PAYKEL MR810', 'FISHER & PAYKEL'], ['CONTEC MEDICAL 12 CHANNEL', 'CONTEC MEDICAL'], ['refurbished maquet servo i', 'MAQUET'], ['MEDICAL GRADE AIR COMPRESSOR', ''], ['MAQUETTE GENERIC DEVICE', '']]) assert.equal(masterCompany({ productName }), expected);
  assert.equal(masterCompany({ productName: 'FISHER & PAYKEL MR850', companyName: 'Other vendor' }), 'OTHER VENDOR');
  assert.equal(masterCompany({ productName: 'FISHER & PAYKEL MR850', companyName: '' }), '');
  assert.equal(masterAdminRow({ ...valid, productName: 'YONKER MAKE MONITOR', _id: new ObjectId() }).companyName, 'YONKER');
});

const integration = !!process.env.MONGODB_URI;
after(async () => { if (integration) await (await getClient()).close(); });
test('MongoDB company filtering combines search/status, respects overrides and returns page-independent company groups', { skip: !integration }, async () => {
  const docs = [
    { ...valid, _id: new ObjectId(), productName: 'FISHER & PAYKEL MR810' },
    { ...valid, _id: new ObjectId(), productName: 'CONTEC MEDICAL 12 CHANNEL', status: 'inactive' },
    { ...valid, _id: new ObjectId(), productName: 'FISHER & PAYKEL MR850', companyName: 'North [A].* supplier' },
    { ...valid, _id: new ObjectId(), productName: 'Generic air compressor' },
    { ...valid, _id: new ObjectId(), productName: 'FISHER & PAYKEL MR850', companyName: '', status: 'inactive' },
    { ...valid, _id: new ObjectId(), productName: 'MAQUETTE DEVICE' },
    { ...valid, _id: new ObjectId(), productName: 'Generic device', companyName: '  north   medical  ' },
  ];
  const db = await getDb(), run = async pipeline => (await db.command({ aggregate: 1, pipeline: [{ $documents: docs }, ...pipeline], cursor: {} })).cursor.firstBatch;
  const fisher = await run([{ $match: masterProductFilter({ company: 'FISHER & PAYKEL', status: 'active', q: 'MR810' }) }]); assert.equal(fisher.length, 1);
  assert.equal((await run([{ $match: masterProductFilter({ company: '__unassigned__' }) }])).length, 3);
  assert.equal((await run([{ $match: masterProductFilter({ company: 'North [A].* supplier' }) }])).length, 1);
  assert.equal((await run([{ $match: masterProductFilter({ company: 'NORTH MEDICAL' }) }])).length, 1);
  assert.equal((await run([{ $match: masterProductFilter({ company: 'FISHER & PAYKEL', status: 'inactive' }) }])).length, 0);
  const companies = await run([{ $group: { _id: masterCompanyExpression(), count: { $sum: 1 } } }]);
  assert.equal(companies.reduce((n, row) => n + row.count, 0), docs.length); assert.equal(companies.find(row => row._id === '').count, 3);
  assert.equal(companies.find(row => row._id === 'NORTH MEDICAL').count, 1);
});
test('workbook import joins continuation specifications and retains every original source cell', () => {
  const zip = workbook([headings,{A:'1',B:'DEVICE A & accessories',C:'Main specification',D:'9018',E:'5',F:'100000',G:'125000'},{C:'1. Cable & probe'},{C:'2. Stand',D:' '},{A:'2',B:'DEVICE B',D:'9033',E:'18',F:'5,000',G:'6,500'}]);
  const parsed = parseMasterWorkbook(zip);
  assert.equal(parsed.products.length,2); assert.equal(parsed.specificationLines,3);
  assert.deepEqual(parsed.products[0].specifications,['Main specification','1. Cable & probe','2. Stand']);
  assert.equal(parsed.products[0].source.rowEnd,4); assert.equal(parsed.products[0].source.rows[1].cells.C,'1. Cable & probe');
  assert.equal(parsed.products[0].purchasePrice,100000); assert.equal(parsed.products[0].salePrice,125000); assert.equal(parsed.products[0].gstRate,5);
  assert.equal(parsed.products[1].salePrice,6500); assert.equal(parsed.products[1].specifications.length,0);
  assert.equal(parseMasterWorkbook(zip).products[0].importKey,parsed.products[0].importKey);
  assert.equal(parseMasterWorkbook(zip).fileHash,parsed.fileHash);
});
test('invalid prices, unmatched continuation cells and duplicate workbook serials fail before any database write', () => {
  for (const rows of [
    [headings,{A:'1',B:'A',D:'9018',E:'5',F:'10',G:''}],
    [headings,{C:'Unmatched specification'}],
    [headings,{A:'1',B:'A',D:'9018',E:'5',F:'10',G:'20'},{A:'1',B:'B',D:'9018',E:'5',F:'10',G:'30'}],
  ]) assert.throws(()=>parseMasterWorkbook(workbook(rows)));
  assert.throws(()=>validateMasterProduct({...valid,salePrice:-1})); assert.throws(()=>validateMasterProduct({...valid,gstRate:101}));
  assert.equal(new RegExp(masterProductFilter({q:'CPAP (B+)'}).$or[0].productName.$regex).test('CPAP BBB'),false);
});

test('quotation lookup uses master sale rates and never exposes internal purchase costs', async () => {
  const reads=[];const db={collection(name){return{async findOne(){return name==='master'?{_id:'master-1'}:null;},find(filter,options){reads.push({name,filter,options});return{sort(){return this;},limit(){return this;},async toArray(){return[{...valid,_id:'master-1',unitPrice:0}];}};}};}};
  const rows=await findQuotationProducts(db,['catalog','legacy'],'device',50,{masterCollection:'master'});
  assert.equal(reads.length,1); assert.equal(reads[0].name,'master'); assert.equal(reads[0].filter.status.$ne,'inactive');
  assert.equal(reads[0].options.projection.purchasePrice,undefined); assert.equal(rows[0].purchasePrice,undefined);
  assert.equal(rows[0].unitPrice,125000); assert.equal(rows[0].gstRate,5); assert.equal(rows[0].productSource,'master'); assert.deepEqual(rows[0].specifications,valid.specifications);
  // An empty master still supports the existing quotation source during deployment.
  const fallback=[];const empty={collection(name){return{async findOne(){return null;},find(){fallback.push(name);return{sort(){return this;},limit(){return this;},async toArray(){return[];}};}};}};
  await findQuotationProducts(empty,['catalog','legacy'],'device',50,{masterCollection:'master'});assert.deepEqual(fallback,['catalog','legacy']);
});
test('quotation snapshots canonical master details, supports negotiated rates and preserves old quotes after master edits', async () => {
  const id=new ObjectId(), master={...valid,_id:id,updatedAt:new Date(),specifications:[...valid.specifications]};let projection;
  const db={collection(){return{find(_query,options){projection=options.projection;return{async toArray(){return[master];}};}};}};
  const line={productId:id,productSource:'master',priceProvided:true,price:120000,quantity:2};
  const result=await quotationMasterSnapshots(db,[line],[{productId:id,productName:'Forged',hsnCode:'bad',quantity:2,price:0}],18);
  assert.equal(projection.purchasePrice,undefined); assert.equal(result.products[0].productName,valid.productName); assert.equal(result.products[0].hsnCode,'9018');
  assert.equal(result.subTotal,240000); assert.equal(result.taxAmount,12000); assert.equal(result.gstPercentage,5); assert.equal(result.products[0].masterSnapshot.salePrice,125000);
  assert.equal(JSON.stringify(result).includes('purchasePrice'),false);
  master.salePrice=200000;master.specifications.push('New spec'); assert.equal(result.products[0].masterSnapshot.salePrice,125000); assert.equal(result.products[0].specifications.length,2);
  const automatic=await quotationMasterSnapshots(db,[{...line,priceProvided:false}],[{quantity:2}],18);assert.equal(automatic.products[0].price,200000);
  await assert.rejects(quotationMasterSnapshots(db,[{...line,price:-1}],[{}],18));master.status='inactive';await assert.rejects(quotationMasterSnapshots(db,[line],[{}],18),/inactive/);
});
test('mixed product GST and invalid master references are handled explicitly', async () => {
  const db={collection(){return{find(){return{toArray:async()=>[]};}};}};
  const rows=[{quantity:1,price:10000,priceProvided:true,gstRate:5},{quantity:1,price:1000,priceProvided:true,gstRate:18}];
  const result=await quotationMasterSnapshots(db,rows,[{quantity:1},{quantity:1}],18);assert.equal(result.taxAmount,680);assert.equal(result.gstPercentage,null);assert.equal(result.mixedGstRates,true);
  for(const extra of [{price:NaN},{gstRate:Infinity},{quantity:Infinity}])await assert.rejects(quotationMasterSnapshots(db,[{...rows[0],...extra}],[{}],18));
  await assert.rejects(quotationMasterSnapshots(db,[{...rows[0],productSource:'master',productId:new ObjectId()}],[{}],18),/no longer exists/);
});
test('only admins can manage purchase prices; master edits retain source data and record price changes', async () => {
  let stored={_id:new ObjectId(),...valid,source:{fileName:'PRODUCTS DETAILS.xlsx'},importKey:'original'},write;
  const coll={find(){return{sort(){return this;},skip(){return this;},limit(){return this;},toArray:async()=>[stored]};},countDocuments:async()=>1,findOne:async()=>stored,async updateOne(_filter,update){write=update;stored={...stored,...update.$set};return{matchedCount:1};}};
  const router=masterRouter({database:async()=>({collection:()=>coll})});
  for(const role of ['employee','user','sales','accounts','inventory','client']){let allowed=false;const res={status(code){this.code=code;return this;},json(){}};router.stack[0].handle({accountRole:role},res,()=>{allowed=true;});assert.equal(allowed,false);assert.equal(res.code,403);}
  const patch=router.stack.find(layer=>layer.route?.methods.patch).route.stack[0].handle;
  const response={code:200,status(code){this.code=code;return this;},json(body){this.body=body;return this;}};
  await patch({params:{id:String(stored._id)},body:{...valid,salePrice:130000,source:{fileName:'Forged'},purchasePrice:105000,createdBy:'Forged'},accountUserId:'admin-1'},response);
  assert.equal(response.code,200); assert.equal(stored.source.fileName,'PRODUCTS DETAILS.xlsx');assert.equal(stored.importKey,'original');assert.equal(write.$push.priceHistory.$each[0].salePrice,125000);assert.equal(write.$push.priceHistory.$each[0].newSalePrice,130000);assert.equal(response.body.row.sourceFile,'PRODUCTS DETAILS.xlsx');
  await patch({params:{id:String(stored._id)},body:{...valid,salePrice:130000,purchasePrice:105000,companyName:'  new   supplier  '},accountUserId:'admin-1'},response);
  assert.equal(stored.companyName,'NEW SUPPLIER');assert.equal(response.body.row.companyName,'NEW SUPPLIER');assert.equal(write.$push,undefined);assert.equal(stored.source.fileName,'PRODUCTS DETAILS.xlsx');
  await patch({params:{id:String(stored._id)},body:{...valid,salePrice:130000,purchasePrice:105000},accountUserId:'admin-1'},response);assert.equal(stored.companyName,'NEW SUPPLIER');
});

test('quotation create route persists the master product snapshot and calculates its GST rather than the form default', async () => {
  const masterId=new ObjectId(), master={...valid,_id:masterId}, source=readFileSync(new URL('./routes/erp.js',import.meta.url),'utf8');
  const start=source.indexOf("router.post('/quotations',"),end=source.indexOf("router.patch('/quotations/:id/signature'",start);
  let handler,stored;
  const db={collection(name){if(name==='master')return{find(){return{toArray:async()=>[master]};}};return{async insertOne(doc){stored=doc;return{insertedId:new ObjectId()};},findOne:async()=>stored};}};
  vm.runInNewContext(source.slice(start,end),{router:{post(_path,fn){handler=fn;}},ObjectId,Date,console,validateQuotationSignature:()=>null,asObjectId:id=>ObjectId.isValid(id)?new ObjectId(id):undefined,isEmployee:()=>true,getDb:async()=>db,COL:{quotations:'quotations'},quotationMasterSnapshots,resolveOrderActor:async()=>({id:'creator',name:'Salesperson'}),nextQuotationNo:async()=>'QA-MASTER-001',clean:value=>value});
  const response={code:200,status(code){this.code=code;return this;},json(body){this.body=body;return this;}};
  await handler({accountRole:'employee',accountUserId:String(new ObjectId()),body:{customer:{customerName:'Test Hospital'},gstPercentage:18,products:[{productId:String(masterId),productSource:'master',productName:'Forged title',hsnCode:'bad',quantity:1,price:125000,specifications:['forged'],purchasePrice:1}]}},response);
  assert.equal(response.code,201);assert.equal(stored.products[0].productName,valid.productName);assert.deepEqual(stored.products[0].specifications,valid.specifications);assert.equal(stored.products[0].masterSnapshot.salePrice,125000);assert.equal(stored.taxSummary.gstPercentage,5);assert.equal(stored.taxSummary.grandTotal,131250);assert.equal(JSON.stringify(stored).includes('purchasePrice'),false);
});
