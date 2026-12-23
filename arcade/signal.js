'use strict';
const $=id=>document.getElementById(id),canvas=$('scope'),c=canvas.getContext('2d');
const ratio=Math.min(2,window.devicePixelRatio||1);
canvas.width=960*ratio;canvas.height=510*ratio;c.scale(ratio,ratio);
const levels=Radio.levels,key='signal-lost:completed:v1';
let racing=false,start=0,best=0;
let index,level,decoded='',done=false,packet,rx,audio,source,gain,hints=0,finished=0;
try{finished=Number(localStorage.getItem(key))&31}catch{}
const x=f=>32+f*1.75;
function line(ax,ay,bx,by,color,width=1){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke();
}
function text(str,x,y,color='#9bb4bf',align='left'){
  c.font=canvas.clientWidth<540?'26px monospace':'16px monospace';c.textAlign=align;c.fillStyle=color;c.fillText(str,x,y);
}
function plot(f,width){
  c.fillStyle='#050b10';c.fillRect(0,0,960,510);
  const a=x(f-width/2),b=x(f+width/2);
  c.fillStyle='#123333';c.fillRect(a,53,b-a,209);
  for(let i=0;i<=512;i+=16){
    const color=i%64===0?'#254149':'#10262d';
    line(x(i),53,x(i),262,color);line(x(i),340,x(i),484,color);
    if(!(i%(canvas.clientWidth<540?128:64)))text(i,x(i),289,'#8ba4b3','center');
  }
  for(let y=62;y<=262;y+=40)line(32,y,928,y,'#17333a');
  for(let y=340;y<=484;y+=24)line(32,y,928,y,y===412?'#39606a':'#17333a');
  text('01   SPECTRUM     /     Hz',32,32);
  text('02   FILTERED WAVE     /     125 ms',32,321);
  text(rx.locked?'LOCKED':'SEARCHING',928,32,rx.locked?'#94efd4':'#ffc779','right');
  line(x(f),53,x(f),262,'#ffcb8c',1.5);
  for(let k=1;k<512;k++){
    const amp=rx.mag[k],y=262-184*Math.sqrt(amp/1.25);
    line(x(k),262,x(k),y,Math.abs(k-f)<=width/2?'#9cf8df':'#79a3ba',1.5);
    if(amp>.6&&!(canvas.clientWidth<540&&amp>1.1))text(k,x(k),y-6,'#cbe2ed','center');
  }
  c.beginPath();c.strokeStyle='#92e5cc';c.lineWidth=1.6;
  for(let i=0;i<128;i++){
    const y=412-Math.min(69,Math.max(-69,rx.wave[i]*32));
    if(i===0)c.moveTo(32,y);else c.lineTo(32+i*896/127,y);
  }
  c.stroke();
}
function stop(){
  if(source){source.stop();source.disconnect();source=null}
}
function listen(){
  if(!audio||$('sound').getAttribute('aria-pressed')!=='true')return;
  stop();
  // One-second periodic block at native audio rate, interpolated from the filtered waveform.
  const buffer=audio.createBuffer(1,audio.sampleRate,audio.sampleRate),y=buffer.getChannelData(0);
  for(let i=0;i<y.length;i++){
    const p=i*1024/y.length,k=Math.floor(p);
    y[i]=(rx.wave[k]*(1-(p-k))+rx.wave[(k+1)%1024]*(p-k))*.18;
  }
  source=audio.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(gain);source.start();
}
function mute(){
  stop();$('sound').textContent='Listen';$('sound').setAttribute('aria-pressed','false');
}
$('sound').onclick=async()=>{
  if(source){mute();return}
  try{
    if(!audio){audio=new AudioContext();gain=audio.createGain();gain.gain.value=.16;gain.connect(audio.destination)}
    await audio.resume();$('sound').setAttribute('aria-pressed','true');$('sound').textContent='Mute';listen();
  }catch{mute();$('sound').textContent='Audio unavailable'}
};
function updateSettings(){
  const f=+$('frequency').value,w=+$('width').value,p=+$('phase').value;
  $('hz').textContent=f+' Hz';$('bw').textContent=w+' Hz';$('degrees').textContent=p+'°';
  rx=Radio.receive(packet,f,w,p);
  plot(f,w);
  const phaseError=Math.round(Math.acos(Math.max(-1,Math.min(1,rx.alignment)))*180/Math.PI);
  const note=done?'Transmission recovered.':rx.locked?'Locked. Hold steady.':
    !rx.carrier?(rx.mag[f]>1.1?'Interference. Try the peak with smaller neighbours.':'Centre the dial on the carrier peak.'):
    rx.interference?'Another transmitter is inside your filter. Reduce bandwidth.':
    w<32?'Data tones are clipped. Widen the band.':'Phase error about '+phaseError+'°. Adjust toward zero.';
  if($('feedback').textContent!==note)$('feedback').textContent=note;
}
function readout(){
  const percent=Math.round(decoded.length/level.message.length*100);
  $('percent').textContent=percent+'%';
  $('progress').firstElementChild.style.width=percent+'%';
  $('message').textContent=decoded+(done?'':'_');
  $('packets').textContent=done?'Transmission recovered':'Receiving  '+decoded.length+' / '+level.message.length;
  $('count').textContent=finished.toString(2).split('1').length-1+' / 5 recovered';
  $('end').hidden=finished!==31;
  for(const id of ['up','down','frequency','width','phase'])$(id).disabled=done;
  $('hint').textContent=done?(finished===31?'Visit Survey':'Next signal'):'Hint';
}
function tick(){
  if(document.hidden||done||!rx.locked)return;
  if(rx.locked){
    decoded+=rx.character;
    if(decoded.length===level.message.length){
      if(decoded===level.message){
        done=true;finished|=1<<index;
        if(racing){
          const elapsed=(performance.now()-start)/1000;
          if(!hints&&(!best||elapsed<best)){
            best=elapsed;
            try{localStorage.setItem('dx:radio:'+index,String(best))}catch{}
          }
          $('time').textContent=elapsed.toFixed(1)+' s'+(hints?' · practice':elapsed===best?' · best':'');
        }
        try{localStorage.setItem(key,finished)}catch{}
        mute();
      }else decoded='';
    }
    readout();
  }
  if(done){updateSettings();return}
  if(racing){
    const next=Radio.hop(levels[index],decoded.length);
    if(next.part!==level.part){
      $('guide').textContent='Carrier moved. Find the new peak and match its phase.';
      hints=hints?1:0;stop();
    }
    level=next;
  }
  packet=Radio.transmit(level,decoded.length);
  updateSettings();
  if(!rx.locked)listen();
}
function choose(n){
  mute();index=(n+5)%5;level=levels[index];$('channel').value=index;
  hints=0;decoded='';done=false;
  start=performance.now();best=0;
  if(racing){
    level=Radio.hop(level,0);
    try{best=Number(localStorage.getItem('dx:radio:'+index))||0}catch{}
  }
  $('time').textContent=racing?'0.0 s':'Story mode';
  $('frequency').value=96;$('phase').value=0;$('width').value=index?126:64;
  $('filter').hidden=!racing&&index===0;$('phaseBox').hidden=!racing&&index<2;
  $('guide').textContent=[
    'Tap the tallest peak, then use + or − to tune by one hertz.',
    'Find the carrier with seven small neighbours. Keep them inside the shaded band.',
    'The receiver has lost its phase reference. Align it after filtering.',
    'Two nearby transmitters crowd the channel. Reject both without cutting the message.',
    'The crew has one last narrow channel. Recover every message to open their location.'
  ][index];
  if(racing)$('guide').textContent='Follow two frequency jumps. Retune the phase after each one.'+(best?' Best '+best.toFixed(1)+' s.':'');
  packet=Radio.transmit(level,0);updateSettings();readout();
}
for(const id of ['frequency','phase','width'])$(id).oninput=()=>{updateSettings();listen()};
levels.forEach((v,i)=>$('channel').add(new Option('0'+(i+1)+'   '+v.name,i)));
$('channel').onchange=()=>choose(+$('channel').value);
$('prev').onclick=()=>choose(index-1);$('next').onclick=()=>choose(index+1);
$('retry').onclick=()=>choose(index);
$('trial').onclick=()=>{
  racing=!racing;
  $('trial').setAttribute('aria-pressed',String(racing));
  $('trial').textContent=racing?'Back to story':'Time trial';
  choose(index);
};
$('hint').onclick=()=>{
  if(done){
    if(finished===31){location.href=$('end').href;return}
    let n=index+1;while(finished&(1<<(n%5)))n++;choose(n);return;
  }
  const clues=['Tune to '+level.f+' Hz.','Keep a bandwidth of 34 Hz.','Match the phase at '+level.phase+'°.'];
  $('guide').textContent=clues.slice(0,Math.min(++hints,racing?3:index===0?1:index===1?2:3)).join(' ');
};
function tune(f){
  $('frequency').value=Math.round(f);updateSettings();listen();
}
$('up').onclick=()=>tune(+$('frequency').value+1);
$('down').onclick=()=>tune(+$('frequency').value-1);
function point(e){
  if(done)return;
  const rect=canvas.getBoundingClientRect();
  const raw=((e.clientX-rect.left)*960/rect.width-32)/1.75;
  let f=Math.round(raw);
  for(let k=f-4;k<=f+4;k++)if(rx.mag[k]>.6){f=k;break}
  tune(f);
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);point(e)};
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))point(e)};
window.addEventListener('pagehide',mute);
document.addEventListener('visibilitychange',()=>{if(document.hidden)mute()});
choose(Math.max(0,levels.findIndex((_,i)=>!(finished&(1<<i)))));
window.addEventListener('resize',updateSettings);
setInterval(()=>{
  if(racing&&!done&&!document.hidden)$('time').textContent=((performance.now()-start)/1000).toFixed(1)+' s';
  tick();
},105);
