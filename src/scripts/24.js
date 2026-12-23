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
  function palette(mono){
    document.body.classList.toggle('mono-sky',mono);
    byID('mono').setAttribute('aria-pressed',String(mono));
  }
  let mono=true;
  try{mono=localStorage.getItem('dx:sky:colour')!=='on'}catch{}
  palette(mono);
  byID('mono').onclick=()=>{
    palette(mono=!mono);
    try{localStorage.setItem('dx:sky:colour',mono?'off':'on')}catch{}
  };
  const zoomBy=factor=>{api.zoom(api.zoomValue()*factor);refresh()};
  byID('closer').onclick=()=>zoomBy(1.6);
  byID('farther').onclick=()=>zoomBy(1/1.6);
  byID('recenter').onclick=()=>api.focus(api.state().id);
  function wallpaper(on){
    document.body.classList.toggle('wallpaper',on);
    if(!active)api.resize();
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
    if(active&&!api.state().id){
      if(['+','=','-'].includes(event.key)){event.preventDefault();zoomBy(event.key==='-'?1/1.5:1.5);return}
      if(event.key==='0'){event.preventDefault();api.overview();return}
    }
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