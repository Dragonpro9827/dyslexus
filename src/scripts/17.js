document.addEventListener("DOMContentLoaded",()=>{
(()=>{const studio=document.body.hasAttribute("data-studio");
  const allTabs = [...document.querySelectorAll('[role="tab"]')];
  const courses = allTabs.slice(3);
  const tabs=studio?allTabs.filter(tab=>tab.id!=='tab-arcade'):allTabs.slice(0,3);
  allTabs[2].hidden=studio;
  if(location.hostname.endsWith('.workers.dev'))
    for(const a of document.querySelectorAll('#arcade a'))a.href='https://dragonpro9827.github.io/dyslexus/'+a.getAttribute('href');
  const group = document.createElement("button"),
    sub = document.createElement("div");
  group.textContent = "University";
  group.id = "university";
  group.setAttribute("aria-controls", "courses");
  sub.id = "courses";
  sub.setAttribute("aria-label", "Courses");
  sub.setAttribute("role", "group");
  const main = tabs[0].parentNode;
  main.after(sub);
  main.append(group);
  sub.append(...courses);
  if(!studio){group.hidden=true;sub.hidden=true;for(const tab of courses)document.getElementById(tab.getAttribute("aria-controls")).hidden=true;}
  let lastCourse = courses[0];
  group.onclick = () =>
    selectTab(lastCourse.getAttribute("aria-controls"), true);
  const page=document.querySelector(".page");
  const sectionName=()=>location.hash.replace(/^#\/?/,"");
  function preserveViewport(){
    // Keep the new document tall enough while a shorter panel is selected.
    const y=window.scrollY;
    if(y>0) page.style.minHeight=Math.ceil(y+window.innerHeight)+"px";
    else page.style.removeProperty("min-height");
  }
  window.addEventListener("scroll",()=>{
    if(window.scrollY<1 && page.style.minHeight)page.style.removeProperty("min-height");
  },{passive:true});
  function posters(){
    const canvases=document.querySelectorAll('#arcade canvas');
    for(const [index,canvas] of canvases.entries()){
      if(canvas.dataset.printed)continue;
      canvas.dataset.printed='1';
      try{
        let record='';
        if(index===0){
          const best=Number(localStorage.getItem('dx:dust:best:1'));
          if(best>0)record='Best run  '+best.toLocaleString()+' points';
        }else if(index===1){
          const count=['First light','The far side','Tidal lock','Cold passage','Periapsis']
            .filter(name=>localStorage.getItem('orbital:v1:'+name+':rescue')==='1').length;
          if(count)record=count+' of 5 crews rescued';
        }else{
          const bits=Number(localStorage.getItem('signal-lost:completed:v1'))&31;
          if(bits)record=bits.toString(2).split('1').length-1+' of 5 signals recovered';
        }
        if(record){
          const line=document.createElement('span');
          line.className='personal';line.textContent=record;canvas.parentElement.append(line);
        }
      }catch{}
      const c=canvas.getContext('2d');
      const [dark,mid,ink]=[
        ['#211a28','#b54435','#ffb47d'],
        ['#121d32','#4069ab','#f9d896'],
        ['#082527','#29767b','#9ce9d0']
      ][index];
      const disk=(x,y,r,fill)=>{
        c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
      };
      c.fillStyle=dark;c.fillRect(0,0,720,360);
      let seed=13;
      const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
      for(let j=0;j<390;j++)disk(rand()*720,rand()*360,rand()*1.7,j%3?mid:ink);
      c.strokeStyle=ink;c.lineWidth=2;
      if(index===0){
        disk(478,239,181,ink);
        for(let i=0;i<4;i++){
          c.fillStyle=i%2?dark:mid;c.beginPath();c.moveTo(0,360);
          for(let x=0;x<=720;x+=4)c.lineTo(x,224+34*i+Math.sin(.016*x+i)*39+Math.cos(.04*x-i)*21+rand()*12);
          c.lineTo(720,360);c.fill();
        }
        c.translate(264,142);c.rotate(-.25);
        c.fillStyle=ink;c.beginPath();
        for(const [x,y] of [[-200,0],[-8,-3],[-25,-18],[44,0],[-25,18],[-8,3]])c.lineTo(x,y);
        c.fill();
      }else if(index===1){
        c.translate(360,180);c.rotate(-.46);
        for(let j=0;j<5;j++){
          c.beginPath();c.ellipse(0,0,182+48*j,72+24*j,0,0,Math.PI*2);
          c.strokeStyle=j===2?ink:mid;c.stroke();
        }
        disk(0,0,117,ink);disk(24,18,106,mid);disk(42,32,93,dark);
        disk(-278,0,14,ink);disk(230,0,7,'#fff');
      }else{
        for(let j=0;j<31;j++){
          c.beginPath();c.strokeStyle=j===15?'#fff':j%5?mid:ink;
          for(let x=0;x<=720;x+=2){
            const u=(x-360)/78,v=(j-15)/9;
            const y=95+j*6-Math.exp(-u*u-v*v)*(85*Math.cos(u*6+v*3)+63);
            c.lineTo(x,y);
          }
          c.stroke();
        }
      }
      c.setTransform(1,0,0,1,0,0);
      for(let j=0;j<24000;j++){
        c.fillStyle=j%2?'#ffffff19':'#05091426';
        c.fillRect(rand()*720,rand()*360,1.3,1.3);
      }
    }
  }
  window.addEventListener('pageshow',e=>{
    if(!e.persisted||document.getElementById('arcade').hidden)return;
    for(const canvas of document.querySelectorAll('#arcade canvas')){
      delete canvas.dataset.printed;
      canvas.parentElement.querySelector('.personal')?.remove();
    }
    posters();
  });
  function selectTab(id, updateURL) {
    const before=window.scrollY;
    if (!studio) preserveViewport();
    const current =
      tabs.find((t) => t.getAttribute("aria-controls") === id) || tabs[0];
    sub.hidden = !studio||!courses.includes(current);
    group.setAttribute("aria-expanded", String(!sub.hidden));
    if (!sub.hidden) lastCourse = current;
    tabs.forEach((tab) => {
      const selected = tab === current;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute("aria-controls")).hidden =
        !selected;
    });
    if (studio) {
      window.dispatchEvent(
        new CustomEvent("orbit:section", {
          detail: current.getAttribute("aria-controls"),
        }),
      );
    } else {
      const row = current.parentElement;
      if (
        current.offsetLeft < row.scrollLeft ||
        current.offsetLeft + current.offsetWidth >
          row.scrollLeft + row.clientWidth - 32
      ) {
        row.scrollLeft =
          current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2;
      }
    }
    if (
      updateURL &&
      location.hash !== "#" + current.getAttribute("aria-controls")
    ) {
      const url=new URL(location.href);url.search="";url.hash=current.getAttribute("aria-controls");history.pushState(null,"",url);
    }
    if(current.id==='tab-arcade')posters();
    if(!studio)window.dispatchEvent(new CustomEvent('dx:tab-selected',{detail:current.getAttribute('aria-controls')}));
    if(!studio && updateURL && window.scrollY!==before)
      window.scrollTo({top:before,behavior:"instant"});
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => {
      if (!tab.isContentEditable)
        selectTab(tab.getAttribute("aria-controls"), true);
    });
    tab.addEventListener("keydown", (event) => {
      let index = i;
      if (event.key === "ArrowRight") index = (i + 1) % tabs.length;
      else if (event.key === "ArrowLeft")
        index = (i + tabs.length - 1) % tabs.length;
      else if (event.key === "Home") index = 0;
      else if (event.key === "End") index = tabs.length - 1;
      else return;
      event.preventDefault();

      selectTab(tabs[index].getAttribute("aria-controls"), true);tabs[index].focus({preventScroll:true});
    });
  });
  function restore(){
    if (sectionName() !== "edit") selectTab(sectionName(),false);
  }
  window.addEventListener("popstate", restore);
  window.addEventListener("hashchange", restore);
  selectTab(sectionName(), false);
})();

});