'use strict';
const $=id=>document.getElementById(id),canvas=$('chart'),ctx=canvas.getContext('2d');
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),tau=Math.PI*2;
const params=new URLSearchParams(location.search);
const currentDay=new Date().toISOString().slice(0,10);
const day=/^\d{4}-\d{2}-\d{2}$/.test(params.get('day'))?params.get('day'):currentDay;
const courses=[...Flight.levels.map((_,i)=>Flight.rescueCourse(i)),Flight.daily(day)];
let savedPod=false;
let mission,ship,forecast,mode,background,record,angle,power,run,burn=0,tick,accumulator,last,raf,ghost=false;
const key=()=> 'orbital:v1:'+(mission.day||mission.name);
const colors=['#8ebad7','#eab087','#a3c6b5','#ce9c7d','#9da7cb','#d2ad89'];
function circle(c,x,y,r,color,fill=false){
  c.beginPath();c.arc(x,y,r,0,tau);
  if(fill){c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.stroke()}
}
function planet(c,x,y,r,mu,index){
  const tone=colors[(index+Number($('level').value))%colors.length];
  const halo=c.createRadialGradient(x,y,r*.92,x,y,r*1.25);
  halo.addColorStop(0,tone+'60');halo.addColorStop(1,tone+'00');
  circle(c,x,y,r*1.25,halo,true);
  for(const factor of [1.32,1.73,2.38]){
    c.setLineDash([2,6]);circle(c,x,y,r*factor,tone+'42');c.setLineDash([]);
  }
  const size=Math.ceil(r*3.5),tile=document.createElement('canvas');
  tile.width=tile.height=size;
  const g=tile.getContext('2d'),image=g.createImageData(size,size),data=image.data;
  const rgb=tone.match(/\w\w/g).map(t=>parseInt(t,16));
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const u=i/size*2-1,v=j/size*2-1,z=Math.sqrt(1-u*u-v*v);
    if(!(z>=0))continue;
    const k=4*(j*size+i),lon=Math.atan2(u,z),lat=Math.asin(v);
    const ripple=Math.sin(6*lon+lat*3)*.07+Math.sin(17*lon+lat*15)*.024;
    const band=lat*44-lon*3+ripple*20;
    const texture=.77+.13*Math.cos(band)+.09*Math.sin(band*2.7)+.07*Math.sin(lon*79+lat*113);
    const light=Math.max(0,-.72*u-.54*v+.36*z);
    const grain=(Math.sin(i*337+j*173)*4157%1)*.056;
    const value=(.07+light*texture+grain)+Math.pow(1-z,4)*.36;
    for(let b=0;b<3;b++)data[k+b]=rgb[b]*value+4+b*3;
    data[k+3]=255;
  }
  g.putImageData(image,0,0);c.drawImage(tile,x-r,y-r,2*r,2*r);
  circle(c,x,y,r,tone+'8f');
}
function prepare(){
  const ratio=Math.min(2,window.devicePixelRatio||1);
  canvas.width=960*ratio;canvas.height=540*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);
  background=document.createElement('canvas');background.width=canvas.width;background.height=canvas.height;
  const c=background.getContext('2d');c.scale(ratio,ratio);
  c.fillStyle='#060b13';c.fillRect(0,0,960,540);
  let seed=8736;
  function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<1500;i++){
    const x=noise()*960,y=noise()*540,size=noise()**5*1.6+.5;
    c.fillStyle='rgba(185,211,235,'+(.14+noise()*.61)+')';c.fillRect(x,y,size,size);
  }
  for(let y=30;y<540;y+=60)for(let x=30;x<960;x+=60){
    c.fillStyle='#314358';c.fillRect(x-2,y,5,1);c.fillRect(x,y-2,1,5);
  }
  mission.bodies.forEach((b,i)=>planet(c,...b,i));
  const [tx,ty]=mission.target;
  circle(c,tx,ty,mission.r,'#ffcb7a');circle(c,tx,ty,mission.r-4,'#ffce821f',true);
  circle(c,tx,ty,3,'#ffce82',true);
  c.fillStyle='#ffce82';c.font=canvas.clientWidth<540?'24px monospace':'15px monospace';c.textAlign='center';
  c.fillText('BEACON',tx,ty-mission.r-13);
  c.fillStyle='#a4b9ce';c.textAlign='left';c.fillText(mission.day||'FLIGHT  0'+(1+Number($('level').value)),22,36);
  circle(c,...mission.start,17,'#90dcd676');
}
function draw(){
  ctx.drawImage(background,0,0,960,540);
  if(mission.pod&&!ship.rescued){
    const [x,y]=mission.pod;
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);
    ctx.strokeStyle='#97f9cc';ctx.lineWidth=2;ctx.strokeRect(-10,-10,20,20);
    ctx.fillStyle='#97f9cc';ctx.fillRect(-5,-5,10,10);ctx.restore();
    circle(ctx,x,y,19,'#9bffcb55');
  }
  if(mode==='fly'||mode==='paused'){
    const future={...ship};
    ctx.fillStyle='#c3f1e7a0';
    for(let i=0;i<420&&!future.result;i++){
      Flight.step(future,mission);
      if(i%9===0)ctx.fillRect(future.x-1,future.y-1,2.4,2.4);
    }
  }
  const trail=mode==='aim'?forecast.points:run.path;
  ctx.fillStyle=mode==='aim'?'#9fe6d9':'#8fc9de';
  let prev=null;
  for(const pt of trail){
    if(prev&&Math.hypot(pt[0]-prev[0],pt[1]-prev[1])<8)continue;
    ctx.fillRect(pt[0]-1.25,pt[1]-1.25,2.5,2.5);prev=pt;
  }
  const s=ship;
  ctx.save();ctx.translate(s.x,s.y);ctx.rotate(Math.atan2(s.vy,s.vx));
  ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(-9,-7);ctx.lineTo(-5,0);ctx.lineTo(-9,7);ctx.closePath();
  ctx.fillStyle='#f6faf8';ctx.fill();
  ctx.fillStyle='#35576a';ctx.fillRect(-3,-1.7,7,3.4);
  if(burn&&mode==='fly'){
    ctx.rotate(burn===-1?Math.PI:Math.abs(burn)===2?Math.sign(burn)*Math.PI/2:0);
    ctx.fillStyle='#ffb765';ctx.fillRect(-21,-2,14,4)
  }
  ctx.restore();
  const note=!mission.pod?'Daily flight · '+day:
    ship.rescued?(ship.result==='Contact'?'Crew delivered':'Crew aboard'):(savedPod?'Rescue complete':'Optional rescue · Collect the green capsule');
  if($('rescue').textContent!==note)$('rescue').textContent=note;
  $('velocity').textContent=Math.round(Math.hypot(s.vx,s.vy))+' u/s';
  $('reserve').textContent=s.fuel.toFixed(1);
  $('clock').textContent=s.t.toFixed(2)+' s';
  $('range').textContent=Math.round(Math.hypot(s.x-mission.target[0],s.y-mission.target[1]))+' u';
}
function controls(){
  $('angle').disabled=$('power').disabled=mode!=='aim';
  $('burn').hidden=mode!=='fly'||ghost;
  $('launch').textContent={aim:'Launch',fly:'Pause',paused:'Resume',done:ship.result==='Contact'?'Next flight':'Retry'}[mode];
  $('help').textContent=mode==='done'?(ship.result==='Contact'?'Try a slower launch to beat your best, or move to the next flight.':'Reset to adjust your path. Try a slower launch for a tighter curve.'):ghost?'Replaying your best flight. Reset to take control.':mode==='aim'?'Drag on the chart to aim. Dots show your path without engine burns.':'Steer with ← →. Use ↑ for thrust and ↓ to brake.';
  $('replay').hidden=!record||mode==='fly'||mode==='paused';
  $('best').textContent=record?record.score.toFixed(1):'—';
}
function aim(){
  angle=+$('angle').value;power=+$('power').value;
  $('deg').textContent=angle+'°';$('speed').textContent=power+' u/s';
  ship=Flight.launch(angle,power);forecast=Flight.trace(mission,angle,power);
  $('status').textContent=forecast.end.result==='Contact'?'Intercept predicted at '+forecast.end.t.toFixed(2)+' s.':
    forecast.end.result==='Impact'?'Collision predicted. Change heading or speed.':'Adjust the course until it crosses the beacon.';
  draw();
}
function reset(){
  cancelAnimationFrame(raf);mode='aim';burn=0;ghost=false;tick=accumulator=0;
  aim();controls();
}
function select(i){
  i=(i+courses.length)%courses.length;
  mission=courses[i];$('level').value=i;record=null;savedPod=false;
  try{savedPod=localStorage.getItem(key()+':rescue')==='1'}catch{}
  try{
    const v=JSON.parse(localStorage.getItem(key()));
    if(v&&Number.isFinite(v.score)&&Number.isFinite(v.angle)&&Number.isFinite(v.power)&&Array.isArray(v.burns))record=v;
  }catch{}
  $('angle').value=[16,-20,12,-10,11,0][i];$('power').value=175;
  prepare();reset();
}
function finish(){
  mode='done';burn=0;
  const won=ship.result==='Contact';
  let note=won?'Contact in '+ship.t.toFixed(2)+' s. '+ship.fuel.toFixed(1)+' fuel left.':ship.result+'. Adjust and try again.';
  if(won&&ship.rescued&&!ghost){
    savedPod=true;note+=' Crew delivered.';
    try{localStorage.setItem(key()+':rescue','1')}catch{}
  }
  if(won&&!ghost&&(!record||ship.fuel>record.score)){
    record={score:ship.fuel,angle,power,burns:run.burns};
    try{localStorage.setItem(key(),JSON.stringify(record));note+=' Personal best.'}catch{}
  }
  $('status').textContent=note;controls();
}
function frame(now){
  if(mode!=='fly')return;
  accumulator+=Math.min(.1,(now-last)/1000);last=now;
  while(accumulator>=Flight.dt&&!ship.result){
    const command=ghost?run.burns[tick]||0:burn;
    if(!ghost)run.burns.push(command);
    Flight.step(ship,mission,command);tick++;accumulator-=Flight.dt;
    if(tick%4===0)run.path.push([ship.x,ship.y]);
  }
  draw();
  if(ship.result)finish();else raf=requestAnimationFrame(frame);
}
function launch(){
  if(mode==='done'){
    if(ship.result==='Contact')select(+$('level').value+1);else reset();
    return;
  }
  if(mode==='fly'){
    cancelAnimationFrame(raf);burn=0;mode='paused';$('status').textContent='Flight paused.';controls();return;
  }
  if(mode==='aim')run={path:[mission.start],burns:ghost?record.burns:[]};
  mode='fly';last=performance.now();$('status').textContent=ghost?'Replay in progress.':'In flight.';
  controls();raf=requestAnimationFrame(frame);
}
courses.forEach((course,i)=>$('level').add(new Option((i<5?'0'+(i+1)+'   ':'')+course.name,i)));
$('level').onchange=()=>select(+$('level').value);
$('prev').onclick=()=>select(+$('level').value-1);
$('next').onclick=()=>select(+$('level').value+1);
$('angle').oninput=$('power').oninput=aim;
$('launch').onclick=launch;$('reset').onclick=reset;
$('replay').onclick=()=>{reset();$('angle').value=record.angle;$('power').value=record.power;aim();ghost=true;launch()};
$('share').onclick=async()=>{
  const url=new URL(location.href);url.search='';url.searchParams.set('flight',Number($('level').value)+1);
  if(mission.day)url.searchParams.set('day',mission.day);
  try{await navigator.clipboard.writeText(url.href);$('share').textContent='Copied';setTimeout(()=>$('share').textContent='Copy flight link',1700)}catch{prompt('Flight link',url.href)}
};
function point(e){
  if(mode!=='aim')return;
  const box=canvas.getBoundingClientRect(),dx=(e.clientX-box.left)*960/box.width-104,dy=294-(e.clientY-box.top)*540/box.height;
  $('angle').value=Math.round(Math.atan2(dy,dx)*360/Math.PI)/2;
  $('power').value=Math.hypot(dx,dy)*.64;aim();
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);point(e)};
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))point(e)};
for(const [id,value] of [['fast',1],['slow',-1],['port',-2],['starboard',2]]){
  $(id).onpointerdown=e=>{e.preventDefault();$(id).setPointerCapture(e.pointerId);burn=value};
  $(id).onlostpointercapture=$(id).onpointercancel=$(id).onpointerup=()=>burn=0;
}
const jets={ArrowUp:1,ArrowDown:-1,ArrowLeft:-2,ArrowRight:2};
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return;
  if(e.code==='KeyR'){reset();return}
  if(e.code==='Space'&&!e.target.closest('button,select')){e.preventDefault();if(!e.repeat)launch()}
  if(mode==='fly'&&!ghost&&jets[e.key]&&!e.target.closest('select')){e.preventDefault();burn=jets[e.key]}
});
document.addEventListener('keyup',e=>{if(jets[e.key]===burn)burn=0});
window.addEventListener('blur',()=>{burn=0;if(mode==='fly')launch()});
window.addEventListener('resize',()=>{prepare();draw()});
const initial=Number(params.get('flight'));
select(Number.isInteger(initial)&&initial>=1&&initial<=courses.length?initial-1:0);
