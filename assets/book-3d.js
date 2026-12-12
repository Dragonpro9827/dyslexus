(() => {
 'use strict';
 // The DOM faces handle local files and photographs without CORS. On the web
 // the same faces are uploaded to one shared, demand-rendered WebGL context.
 const canvas=document.createElement('canvas');
 let gpu;
 function renderer(){
  if(gpu)return gpu;
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
  if(!gl||gl.isContextLost())return;
  function shader(type,source){
   const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   return s;
  }
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,`
   attribute vec3 p;attribute vec2 uv;uniform vec2 rot,scale;uniform vec3 normal;
   varying mediump vec2 coord;varying mediump float light;
   vec3 turn(vec3 v){
    float c=cos(rot.x),s=sin(rot.x),a=cos(rot.y),b=sin(rot.y);
    vec3 q=vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);
    return vec3(q.x,a*q.y-b*q.z,b*q.y+a*q.z);
   }
   void main(){
    vec3 q=turn(p);vec3 n=turn(normal);
    gl_Position=vec4(q.xy*scale,-q.z*.6,1.-q.z*.23);
    light=.78+.27*max(0.,dot(n,normalize(vec3(.24,.62,1.))));
    coord=uv;
   }`));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
   precision mediump float;uniform sampler2D face;varying mediump vec2 coord;varying mediump float light;
   void main(){vec4 c=texture2D(face,coord);gl_FragColor=vec4(c.rgb*light,c.a);}`));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Renderer unavailable');
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  for(const [name,n,offset] of [['p',3,0],['uv',2,12]]){
    const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,n,gl.FLOAT,false,20,offset);
  }
  const loc=n=>gl.getUniformLocation(program,n);
  const rot=loc('rot'),scale=loc('scale'),normal=loc('normal');
  gpu={gl,draw(parts,x,y,zoom,w,h){
    const dpr=Math.min(devicePixelRatio,2);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
     canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);gl.viewport(0,0,canvas.width,canvas.height);
    }
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(rot,x*Math.PI/180,y*Math.PI/180);
    const size=Math.min(w*1.04,h*.79)*zoom;
    gl.uniform2f(scale,2*size/w,2*size/h);
    for(const part of parts){
      if(!part.tex){
        part.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,part.tex);
        for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,part.surface);
      }
      gl.bindTexture(gl.TEXTURE_2D,part.tex);gl.uniform3fv(normal,part.normal);
      gl.bufferData(gl.ARRAY_BUFFER,part.vertices,gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
  }};
  return gpu;
 }
 canvas.onwebglcontextrestored=()=>gpu=null;
 window.mountBook=(box,b,urls,el)=>{
  box.dispose?.();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),stage=el('div','stage'),tools=el('div','faces'),hint=el('small','hint'),object=el('div','object');
  const hard=/hard|cloth|case/i.test(b.binding||'');
  const W=Math.min(1.05,Math.max(.38,b.widthMm/(b.heightMm||210)||.65));
  const D=Math.min(.38,Math.max(.047,b.thicknessMm/(b.heightMm||210)||b.spineChoice?.ratio||b.p?.ratio||b.pages*.00024||.128));
  const board=hard?.013:.004,inset=hard?.014:.004;
  const initialYaw=33,initialTilt=13;
  const fallback=window.CSS?.supports?.('transform-style','preserve-3d')?'css':'flat';
  let x=initialYaw,y=initialTilt,z=1,face='cover',flat=false,disposed=false,raf=0,vx=0,vy=0,mode='gl',lastTap=0;
  let parts=[],surfaces={},photos={},pointers=new Map(),moving=false;
  const artNames={cover:'Front',spine:'Spine',back:'Back'};
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  try{
   if(location.protocol==='file:'||!renderer())mode=fallback;
  }catch{mode=fallback}
  flat=mode==='flat'||document.body.hasAttribute('data-flat');
  if(['Reading','Rereading','Paused'].includes(b.reading?.status))stage.classList.add('bookmark');
  stage.tabIndex=0;stage.setAttribute('role','group');stage.setAttribute('aria-label',b.title+' · arrow keys rotate, plus and minus zoom');
  const view=el('button','view-toggle','View');
  view.type='button';view.title='Book angles, zoom and full screen';
  view.setAttribute('aria-expanded','false');
  tools.hidden=true;
  view.onclick=()=>{
   tools.hidden=!tools.hidden;
   view.setAttribute('aria-expanded',String(!tools.hidden));
   render();
   if(!tools.hidden)tools.querySelector?.('button')?.focus();
  };
  stage.setAttribute('aria-description','Drag to rotate. Double-click to zoom. Use arrows to rotate, plus and minus to zoom.');
  box.replaceChildren(stage,tools,view,hint);
  function paint(name,w,h){
   const c=el('canvas'),ctx=c.getContext('2d');
   c.width=Math.round(w*1100);c.height=Math.round(h*1100);
   const a=c.width,d=c.height,spine=name==='spine',back=name==='back',pic=photos[name]?.image;
   if(name==='board'||name==='lining'){
    ctx.fillStyle=b.tone||'#46434a';ctx.fillRect(0,0,a,d);
    ctx.fillStyle=name==='lining'?'#ffefdbaa':'#0004';ctx.fillRect(0,0,a,d);return c;
   }
   if(name==='paper'||name==='edge'){
    ctx.fillStyle='#eee4cc';ctx.fillRect(0,0,a,d);
    for(let i=0;i<(name==='paper'?d:a);i+=2){
     ctx.fillStyle='rgba(81,59,38,'+(.08+.18*Math.abs(Math.sin(i*28)))+')';
     name==='paper'?ctx.fillRect(0,i,a,1):ctx.fillRect(i,0,1,d);
    }
    const grain=ctx.createLinearGradient(0,0,name==='paper'?0:a,name==='paper'?d:0);
    for(const [p,col] of [[0,'#2f1e1466'],[.08,'#2f1e1411'],[.49,'#fff6e533'],[.91,'#2f1e140a'],[1,'#2f1e1480']])grain.addColorStop(p,col);
    ctx.fillStyle=grain;ctx.fillRect(0,0,a,d);
    return c;
   }
   ctx.fillStyle=b.tone||'#404b5a';ctx.fillRect(0,0,a,d);
   if(pic){
    const crop=spine&&photos[name].crop;
    const pw=pic.naturalWidth||pic.width,ph=pic.naturalHeight||pic.height;
    ctx.imageSmoothingQuality='high';
    if(crop)ctx.drawImage(pic,crop.x*pw,crop.y*ph,crop.width*pw,crop.height*ph,0,0,a,d);
    else ctx.drawImage(pic,0,0,a,d);
   }else{
    ctx.save();ctx.fillStyle=back?'#0c10176b':'#08091044';ctx.fillRect(0,0,a,d);
    ctx.fillStyle='#fff7e6';ctx.textAlign='center';
    if(spine){
     ctx.translate(a/2,d/2);ctx.rotate(Math.PI/2);ctx.font='bold '+Math.min(54,a*.46)+'px Georgia';ctx.fillText(b.title,0,16,d*.9);
    }else{
     ctx.strokeStyle='#fff9';ctx.lineWidth=2;ctx.strokeRect(38,38,a-76,d-76);
     ctx.font='500 33px system-ui';ctx.fillText((b.author||'').toUpperCase(),a/2,d*.17,a*.8);
     ctx.fillRect(a*.43,d*.245,a*.14,3);
     const lines=[];let line='';ctx.font='bold 76px Georgia';
     for(const word of b.title.split(/\s+/)){if(line&&ctx.measureText(line+' '+word).width>a*.79){lines.push(line);line=''}line+=(line?' ':'')+word}
     lines.push(line);
     const step=Math.min(88,550/lines.length);ctx.font='bold '+step*.86+'px Georgia';
     lines.forEach((s,i)=>ctx.fillText(s,a/2,d*.54+(i-(lines.length-1)/2)*step,a*.8));
     ctx.font='28px system-ui';ctx.fillText(artNames[name]+' · Placeholder',a/2,d*.91,a*.8);
    }
    ctx.restore();
   }
   const g=ctx.createLinearGradient(back?a:0,0,back?0:a,0);
   for(const [p,col] of (spine?[[0,'#0006'],[.18,'#fff2'],[.6,'#fff0'],[1,'#0006']]:[[0,'#0006'],[.028,'#fff2'],[.05,'#0003'],[.063,'#fff2'],[.15,'#fff0'],[1,'#0001']]))g.addColorStop(p,col);
   ctx.fillStyle=g;ctx.fillRect(0,0,a,d);
   if(name==='cover'&&stage.classList.contains('bookmark')){
    ctx.fillStyle=b.reading.status==='Paused'?'#9ca8b2':'#c68444';ctx.beginPath();
    for(const [x,y] of [[.78,0],[.85,0],[.85,.17],[.815,.145],[.78,.17]])ctx.lineTo(a*x,d*y);
    ctx.closePath();ctx.fill();
   }
   return c;
  }
  function release(){for(const part of parts)if(part.tex)gpu?.gl.deleteTexture(part.tex);parts=[]}
  function rebuild(){
   release();object.replaceChildren();
   surfaces={cover:paint('cover',W,1),back:paint('back',W,1),spine:paint('spine',D,1),paper:paint('paper',W,D),edge:paint('edge',D,1),board:paint('board',.04,.04),lining:paint('lining',.04,.04)};
   function plane(name,center,u,v,normal,rotate,w,h){
    const data=[];
    for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]])data.push(...center.map((c,k)=>c+u[k]*(i-.5)+v[k]*(.5-j)),i,j);
    const surface=surfaces[name];parts.push({surface,vertices:new Float32Array(data),normal});
    if(mode==='css'){
     const side=el('canvas');side.width=surface.width;side.height=surface.height;
     side.getContext('2d').drawImage(surface,0,0);
     side.style.cssText='width:'+w+'em;height:'+h+'em;transform:translate(-50%,-50%) translate3d('+center[0]+'em,'+(-center[1])+'em,'+center[2]+'em) '+rotate;
     if(name==='spine')side.style.filter='brightness(.94)';
     if(name==='edge')side.style.filter='brightness(.90)';
     object.append(side);
    }
   }
   for(const sign of [1,-1]){
    plane(sign===1?'cover':'back',[0,0,sign*D/2],[sign*W,0,0],[0,1,0],[0,0,sign],'rotateY('+(sign===1?0:180)+'deg)',W,1);
    // The boards overhang the page block. Give each exposed inner lip a solid lining.
    plane('lining',[0,0,sign*(D/2-board)],[W,0,0],[0,1,0],[0,0,-sign],'rotateY('+(sign===1?180:0)+'deg)',W,1);
    plane('paper',[0,sign*(.5-inset),0],[W-inset*2,0,0],[0,0,-sign*(D-board*2)],[0,sign,0],'rotateX('+sign*90+'deg)',W-inset*2,D-board*2);
    plane('board',[W/2,0,sign*(D-board)/2],[0,0,-board],[0,1,0],[1,0,0],'rotateY(90deg)',board,1);
    for(const top of [-1,1])plane('board',[0,top*.5,sign*(D-board)/2],[W,0,0],[0,0,board],[0,top,0],'rotateX('+top*90+'deg)',W,board);
   }
   plane('spine',[-W/2,0,0],[0,0,D],[0,1,0],[-1,0,0],'rotateY(-90deg)',D,1);
   plane('edge',[W/2-inset,0,0],[0,0,-(D-board*2)],[0,1-inset*2,0],[1,0,0],'rotateY(90deg)',D-board*2,1-inset*2);
   render();
  }
  function render(){
   if(disposed)return;
   const w=stage.clientWidth,h=stage.clientHeight;
   const size=Math.min(w*1.04,h*.79);
   expand.textContent=box.classList.contains('expanded')?'Exit':'⛶';
   expand.setAttribute('aria-label',box.classList.contains('expanded')?'Exit full screen':'Full screen');
   stage.dataset.view=flat?'flat':mode;
   const content=flat?surfaces[face]:mode==='gl'?canvas:object;
   if(content!==stage.firstChild)stage.replaceChildren(content);
   if(flat){content.style.transform='scale('+z+')';content.className='dx-flat'}
   else if(mode==='gl'&&w&&h){
    try{gpu.draw(parts,x,y,z,w,h)}catch{useFallback();return}
   }else{
    stage.style.perspective=Math.round(size/.23)+'px';
    object.style.fontSize=size+'px';
    object.style.transform='scale('+z+') rotateX('+(-y)+'deg) rotateY('+x+'deg)';
   }
   stage.setAttribute('aria-label',b.title+' · '+(flat?'Flat':'3D')+' · '+artNames[face]+(photos[face]?' photograph':' placeholder')+' · '+Math.round(z*100)+'%');
   hint.textContent=flat?(photos[face]?'':'Placeholder'):'Drag to rotate';
   hint.hidden=!tools.hidden||moving||!hint.textContent;
   view.textContent=tools.hidden?'View':'Done';
   for(const btn of tools.querySelectorAll('[data-face]'))btn.setAttribute('aria-pressed',String(btn.dataset.face===face));
  }
  function stop(){moving=false;cancelAnimationFrame(raf);raf=0;vx=vy=0}
  function preset(name,angle){
   stop();face=name;z=1;
   const from=x,tilt=y,target=angle+360*Math.round((x-angle)/360),started=performance.now();
   function step(now){
    const t=reduced.matches||flat?1:1-Math.pow(1-Math.min(1,(now-started)/340),3);
    x=from+(target-from)*t;y=tilt+((angle===initialYaw?initialTilt:0)-tilt)*t;render();
    if(t<1)raf=requestAnimationFrame(step);
   }
   step(started);
  }
  function zoom(n){stop();z=clamp(n,.65,2.5);render()}
  function button(label,title,fn){
   const a=el('button','',label);a.title=title;a.setAttribute('aria-label',title);a.onclick=fn;tools.append(a);return a;
  }
  for(const [k,angle] of [['cover',0],['spine',90],['back',180]])button(artNames[k],artNames[k],()=>preset(k,angle)).dataset.face=k;
  button('Reset','Reset',()=>preset('cover',initialYaw));
  button('−','Zoom out',()=>zoom(z-.2));button('+','Zoom in',()=>zoom(z+.2));
  const toggle=button('Flat','Switch between flat and 3D',()=>{
   stop();flat=!flat;toggle.textContent=flat?'3D':'Flat';
   if(!flat&&face==='cover')preset('cover',initialYaw);
   else if(!flat)preset(face,face==='spine'?90:180);
   else render();
  });
  toggle.hidden=mode==='flat';toggle.textContent=flat?'3D':'Flat';
  const expand=button('⛶','Full screen',()=>{
   box.classList.toggle('expanded');render();
  });
  const escape=e=>{
   if(e.key!=='Escape')return;
   if(box.classList.contains('expanded'))box.classList.remove('expanded');
   else if(!tools.hidden){view.onclick();view.focus()}
   else return;
   e.preventDefault();e.stopPropagation();
  };
  document.addEventListener('keydown',escape,true);
  stage.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(e.key))return;
   e.stopPropagation();e.preventDefault();stop();
   if(e.key.length===1)return zoom(z+(e.key==='-'?-.2:.2));
   x+=e.key==='ArrowLeft'?-15:e.key==='ArrowRight'?15:0;
   y=clamp(y+(e.key==='ArrowUp'?-15:e.key==='ArrowDown'?15:0),-88,88);render();
  };
  const dist=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
  let moved=false;
  stage.onpointerdown=e=>{
   stop();stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);moved=pointers.size>1;
  };
  stage.onpointermove=e=>{
   const old=pointers.get(e.pointerId);if(!old)return;
   const d=pointers.size===2&&dist();pointers.set(e.pointerId,e);
   if(d){zoom(z*dist()/d);return}
   if(flat)return;
   vx=(e.clientX-old.clientX)*.58;vy=(old.clientY-e.clientY)*.45;
   if(Math.abs(vx)+Math.abs(vy)>1)moved=moving=true;
   x+=vx;y=clamp(y+vy,-88,88);render();
  };
  stage.onpointercancel=e=>{pointers.delete(e.pointerId);stop();render()};
  stage.onpointerup=e=>{
   const last=pointers.get(e.pointerId);pointers.delete(e.pointerId);
   if(pointers.size||!last)return;
   if(!moved){if(e.timeStamp-lastTap<340&&lastTap)zoom(z>1?1:1.55);lastTap=e.timeStamp;return}
   moving=false;render();
   if(!reduced.matches&&e.timeStamp-last.timeStamp<65&&!flat){
    const tick=()=>{x+=vx*=.81;y=clamp(y+(vy*=.81),-88,88);render();if(Math.abs(vx)+Math.abs(vy)>.12)raf=requestAnimationFrame(tick)};
    raf=requestAnimationFrame(tick);
   }
  };
  function useFallback(){
   if(disposed||mode!=='gl')return;
   stop();mode=fallback;
   if(mode==='flat'){flat=true;toggle.hidden=true}
   rebuild();
  }
  canvas.onwebglcontextlost=e=>{e.preventDefault();gpu=null;useFallback()};
  const observer=new ResizeObserver(render);observer.observe(stage);
  box.dispose=()=>{document.removeEventListener('keydown',escape,true);disposed=true;observer.disconnect();stop();release();canvas.onwebglcontextlost=null};
  rebuild();

  for(const name of Object.keys(artNames)){
   const queue=urls[name].filter(Boolean);
   function next(cors=true){
    if(disposed||!queue.length)return;
    const img=new Image();img.referrerPolicy='no-referrer';
    if(cors&&mode==='gl')img.crossOrigin='anonymous';
    img.onerror=()=>{if(img.crossOrigin)return next(false);queue.shift();next()};
    img.onload=()=>{
     if(disposed)return;
     if(img.width<5||img.height<30){queue.shift();return next()}
     photos[name]={image:img,crop:queue[0].crop||null};
     if(!cors&&mode==='gl')useFallback();else rebuild();
    };
    img.src=queue[0].src||queue[0];
   }
   next();
  }
 };
})();
