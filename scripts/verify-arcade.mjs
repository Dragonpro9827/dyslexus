import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const require=createRequire(import.meta.url);
const F=require('../arcade/flight.js'), R=require('../arcade/receiver.js');
const courses=[[9,200],[-12,100],[3,100],[-2,135],[2,165]];
for(const [i,[angle,power]] of courses.entries()){
  const m=F.mission(i),s=F.launch(angle,power);
  const prediction=F.trace(m,angle,power);
  for(let n=0;n<1700&&!s.result;n++)F.step(s,m);
  assert.equal(s.result,'Contact');
  assert.deepEqual(s,prediction.end);
}
const burn=F.launch(0,245);
for(let n=0;n<120;n++)F.step(burn,F.mission(0),1);
assert.equal(burn.fuel,0);
for(let d=1;d<=7;d++){
  const day='2026-12-0'+d;
  const m=F.daily(day);
  assert.deepEqual(m,F.daily(day));
  assert(m.target[0]>=810&&m.target[1]>60);
}
const samples=Float64Array.from({length:1024},(_,i)=>Math.sin(i*.012)+Math.cos(i*.35));
const re=samples.slice(),im=new Float64Array(1024);
R.fft(re,im);R.fft(re,im,true);
assert(re.every((v,k)=>Math.abs(v-samples[k])<1e-10));
let seed=17;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(const level of R.levels){
  let decoded='';
  for(let i=0;i<level.message.length;i++){
    const packet=R.transmit(level,i,random);
    const got=R.receive(packet,level.f,34,level.phase);
    assert(got.locked);
    decoded+=got.character;
    if(i===0){
      assert(!R.receive(packet,level.f+1,34,level.phase).locked);
      assert(!R.receive(packet,level.f,24,level.phase).locked);
      assert(!R.receive(packet,level.f,34,level.phase+90).locked);
      if(level.jammers.length)assert(!R.receive(packet,level.f,126,level.phase).locked);
    }
  }
  assert.equal(decoded,level.message);
}
const home=readFileSync('index.html','utf8');
for(const name of ['orbital','signal-lost']){
  assert(home.includes('href="arcade/'+name+'.html"'));
  const html=readFileSync('arcade/'+name+'.html','utf8');
  for(const [,path] of html.matchAll(/(?:href|src)="([^"?#]+)/g)){
    assert(existsSync('arcade/'+path),path);
    if(!path.endsWith('.js'))continue;
    const source=readFileSync('arcade/'+path,'utf8');
    new vm.Script(source);
    for(const [,id] of source.matchAll(/\$\('([^']+)'\)/g))assert(html.includes('id="'+id+'"'),id);
    assert(!home.includes(path));
  }
}
console.log('PASS: five reachable courses, flight prediction, fuel limit, seeded days, FFT round-trip, five messages, interference and Arcade links.');
