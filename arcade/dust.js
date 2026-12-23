'use strict';
const $=id=>document.getElementById(id);
const view=$('belt'),c=view.getContext('2d'),key='dx:dust:best:1';
let s=Belt.create(),mode='ready',best=0,last,acc=0,frameId,ratio=1,pointer=null;
try{best=Number(localStorage.getItem(key))||0}catch{}
const keys=new Set(),tau=2*Math.PI;
const sky=document.createElement('canvas');
function resize(){
  ratio=Math.min(2,window.devicePixelRatio||1);
  view.width=sky.width=Math.round(960*ratio);
  view.height=sky.height=Math.round(540*ratio);
  c.setTransform(ratio,0,0,ratio,0,0);
  const a=sky.getContext('2d');a.scale(ratio,ratio);
  const gradient=a.createLinearGradient(0,0,200,540);
  gradient.addColorStop(0,'#090e19');gradient.addColorStop(.64,'#262437');gradient.addColorStop(1,'#b15440');
  a.fillStyle=gradient;a.fillRect(0,0,960,540);
  for(let i=0;i<900;i++){
    a.fillStyle=i%8?'#dceaff52':'#fff4c2';
    a.fillRect(i*337%960,(i*2789+i*i*31)%541,1+i%3*.45,1.3);
  }
  a.save();a.translate(725,355);a.rotate(-.27);
  const sun=a.createLinearGradient(0,-194,0,160);
  sun.addColorStop(0,'#ffd3a1');sun.addColorStop(.44,'#ec7554');sun.addColorStop(1,'#973d39');
  a.beginPath();a.arc(0,0,193,0,tau);a.clip();
  a.fillStyle=sun;a.fillRect(-194,-194,388,388);
  for(let j=0;j<90;j++){
    a.fillStyle=j%3?'#3e213920':'#ffe6b729';
    a.fillRect(-194,j*4.4-194,388,1+Math.sin(j)*1.5);
  }
  a.restore();
  for(let k=0;k<3;k++){
    a.fillStyle=['#813d40','#492639','#241d2a'][k];
    a.beginPath();a.moveTo(0,540);
    for(let x=0;x<=970;x+=6)a.lineTo(x,445+k*37+28*Math.sin(x/83+k)+17*Math.cos(x/27+k)+7*Math.cos(x/6));
    a.lineTo(970,540);a.fill();
  }
  draw();
}
function polygon(pts,fill,stroke){
  c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.closePath();
  c.fillStyle=fill;c.fill();
  if(stroke){c.lineWidth=2;c.strokeStyle=stroke;c.stroke()}
}
function rock(b){
  c.save();c.translate(b.x,b.y);c.rotate(b.a);
  if(b.ore){
    c.fillStyle='#78f9e52e';c.beginPath();c.arc(0,0,26,0,tau);c.fill();
    polygon([[0,-16],[11,0],[0,16],[-11,0]],'#88ffe2','#fff');
  }else{
    const poly=[];
    for(let i=0;i<10;i++){
      const a=i*tau/10,r=b.r*(1+.085*Math.sin(i*17+b.y));
      poly.push([r*Math.cos(a),r*Math.sin(a)]);
    }
    polygon(poly,'#191a28','#fac4a2');
    for(let i=0;i<10;i++){
      polygon([poly[i],poly[(i+1)%10],[(i<5?.19:-.25)*b.r,0]],
        ['#282434','#282434','#312a3b','#403445','#30293b','#493747','#916050','#755044','#493747','#272333'][i]);
    }
  }
  c.restore();
}
function draw(){
  c.drawImage(sky,0,0,960,540);
  for(let i=0;i<85;i++){
    c.fillStyle=i%4?'#ffe9d250':'#fff6dc90';
    c.fillRect(960-((i*73+s.travel*(.16+.1*(i%5)))%990),i*179%540,2+i%8,1.2);
  }
  if(mode==='ready'){
    rock({x:780,y:90,r:65,a:.5});rock({x:572,y:427,r:46,a:2});
    rock({x:362,y:188,r:13,a:0});
  }
  for(const b of s.rocks)rock(b);
  for(const p of s.bursts){c.fillStyle=p.color;c.fillRect(p.x,p.y,p.life*12,p.life*8)}
  c.save();c.translate(Belt.X,s.y);c.rotate(s.vy*.00061);
  if(s.shield){
    c.beginPath();c.arc(0,0,32,0,tau);c.strokeStyle='#9fffe9';c.lineWidth=3;c.stroke();
    c.fillStyle='#7bf4db55';c.fill();
  }
  if(!s.dead){
    polygon([[-14,-5],[-(s.shield?134:45)-9*Math.sin(s.t*53),0],[-14,5]],s.shield?'#94ffdf':'#ff8452');
    polygon([[26,0],[-21,-15],[-13,0],[-21,15]],'#fff9e2','#221d29');
    polygon([[13,0],[-8,-5],[-4,0],[-8,5]],'#1c344b');
    polygon([[24,1],[-20,14],[-12,5]],'#e67556');
  }
  c.restore();
  if(mode!=='run'){
    c.fillStyle='#08091638';c.fillRect(0,0,960,540);
    c.textAlign='center';c.fillStyle='#fff7e6';c.shadowColor='#080c11';c.shadowBlur=15;
    c.font='italic 78px Georgia, serif';
    c.fillText(mode==='ready'?'Dust Run':mode==='paused'?'Paused':Math.floor(s.points)+' points',480,265);
    c.font='23px monospace';
    c.fillText(mode==='dead'?'TAP TO RETRY':mode==='paused'?'TAP TO RESUME':'TAP TO FLY',480,321);
    c.shadowBlur=0;
  }
  for(const [id,value] of Object.entries({score:Math.floor(s.points),multi:'×'+s.combo,
    charge:s.cool?s.cool.toFixed(1)+' s':'Ready',record:best})){
    if($(id).textContent!==String(value))$(id).textContent=value;
  }
  $('dash').disabled=mode!=='run'||s.cool>0;
}
function state(next){
  mode=next;cancelAnimationFrame(frameId);keys.clear();pointer=null;s.aim=null;
  $('play').textContent={ready:'Start run',run:'Pause',paused:'Resume',dead:'Retry'}[mode];
  let msg={ready:'Ready',run:'Drag or use ↑ ↓',paused:'Flight paused',dead:'Hull lost'}[mode];
  if(mode==='dead'&&Math.floor(s.points)>best){
    best=Math.floor(s.points);msg='New best · '+best;
    try{localStorage.setItem(key,best)}catch{}
  }
  $('result').textContent=msg;draw();
  if(mode==='run'){last=performance.now();acc=0;frameId=requestAnimationFrame(frame)}
}
function frame(now){
  acc+=Math.min(.1,(now-last)/1000);last=now;
  const axis=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'));
  while(acc>=Belt.dt&&!s.dead){Belt.step(s,axis);acc-=Belt.dt}
  if(s.dead)return state('dead');
  draw();frameId=requestAnimationFrame(frame);
}
function start(){s=Belt.create();state('run')}
function toggle(){
  if(mode==='dead'||mode==='ready')start();
  else state(mode==='run'?'paused':'run');
}
$('play').onclick=toggle;
$('dash').onclick=()=>{if(mode==='run')Belt.dash(s)};
view.onpointerdown=e=>{
  if(pointer!==null)return;
  if(mode!=='run')toggle();
  pointer=e.pointerId;view.setPointerCapture(pointer);
  view.focus({preventScroll:true});s.aim=s.y;
  let previous=e.clientY;
  view.onpointermove=move=>{
    if(pointer!==move.pointerId)return;
    s.aim=Math.min(524,Math.max(16,(s.aim??s.y)+1.35*(move.clientY-previous)*540/view.getBoundingClientRect().height));
    previous=move.clientY;
  };
};
view.onlostpointercapture=view.onpointercancel=view.onpointerup=e=>{
  if(pointer===e.pointerId){s.aim=null;pointer=null}
};
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.closest('summary'))return;
  if(['ArrowUp','ArrowDown','KeyS','KeyW'].includes(e.code)){
    e.preventDefault();s.aim=null;keys.add(e.code);return;
  }
  if(e.code==='Space'){
    e.preventDefault();if(!e.repeat){if(mode==='run')Belt.dash(s);else toggle()}
  }
  if(!e.repeat&&e.code==='KeyP')toggle();
  if(!e.repeat&&e.code==='KeyR')start();
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{if(mode==='run')state('paused')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run')state('paused')});
window.addEventListener('resize',resize);
resize();
