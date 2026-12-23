'use strict';
const Radio=(()=>{
  // One synthetic second per accelerated packet. One bin per Hz.
  const N=1024,tau=2*Math.PI;
  const levels=[
    ['Pale echo',156,0,[],'OUR RELAY FAILED AT DAWN. FIND THE SECOND CARRIER.'],
    ['Interference',326,0,[361,78],'THE ORBITER IS SAFE. THE SURFACE STATION IS SILENT.'],
    ['Phase shift',228,110,[194,427],'THEY MOVED THE ANTENNA TO THE FAR SIDE OF THE MOON.'],
    ['Cross talk',403,-65,[311,376,429],'THE VOICE IS AN AUTOMATIC REPLY. THE CREW LEFT A BEACON.'],
    ['Last contact',263,145,[95,243,284,390],'WE ARE UNDER THE RINGS OF SURVEY. COME FIND US.']
  ].map(([name,f,phase,jammers,message])=>({name,f,phase,jammers,message}));
  function fft(re,im,inverse=false){
    for(let i=1,j=0;i<N;i++){
      let b=N>>1;while(j&b){j^=b;b>>=1}j^=b;
      if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}
    }
    for(let len=2;len<=N;len*=2){
      const theta=(inverse?1:-1)*tau/len,cr=Math.cos(theta),ci=Math.sin(theta);
      for(let base=0;base<N;base+=len){
        let wr=1,wi=0;
        for(let a=base;a<base+len/2;a++){
          const b=a+len/2,x=wr*re[b]-wi*im[b],y=wr*im[b]+wi*re[b];
          re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y;
          const next=wr*cr-wi*ci;wi=wr*ci+wi*cr;wr=next;
        }
      }
    }
    if(inverse)for(let k=0;k<N;k++){re[k]/=N;im[k]/=N}
  }
  function transmit(level,index,noise=Math.random){
    const re=new Float64Array(N),im=new Float64Array(N);
    const bits=level.message.charCodeAt(index%level.message.length);
    const p=level.phase*Math.PI/180;
    for(let i=0;i<N;i++){
      const t=i*tau/N;
      let y=Math.cos(t*level.f+p)+.44*(noise()-.5);
      for(let b=0;b<7;b++)y+=(((bits>>b)&1) ? .18 : -.18)*Math.cos(t*(level.f+4+2*b)+p);
      for(const jam of level.jammers)y+=1.17*Math.cos(t*jam+.52);
      re[i]=y;
    }
    fft(re,im);
    return {re,im};
  }
  function receive(packet,center,width,phase){
    const re=packet.re.slice(),im=packet.im.slice(),mag=new Float64Array(N/2);
    const p=phase*Math.PI/180;
    let interference=0;
    for(let k=0;k<N;k++){
      const f=Math.min(k,N-k);
      if(k<N/2)mag[k]=Math.hypot(re[k],im[k])*2/N;
      if(Math.abs(f-center)>width/2){re[k]=im[k]=0}
      else if(k<N/2&&k!==center&&mag[k]>.52)interference++;
    }
    const projection=k=>(Math.cos(p)*re[k]+Math.sin(p)*im[k])*2/N;
    let code=0,min=Infinity;
    for(let b=0;b<7;b++){
      const value=projection(center+4+2*b);
      min=Math.min(min,Math.abs(value));if(value>0)code|=1<<b;
    }
    const pilot=mag[center],alignment=projection(center)/Math.max(pilot,.001);
    const carrier=pilot>.72&&pilot<1.10;
    const locked=carrier&&!interference&&min>.09&&alignment>.96;
    fft(re,im,true);
    return {mag,wave:re,alignment,carrier,interference,locked,character:String.fromCharCode(code)};
  }
  // Translate the whole band to preserve the distance to every interferer.
  function hop(level,index){
    const part=Math.min(2,Math.floor(index*3/level.message.length));
    const delta=[0,48,-38][part];
    return {...level,f:level.f+delta,jammers:level.jammers.map(f=>f+delta),
      phase:level.phase+[0,-75,30][part],part};
  }
  return {levels,fft,transmit,receive,hop};
})();
if(typeof module!=='undefined')module.exports=Radio;
