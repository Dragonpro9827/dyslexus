import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read=p=>fs.readFileSync(p,'utf8');
const page=read('index.html');
const paths=()=>['index.html','sw.js',...fs.readdirSync('assets/build').sort().map(p=>'assets/build/'+p)];
const before=paths().map(p=>[p,read(p)]);
execFileSync(process.execPath,['scripts/build.mjs']);
assert.deepEqual(paths().map(p=>[p,read(p)]),before);
const html=read('src/index.template.html').replace(/@@DX_SOURCE:(src\/[\w/.-]+)@@/g,(_,p)=>read(p));
assert(!page.includes('@@DX_SOURCE'));
for(const doc of [page,html]){
  for(const [,attrs,text] of doc.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
    if(attrs.includes('application/json'))JSON.parse(text);
    else new vm.Script(text);
  }
}
const bundles=[...page.matchAll(/(?:src|href)="(assets\/build\/[^"]+)"/g)].map(m=>m[1]);
assert.equal(bundles.length,4);
assert(!bundles.some(p=>p.includes('owner')));
for(const path of paths().filter(p=>p.endsWith('.js')))new vm.Script(read(path));
const css=read(bundles[0]);
for(const [,font] of css.matchAll(/url\(\.\.\/(perf\/[^)]+)\)/g))assert(fs.existsSync('assets/'+font));
const publicBytes=['index.html',...bundles].reduce((n,p)=>n+gzipSync(read(p)).length,0);
console.log('Public HTML + JS + CSS, gzip bytes:',publicBytes);
assert(publicBytes<105000);
const audit=JSON.parse(read('docs/edition-audit.json'));
assert.equal(new Set(audit.map(b=>b.id)).size,audit.length);
assert.equal(audit.filter(b=>b.isbn==='9780765370624').length,2);
for(const n of ['9780586010808','9780586013557','9780586017135','9780586058398','9780586071106']){const a=audit.find(x=>x.isbn===n);
assert.equal(a.referenceCover,'assets/edition-covers/'+n+'-front.jpg');
assert.ok(fs.statSync(a.referenceCover).size>10000);
assert.equal(a.referenceCrop,null)}assert.ok(html.includes('DX_CLEANUP_20261216'));
assert.ok(!html.includes('Simulated traffic')&&!html.includes('Network analysis console'));
assert.ok(!read('src/index.template.html').includes('src/research2/atlas.js'));
console.log('PASS: reproducible build, JavaScript syntax, unique IDs, separate Ender copies, five actual Foundation fronts, retired modules removed.');


await import('./verify-cache.mjs');
