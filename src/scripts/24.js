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
  function show(){
    const s=api.state(),on=s.mode!=="home";
    if(on&&!active)previous=document.activeElement;
    active=on;
    page.inert=on;
    document.body.classList.toggle("exploring",on);
    enter.hidden=on;
    controls.hidden=!on;back.hidden=s.mode!=="world";
    choices.hidden=s.mode!=="map";
    info.hidden=s.mode!=="world";

    info.querySelector("h2").textContent=s.name||"";

    if(keyboard){if(on)(back.hidden?close:back).focus({preventScroll:true});else if(previous?.isConnected)(previous===document.body?enter:previous).focus({preventScroll:true});}
    else if(document.activeElement?.closest?.("#atlas-nav,#atlas-choices,.page"))document.activeElement.blur();
  }
  window.addEventListener("galaxy-change",show);

  document.addEventListener("keydown",event=>{
    if(event.ctrlKey||event.metaKey||event.altKey||event.repeat||document.querySelector("dialog[open]")||
      event.target.closest("input,textarea,select,[contenteditable]"))return;
    if(event.key==="Escape"&&active){event.preventDefault();api.back()}
    if(event.key.toLowerCase()==="g"){event.preventDefault();active?api.home():api.overview()}
  });
  show();
})();

});