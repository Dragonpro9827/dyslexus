'use strict';
// Logical coordinates are independent of pixel density. The corridor generator
// constrains the distance between successive safe lanes even at maximum speed.
const Belt=(()=>{
  const dt=1/120,X=150;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  function create(random=Math.random){
    return {random,t:0,y:270,vy:0,aim:null,rocks:[],bursts:[],points:0,combo:1,
      chain:0,shield:0,cool:0,dead:false,travel:0,wave:0,lane:270,next:0};
  }
  function dash(s){
    if(s.dead||s.cool>0)return false;
    s.shield=.42;s.cool=2.42;return true;
  }
  function burst(s,b,color){
    for(let i=0;i<11;i++){
      const a=i*2.4,v=70+i*11;
      s.bursts.push({x:b.x,y:b.y,vx:v*Math.cos(a)-65,vy:v*Math.sin(a),life:.42,color});
    }
  }
  function wave(s){
    const R=s.random,n=++s.wave;
    const add=(y,r,ore=false)=>s.rocks.push({x:1020,y,r,ore,waveNumber:n,a:R()*6,turn:R()*1.8-.9});
    const gap=Math.max(52,100-n*1.35);
    s.lane=clamp(s.lane+(R()-.5)*310,70,470);
    const gate=n%5===0;
    for(const dir of [-1,1]){
      let edge=s.lane+dir*gap;
      do{
        const r=gate?37:30+R()*29;
        add(edge+dir*r,r);
        edge+=dir*(r*2+5);
      }while(gate&&edge>0&&edge<540)
    }
    if(n%3===0)add(s.lane,13,true);
    s.next+=Math.max(330,402-n*2);
  }
  function step(s,axis=0){
    if(s.dead)return;
    const speed=Math.min(560,260+s.t*5);
    s.t+=dt;s.travel+=dt*speed;s.next-=dt*speed;
    if(s.next<=0)wave(s);
    s.shield=Math.max(0,s.shield-dt);s.cool=Math.max(0,s.cool-dt);
    s.chain-=dt;if(s.chain<=0)s.combo=1;
    const wanted=s.aim==null?axis*462:clamp((s.aim-s.y)*14,-462,462);
    s.vy+=(wanted-s.vy)*.19;
    s.y=clamp(s.y+s.vy*dt,16,524);
    s.points+=speed*dt*.04*s.combo;
    for(const p of s.bursts){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}
    s.bursts=s.bursts.filter(p=>p.life>0);
    for(const b of s.rocks){
      b.x-=speed*dt;b.a+=b.turn*dt;
      const d=Math.hypot(X-b.x,s.y-b.y)-b.r;
      if(d<10){
        if(!b.ore&&!s.shield){s.dead=true;burst(s,{x:X,y:s.y},'#ff7655');break}
        if(b.ore)s.cool=0;
        s.points+=(b.ore?75:40)*s.combo;
        b.gone=true;burst(s,b,b.ore?'#8aefdb':'#ffc99b');
      }else if(!b.ore&&!b.passed&&b.x<X){
        b.passed=true;
        if(!s.shield&&d<39){
          s.combo=Math.min(8,s.combo+1);s.chain=4;s.points+=20*s.combo;
          burst(s,{x:X-19,y:s.y},'#ffe6ba');
        }
      }
    }
    s.rocks=s.rocks.filter(b=>!b.gone&&b.x>-80);
  }
  return {create,step,dash,dt,X};
})();
if(typeof module!=='undefined')module.exports=Belt;
