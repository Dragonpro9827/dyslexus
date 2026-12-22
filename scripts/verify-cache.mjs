import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const origin='https://example.test',base='/dyslexus/';
const listeners={}, saved=new Map(), getKey=k=>typeof k==='string'?k:new URL(k.url).pathname;
const cache={
  match:async k=>saved.get(getKey(k))?.clone(),
  put:async(k,v)=>saved.set(getKey(k),v),
  async addAll(paths){for(const k of paths) await this.put(k,new Response(fs.readFileSync(k.slice(base.length))))}
};
let online=true, calls=0, mixed=true;
const self={location:{origin},addEventListener:(type,fn)=>listeners[type]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}};
vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{
  self,URL,Request,caches:{open:async()=>cache,keys:async()=>[]},
  fetch:async key=>{
    calls++;
    if(!online)throw Error('offline');
    return new Response(mixed?'stale':fs.readFileSync('index.html'));
  }
});
function fire(name){let task;listeners[name]({waitUntil:p=>task=p});return task}
await assert.rejects(fire('install'),/Mixed release/);
mixed=false;
await fire('install');
await fire('activate');
function visit(path,mode='no-cors',method='GET'){
  let result;
  listeners.fetch({request:{method,url:new URL(path,origin).href,mode},waitUntil:()=>{},respondWith:p=>result=p});
  return result;
}
online=false;
calls=0;
assert.equal(await (await visit(base+'?book=9780586010808','navigate')).text(),fs.readFileSync('index.html','utf8'));
for(const key of saved.keys())if(key!==base)assert((await visit(key)).ok);
assert.equal(calls,0);
assert.equal(visit('/api/library'),undefined);
assert.equal(visit('https://other.test/dyslexus/assets/photo.jpg'),undefined);
assert.equal(visit(base+'assets/photo.jpg','cors','POST'),undefined);
await cache.put(base+'assets/cover.jpg',new Response('saved cover'));
assert.equal(await (await visit(base+'assets/cover.jpg')).text(),'saved cover');
assert.equal(calls,1);
console.log('PASS: mixed release rejected, offline shell and book URL, cached bundles, API isolation, cover fallback.');
