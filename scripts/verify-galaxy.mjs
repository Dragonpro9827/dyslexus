import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

// Exercise the real production scripts against an in-memory canvas and clock.
const file=fs.readdirSync('assets/build').find(f=>f.startsWith('sky.'));
const code=fs.readFileSync('assets/build/'+file,'utf8');
const html=fs.readFileSync('index.html','utf8');
const storage=new Map();
let now=1000000;
function run(){
  const noop=()=>{},frames=[];
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},
    {get:(o,k)=>o[k]??noop});
  const targets=new Map();
  class Target extends EventTarget{
    constructor(){
      super();this.style={};this.items=[];this.nodes={};
      const set=new Set();
      this.classList={contains:c=>set.has(c),remove:c=>set.delete(c),toggle:(c,v=!set.has(c))=>{if(v)set.add(c);else set.delete(c);return v}};
    }
    getBoundingClientRect(){return {width:390,height:844,left:0,top:0}}
    getContext(){return ctx}
    hasAttribute(){return false}
    append(b){this.items.push(b)}
    closest(){return scene}
    querySelector(k){return this.nodes[k]??=new Target()}
    focus(){} setAttribute(){}
  }
  const scene=new Target(),window=new Target(),document=new Target();
  document.body=new Target();
  document.querySelector=k=>k==='.page'?scene:null;
  document.createElement=()=>new Target();
  const byID=document.getElementById=id=>{
    assert(html.includes('id="'+id+'"'),id);
    if(!targets.has(id))targets.set(id,new Target());
    return targets.get(id);
  };
  class Observer {observe(){}}
  const location=new URL('https://example.test/dyslexus/?sky=map#projects');
  const globals={window,document,URL,location,performance,CustomEvent,Element:Target,
    history:{replaceState:(_,__,url)=>location.href=url.href},
    Date:{now:()=>now},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    ResizeObserver:Observer,IntersectionObserver:Observer,matchMedia:()=>new Target(),
    requestAnimationFrame:fn=>frames.push(fn),cancelAnimationFrame:noop,setInterval:noop,clearInterval:noop,setTimeout:noop};
  vm.runInNewContext(code.replace('const battle = new Panorama(canvas);','const battle = window.testBattle = new Panorama(canvas);'),globals);
  document.dispatchEvent(new Event('DOMContentLoaded'));
  return {api:window.galaxy,b:window.testBattle,byID,window,location};
}
const {api,b,byID,window,location}=run();
assert.equal(api.state().mode,'map');
assert.equal(byID('atlas-choices').items.length,15);
assert(api.traffic().length>0);
byID('next-ship').onclick();
assert.equal(api.status().ship.arrived,false);
assert(!byID('fleet-log').hidden);
const ship=api.status().ship;
assert(b.targets.some(p=>p.job.serial===ship.id));
for(let t=0;t<70*10;t++)b.update(.1);
assert(api.status().ship.arrived);
byID('dock').onclick();
assert.equal(api.state().id,ship.dest);
assert.equal(location.searchParams.get('sky'),ship.dest);
for(const world of api.worlds){
  api.focus(world.id);
  assert.equal(api.state().name,world.name);
  assert(api.status().port.stock>=0);
  assert(b.bodies[0].r>0);
}
api.focus('trantor');
const {x,y,r}=b.bodies[0];
b.zoomWorld(4,{x:x+r*.5,y});
const [a,u,v,z]=b.orientation;
assert(Math.abs(Math.hypot(a,u,v,z)-1)<1e-8);
api.zoom(30);assert.equal(api.zoomValue(),16);
b.refresh();api.turn(18,30);b.refresh();
byID('recenter').onclick();assert.equal(api.zoomValue(),1);
byID('sky-pause').onclick();assert(api.status().paused);
byID('sky-pause').onclick();assert(!api.status().paused);
api.back();assert.equal(api.state().mode,'map');
api.home();assert.equal(location.searchParams.has('sky'),false);
assert.equal(location.hash,'#projects');
window.dispatchEvent(new Event('pagehide'));
const again=run();
assert.equal(JSON.stringify(again.api.traffic()),JSON.stringify(api.traffic()));
now+=30000;
const resumed=run();
assert(Math.abs(resumed.b.time-b.time-13.8)<.01);
for(const [i,p] of resumed.b.market.ports.entries()){
  p.due.forEach((value,g)=>assert.equal(value,resumed.b.market.jobs.filter(j=>j.to.i===i&&j.good===g).reduce((n,j)=>n+j.qty,0)));
}
storage.set('dx:galaxy:market:1','invalid');
assert(run().api.traffic().length>0);
console.log('PASS: 15 worlds, ship tracking and arrival, navigation, zoom limits, rotation, pause, saved traffic and cargo accounting.');
