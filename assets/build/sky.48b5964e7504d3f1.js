document.addEventListener("DOMContentLoaded",()=>{
(() => {
  "use strict";
  const canvas = document.getElementById("battle");
  if (!canvas) return;
  const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
  const tau=Math.PI*2;
  // DX_ATLAS_FLIGHT_20261216 — screen-relative full sphere rotation.
  const qmul=(a,b)=>[
    a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],
    a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],
    a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],
    a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
  const qaxis=(x,y,z,angle)=>{const n=Math.hypot(x,y,z)||1,s=Math.sin(angle/2)/n;return [Math.cos(angle/2),x*s,y*s,z*s]};
  const qnorm=q=>{const n=Math.hypot(...q)||1;return q.map(v=>v/n)};
  const qmatrix=([w,x,y,z])=>[
    1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),
    2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),
    2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)];
  const blendRamp=stops=>Array.from({length:32},(_,i)=>{
    const n=i*(stops.length-1)/31,k=Math.min(stops.length-2,Math.floor(n)),t=n-k;
    const a=Number.parseInt(stops[k].slice(1),16),b=Number.parseInt(stops[k+1].slice(1),16);
    const rgb=[16,8,0].map(s=>Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t));
    return 'rgb('+rgb.join(',')+')';
  });
  const worldRamps=Object.fromEntries(Object.entries({
    ocean:['#17334d','#286287','#449ac0','#85d2e7','#e7f8ff'],
    land:['#203a40','#3d7161','#72a979','#b5ce91','#f1f1cb'],
    ice:['#273a59','#567ba0','#8cbed7','#c8ebf4','#f3ffff'],
    desert:['#472b36','#a25d47','#d58e61','#efc293','#ffe7c0'],
    lava:['#492631','#a84936','#f68a45','#ffce71','#fff3b6'],
    rock:['#282637','#554353','#837078','#b6a2a3','#e5c7b9'],
    metal:['#151a20','#3c464e','#77828a','#bac2c4','#e0e1dc'],
    city:['#472b27','#ac5725','#ea9941','#ffcb72','#fff4d2'],
    gas:['#49363b','#a46456','#d69c74','#f0c49b','#fff0d4'],
    ring:['#35465f','#718ba8','#a6c1d5','#dce9e7','#fff6da']
  }).map(([k,v])=>[k,blendRamp(v)]));
  const surfaceCache=new Map();
  // Deterministic, continuous 3D terrain: longitude seams and poles stay fixed.
  function terrainNoise(x,y,z,seed){
    const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);
    const ease=v=>v*v*(3-2*v),u=ease(x-ix),v=ease(y-iy),w=ease(z-iz);
    const hash=(a,b,c)=>{let n=Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(c,1274126177)^seed;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
    const mix=(a,b,t)=>a+(b-a)*t;
    return mix(mix(mix(hash(ix,iy,iz),hash(ix+1,iy,iz),u),mix(hash(ix,iy+1,iz),hash(ix+1,iy+1,iz),u),v),mix(mix(hash(ix,iy,iz+1),hash(ix+1,iy,iz+1),u),mix(hash(ix,iy+1,iz+1),hash(ix+1,iy+1,iz+1),u),v),w);
  }
  function makeWorldTexture(world,width,height){
    const data=new Uint8Array(width*height*4),seed=world.i*1301+173;
    for(let j=0;j<height;j++){
      const lat=(j/(height-1)-.5)*Math.PI,cy=Math.sin(lat),r=Math.cos(lat);
      for(let i=0;i<width;i++){
        const lon=i/width*tau-Math.PI,x=r*Math.sin(lon),z=r*Math.cos(lon),y=cy;
        const n=(s,k)=>terrainNoise(x*s,y*s,z*s,seed+k);
        const broad=n(3.1,17),detail=n(12,97),grain=n(49,191),fine=n(105,293);
        const land=.60*broad+.27*detail+.13*grain;
        const cloud=.62*n(6,123)+.25*n(19,777)+.13*grain;
        const avenue=Math.min(Math.abs(Math.sin(lon*32+detail*2.7+broad*1.1))*Math.max(.22,r),Math.abs(Math.sin(lat*43+broad*3.1+detail*.9)));
        const city=avenue<.095?1:avenue<.18?.68:clamp((grain-.47)*2.1);
        const k=(j*width+i)*4;
        data[k]=Math.round(land*255);data[k+1]=Math.round(cloud*255);data[k+2]=Math.round((grain*.62+fine*.38)*255);data[k+3]=Math.round(city*255);
      }
    }
    return {width,height,data};
  }
  function worldTexture(world){
    if(surfaceCache.has(world.id))return surfaceCache.get(world.id);
    const preview=makeWorldTexture(world,96,48);surfaceCache.set(world.id,preview);
    let worker,url;
    try{
      const source='const tau=Math.PI*2,clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));\n'+terrainNoise.toString()+'\n'+makeWorldTexture.toString()+'\nself.onmessage=e=>{const tex=makeWorldTexture(e.data,512,256);self.postMessage(tex,[tex.data.buffer])};';
      url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));worker=new Worker(url);
      const done=()=>{worker.terminate();URL.revokeObjectURL(url)};
      worker.onmessage=e=>{surfaceCache.set(world.id,e.data);done();if(window.galaxy?.state().id===world.id)window.galaxy.refresh()};
      worker.onerror=done;worker.postMessage({id:world.id,i:world.i});
    }catch{if(worker)worker.terminate();if(url)URL.revokeObjectURL(url)}
    return preview;
  }
  const goods=["grain","fuel","ore","machinery"];
  // Coordinates on the chart, visual type, output, primary import.
  const worlds=[
    ["Trantor",.46,.48,"city",3,0,"The imperial capital. Nearly every kilometre of the surface is built over. Grain fleets feed the districts under the metal shell."],
    ["Anacreon",.76,.21,"forest",1,3,"Capital of a Periphery kingdom whose fortunes are tied to the decline of Imperial technology."],
    ["Terminus",.86,.69,"ocean",3,2,"A metal-poor world at the edge of the galaxy. Its workshops turn imported ore into precision instruments."],
    ["Korell",.6,.86,"desert",2,3,"The dry canyons hold vast seams of iron. Ore travels by rail to the equatorial launch fields."],
    ["Kalgan",.26,.79,"ocean",0,1,"Thousands of islands surround the warm inland sea. Cargo boats carry grain from the coastal terraces to orbit."],
    ["Askone",.13,.32,"forest",0,3,"A temperate farming world. The floodplains supply the central worlds with grain after each harvest."],
    ["Siwenna",.43,.12,"forest",1,0,"An Imperial provincial world marked by political and technological decline."],
    ["Smyrno",.81,.446,"desert",2,1,"One of the Periphery kingdoms in the vicinity of Terminus."],
["Aurora",0.24,0.18,"forest",3,1,"Leading Spacer world, with extensive robotic infrastructure and dispersed human settlements."],
["Solaria",0.1,0.64,"forest",3,1,"A Spacer civilisation organised around enormous automated estates and social isolation."],
["Earth",0.31,0.53,"city",3,0,"Humanity’s original home; enormous enclosed cities characterise the Robot era."],
["Helicon",0.58,0.29,"forest",0,3,"The home world of Hari Seldon."],
["Synnax",0.91,0.44,"ocean",0,3,"The home world of mathematician Gaal Dornick."],
["Neotrantor",0.58,0.59,"forest",0,3,"A later centre of remnant Imperial authority."],
["Survey",0.69,0.06,"rings",1,3,"An invented ringed world, retained as an astronomical visual study rather than attributed to Asimov."],
  ].map(([name,x,y,type,output,need,description],i)=>({id:name.toLowerCase(),name,x,y,type,output,need,description,i}));
  const tint={city:"#99d9ff",rings:"#ffbc76",ocean:"#75e1e3",desert:"#ff9a6f",forest:"#a5df86",ice:"#c9caff",volcanic:"#ff7759"};
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const shipsOn=(jobs,w)=>jobs.filter(j=>j.from===w || j.to===w);

  // Local production and consumption continue independently of the camera.
  // Reserve inbound cargo before quoting the next buyer's shortfall.
  const fleet=['Meridian','Cairn','Vesper','Relay','Aster','Iris','Pelican','Kepler','Calypso','Esker','Nadir','Argus','Cirrus','Heron','Pioneer','Lynx'];
  const vessel=j=>fleet[j.serial%fleet.length]+' '+String(j.serial%997).padStart(3,'0');
  const logKey='dx:galaxy:market:1';
  const pace=.46;
  class Market {
    constructor() {
      this.seed=0x5ca1ab1e;
      this.rand=()=>{this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296};
      this.ports=worlds.map(w=>({
        stock:goods.map((_,g)=>g===w.output?134:g===w.need?24:60),
        due:[0,0,0,0], berth:this.rand()*5, demand:.7+this.rand()*.4,
      }));
      this.jobs=[];
      this.serial=0;
      this.skirmish=null;
      this.completed=0;
      this.raids=0;
      this.scout=0;
      this.quiet=0;
      this.time=0;
      for(let i=0;i<88;i++) this.step(.25);
    }

    save(rate){
      try{
        const jobs=this.jobs.map(j=>({...j,from:j.from.i,to:j.to.i}));
        const {ports,time,seed,serial,completed,quiet,scout,raids}=this;
        localStorage.setItem(logKey,JSON.stringify({jobs,ports,time,seed,serial,completed,quiet,scout,raids,rate,stamp:Date.now()}));
      }catch{} // Storage is optional in private browsing.
    }
    static resume(){
      const fresh=new Market();
      try{
        const v=JSON.parse(localStorage.getItem(logKey));
        if(!v||v.ports.length!==worlds.length||v.jobs.length>100)return fresh;
        const valid=n=>Number.isFinite(n)&&Math.abs(n)<1e12;
        if(![v.time,v.seed,v.serial,v.completed,v.quiet,v.scout,v.raids,v.rate,v.stamp].every(valid))return fresh;
        if(!v.ports.every(p=>[p.stock,p.due].every(a=>Array.isArray(a)&&a.length===goods.length&&a.every(valid))&&valid(p.berth)&&valid(p.demand)))return fresh;
        if(!v.jobs.every(j=>worlds[j.from]&&worlds[j.to]&&goods[j.good]&&j.duration>0&&[j.serial,j.age,j.duration,j.bend,j.qty,j.phase].every(valid)))return fresh;
        for(const k of ['ports','time','seed','serial','completed','quiet','scout','raids'])fresh[k]=v[k];
        fresh.jobs=v.jobs.map(j=>({...j,from:worlds[j.from],to:worlds[j.to]}));
        fresh.skirmish=null;
        fresh.advance((Date.now()-v.stamp)/1000*v.rate);
      }catch{}
      return fresh;
    }
    advance(seconds){
      // Bound the cost of catching up after a long absence.
      for(let left=clamp(seconds,0,180);left>0;left-=.25)this.step(Math.min(left,.25));
    }
    step(dt) {
      this.time+=dt;
      for (const w of worlds) {
        const port=this.ports[w.i];
        for(let g=0;g<4;g++) {
          const rate=g===w.output ? 2.45 : -(g===w.need ? 1.54 : .31)*port.demand;
          port.stock[g]=clamp(port.stock[g]+rate*dt,0,180);
        }
        port.berth-=dt;
        if(port.berth<=0) this.dispatch(w,port);
      }
      for(const j of this.jobs){
        j.age+=dt;
        if(j.age>=j.duration){
          const p=this.ports[j.to.i];
          p.due[j.good]-=j.qty;
          p.stock[j.good]+=j.qty;
          this.completed++;
        }
      }
      this.jobs=this.jobs.filter(j=>j.age<j.duration);
      if(this.skirmish && this.time-this.skirmish.start>10) {
        this.skirmish=null;
        this.scout=0;
        this.quiet=15+this.rand()*19;
      }
      this.quiet-=dt;
    }

    dispatch(from,origin) {
      const good=from.output;
      const available=Math.floor(origin.stock[good])-52;
      origin.berth=1+this.rand();
      if(available<9) return;
      let best=0,to,deficit;
      for(const w of worlds){
        if(w===from || w.output===good)continue;
        const port=this.ports[w.i];
        const missing=(w.need===good?89:65)-port.stock[good]-port.due[good];
        const bid=missing-15*distance(w,from)+this.rand()*5;
        if(missing>8 && bid>best){best=bid;deficit=missing;to=w}
      }
      if(!to)return;
      const qty=Math.min(available,Math.ceil(deficit),13+Math.floor(this.rand()*13));
      origin.stock[good]-=qty;
      this.ports[to.i].due[good]+=qty;
      origin.berth=5+qty*.16+this.rand()*2;
      const range=distance(from,to);
      const job={serial:++this.serial,from,to,good,qty,age:0,duration:12+range*15,
        bend:(this.rand()-.5)*.49,phase:this.rand()*tau};
      this.jobs.push(job);
      // A loaded route is worth intercepting only when multiple transports
      // expose valuable cargo in the same sector. Patrols deter further raids.
      const crowded=shipsOn(this.jobs,to).length;
      if (!this.skirmish && this.quiet<=0 && crowded>1 && qty>=13 && (from.i<4 || to.i<4)){
        this.scout+=range*qty*(good===3?1.5:1)*crowded*.0018;
        if(this.rand()<this.scout){
          this.skirmish={job,start:this.time,side:this.rand()<.5?1:-1};
          this.raids++;
        }
      }
    }
  }

  class Panorama {
    constructor(canvas) {
      this.canvas=canvas;
      this.ctx=canvas.getContext("2d",{alpha:true});
      this.mode="home";
      this.camera={x:0,y:0,zoom:1};
      this.rotation=0;
      this.pitch=0;
      this.orientation=[1,0,0,0];
      this.worldScale=1;
      this.paused=matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.visible=true;
      this.frameRequest=null;
      this.elapsed=this.lastFrame=0;
      this.frame=this.frame.bind(this);
      this.reset();
      this.resize();
      this.observer=new ResizeObserver(()=>this.resize());
      this.observer.observe(canvas);
      const visibility=new IntersectionObserver(([entry])=>{
        this.visible=entry.isIntersecting;
        this.syncAnimation();
      });
      visibility.observe(canvas);
      this.syncAnimation();
    }
    reset(){
      this.seed=this.sceneSeed ?? (Math.random()*4294967296>>>0);
      this.market??=Market.resume();
      this.time=this.market.time;
      if(this.viewWidth)this.draw();
    }
    random() {
      this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
      return this.seed/4294967296;
    }
    resize() {
      const box = this.canvas.getBoundingClientRect();
      const w=Math.max(1,box.width), h=Math.max(1,box.height);
      const dpr=Math.min(window.devicePixelRatio || 1,1.75,Math.sqrt(5e6/(w*h)));
      if(w===this.viewWidth && h===this.viewHeight && this.dpr===dpr) return;
      this.viewWidth=w;
      this.viewHeight=h;
      this.portrait=w<=860;
      // The local grid occupies the right side, or the area above the
      // masthead on phones. Stars and trade lanes span the whole screen.
      this.offset=this.portrait ? 0 : w*.415;
      this.width=w-this.offset;
      this.height=this.portrait ? Math.min(h*.395,w*.84) : h;
      this.dpr=dpr;
      this.canvas.width=Math.round(w*dpr);
      this.canvas.height=Math.round(h*dpr);
      this.ctx?.setTransform(dpr,0,0,dpr,0,0);
      const cellWidth=Math.max(this.width<600 ? 3.9 : 4.9, this.width/260, this.height/280);
      const cols=Math.max(62,Math.round(this.width/cellWidth));
      this.stationFrame=null;


      this.cols = cols;
      this.cw = this.width / this.cols;
      this.ch = this.cw * 1.55;
      this.rows = Math.max(1, Math.floor(this.height / this.ch));
      this.small = this.width < 630 || this.height < 410;
      this.refresh();
    }
    noise(x, y, salt = 0) {
      return (
        (((Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ salt) >>> 0) %
          1000) /
        1000
      );
    }

    buildStation() {
      // The projected station is only a few dozen cells across. Roughly
      // four depth samples per cell along each surface suffice at this scale.
      const points = [];
      const add = (x, y, z, nx, ny, nz, mat = 0, glyph = "") =>
        points.push([x, y, z, nx, ny, nz, mat, glyph]);
      const unit = (a) => {
        const l = Math.hypot(...a) || 1;
        return a.map((v) => v / l);
      };
      const cross = (a, b) => [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
      ];
      const tube = (a, b, r, material = 1, segments = 12) => {
        segments = Math.max(6,Math.ceil(segments*.56));
        const axis = unit(b.map((v, i) => v - a[i]));
        const u = unit(
          cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]),
        );
        const v = cross(axis, u);
        const steps = Math.max(
          2,
          Math.ceil(Math.hypot(...b.map((n, i) => n - a[i])) / 0.067),
        );
        for (let j = 0; j <= steps; j++)
          for (let k = 0; k < segments; k++) {
            const angle = (k / segments) * Math.PI * 2;
            const n = u.map(
              (q, i) => q * Math.cos(angle) + v[i] * Math.sin(angle),
            );
            const p = a.map((q, i) => q + ((b[i] - q) * j) / steps + n[i] * r);
            let mat = material;
            if (
              material === 0 &&
              (j % 17 < 2 || (j > steps * 0.76 && j < steps * 0.82))
            )
              mat = 1;
            if (material === 0 && j % 31 === 4 && k % 5 < 2) mat = 3;
            add(...p, ...n, mat);
          }
      };
      const torus = (radius, thickness, rail = false) => {
        for (let i = 0; i < 264; i++)
          for (let j = 0; j < (rail ? 6 : 16); j++) {
            const u = (i / 264) * Math.PI * 2,
              v = (j / (rail ? 6 : 16)) * Math.PI * 2;
            const cu = Math.cos(u),
              su = Math.sin(u),
              cv = Math.cos(v),
              sv = Math.sin(v);
            const panel = (i % 11) / 11;
            let mat = rail ? 1 : 0;
            if (!rail && panel < 0.07) mat = 1;
            if (
              !rail &&
              Math.abs(sv) < 0.18 &&
              cv > 0.5 &&
              panel > 0.28 &&
              panel < 0.65
            )
              mat = 3;
            add(
              (radius + thickness * cv) * cu,
              thickness * sv,
              (radius + thickness * cv) * su,
              cv * cu,
              sv,
              cv * su,
              mat,
            );
          }
      };
      torus(2.85, 0.22);
      torus(2.59, 0.035, true);
      torus(3.09, 0.025, true);
      tube([0, -1.6, 0], [0, 1.25, 0], 0.37, 0, 60);
      for (const y of [-1.5, -1.3, -0.75, 0.65, 1.1])
        tube([0, y, 0], [0, y + 0.045, 0], 0.41, 1, 48);
      // A rounded observation deck at the lower end of the axial hub.
      for (let i = 0; i < 40; i++)
        for (let j = 0; j < 14; j++) {
          const u = (i / 40) * Math.PI * 2,
            v = (j / 14) * Math.PI * 0.65;
          const n = [
            Math.cos(u) * Math.sin(v),
            -Math.cos(v),
            Math.sin(u) * Math.sin(v),
          ];
          add(
            n[0] * 0.45,
            -1.6 + n[1] * 0.45,
            n[2] * 0.45,
            ...n,
            j === 9 && i % 7 < 3 ? 3 : 1,
          );
        }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.14;
        const outer = [2.84 * Math.cos(a), 0, 2.84 * Math.sin(a)];
        tube([0.3 * Math.cos(a), 0, 0.3 * Math.sin(a)], outer, 0.085, 0, 20);
        tube([0, 1.14, 0], outer, 0.015, 1, 8);
        tube([0, -1.18, 0], outer, 0.012, 1, 8);
      }
      // Flat solar arrays, with their frames and individual cell divisions.
      for (const sign of [-1, 1]) {
        const center = [sign * 1.35, 0.95, 1.25];
        tube([sign * 0.9, 0, 1.25], [sign * 0.9, 0.95, 1.25], 0.035, 1, 12);
        for (let i = 0; i <= 36; i++)
          for (let j = 0; j <= 17; j++) {
            const x = (i / 36 - 0.5) * 1.32,
              y = (j / 17 - 0.5) * 0.62;
            const frame = i < 1 || i > 35 || j < 1 || j > 16;
            const grid = i % 6 === 0 || j % 5 === 0;
            add(
              center[0] + x,
              center[1] + y,
              center[2] + y * 0.16,
              0,
              0.16,
              -0.98,
              frame ? 0 : grid ? 1 : 2,
            );
          }
      }
      const dish = (center, radius) => {
        const normal = unit([0.15, 0.42, -0.9]);
        const u = unit(cross(normal, [0, 1, 0])),
          v = cross(normal, u);
        for (let r = 0; r <= 16; r++)
          for (let k = 0; k < 44; k++) {
            const rr = (r / 16) * radius,
              a = (k / 44) * Math.PI * 2;
            const depth = rr * rr * 0.48;
            const p = center.map(
              (q, i) =>
                q +
                u[i] * Math.cos(a) * rr +
                v[i] * Math.sin(a) * rr +
                normal[i] * depth,
            );
            add(...p, ...normal, r > 14 ? 1 : 0);
          }
        const feed = center.map((q, i) => q + normal[i] * radius * 0.65);
        tube(center, feed, 0.015, 1, 8);
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          const rim = center.map(
            (q, j) =>
              q +
              u[j] * Math.cos(a) * radius +
              v[j] * Math.sin(a) * radius +
              normal[j] * radius * radius * 0.48,
          );
          tube(rim, feed, 0.012, 1, 8);
        }
      };
      tube([0, 1.15, 0], [0.12, 2.45, 0.15], 0.045, 1, 14);
      dish([0.12, 2.45, 0.15], 0.5);
      tube([-2.2, 0.1, 0.8], [-2.2, 0.82, 0.8], 0.025, 1, 10);
      dish([-2.2, 0.84, 0.8], 0.23);
      this.stationPoints = points;
      const materials = [
        [255, 232, 198],
        [140, 180, 214],
        [92, 175, 241],
        [255, 168, 80],
      ];
      this.stationColors = materials.map((base) =>
        Array.from({ length: 16 }, (_, index) => {
          const intensity = 0.5 + (index / 15) * 0.5;
          return (
            "#" +
            base
              .map((value) =>
                Math.round(value * intensity)
                  .toString(16)
                  .padStart(2, "0"),
              )
              .join("")
          );
        }),
      );
    }

    station() {
      // Project the station only when its rotation is visible on the text grid.
      const tick = Math.floor(this.time * 2);
      if (this.stationFrame === tick) {

        return;
      }
      this.stationFrame = tick;
      const pixels = new Map();
      if (!this.stationPoints) {
        // Keep the first render free for the bookshelf and the static sky.
        if (!this.buildPending) {
          this.buildPending = true;
          requestAnimationFrame(() => setTimeout(() => {
            this.buildStation();
            this.stationFrame = null;
            this.draw();
          }, 0));
        }
        this.stationFrame = null;
        return;
      }
      const spin = this.time * 0.012 + 0.18,
        tilt = -0.67,
        roll = -0.28;
      const sy = Math.sin(spin),
        cy = Math.cos(spin),
        sx = Math.sin(tilt),
        cx = Math.cos(tilt),
        sz = Math.sin(roll),
        cz = Math.cos(roll);
      const rotate = (x, y, z) => {
        const xx = x * cy + z * sy,
          zz = -x * sy + z * cy;
        const yy = y * cx - zz * sx,
          zzz = y * sx + zz * cx;
        return [xx * cz - yy * sz, xx * sz + yy * cz, zzz];
      };
      const a = rotate(1, 0, 0),
        b = rotate(0, 1, 0),
        c = rotate(0, 0, 1);
      const depth = new Float32Array(this.cols * this.rows).fill(Infinity);
      const originX = this.cols * .251,
        originY = this.rows * .245;
      const scale = Math.min(this.width * .027, this.height * .041);
      const ramp = " .:=-+*#%@";
      for (let i = 0; i < this.stationPoints.length; i++) {
        const p = this.stationPoints[i];
        const nz = p[3] * a[2] + p[4] * b[2] + p[5] * c[2];
        if (nz > 0.12) continue;
        const xx = p[0] * a[0] + p[1] * b[0] + p[2] * c[0];
        const yy = p[0] * a[1] + p[1] * b[1] + p[2] * c[1];
        const zz = p[0] * a[2] + p[1] * b[2] + p[2] * c[2];
        const perspective = 10 / (10 + zz);
        const x = Math.round(originX + (xx * scale * perspective) / this.cw);
        const y = Math.round(originY - (yy * scale * perspective) / this.ch);
        if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) continue;
        const idx = y * this.cols + x;
        if (zz > depth[idx]) continue;
        depth[idx] = zz;
        const nx = p[3] * a[0] + p[4] * b[0] + p[5] * c[0];
        const ny = p[3] * a[1] + p[4] * b[1] + p[5] * c[1];
        let light =
          0.25 +
          0.75 * Math.max(0, Math.min(1, -nx * 0.38 + ny * 0.58 - nz * 0.69));
        if (p[6] === 3) light = 0.88;
        const grain = ((i % 13) / 13) * 0.08;
        const glyph =
          p[7] ||
          ramp[
            Math.max(1, Math.min(9, Math.floor((light * 0.83 + grain) * 9)))
          ];
        pixels.set(idx,[x,y,glyph,this.stationColors[p[6]][Math.min(15, Math.round(light * 15))]]);
      }
      this.stationPixels = Array.from(pixels.values());

    }

    smoothNoise(x, y, salt) {
      const ix = Math.floor(x),
        iy = Math.floor(y);
      const fx = x - ix,
        fy = y - iy;
      const u = fx * fx * (3 - 2 * fx),
        v = fy * fy * (3 - 2 * fy);
      const a = this.noise(ix, iy, salt),
        b = this.noise(ix + 1, iy, salt);
      const c = this.noise(ix, iy + 1, salt),
        d = this.noise(ix + 1, iy + 1, salt);
      return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
    }

    // The full sky is painted once per resize. Only ships, signals and a
    // small fraction of the stars need to be updated with the simulation.
    paintOrbit() {
      if(this.mode==="world"&&!this.buildingWorldSky){this.paintWorld();return;}
      const canvas = document.getElementById("orbit-art");
      canvas.width = this.canvas.width;
      canvas.height = this.canvas.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(this.dpr, this.dpr);
      const w = this.viewWidth, h = this.viewHeight;
      const size = Math.min(this.height * .174, this.width * .135);
      const cx = this.offset + this.width * .687;
      const cy = this.height * .215;
      const step = Math.max(3, Math.sqrt(w * h / 106000));
      // A low diffuse wash gives the interstellar dust a dark floor. All
      // silhouettes, shadows, surface relief and highlights are characters.
      const light = (x,y,r,c) => {
        if (!ctx.createRadialGradient) return;
        const glow = ctx.createRadialGradient(x,y,0,x,y,r);
        glow.addColorStop(0,c);
        glow.addColorStop(1,c.slice(0,7) + "00");
        ctx.fillStyle = glow;
        ctx.fillRect(x-r,y-r,2*r,2*r);
      };
      light(cx-size*.54,cy-size*.4,size*1.95,"#b951272a");
      light(w*.46,h*.13,w*.26,"#3665aa40");
      light(w*.02,h*.46,h*.5,"#4b497422");
      light(w*.72,h*.75,h*.44,"#0f7faa32");
      const thermal = [
        ["#212f47","#2a4669","#3a6290","#729bc9","#b6cff4"],
        ["#382d48","#553e61","#90576e","#b87982","#efbea0"],
        ["#112d3a","#16414e","#347085","#66acc4","#ccedff"]
      ];
      const starColors = ["#86add5","#a9dbff","#ffffff","#ffdfa6","#fff9d6"];
      const field = (x,y,g,c) => {
        ctx.fillStyle = c;
        ctx.fillText(g,x,y);
      };
      // Correlated octaves rather than a random star texture. Clumps break
      // away from both the long diagonal arm and the filaments at upper left.
      ctx.textBaseline = "middle";
      ctx.font = step * 1.68 + "px monospace";
      const ch=step * 1.42;

      for(let j=0; j*ch<h; j++) {
        const y=j*ch, v=y/h;
        for(let i=0; i*step<w; i++) {
          const x=i*step,u=x/w;
          if (this.bodies.some(p=>(x-p.x)**2+(y-p.y)**2<p.r*p.r))continue;
          const grain=this.noise(i,j,725);
          const warp=this.smoothNoise(u*6,v*5,813)-.5;
          const a=v-1.11+u*.785+.12*Math.sin(u*9)+warp*.264;
          const b=v-.06+u*.28-.22*Math.sin(u*7.9+1.6)+warp*.21;
          const d=Math.min(Math.abs(a),Math.abs(b)*1.23);
          if(grain<.018 * (this.density ?? 100)/100) {
            const bright=this.noise(i,j,761);
            field(x,y,bright>.96?"+":bright>.88?"*":".",starColors[Math.floor(bright**3*4.99)]);
            continue;
          }
          if(d>.32)continue;
          const f=this.smoothNoise(u*13+2*warp,v*12,330)*.53
            +this.smoothNoise(u*23,v*27,144)*.31
            +this.smoothNoise(u*64,v*56,83)*.16;
          const t=Math.max(0,(f-.22)*1.84)*Math.exp(-27*d*d);
          if(grain>t*.76 || t<.055) continue;
          const group=this.smoothNoise(u*6,v*4,107)+.1*warp;
          const ramp=thermal[group<.39?2:group>.618?1:0];
          const shade=Math.min(4,Math.floor(t*t*4.7+grain*.84));
          field(x,y,[".",":","+","*","#"][shade],ramp[shade]);
        }
      }

      // Distant white-blue suns with diffraction spikes and small stellar clusters.
      for (const [u,v,s] of [[.135,.098,.7],[.456,.121,1],[.532,.695,.63],[.945,.61,.8],[.36,.813,.4],[.88,.942,.38]]) {
        const x=u*w,y=this.portrait && v<.2 ? this.height*(u<.2?.061:.106) : v*h;
        if (this.bodies.some(p=>Math.hypot(p.x-x,p.y-y)<p.r+15))continue;
        light(x,y,s*54,"#5396cf4a");
        ctx.font = (s*5+5)+"px monospace";
        for(let i=0;i<36;i++) {
          const angle=6.28*this.noise(i,s*100,118);
          const radius=(.12+this.noise(i,s*100,239)**1.5)*s*64;
          field(x+Math.cos(angle)*radius,y+Math.sin(angle)*radius*.68,".",starColors[i%3]);
        }
        for(const sign of [-1,1]) {
          for(let k=1;k<=s*7;k++) {
            field(x+sign*k*5,y,k<=2?"-":".",starColors[k<3?2:0]);
            if (k<4) field(x,y+sign*k*7,k===1?"|":".",starColors[k<2?2:0]);
          }
        }
        field(x,y,"+","#fffdec");
      }
      for(const point of this.bodies) {
        const {x,y,r,world}=point;
        // A grazing light source follows the bright limb of each globe.
        // Leave the night side dark enough to separate the port lights.
        const hue=tint[world.type];
        const halo=ctx.createRadialGradient(x,y,r*.54,x,y,r*1.41);
        halo.addColorStop(0,hue+"00");
        halo.addColorStop(.58,hue+"3c");
        halo.addColorStop(.78,hue+"0d");
        halo.addColorStop(1,hue+"00");
        ctx.save();
        ctx.beginPath();
        ctx.arc(x,y,r,0,tau);
        ctx.fillStyle="#040813";
        ctx.fill();
        ctx.fillStyle=halo;
        ctx.fillRect(x-1.42*r,y-1.42*r,2.84*r,2.84*r);
        const shade=ctx.createLinearGradient(x-r*.8,y-r*.8,x+r*.6,y+r*.6);
        shade.addColorStop(0,hue+"44");shade.addColorStop(.52,"#04081322");shade.addColorStop(1,"#040813e0");
        ctx.fillStyle=shade;
        ctx.fill();
        ctx.restore();
        this.globe(ctx,point);
      }

    }

    zoomWorld(value,point){
      const next=clamp(value,.85,16),p=this.bodies[0];
      if(this.mode!=='world'||!p)return;
      // Preserve the geographic point under the pointer along its great circle.
      if(point){
        const x=point.x-p.x,y=point.y-p.y,d=Math.hypot(x,y);
        const oldR=p.r*this.worldScale/(this.drawnScale||1);
        if(d>0&&d<=oldR){
          const a=Math.asin(d/oldR)-Math.asin(Math.min(1,d*this.worldScale/(oldR*next)));
          this.orientation=qnorm(qmul(this.orientation,qaxis(-y,x,0,a)));
        }
      }
      this.worldScale=next;this.schedule();
    }
    turnWorld(dx,dy){
      const len=Math.hypot(dx,dy);if(!len)return;
      const radius=this.bodies[0]?.r||Math.min(this.viewWidth,this.viewHeight)*.24;
      // A sweep across the diameter turns the globe by approximately 180°.
      const angle=len*(1+.57/this.worldScale)/Math.max(70,radius);
      this.orientation=qnorm(qmul(this.orientation,qaxis(dy,-dx,0,angle)));
      this.schedule();
    }
    paintWorld(){
      const art=document.getElementById('orbit-art'),p=this.bodies[0];if(!p)return;
      const key=[this.canvas.width,this.canvas.height,this.dpr,this.density].join(':');
      if(this.worldSkyKey!==key){
        const sky=this.worldSky||(this.worldSky=document.createElement('canvas'));
        // Reuse the established ASCII sky, without punching out a planet-shaped hole.
        const bodies=this.bodies;this.buildingWorldSky=true;this.bodies=[];
        try{this.paintOrbit()}finally{this.bodies=bodies;this.buildingWorldSky=false;}
        sky.width=art.width;sky.height=art.height;sky.getContext('2d').drawImage(art,0,0);this.worldSkyKey=key;
      }
      if(art.width!==this.canvas.width||art.height!==this.canvas.height){art.width=this.canvas.width;art.height=this.canvas.height;}
      const ctx=art.getContext('2d');ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
      ctx.clearRect(0,0,this.viewWidth,this.viewHeight);
      ctx.drawImage(this.worldSky,0,0,this.viewWidth,this.viewHeight);
      this.drawDetailedWorld(ctx,p);
    }
    // DX_ATLAS_REFINEMENT_2: continuous sphere, zoom-resolved surface and projected rings.
    drawDetailedWorld(ctx,{x:cx,y:cy,r,world}){
      const {width:tw,height:th,data}=worldTexture(world),m=qmatrix(this.orientation);
      const rings=world.type==='rings',hue=tint[world.type],zoom=this.worldScale;
      const sat=n=>Math.max(0,Math.min(1,n)),mix=(a,b,t)=>a+(b-a)*t;
      const fract=n=>n-Math.floor(n),smooth=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)};
      const w=this.viewWidth,h=this.viewHeight;
      const glow=ctx.createRadialGradient(cx,cy,r*.95,cx,cy,r*1.12);
      glow.addColorStop(0,hue+'00');glow.addColorStop(.31,hue+'28');glow.addColorStop(1,hue+'00');
      ctx.fillStyle=glow;ctx.fillRect(cx-r*1.12,cy-r*1.12,r*2.24,r*2.24);
      const ringPass=front=>{
        if(!rings)return;
        ctx.save();ctx.lineCap='butt';
        const A=[m[0],m[1],m[2]],B=[m[6],m[7],m[8]];
        const start=Math.atan2(-A[2],B[2])+(front?0:Math.PI);
        const bands=[[1.24,1.43,72,93,119],[1.45,1.70,164,154,139],[1.76,1.94,202,183,149],[1.96,2.10,121,147,168]];
        for(const [lo,hi,R,G,Bl] of bands){
          const count=Math.ceil((hi-lo)*145);
          for(let k=0;k<count;k++){
            const f=(k+.5)/count,rr=lo+(hi-lo)*f;
            const band=.48+.30*Math.sin(rr*129)+.18*Math.cos(rr*271);
            ctx.strokeStyle='rgba('+R+','+G+','+Bl+','+(front?.44+band*.37:.25+band*.26)+')';
            ctx.lineWidth=Math.max(.55,r*(hi-lo)/count*.73);
            ctx.beginPath();
            for(let s=0;s<=72;s++){
              const t=start+Math.PI*s/72,a=Math.cos(t)*rr,b=Math.sin(t)*rr;
              const px=cx+r*(A[0]*a+B[0]*b),py=cy+r*(A[1]*a+B[1]*b);
              if(s===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
            }
            ctx.stroke();
          }
        }ctx.restore();
      };
      ringPass(false);
      ctx.beginPath();ctx.arc(cx,cy,r,0,tau);ctx.fillStyle='#080e18';ctx.fill();
      const sphere=ctx.createRadialGradient(cx-r*.37,cy-r*.40,r*.04,cx,cy,r*1.03);
      sphere.addColorStop(0,world.id==='trantor'?'#253442':hue+'42');sphere.addColorStop(.62,'#101925');sphere.addColorStop(1,'#040912');ctx.fillStyle=sphere;ctx.fill();
      ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,tau);ctx.clip();
      const visibleW=Math.min(w,2*r),visibleH=Math.min(h,2*r);
      const step=Math.max(2.4,Math.sqrt(visibleW*visibleH/(zoom>2?27000:18500))),ch=step*1.13;
      const cols=Math.ceil(r/step),rows=Math.ceil(r/ch);
      const i0=Math.max(-cols,Math.floor(-cx/step)),i1=Math.min(cols,Math.ceil((w-cx)/step));
      const j0=Math.max(-rows,Math.floor(-cy/ch)),j1=Math.min(rows,Math.ceil((h-cy)/ch));
      ctx.font=step*1.73+'px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
      const glyphs=' .,:;=+*#%@';
      const close=smooth(2,5,zoom),street=smooth(5,12,zoom);
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
        const u=i*step/r,v=j*ch/r,sq=u*u+v*v;if(sq>=1)continue;
        const z=Math.sqrt(1-sq),x=m[0]*u+m[1]*v+m[2]*z,y=m[3]*u+m[4]*v+m[5]*z,zz=m[6]*u+m[7]*v+m[8]*z;
        const lon=Math.atan2(x,zz),lat=Math.asin(Math.max(-1,Math.min(1,y)));
        const tx=(lon+Math.PI)/tau*tw,ty=(lat/Math.PI+.5)*(th-1),ix=Math.floor(tx)%tw,iy=Math.floor(ty),fx=fract(tx),fy=fract(ty);
        const k=(iy*tw+ix)*4,kx=(iy*tw+(ix+1)%tw)*4,ky=(Math.min(th-1,iy+1)*tw+ix)*4,kxy=(Math.min(th-1,iy+1)*tw+(ix+1)%tw)*4;
        const sample=c=>mix(mix(data[k+c],data[kx+c],fx),mix(data[ky+c],data[kxy+c],fx),fy)/255;
        const d=sample(0),cloud=sample(1),grain=sample(2),sun=sat(-u*.54-v*.48+z*.69),rim=(1-z)**3;
        let ramp='ocean',light=.22+sun*.54+rim*.11+(d-.5)*.12,glyph;
        if(world.id==='trantor'){
          const ax=Math.abs(x),ay=Math.abs(y),az=Math.abs(zz),q=Math.max(ax,ay,az);
          let a,b,face;
          if(q===ax){a=zz/q;b=y/q;face=x>0?1:2;}
          else if(q===ay){a=x/q;b=zz/q;face=y>0?3:4;}
          else{a=x/q;b=y/q;face=zz>0?5:6;}
          // A metropolitan core, orbital rail rings and local streets on each cube face.
          const s=(a+1)*.5,t=(b+1)*.5;
          const sx=s*7+(d-.5)*.46,sy=t*7+(cloud-.5)*.52;
          const dx=fract(sx)-.5,dy=fract(sy)-.5;
          const district=this.noise(Math.floor(sx),Math.floor(sy),face*71);
          const radius=Math.sqrt(dx*dx+dy*dy);
          const avenue=n=>Math.abs(fract(n+.5)-.5);
          const ring=district>.76?Math.abs(radius-.29):1;
          const diagonal=district>.51?Math.abs(dx+.67*dy):Math.abs(dx-1.42*dy);
          const boulevard=Math.min(avenue(sx),avenue(sy),ring,diagonal);
          const express=Math.min(avenue(s*8+t*4),avenue(t*13-s*5));
          const h=this.noise(Math.floor(s*90),Math.floor(t*90),face*371);
          const roads=Math.min(avenue(s*90),avenue(t*90));
          const night=1-smooth(.12,.65,sun);
          const core=1-smooth(.01,.21,radius);
          const lit=district*.24+grain*.36+core*.24+h*.16+d*.28;
          ramp='metal';light=.09+sun*(.31+district*.25+grain*.28)+core*.12+(h-.5)*.22;
          if(boulevard<.016 || (district>.64&&radius<.065)||express<.022){
            ramp='city';light=.44+.28*night+district*.22;glyph=radius<.065?'*':express<.022?'+':'.';
          }else if(roads<.09&&close>.25){
            light*=.42;glyph='.';
          }else if(lit>.53&&night>.14){
            ramp='city';light=.28+night*(.29+.48*h)+core*.18;glyph=h>.64?'*':':';
          }else{
            light+=close*(h-.45)*.38;
            if(close>.45)glyph=h>.7?'#':h>.42?'+':'=';
          }
          if(street>.1&&roads>.12&&boulevard>.025){
            const windowRow=avenue(t*450)<.18, alley=avenue(s*270)<.09;
            if(alley){light*=1-street*.67;glyph='.'}
            else if(windowRow&&h>.48){ramp='city';light+=street*.32;glyph='='}
          }
        }else if(rings){
          const belt=.5+.24*Math.sin(lat*23+Math.sin(lon*3+lat*9)*.35)+.12*Math.sin(lat*61+cloud*1.5)+.07*Math.cos(lat*127+grain);
          ramp=belt>.56?'gas':'desert';light=.22+sun*.55+(belt-.5)*.40+rim*.10;
          glyph=belt>.62?'-':undefined;
          const storm=Math.hypot((lon-.34)*.57,lat-.16);
          if(storm<.13){ramp='gas';light+=.18*Math.cos(storm*133);glyph=storm<.042?'@':'~'}
        }else if(world.type==='ocean'||world.type==='forest'||world.id==='earth'){
          const threshold=world.id==='terminus'?.57:world.type==='forest'?.45:world.id==='earth'?.53:.55;
          const continental=d-threshold;
          if(continental>0){ramp='land';light+=.06+smooth(0,.18,continental)*.17+(grain-.5)*smooth(1,3,zoom)*.17;}
          else{ramp='ocean';light+=.14*(1-smooth(-.12,0,-Math.abs(continental)));if(continental>-.035){ramp='land';light*=.81;}}
          if(Math.abs(y)>.92-(d-.5)*.1){ramp='ice';light=.33+sun*.59;}
          if(continental>-.018&&continental<.012){ramp='ice';light=.32+.56*sun;glyph='~'}
          if(continental>0&&Math.abs(y)<.88){
            const farm=world.output===0, sparse=world.id==='solaria';
            const settled=grain>(sparse?.79:farm?.63:.54)&&continental<.071;
            if(settled&&sun<.37){ramp='city';light=.46+grain*.42;glyph='+'}
            else if(farm&&close>.2&&Math.abs(Math.sin(lat*95+lon*32))<.32){light-=close*.16;glyph='='}
            else if(street>.1){light+=street*(terrainNoise(x*244,y*244,zz*244,world.i+47)-.5)*.4}
          }
          const vapor=smooth(.60,.78,cloud)*smooth(.12,.6,sun)*.65;
          if(vapor>.19){ramp='ice';light=mix(light,.7,vapor);glyph=':';}
        }else if(world.type==='desert'){
          ramp='desert';light+=.07*Math.sin(lat*35+d*15)+smooth(1,3,zoom)*.06*Math.sin(lon*93+lat*25+grain*6);if(grain>.69)glyph='~';
        }else if(world.type==='ice'){
          ramp='ice';light+=.08;if(Math.abs(d-.49)<.018){light*=.56;glyph=':';}
        }else if(world.type==='volcanic'){
          ramp='rock';if(Math.abs(d-.50)<.019){ramp='lava';light=.52+grain*.36;glyph='+';}
        }
        light=sat(light*(.47+.53*smooth(0,.35,sun))+(ramp==='city'?.38*(1-sun):0)+rim*.2);ctx.fillStyle=worldRamps[ramp][Math.round(light*31)];
        ctx.fillText(glyph||glyphs[Math.max(1,Math.round(light*9))],cx+i*step,cy+j*ch);
      }
      ctx.restore();
      ctx.beginPath();ctx.arc(cx,cy,r,0,tau);ctx.lineWidth=.85;ctx.strokeStyle=hue+'55';ctx.stroke();
      ringPass(true);ctx.textAlign='left';
    }

    giant(ctx,cx,cy,size) {
      const step = this.mode==="world"?Math.max(2.6,size/this.worldScale/63):Math.max(2.6,size/48);
      const angle = -0.31+(this.mode==="world"?this.pitch*.28:0);
      const cos = Math.cos(angle), sin = Math.sin(angle);
      ctx.font = step * 1.69 + "px monospace";
      // Light grazes the upper atmosphere. The ring crosses the sunlit
      // hemisphere in front, and disappears behind the night side.
      const ice = ["#27334a","#354765","#465980","#57779c","#759ac0","#87bccc","#afd9dc","#d2ebf0","#fff8df"];
      const clay = ["#251e29","#542f36","#8d4046","#b45345","#d2784c","#ed9755","#ffb371","#ffcf8f","#ffdda5"];
      const cream = ["#24202d","#503142","#845154","#ae7462","#d8916d","#f0b37d","#ffce92","#ffe4bc","#fff0d4"];
      const glyphs = ".:-=+*#%@";
      for (let row = -Math.ceil(size/step*1.7); row <= Math.ceil(size/step*1.7); row++) {
        if(cy+row*step*1.35< -step||cy+row*step*1.35>this.viewHeight+step)continue;
        const y = (row * step * 1.35) / size;
        for (let col = -Math.ceil(size/step*2.15); col <= Math.ceil(size/step*2.15); col++) {
          if(cx+col*step< -step||cx+col*step>this.viewWidth+step)continue;
          const x = (col * step) / size;
          const u = x * cos + y * sin;
          const v = -x * sin + y * cos;
          const depth = 1 - u * u - v * v;
          const ring = Math.hypot(u,v*(1/Math.max(.16,Math.abs(Math.sin(.22+(this.mode==="world"?this.pitch:0))))));
          const grain = this.noise(col, row, 97);
          let intensity, ramp;
          if (ring >= 1.18 && ring < 2.12 && (depth < 0 || v > 0)) {
            if ((ring > 1.67 && ring < 1.75) || (ring > 1.95 && ring < 2.04))
              continue;
            const band = .5 + .5*Math.cos(ring*97);
            intensity = .39+.29*band+.31*grain;
            if (v<0 && u>0 && v>-.285) intensity*=.51;
            if (ring<1.32) intensity*=.49;
            ramp = ring>1.905 && ring<1.95 ? cream : ice;
          } else if (depth>=0) {
            const z=Math.sqrt(depth);
            const swirl=.022*Math.sin(u*7+this.rotation+Math.sin(v*27)*.62+v*5)
                       +.013*Math.sin(u*18+v*8);
            const tilt=this.mode==="world"?this.pitch:0;const latitude=v*Math.cos(tilt)-z*Math.sin(tilt)+swirl;
            const cloud=.5+.3*Math.cos(latitude*27)+.2*Math.sin(latitude*48);
            const sunlight=Math.max(0,-.57*u-.57*v+.59*z);
            const rim=(1-z)**3*.64;
            const wash=.03+.11*cloud+.05*Math.sin(latitude*95);
            intensity=.16+rim+sunlight*(.72+wash)+(grain-.5)*.14;
            if (latitude>.25 && latitude<.4) intensity*=.57;
            ramp=cloud+.17*grain>.48?cream:clay;
          } else continue;
          const index=Math.max(0,Math.min(8,Math.floor(intensity*9)));
          ctx.fillStyle=ramp[index];
          ctx.fillText(glyphs[index],cx+x*size,cy+y*size);
        }
      }
    }

    refresh(){
      const w=this.viewWidth,h=this.viewHeight;
      const compact=this.portrait;
      const W=this.width,H=this.height,X=this.offset;
      this.bodies=[];
      const place=(world,x,y,r)=>this.bodies.push({world,x,y,r});
      if(this.mode==="home"){
        place(worlds[0],w*(compact?.21:.12),h*(compact?.976:.99),Math.min(w*.16,h*(compact?.105:.147)));
        place(worlds.find(w=>w.id==='survey'),X+W*.687,H*.215,Math.min(H*.174,W*.135));
        place(worlds[2],X+W*.852,H*.805,Math.min(H*.103,W*.128));
        place(worlds[3],X+W*.434,H*.794,Math.min(H*.044,W*.053));
      }else if(this.mode==="world"){
        this.drawnScale=this.worldScale;
        const ring=this.selected.type==="rings";const r=Math.min(w*(ring?.224:.35),h*(ring?.265:.29))*this.worldScale;
        place(this.selected,w*.5,h*.444,r);
      }
      if(this.mode==="map")this.paintChart();
      else this.paintOrbit();
      this.draw();
    }
    globe(ctx,p) {
      const {x:cx,y:cy,r,world}=p;
      const close=this.mode==="world";
      if(world.type==="rings") {
        this.giant(ctx,cx,cy,r);
        return;
      }
      const sky=["#0c192c","#123259","#1e5799","#337ecb","#56b8e3","#9ce5ff","#deffff"];
      const ice=["#192440","#253458","#375c88","#658cb2","#80c9ec","#bce6ff","#ebffff"];
      const land=["#0a1f2c","#11454c","#28696b","#43997e","#7fb280","#b8d795","#e5edb6"];
      const fire=["#281422","#502034","#a43c36","#e87847","#ff9f4f","#ffd284","#fff1a7"];
      const city=["#567bbb","#b9ac89","#dc9045","#ffa540","#ffc35c","#ffe192","#fff5d5"];
      const palettes={city:sky,forest:land,ice,volcanic:fire,desert:fire,ocean:sky};
      const field=palettes[world.type];
      const step=close?Math.max(2.45,r/this.worldScale/62):Math.max(2.45,r/42);
      const ch=step*1.35;
      ctx.font=step*1.72+"px monospace";
      ctx.textBaseline="middle";
      const salt=world.i*37+71;
      const spin=close?this.rotation:0,pitch=close?this.pitch:0,cp=Math.cos(pitch),sp=Math.sin(pitch);
      const draw=(j,i,g,color)=>{
        ctx.fillStyle=color;
        ctx.fillText(g,cx+i*step,cy+j*ch);
      };
      // Longitude wraps seamlessly around each sphere. The illuminated rim
      // resolves into ports and boulevards on the night side of Trantor.
      for(let j=-Math.ceil(r/ch+4);j<=r/ch+4;j++){
        const v=j*ch/r;
        if(cy+j*ch>this.viewHeight+ch)break;if(cy+j*ch< -ch)continue;
        for(let i=-Math.ceil(r/step+5);i<=r/step+5;i++) {
          if(cx+i*step< -step||cx+i*step>this.viewWidth+step)continue;
          const u=i*step/r;
          const sq=u*u+v*v;
          const rim=(Math.sqrt(sq)-1)*r/step;
          const shade=this.noise(i,j,salt);
          if(sq>=1) {
            if(rim<.8)draw(j,i,shade>.5?":":"+",field[5]);
            else if(rim<4 && shade>rim*.204) draw(j,i,".",field[rim<2?3:2]);
            continue;
          }
          const z=Math.sqrt(1-sq);
          const light=clamp(-u*.54-v*.65+z*.46);
          const yy=v*cp-z*sp,zz=v*sp+z*cp;
          const lon=Math.atan2(u,zz)+spin;
          const lat=Math.asin(clamp(yy,-1,1));
          const a=Math.cos(lon)*4+lat*2.7;
          const b=Math.sin(lon)*4-lat*1.4;
          const density=this.smoothNoise(a,b,salt)*.49+
            this.smoothNoise(a*3,b*3,salt+7)*.33+this.smoothNoise(a*8,b*8,salt+4)*.18;
          const brightness=clamp(.11+(.50+density*.60)*light+shade*.11+(1-z)**3*.36);
          let ramp=field;
          let index=Math.floor(brightness*6);
          let glyph=".:+*#%@"[index];
          switch(world.type) {
            case "city": {
              const district=density+.06*Math.sin(lon*48+lat*6);
              const avenues=Math.abs(Math.sin(lon*22+lat*9))<.122;
              const rail=Math.abs(Math.sin(lat*30))<.21;
              if(district>.41 && (avenues||rail||shade>1.17-district)) {
                index=clamp(Math.floor(2+(district-.4)*9+shade*1.8),1,6);
                ramp=city;
                glyph=(rail||avenues) ? rail?"=":"|" : shade>.86?"*":"+";
              } else {
                index=clamp(Math.floor(index*.67+shade*1.2),0,6);
                glyph=".:+=*#@"[index];
              }
              break;
            }
            case "forest":
            case "ocean":
              if(density>(world.type==="forest"?.37:.56)) ramp=land;
              else ramp=sky;
              if(Math.sin(lat*19+3*Math.sin(lon*4)+density*5)>.75 && light>.22) {
                ramp=ice;index=Math.min(6,index+2);glyph="=";
              }
              break;
            case "desert":
              if(Math.sin(lat*27+density*8)>0)glyph="~";
              break;
            case "volcanic":
              if(Math.abs(density-.47)<.022) {glyph="*";index=5}
              else {ramp=ice;index=Math.floor(index*.48);glyph=".:+"[index]}
              break;
            case "ice":
              if(Math.abs(density-.53)<.017) {glyph=":";index=1}
          }
          draw(j,i,glyph,ramp[index]);
        }
      }
    }

    // An inclined stellar disk behind the route chart. Only the chart moves
    // when the observer pans, so the distant stars remain in the background.
    galaxy(ctx){
      const w=this.viewWidth,h=this.viewHeight,c=this.camera;
      const step=Math.max(3,Math.sqrt(w*h/73500));
      // Sample once in world coordinates, then move the same glyphs with the camera.
      // Panning and zooming no longer change the noise seed or spiral geometry.
      const key=w+"x"+h;
      if(this.galaxyTexture?.key!==key){
        const u=clamp(w/580,.85,1),H=Math.max(100,h-Math.min(h*.44,200));
        const mx=w*.5+(worlds[0].x-.5)*w*u,my=h*.474+(worlds[0].y-.5)*H;
        const palette=["#2c3e61","#435b8e","#6688b6","#ab9bd3","#c096ac","#efb58f","#ffe1bc","#ffffff"];
        const points=[];
        for(let j=Math.floor(-h*.2/(step*1.5));j*step*1.5<h*1.2;j++){
          for(let i=Math.floor(-w*.2/step);i*step<w*1.2;i++){
            const x=i*step,y=j*step*1.5;
            const a=(x-mx)/((w<700?w*.6:w*.44));
            const b=(y-my+(x-mx)*.16)/(h*.389);
            const r=Math.hypot(a,b);if(r>1.27)continue;
            const angle=Math.atan2(b,a)+r*5.8+.28*(this.smoothNoise(a*8,b*8,581)-.5);
            const dust=this.noise(i,j,773),spiral=Math.pow(Math.max(0,Math.sin(3*angle)),2);
            const mag=(.30+.87*spiral)*Math.exp(-1.58*r)+Math.exp(-7*r);
            if(dust>mag*.98)continue;
            const k=Math.min(7,Math.floor(mag*5.33));
            points.push([x-w*.5,y-h*.474,"..:+**#@"[k],palette[k]]);
          }
        }
        this.galaxyTexture={key,points};
      }
      // Keep the text crisp and uniformly proportioned instead of scaling a bitmap.
      const font=step*1.55*c.zoom;
      ctx.font=font+"px monospace";ctx.textBaseline="middle";
      for(const [x,y,glyph,color] of this.galaxyTexture.points){
        const px=w*.5+x*c.zoom+c.x,py=h*.474+y*c.zoom+c.y;
        if(px<-font||px>w+font||py<-font||py>h+font)continue;
        ctx.fillStyle=color;ctx.fillText(glyph,px,py);
      }
    }

    chartPoint(world) {
      const w=this.viewWidth,h=this.viewHeight;
      const c=this.camera;
      const u=clamp(w/580,.85,1);
      const H=Math.max(100,h-Math.min(h*.44,200));
      return {world, x:w*.5+(world.x-.5)*w*u*c.zoom+c.x,
        y:h*.474+(world.y-.5)*H*c.zoom+c.y,r:world.i===0?13:9};
    }

    nodes(){
      return this.mode==="map"?worlds.map(w=>this.chartPoint(w)):this.bodies;
    }

    labels(ctx) {
      const map=this.mode==="map";
      const points=this.nodes();
      ctx.textBaseline="middle";
      ctx.textAlign="center";
      for(const p of points) {
        const {x,y,r,world}=p;
        const hot=this.hover===world;
        if(!hot && !map)continue;
        if(map&&(x<-r||y<-r||x>this.viewWidth+r||y>this.viewHeight+r))continue;
        if(map) {
          const color=tint[world.type];
          ctx.strokeStyle=color+(hot?"a0":"55");ctx.lineWidth=1;
          ctx.beginPath();ctx.arc(x,y,r+(hot?5:1),0,tau);ctx.stroke();
          ctx.fillStyle=color;ctx.font=(hot?22:17)+"px monospace";
          ctx.fillText(world.i===0?"✧":"*",x,y);
        }
        ctx.font=(this.viewWidth<500?12:15)+"px system-ui, sans-serif";
        const ly=map?y+(world.id==='smyrno'||world.id==='siwenna'?-1:1)*(r+12):(y+r+25<this.viewHeight ? y+r+19 : y-r-18);
        const lx=clamp(x,35,this.viewWidth-35);
        ctx.shadowColor="#020711"; ctx.shadowBlur=6;
        ctx.fillStyle=hot?"#ffdb98":"#e6effc";
        ctx.fillText(world.name,lx,ly);
        ctx.shadowBlur=0;
      }
      ctx.textAlign="left";
    }
    // The local view projects remote ports onto jump gates at the edge.
    // The map follows those same shipments across interstellar distances.
    endpoint(world,job){
      if(this.mode==="map")return this.chartPoint(world);
      const local=this.bodies.find(p=>p.world===world);
      if(local) return local;
      const w=this.viewWidth,h=this.mode==="home"?this.height:this.viewHeight;
      const angle=Math.atan2(world.y-.5,world.x-.5)+job.bend;
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const s=.62/Math.max(Math.abs(dx),Math.abs(dy));
      return {x:w*(.5+s*dx),y:h*(.5+s*dy),r:0};
    }

    route(job) {
      const a=this.endpoint(job.from,job), b=this.endpoint(job.to,job);
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
      const p=clamp(job.age/job.duration);
      const map=this.mode==="map";
      const progress=map?p:p<.38?p*.68:p<.54?.2584+(p-.38)*3.2:.7704+(p-.54)*.5;
      const path=t=>{
        const f=(a.r+(len-a.r-b.r)*t)/len;
        const arc=Math.sin(t*Math.PI)*job.bend;
        return {x:a.x+dx*f-arc*dy,y:a.y+dy*f+arc*dx};
      };
      return {path,p,progress,dir:Math.sign(dx)||1};
    }

    convoy(ctx,job) {
      const {path,p,progress,dir}=this.route(job);
      const {x,y}=path(progress);
      const locked=this.tracked===job.serial;
      if(x<-60||y<-60||x>this.viewWidth+60||y>this.viewHeight+60)return;
      this.targets.push({x,y,job});
      if(this.mode==="map"){
        ctx.save();
        ctx.strokeStyle=locked?"#eac38c":"#90abc23d";
        ctx.lineWidth=locked?1.4:.8;
        ctx.beginPath();
        const n=locked?40:6;
        for(let i=0;i<=n;i++){
          const dot=path(locked?i/n:Math.max(0,progress-.085*(1-i/n)));
          if(!i)ctx.moveTo(dot.x,dot.y);else ctx.lineTo(dot.x,dot.y);
        }
        ctx.stroke();
        const ahead=path(progress+.002);
        ctx.translate(x,y);ctx.rotate(Math.atan2(ahead.y-y,ahead.x-x));
        ctx.fillStyle=locked?'#ffdd9c':tint[job.from.type];
        ctx.globalAlpha=locked?1:this.tracked ? .42 : .88;
        ctx.font=locked?'bold 17px monospace':'12px monospace';
        ctx.textAlign='center';ctx.fillText(locked?'⇒':'›',0,0);
        ctx.restore();
        return;
      }
      const unit=clamp(this.viewWidth/260,4,7);
      const warp=p>.38 && p<.54;
      const begin=Math.min(progress,warp?.15:.04);
      ctx.font=unit*1.72+"px monospace";
      for(let j=0;j<14;j++){
        const d=path(progress-begin*j/14);
        ctx.fillStyle=j>9?"#3a5a85":j>4?"#5696c9":"#c3fcff";
        ctx.fillText(warp && j<7?"+":".",d.x,d.y);
      }
      ctx.fillStyle=["#e5bf74","#7bc4eb","#df8b70","#b6dac7"][job.good];
      ctx.textAlign="center";
      const hull=[['=[##][##]>','<[##][##]='],['-o=O=>','<=O=o-'],['-[[%]]>','<[[%]]-'],['=|+|>','<|+|=']][job.good][dir>0?0:1];
      ctx.fillText(warp?"*":hull,x,y);
      ctx.textAlign="left";
      if(warp) {
        const f=(p-.38)/.16;
        const gate=path(f<.5?.2584:.7704);
        const size=Math.sin(f*tau)**2*unit*3.1;
        ctx.fillStyle="#9fddff";
        for(let i=0;i<14;i++){
          ctx.fillText(i%3?":":"+",gate.x+size*.7*Math.cos(i*tau/14),gate.y+size*Math.sin(i*tau/14));
        }
      }
    }

    shipAt(x,y){
      if(this.mode==='world'&&this.worldScale>1.55)return;
      let pick=null,r=this.mode==='map'?14:19;
      for(const p of this.targets||[]){
        const d=Math.hypot(p.x-x,p.y-y);
        if(d<r){r=d;pick=p.job}
      }
      return pick;
    }
    orbit(ctx){
      const p=this.bodies[0];
      if(!p||this.worldScale>1.85)return;
      ctx.save();
      const {x,y,r,world}=p;
      ctx.translate(x,y);ctx.rotate(-.27);
      ctx.textAlign='center';
      for(let k=0;k<3;k++){
        const a=this.time*(.15+k*.03)+k*2.08+world.i;
        const dx=Math.cos(a)*r*(1.17+.09*k),dy=Math.sin(a)*r*(.32+.08*k);
        if(Math.sin(a)<0&&dx*dx+dy*dy<r*r)continue;
        ctx.font='12px monospace';ctx.fillStyle=k===0?'#ebd1a0':'#b4d2ec';
        ctx.fillText(k===0?'|-[]-|':'+',dx,dy);
        if(k===0&&Math.sin(a*26)>.6){ctx.fillStyle='#ff9569';ctx.fillText('.',dx+8,dy-6)}
      }
      ctx.restore();
    }
    comet(ctx){
      const f=((this.time+169)%193)/13;
      if(f>1||this.mode==='map')return;
      ctx.save();ctx.font='13px monospace';
      for(let i=0;i<36;i++){
        const p=f-i*.003;
        ctx.globalAlpha=(1-i/36)**2;
        ctx.fillStyle=i?'#9ccbe8':'#fff4d1';
        const x=(1.15-p*1.35)*this.viewWidth,y=(.04+.34*p+.12*p*p)*this.viewHeight;
        if(!this.bodies.some(b=>(x-b.x)**2+(y-b.y)**2<b.r*b.r))ctx.fillText(i?'.':'✦',x,y);
      }
      ctx.restore();
    }
    patrols(ctx){
      const t=this.time;
      const conflict=this.market.skirmish;
      const unit=clamp(this.width/151,3.8,7);
      const elapsed=conflict?t-conflict.start:0;
      const mix=conflict?Math.min(1,elapsed/2,(10-elapsed)/2):0;
      const p=conflict?this.route(conflict.job):null;
      const rendezvous=p?.path(.5);
      const controls=[[-1,"#9fdaff",["  /##\\___    ","[#]====[O]==>","  \\##/---    "]],[1,"#ffc694",["     ___/##\\ ","<==[O]====[#]","     ---\\##/ "]]];
      const ships=[];
      ctx.font=unit*1.68+"px monospace";
      for(const [side,color,hull] of controls) {
        const u=(side<0?.29:.78)+.09*Math.sin(t*.087+side);
        const v=(side<0?.556:.478)+.071*Math.cos(t*.143+side);
        let x=this.offset+this.width*u,y=this.height*v;
        if(conflict){
          x+=(clamp(rendezvous.x,this.offset+.33*this.width,this.offset+.69*this.width)+side*this.width*.164-x)*mix;
          y+=(clamp(rendezvous.y,.42*this.height,.61*this.height)+side*this.height*.091*Math.cos(elapsed)-y)*mix;
        }
        const X=x-unit*6.5;
        ships.push({x,y});
        ctx.fillStyle=color;
        hull.forEach((g,i)=>ctx.fillText(g,X,y+(i-1)*unit*1.57));
        ctx.fillStyle=side>0?"#fa8d56":"#6fe8ff";
        ctx.fillText(Math.sin(t*7)>.1?"~-~":"--",x+side*unit*8-unit*1.5,y);
      }
      if(conflict && elapsed>2 && elapsed<8){
        for(let n=0;n<2;n++){
          const a=ships[n],b=ships[1-n];
          const dx=b.x-a.x,dy=b.y-a.y;
          const f=(elapsed*1.34+.42*n)%1;
          ctx.fillStyle=n?"#ff9453":"#7efcff";
          if(f<.72){
            for(let i=0;i<6;i++){
              const s=.16+.64*f/.72-i*.018;
              ctx.fillText(i?".":"+",a.x+s*dx,a.y+s*dy);
            }
          }else{
            for(let i=0;i<12;i++){
              const d=(f-.72)*unit*(9+i%4*3);
              ctx.fillText(i%3?".":"*",a.x+.8*dx+d*Math.cos(i*2.4),a.y+.8*dy+d*Math.sin(i*2.4));
            }
          }
        }
      }
    }

    update(dt){
      this.market.step(dt*pace);
      this.time=this.market.time;
      if(this.tracked && !this.market.jobs.some(j=>j.serial===this.tracked)){
        this.arrived=this.tracked;
        this.tracked=null;
      }
      if(this.mode==="world"){
        const trade=this.trade();
        if(trade!==this.lastTrade) {
          this.lastTrade=trade;
          window.dispatchEvent(new CustomEvent("galaxy-trade",{detail:this.state()}));
        }
      }
    }

    draw(){
      if(!this.ctx || !this.bodies)return;
      const ctx=this.ctx,w=this.viewWidth,h=this.viewHeight;
      ctx.clearRect(0,0,w,h);
      ctx.textBaseline="middle";
      ctx.textAlign="left";
      const t=this.time;
      ctx.font="11px monospace";
      for(let i=0;i<Math.min(440,Math.round(w*h/2100));i++){
        const bx=this.noise(i,5,170)*w,by=this.noise(i,1,676)*h;
        const c=this.camera,map=this.mode==='map';
        const x=map?w*.5+(bx-w*.5)*c.zoom+c.x:bx,y=map?h*.474+(by-h*.474)*c.zoom+c.y:by;
        if(x<0||y<0||x>w||y>h)continue;
        if(map)ctx.font=(11*c.zoom)+'px monospace';
        if(this.bodies.some(p=>(p.x-x)**2+(p.y-y)**2<p.r*p.r))continue;
        const light=Math.sin(t*(.37+(i%11)*.064)+i);
        ctx.fillStyle=light>.85?"#fafffc":light>0?"#94b9de":"#597592";
        ctx.fillText(i%13 || light<.4?".":"+",x,y);
      }
      if(this.mode==="home") {
        this.station();
        const pixels=this.stationPixels;
        if(pixels?.length){
          const layer=this.stationLayer||(this.stationLayer=document.createElement('canvas'));
          const sizeKey=[this.canvas.width,this.canvas.height,this.dpr,this.cw,this.ch,this.offset].join(':');
          if(this.stationRaster!==pixels || this.stationRasterSize!==sizeKey){
            let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
            for(const [x,y] of pixels){
              const px=this.offset+x*this.cw,py=y*this.ch;
              minX=Math.min(minX,px);maxX=Math.max(maxX,px);
              minY=Math.min(minY,py);maxY=Math.max(maxY,py);
            }
            const pad=this.cw*4;
            const left=Math.floor((minX-pad)*this.dpr)/this.dpr;
            const top=Math.floor((minY-pad)*this.dpr)/this.dpr;
            layer.width=Math.max(1,Math.ceil((maxX+pad-left)*this.dpr));
            layer.height=Math.max(1,Math.ceil((maxY+pad-top)*this.dpr));
            const art=layer.getContext('2d');
            art.setTransform(this.dpr,0,0,this.dpr,-left*this.dpr,-top*this.dpr);
            art.textBaseline='middle';
            art.textAlign='left';
            art.font=this.cw*1.68+'px monospace';
            for(const [x,y,g,c] of pixels){
              art.fillStyle=c;
              art.fillText(g,this.offset+x*this.cw,y*this.ch);
            }
            this.stationRaster=pixels;
            this.stationRasterSize=sizeKey;
            this.stationRasterOrigin=[left,top];
          }
          ctx.font=this.cw*1.68+'px monospace';
          ctx.drawImage(layer,this.stationRasterOrigin[0],this.stationRasterOrigin[1],layer.width/this.dpr,layer.height/this.dpr);
        }
        this.patrols(ctx);
      }
      this.targets=[];
      this.comet(ctx);
      if(this.mode==='world')this.orbit(ctx);
      for(const j of this.market.jobs){
        if(this.mode==='home'&&!this.bodies.some(p=>p.world===j.from||p.world===j.to))continue;
        if(this.mode==='world'&&(this.worldScale>1.55||(this.selected!==j.from&&this.selected!==j.to)))continue;
        if(this.mode==='map'&&this.tracked===j.serial)continue;
        this.convoy(ctx,j);
      }
      if(this.mode==='map'&&this.tracked){
        const j=this.market.jobs.find(j=>j.serial===this.tracked);
        if(j)this.convoy(ctx,j);
      }
      this.labels(ctx);
      if(this.mode==='map'&&this.tracked){
        const p=this.targets.find(t=>t.job.serial===this.tracked);
        if(p){
          ctx.strokeStyle='#ffda96';ctx.lineWidth=1;ctx.beginPath();ctx.arc(p.x,p.y,11,0,tau);ctx.stroke();
        }
      }
    }
    follow(id){
      const job=this.market.jobs.find(j=>j.serial===id);
      this.tracked=job?.serial||null;
      this.arrived=null;
      if(job){
        this.lastShip=job;
        this.camera={x:0,y:0,zoom:1};
        this.change('map');
      }else this.draw();
    }
    trade(){
      if(this.mode!=="world")return "";
      const list=shipsOn(this.market.jobs,this.selected);
      const next=list.sort((a,b)=>(a.duration-a.age)-(b.duration-b.age))[0];
      if(!next)return "Exports "+goods[this.selected.output]+" and imports "+goods[this.selected.need]+".";
      const arrival=next.to===this.selected;
      return next.qty+" t of "+goods[next.good]+(arrival?" arriving from "+next.from.name:" bound for "+next.to.name);
    }

    state(){
      return {mode:this.mode,id:this.selected?.id||null,name:this.selected?.name||"",
        description:this.selected?.description||"",trade:this.trade()};
    }

    change(mode,id){
      const world=worlds.find(w=>w.id===id);
      if(mode==="world" && !world)return;
      if(mode==="home" || mode==="map" && this.mode!=="world")
        this.camera={x:0,y:0,zoom:1};
      if(mode!=='map'){this.tracked=null;this.arrived=null}
      this.selected=world;
      this.mode=mode;
      this.rotation=0;
      this.pitch=0;
      this.orientation=world?.id==='trantor'?qmul(qaxis(0,0,1,.32),qaxis(0,1,0,.17)):world?.type==="rings"?qmul(qaxis(1,0,0,-.38),qaxis(0,0,1,.28)):[1,0,0,0];
      this.hover=null;
      this.lastTrade=this.trade();
      this.worldScale=1;
      canvas.style.touchAction=mode==="home"?"pan-y":"none";
      canvas.style.cursor=mode==="home"?"default":"grab";
      this.refresh();
      window.dispatchEvent(new CustomEvent("galaxy-change",{detail:this.state()}));
    }

    hit(x,y){
      if(this.mode==="world")return null;
      const map=this.mode==="map";
      return this.nodes().find(p=>
        Math.hypot(p.x-x,p.y-y)<Math.max(20,p.r+4) ||
        (map && Math.abs(x-p.x)<40 && Math.abs(y-p.y-(p.world.id==='smyrno'||p.world.id==='siwenna'?-1:1)*(p.r+12))<13))?.world;
    }

    moveMap(dx,dy,zoom,x=this.viewWidth*.5,y=this.viewHeight*.474) {
      const c=this.camera,w=this.viewWidth,h=this.viewHeight;
      const scale=clamp(zoom,1,3.8)/c.zoom;
      c.zoom*=scale;
      const mx=w*(c.zoom-1),my=h*(c.zoom-1);
      c.x=clamp(c.x*scale+(x-w*.5)*(1-scale)+dx,-mx,mx);
      c.y=clamp(c.y*scale+(y-h*.474)*(1-scale)+dy,-my,my);
      this.schedule();
    }
    schedule(){
      if(this.queued)return;
      this.queued=true;
      requestAnimationFrame(()=>{
        this.queued=false;
        if(this.mode==="world"){this.refresh();return;}
        if(this.mode==="map")this.paintChart();
        this.draw();
      });
    }
    paintChart(){
      const art=document.getElementById("orbit-art");
      if(art.width!==this.canvas.width || art.height!==this.canvas.height){
        art.width=this.canvas.width;art.height=this.canvas.height;
      }
      const ctx=art.getContext("2d");
      ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
      ctx.clearRect(0,0,this.viewWidth,this.viewHeight);
      ctx.textBaseline="middle";
      this.galaxy(ctx);
    }
    syncAnimation() {
      if (
        this.ctx &&
        !this.paused &&
        this.visible &&
        !this.studioInteracting && !this.inspecting && !scene.hidden &&
        !document.hidden
      ) {
        if (this.frameRequest === null)
          this.frameRequest = requestAnimationFrame(this.frame);
      } else {
        if (this.frameRequest !== null) cancelAnimationFrame(this.frameRequest);
        this.frameRequest = null;
        this.lastFrame = 0;
        this.elapsed = 0;
      }
    }

    frame(now) {
      this.frameRequest = null;
      const elapsed = this.lastFrame
        ? Math.min((now - this.lastFrame) / 1000, 0.1)
        : 0;
      this.lastFrame = now;
      this.elapsed += elapsed;
      // Leave main-thread time for scrolling and dial back costly ambient frames.
      const cost=this.drawCost||0;
      const rate=this.mode==='home'
        ? (now<(this.interactiveUntil||0)||cost>12?12:20)
        : cost<8?60:cost<18?30:20;
      if(this.elapsed+.0015>=1/rate){
        const dt = this.elapsed;
        this.elapsed = 0;
        const drawStart=performance.now();
 this.update(dt*speed);
 this.draw();
 this.drawCost=(this.drawCost||0)*.8+(performance.now()-drawStart)*.2;
      }
      this.syncAnimation();
    }
  }

  const scene = canvas.closest(".scene");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let speed = 1, motion = true, explicitMotion=false;
  // Scrollbars can change CSS viewport units without a window resize.
  // Size the sky from the browser window, independent of article length.
  const fitSky=()=>scene.style.width=window.innerWidth+"px";
  fitSky();
  window.addEventListener("resize",fitSky);
  const battle = new Panorama(canvas);
  battle.inspecting=!!document.querySelector(".dx-dialog[open]");
  battle.syncAnimation();
 const prioritize=()=>{battle.interactiveUntil=performance.now()+240;};
 window.addEventListener('scroll',prioritize,{passive:true,capture:true});
 window.addEventListener('wheel',prioritize,{passive:true});
 window.addEventListener('keydown',prioritize);
  const api=window.galaxy={
    worlds:worlds.map(({id,name})=>({id,name})),
    state:()=>battle.state(),
    home:()=>battle.change("home"),
    overview:()=>battle.change("map"),
    back:()=>battle.change(battle.mode==="world"?"map":"home"),
    focus:id=>battle.change("world",id),
    zoom:scale=>battle.zoomWorld(scale),
    zoomValue:()=>battle.worldScale,
    refresh:()=>battle.schedule(),
    traffic:()=>battle.market.jobs.map((j,i)=>({id:j.serial??i,name:vessel(j),from:j.from.name,to:j.to.name,cargo:goods[j.good],quantity:j.qty,progress:clamp(j.age/j.duration)})),
    track:id=>battle.follow(id),
    turn:(x,y)=>{if(battle.mode==='world')battle.turnWorld(x,y)},
    pause:value=>{motion=!value;explicitMotion=motion;syncMotion()},
    status:()=>{
      const j=battle.tracked?battle.market.jobs.find(v=>v.serial===battle.tracked):battle.arrived?battle.lastShip:null;
      const port=battle.selected;
      return {paused:battle.paused,zoom:battle.worldScale,
        port:port?{stock:Math.floor(battle.market.ports[port.i].stock[port.output]),goods:goods[port.output]}:null,
        ship:j?{id:j.serial,name:vessel(j),from:j.from.name,to:j.to.name,dest:j.to.id,qty:j.qty,cargo:goods[j.good],
          seconds:Math.ceil(Math.max(0,j.duration-j.age)/(pace*(speed||1))),arrived:!!battle.arrived}:null}
    }
  };
  const pointers=new Map();
  function point(e){
    const box=canvas.getBoundingClientRect();
    return {x:e.clientX-box.left,y:e.clientY-box.top};
  }
  let dragging=false, pinch=0;
  const gap=()=>{
    const [a,b]=pointers.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  };
  canvas.addEventListener("pointerdown",e=>{
    if(e.button!==0||document.body.classList.contains('wallpaper'))return;
    const p=point(e);
    const hit=battle.hit(p.x,p.y);
    pointers.set(e.pointerId,{...p,start:p,hit,ship:!hit&&battle.shipAt(p.x,p.y)});
    canvas.setPointerCapture?.(e.pointerId);
    dragging=pointers.size>1;
    if(dragging)pinch=gap();
  });
  canvas.addEventListener("pointermove",e=>{
    const p=point(e),last=pointers.get(e.pointerId);
    if(!last){
      const world=battle.hit(p.x,p.y);
      const ship=!world&&battle.shipAt(p.x,p.y);
      canvas.style.cursor=world||ship?"pointer":battle.mode==="home"?"default":"grab";
      if(world!==battle.hover){
        battle.hover=world;
        canvas.style.cursor=world?"pointer":battle.mode==="home"?"default":"grab";
        battle.draw();
      }
      return;
    }
    const center=()=>{const a=[...pointers.values()];return {x:a.reduce((v,p)=>v+p.x,0)/a.length,y:a.reduce((v,p)=>v+p.y,0)/a.length}};
    const before=center();Object.assign(last,p);const after=center();
    const dx=after.x-before.x,dy=after.y-before.y;
    if(!dragging && Math.hypot(p.x-last.start.x,p.y-last.start.y)<6)return;
    dragging=true;
    if(battle.mode==="home")return;
    canvas.style.cursor="grabbing";
    battle.hover=null;
    const ratio=pointers.size>1?gap()/Math.max(1,pinch):1;
    if(pointers.size>1)pinch=gap();
    if(battle.mode==="map")battle.moveMap(dx,dy,battle.camera.zoom*ratio,before.x,before.y);
    else{
      if(pointers.size===1)battle.turnWorld(dx,dy);
      if(pointers.size>1)battle.zoomWorld(battle.worldScale*ratio,before);
    }
  });
  canvas.addEventListener("pointerup",e=>{
    const p=point(e),down=pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if(!down)return;
    canvas.style.cursor=battle.mode==="home"?"default":"grab";
    if(!dragging&&down.ship&&battle.market.jobs.includes(down.ship)){battle.follow(down.ship.serial);return}
    if(!dragging && down.hit && down.hit===battle.hit(p.x,p.y))api.focus(down.hit.id);
  });
  const releasePointer=e=>{pointers.delete(e.pointerId);if(!pointers.size){dragging=false;canvas.style.cursor=battle.mode==="home"?"default":"grab";}};
  canvas.addEventListener("pointercancel",releasePointer);
  canvas.addEventListener("lostpointercapture",releasePointer);
  canvas.addEventListener("pointerleave",()=>{
    if(battle.hover){battle.hover=null;battle.draw()}
  });
  // A gesture is a burst, including the OS-generated momentum tail. Never
  // change views twice in one burst. Trackpad pan/rotation is independent of zoom.
  let wheelAt=-Infinity,wheelMode='',wheelSum=0,wheelLocked=false,wheelDirection=0;
  const wheelPixels=e=>{const scale=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1;return [e.deltaX*scale,e.deltaY*scale]};
  const classicWheel=e=>e.deltaMode!==0||(!e.deltaX&&[100,120].includes(Math.abs(e.deltaY)));
  const scrollable=(target,dy)=>{
    for(let el=target;el&&el!==document.body;el=el.parentElement){
      if(el.matches?.('dialog, input, textarea, select, [contenteditable], .dx-rail'))return true;
      const overflow=getComputedStyle(el).overflowY;
      if(/auto|scroll/.test(overflow)&&el.scrollHeight>el.clientHeight+1&&((dy>0&&el.scrollTop+el.clientHeight<el.scrollHeight-1)||(dy<0&&el.scrollTop>1)))return true;
    }return false;
  };
  window.addEventListener('wheel',e=>{
    if(e.target.closest?.('#atlas-choices,#atlas-nav,#atlas-world,#fleet-log,#sky-tools'))return;
    if(document.body.classList.contains('wallpaper')||e.defaultPrevented||document.querySelector('dialog[open]'))return;
    if(scene.hidden)return;
    const target=e.target instanceof Element?e.target:document.body;
    const [dx,dy]=wheelPixels(e),now=performance.now(),mode=battle.mode;
    if(!dx&&!dy)return;
    const dir=Math.sign(dy),fresh=now-wheelAt>180||(dir&&wheelDirection&&dir!==wheelDirection);
    if(fresh){wheelMode=mode;wheelSum=0;wheelLocked=false;}
    if(dir)wheelDirection=dir;wheelAt=now;
    if(wheelLocked||wheelMode!==mode){if(mode!=='home'||target===canvas)e.preventDefault();return;}
    const mouse=classicWheel(e),zoom=e.ctrlKey||e.shiftKey||mouse;
    const p=point(e),factor=Math.exp(-clamp(dy||dx,-180,180)*(e.ctrlKey?.009:.0028));
    if(mode==='home'){
      if(e.ctrlKey||e.shiftKey||target.closest('button,a,input,textarea,select,[contenteditable]')||scrollable(target,dy))return;
      const root=document.scrollingElement,atEnd=root.scrollTop+innerHeight>=root.scrollHeight-3;
      if(!atEnd||Math.abs(dx)>Math.abs(dy))return;
      if(dy>0){e.preventDefault();wheelSum+=dy;if(wheelSum>=42){wheelLocked=true;api.overview();}}
      else if(target===canvas&&mouse){const hit=battle.hit(p.x,p.y);if(hit){e.preventDefault();wheelLocked=true;api.focus(hit.id);}}
      return;
    }
    e.preventDefault();
    if(mode==='map'){
      if(mouse||e.ctrlKey||e.shiftKey){battle.moveMap(0,0,battle.camera.zoom*factor,p.x,p.y);return}
      if(!e.ctrlKey&&!e.shiftKey&&Math.abs(dy)>Math.abs(dx)){
        if(dy<0){if(battle.camera.zoom>1.015){battle.moveMap(0,0,battle.camera.zoom*Math.exp(clamp(dy,-180,0)*.006),battle.viewWidth*.5,battle.viewHeight*.474);wheelSum=0;}else{wheelSum+=dy;if(wheelSum<=-28){wheelLocked=true;api.home();}}}
        else battle.moveMap(0,0,battle.camera.zoom*Math.exp(clamp(dy,0,150)*.002),p.x,p.y);
        return;
      }
      if(battle.camera.zoom>1.015)battle.moveMap(-dx,-dy,battle.camera.zoom);
    }else if(zoom){battle.zoomWorld(battle.worldScale*factor,p);}
    else battle.turnWorld(-dx,-dy);
  },{passive:false});
  // Safari's native trackpad pinch events (Chrome uses ctrl+wheel).
  let gestureStart=1;
  canvas.addEventListener('gesturestart',e=>{if(battle.mode==='home')return;e.preventDefault();gestureStart=battle.mode==='map'?battle.camera.zoom:battle.worldScale;},{passive:false});
  canvas.addEventListener('gesturechange',e=>{if(battle.mode==='home')return;e.preventDefault();if(!Number.isFinite(e.scale))return;const p=point(e);if(battle.mode==='map')battle.moveMap(0,0,gestureStart*e.scale,p.x,p.y);else{battle.zoomWorld(gestureStart*e.scale,p);}},{passive:false});
  canvas.addEventListener('gestureend',e=>{if(battle.mode!=='home')e.preventDefault();},{passive:false});

  function syncMotion() {
    battle.paused = !motion || !speed || (reduced.matches&&!explicitMotion);
    battle.syncAnimation();
  }
  reduced.addEventListener("change",()=>{explicitMotion=false;syncMotion()});
  window.addEventListener("sky-design", ({detail:s}) => {
    speed = (s.speed ?? 100) / 100;
    if (battle.sceneSeed !== s.seed || battle.density !== s.density) {
      battle.sceneSeed = s.seed;
      battle.density = s.density;
      battle.reset();
    }
    syncMotion();
  });
  window.addEventListener("orbit-motion", e => { motion = !!e.detail; syncMotion(); });
  window.addEventListener("orbit:studio-interaction", e => {battle.studioInteracting=e.detail; battle.syncAnimation()});
  let away=0;
  const saveMarket=()=>battle.market.save(battle.paused?0:speed*pace);
  window.addEventListener('pagehide',saveMarket);
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){away=Date.now();saveMarket()}
    else if(away){
      if(!battle.paused)battle.market.advance((Date.now()-away)/1000*speed*pace);
      away=0;battle.update(0);battle.draw();
    }
    battle.syncAnimation();
  });
  window.addEventListener("book-focus",e => {battle.inspecting=e.detail; battle.syncAnimation()});
})();

});
;
document.addEventListener("DOMContentLoaded",()=>{
(() => {
  const byID=id=>document.getElementById(id);
  const api=window.galaxy, enter=byID("atlas-open"),back=byID("atlas-back"),close=byID("atlas-home");
  if(!api){enter.hidden=true;return}
  const page=document.querySelector(".page"), controls=byID("atlas-controls"), info=byID("atlas-world"), choices=byID("atlas-choices");
  enter.onclick=()=>api.overview();
  back.onclick=()=>api.back();
  close.onclick=()=>api.home();
  for(const w of api.worlds){
    const b=document.createElement("button");
    b.textContent=w.name;b.type="button";b.onclick=()=>api.focus(w.id);
    choices.append(b);
  }
  let active=false,previous=null,keyboard=false;
  document.addEventListener("keydown",()=>{keyboard=true},true);
  document.addEventListener("pointerdown",()=>{keyboard=false},true);
  document.addEventListener("wheel",()=>{keyboard=false;const focus=document.activeElement;if(focus?.closest?.("#atlas-nav,#atlas-choices"))focus.blur();}, {passive:true,capture:true});
  const tools=byID('sky-tools'),log=byID('fleet-log'),next=byID('next-ship');
  const label=(el,text)=>{if(el.textContent!==text)el.textContent=text};
  let timer,selected=null;
  function refresh(){
    if(!active||document.hidden||document.body.classList.contains('wallpaper'))return;
    const {ship,paused,port,zoom}=api.status();
    label(byID('sky-pause'),paused?'Play':'Pause');
    if(port){
      const state=api.state();
      label(info.querySelector('div'),state.trade+'   /   '+port.stock+' t of '+port.goods+' in storage');
      label(byID('recenter'),Number(zoom.toFixed(1))+'×');
    }
    log.hidden=!ship;
    label(next,ship?'Next ship':'Follow ship');
    if(ship){
      selected=ship.id;
      label(log.querySelector('strong'),ship.name+'   /   '+ship.from+' → '+ship.to);
      const eta=ship.arrived?'Docked':paused?'Paused':ship.seconds+' s to arrival';
      label(log.querySelector('span'),ship.qty+' t of '+ship.cargo+'   /   '+eta);
      label(byID('dock'),'Visit '+ship.to);
    }
  }
  function follow(){
    const state=api.state();
    const jobs=api.traffic(),local=jobs.filter(j=>j.from===state.name||j.to===state.name);
    const list=local.length?local:jobs;
    if(!list.length)return;
    const prior=list.findIndex(j=>j.id===selected);
    const ship=prior<0?list.reduce((a,b)=>Math.abs(a.progress-.3)<Math.abs(b.progress-.3)?a:b):list[(prior+1)%list.length];
    selected=ship.id;api.track(selected);refresh();
  }
  next.onclick=follow;
  byID('untrack').onclick=()=>{api.track(null);selected=null;refresh();next.focus()};
  byID('dock').onclick=()=>{const ship=api.status().ship;if(ship)api.focus(ship.dest)};
  byID('sky-pause').onclick=()=>{api.pause(!api.status().paused);refresh()};
  byID('mono').onclick=()=>byID('mono').setAttribute('aria-pressed',String(document.body.classList.toggle('mono-sky')));
  const zoomBy=factor=>{api.zoom(api.zoomValue()*factor);refresh()};
  byID('closer').onclick=()=>zoomBy(1.6);
  byID('farther').onclick=()=>zoomBy(1/1.6);
  byID('recenter').onclick=()=>api.focus(api.state().id);
  function wallpaper(on){
    document.body.classList.toggle('wallpaper',on);
    if(!on)refresh();
  }
  byID('clear-sky').onclick=()=>wallpaper(true);
  byID('battle').addEventListener('click',()=>wallpaper(false));
  window.addEventListener('galaxy-trade',refresh);
  function show(){
    const s=api.state(),on=s.mode!=="home";
    if(on&&!active)previous=document.activeElement;
    active=on;
    clearInterval(timer);
    tools.hidden=!on;log.hidden=true;
    document.body.classList.remove('wallpaper');
    if(on)timer=setInterval(refresh,500);
    if(/^https?:$/.test(location.protocol)&&!document.body.hasAttribute('data-studio')){
      const url=new URL(location.href);
      if(on)url.searchParams.set('sky',s.id||'map');else url.searchParams.delete('sky');
      if(url.href!==location.href)history.replaceState(history.state,'',url);
    }
    page.inert=on;
    document.body.classList.toggle("exploring",on);
    enter.hidden=on;
    controls.hidden=!on;back.hidden=s.mode!=="world";
    choices.hidden=s.mode!=="map";
    info.hidden=s.mode!=="world";

    info.querySelector("h2").textContent=s.name||"";
    info.querySelector("p").textContent=s.description;
    refresh();

    if(keyboard){if(on)(back.hidden?close:back).focus({preventScroll:true});else if(previous?.isConnected)(previous===document.body?enter:previous).focus({preventScroll:true});}
    else if(document.activeElement?.closest?.("#atlas-nav,#atlas-choices,.page"))document.activeElement.blur();
  }
  window.addEventListener("galaxy-change",show);

  document.addEventListener("keydown",event=>{
    if(event.ctrlKey||event.metaKey||event.altKey||event.repeat||document.querySelector("dialog[open]")||
      event.target.closest("input,textarea,select,[contenteditable]"))return;
    if(document.body.classList.contains('wallpaper')){
      if(['Escape','w','W'].includes(event.key)){event.preventDefault();wallpaper(false)}
      return;
    }
    if(event.key.toLowerCase()==='w'){event.preventDefault();wallpaper(true);return}
    if(active&&api.state().id){
      const dir={ArrowLeft:[-32,0],ArrowRight:[32,0],ArrowUp:[0,-32],ArrowDown:[0,32]}[event.key];
      if(dir){event.preventDefault();api.turn(...dir);return}
      if(['+','=','-'].includes(event.key)){event.preventDefault();zoomBy(event.key==='-'?1/1.5:1.5);return}
    }
    if(event.key==="Escape"&&active){event.preventDefault();api.back()}
    if(event.key.toLowerCase()==="g"){event.preventDefault();active?api.home():api.overview()}
  });
  const params=new URL(location.href).searchParams;
  const target=params.has('book')?null:params.get('sky');
  if(target==='map')api.overview();
  else if(api.worlds.some(w=>w.id===target))api.focus(target);
  else show();
})();

});
