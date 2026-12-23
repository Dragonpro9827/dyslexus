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
// Capsules must be on completable routes even with no in-flight burns.
for(const [i,[angle,power]] of courses.entries()){
  const m=F.rescueCourse(i);
  assert(m.pod);
  const {end}=F.trace(m,angle,power);
  assert.equal(end.result,'Contact');
  assert(end.rescued);
}
const left=F.launch(0,170),right=F.launch(0,170);
F.step(left,F.mission(0),-2);F.step(right,F.mission(0),2);
assert(left.vy<0&&right.vy>0&&left.fuel===right.fuel);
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
for(const level of R.levels){
  let decoded='';
  for(let i=0;i<level.message.length;i++){
    const b=R.hop(level,i);
    assert(b.f>=32&&b.f<=480&&Math.abs(b.phase)<=180&&b.phase%5===0);
    const rx=R.receive(R.transmit(b,i,random),b.f,34,b.phase);
    assert(rx.locked);
    decoded+=rx.character;
  }
  assert.equal(decoded,level.message);
}
const B=require('../arcade/belt.js');
const collision=(offset=0,ore=false)=>{
  const s=B.create(random);s.next=300;
  s.rocks.push({x:B.X,y:270+offset,r:32,turn:0,a:0,ore});
  return s;
};
const hit=collision();B.step(hit);assert(hit.dead);
const near=collision(51);B.step(near);assert.equal(near.combo,2);
B.step(near);assert.equal(near.combo,2);
const safe=collision();assert(B.dash(safe));B.step(safe);
assert(!safe.dead&&safe.points>=40&&!B.dash(safe));
const ore=collision(0,true);ore.cool=1;B.step(ore);
assert(ore.points>=75&&B.dash(ore));
const run=B.create(random);
for(let i=0;i<18000;i++){
  const next=run.rocks.find(b=>b.x>=B.X-55);
  const row=next&&run.rocks.filter(b=>b.x===next.x&&!b.ore);
  if(row?.length){
    const upper=row[0];
    run.aim=upper.y+upper.r+Math.max(52,100-upper.waveNumber*1.35);
  }
  B.step(run);
  assert(!run.dead,'Blocked gate at '+run.t);
}
assert(run.wave>100);
const home=readFileSync('index.html','utf8');
for(const name of ['orbital','signal-lost','dust']){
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
console.log('PASS: five reachable courses, flight prediction, fuel limit, seeded days, FFT round-trip, ten messages, interference, rescues, Dust Run routes, score and collisions, Arcade links.');
