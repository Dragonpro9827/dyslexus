// Positions in chart units, time in seconds. Fixed steps keep previews and flights identical.
const Flight=(()=>{
  const dt=1/120,rad=Math.PI/180;
  const levels=[
    ['First light',[815,206],[[460,406,72,148000]],18],
    ['The far side',[837,306],[[483,245,94,260000]],24],
    ['Tidal lock',[823,140],[[350,211,57,139000],[595,415,86,209000]],26],
    ['Cold passage',[805,372],[[325,396,76,184000],[614,205,83,168000]],22],
    ['Periapsis',[848,225],[[339,197,72,174000],[516,399,58,139000],[699,132,44,89000]],18]
  ];
  function mission(i,day){
    const l=levels[i%levels.length];
    const [name,target,bodies,r]=l;
    return {name,target,bodies,r,start:[104,294],fuel:265,day};
  }
  function launch(angle,power){
    return {x:104,y:294,vx:power*Math.cos(angle*rad),vy:-power*Math.sin(angle*rad),t:0,fuel:265-power,result:''};
  }
  function kick(s,bodies,h){
    for(const [x,y,,mu] of bodies){
      const dx=x-s.x,dy=y-s.y,scale=h*mu/Math.pow(dx*dx+dy*dy,1.5);
      s.vx+=dx*scale;s.vy+=dy*scale;
    }
  }
  function step(s,m,burn=0){
    if(s.result)return;
    // ±1 thrust/brake, ±2 lateral jets. Keep old saved burn logs playable.
    const d=Math.min(s.fuel,burn?dt*52:0)*Math.sign(burn);
    s.fuel-=Math.abs(d);
    const speed=Math.hypot(s.vx,s.vy)||1;
    const {vx,vy}=s;
    s.vx+=d*(Math.abs(burn)===2?-vy:vx)/speed;
    s.vy+=d*(Math.abs(burn)===2?vx:vy)/speed;
    kick(s,m.bodies,dt/2);
    s.x+=s.vx*dt;s.y+=s.vy*dt;s.t+=dt;
    kick(s,m.bodies,dt/2);
    if(m.pod&&Math.hypot(s.x-m.pod[0],s.y-m.pod[1])<=15)s.rescued=true;
    if(m.bodies.some(([x,y,r])=>Math.hypot(s.x-x,s.y-y)<=r+3))s.result='Impact';
    else if(Math.hypot(s.x-m.target[0],s.y-m.target[1])<=m.r)s.result='Contact';
    else if(s.x<0||s.x>960||s.y<0||s.y>540)s.result='Off course';
    else if(s.t>=14)s.result='Time expired';
  }
  function trace(m,angle,power){
    const s=launch(angle,power),points=[[s.x,s.y]];
    for(let i=0;!s.result&&i<1700;i++){
      step(s,m);
      if(i%4===3||s.result)points.push([s.x,s.y]);
    }
    return {points,end:s};
  }
  // Choose a reachable daily beacon along a safe simulated trajectory.
  function daily(day){
    let seed=Number(day.replaceAll('-',''));
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<60;i++){
      const m=mission(0,day);
      m.name='Daily flight';m.r=16;m.target=[-500,-500];
      m.bodies=[[360,110+320*rand(),55,120000+60000*rand()],[625,100+330*rand(),72,165000]];
      const {points}=trace(m,Math.floor(rand()*65)-28,140+Math.floor(rand()*85));
      const goal=points.find(([x,y])=>x>810&&y>65&&y<460);
      if(goal){m.target=goal;return m}
    }
    return {...mission(0,day),name:'Daily flight'};
  }
  // Each capsule sits on a tested intercept with clearance from the surface.
  function rescueCourse(i){
    const solutions=[[9,200],[-12,100],[3,100],[-2,135],[2,165]];
    const m=mission(i);
    const path=trace(m,...solutions[i]).points.filter(([x,y])=>x>280&&x<690&&y>35&&y<505&&
      m.bodies.every(([u,v,r])=>Math.hypot(x-u,y-v)>r+23));
    m.pod=path[Math.floor(path.length*.56)];
    return m;
  }
  return {dt,mission,rescueCourse,levels,daily,launch,trace,step};
})();
if(typeof module!=='undefined')module.exports=Flight;
