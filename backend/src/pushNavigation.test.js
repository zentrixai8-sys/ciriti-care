import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const script=readFileSync(new URL('../../public/push-sw.js',import.meta.url),'utf8');
function fixture(windows=[]) {
  const handlers={},opened=[];
  vm.runInNewContext(script,{URL,console,setTimeout,self:{location:{origin:'https://app.example'},addEventListener:(name,handler)=>{handlers[name]=handler;},clients:{matchAll:async()=>windows,openWindow:async(url)=>{opened.push(url);}}}});
  return {opened,click:async(url)=>{let job,closed=false;handlers.notificationclick({notification:{data:{url},close:()=>{closed=true;}},waitUntil:promise=>{job=promise;}});await job;assert.equal(closed,true);}};
}
test('an existing app reloads with a unique URL and keeps the notification destination',async()=>{
  const urls=[];let focused=0;
  const client={url:'https://app.example/login?erpPage=leaves',focused:true,navigate:async(url)=>{urls.push(url);return {focus:async()=>{focused++;}};}};
  const f=fixture([client]);await f.click('/login?erpPage=leaves');await f.click('/login?erpPage=leaves');
  assert.equal(focused,2);assert.equal(f.opened.length,0);assert.notEqual(urls[0],urls[1]);
  for(const value of urls){const url=new URL(value);assert.equal(url.searchParams.get('erpPage'),'leaves');assert(url.searchParams.has('_notification'));}
});
test('failed navigation opens a fresh app instead of focusing stale content',async()=>{
  let staleFocus=0;const f=fixture([{url:'https://app.example/login',navigate:async()=>{throw Error('Old client');},focus:async()=>{staleFocus++;}}]);
  await f.click('/login?erpPage=tasks');assert.equal(staleFocus,0);assert.equal(f.opened.length,1);assert.equal(new URL(f.opened[0]).searchParams.get('erpPage'),'tasks');
});
test('a null navigation result also falls back to a fresh window',async()=>{
  const f=fixture([{url:'https://app.example/login',navigate:async()=>null}]);await f.click('/login');assert.equal(f.opened.length,1);
});
test('a closed app opens a fresh document and preserves the HR leaves tab',async()=>{
  const f=fixture();await f.click('/login?erpPage=hr&hrTab=leaves');const url=new URL(f.opened[0]);assert.equal(url.searchParams.get('erpPage'),'hr');assert.equal(url.searchParams.get('hrTab'),'leaves');
});
test('notification URLs cannot redirect users to an external site',async()=>{
  const f=fixture();await f.click('https://evil.example/login');const url=new URL(f.opened[0]);assert.equal(url.origin,'https://app.example');assert.equal(url.pathname,'/login');assert.equal(url.searchParams.get('erpPage'),null);
});
test('unrelated website tabs stay unchanged when opening an app notification',async()=>{
  let navigated=false;const f=fixture([{url:'https://app.example/products',navigate:async()=>{navigated=true;}},{url:'https://other.example/login',navigate:async()=>{navigated=true;}}]);
  await f.click('/login?erpPage=followup');assert.equal(navigated,false);assert.equal(f.opened.length,1);
});
