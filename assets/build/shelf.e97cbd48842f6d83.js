document.addEventListener("DOMContentLoaded",()=>{
(() => {
  // Before any component mounts, keep a pristine static page for the editor.
  const source = location.protocol==='file:' ? '<!doctype html>\n' + document.documentElement.outerHTML : '';
  const node = document.getElementById('site-content');
  const start = source.indexOf(node.outerHTML);
  const end = start + node.outerHTML.length;
  const data = JSON.parse(node.textContent);
  window.siteData = data;
  window.exportSite = next => {
    if (start < 0) throw new Error('Original site data could not be located.');
    const encoded = JSON.stringify(next, null, 2).replace(/</g, '\\u003c');
    return source.slice(0,start) + '<script type="application/json" id="site-content">' +
      encoded + '</' + 'script>' + source.slice(end);
  };
})();

});
;
document.addEventListener("DOMContentLoaded",()=>{
(() => {
  const d=window.siteData;
  const heading=document.querySelector(".signature h1");
  document.title=heading.textContent=d.name;
  document.body.dataset.font=d.font;
  const bio=document.getElementById("site-tagline");
  bio.textContent=bio.dataset.fallback=d.bio;
  bio.hidden=!d.bio;
  const links=document.getElementById("profile-links");
  for (const [label,handle,host] of [["GitHub",d.github,"github.com"],["Instagram",d.instagram,"www.instagram.com"]]) {
    const id=(handle||"").replace(/^@/,"").trim();
    if (!/^[a-zA-Z0-9._-]+$/.test(id)) continue;
    const link=document.createElement("a");
    link.href="https://"+host+"/"+encodeURIComponent(id);
    link.textContent=label;
    links.append(link);
  }
  const search = document.querySelector(".dx-search input");
  const button = document.querySelector(".find-toggle");
  function find(open) {
    button.setAttribute("aria-expanded",String(open));
    search.parentElement.hidden = !open;
    if (open) search.focus({preventScroll:true});
    else {
      if (search.value) {
        search.value = "";
        search.dispatchEvent(new Event("input"));
      }
      button.focus({preventScroll:true});
    }
  }
  button.onclick = () => find(search.parentElement.hidden);
  search.addEventListener("keydown",event => {
    if (event.key === "Escape") {
      event.preventDefault();
      find(false);
    }
  });
  document.addEventListener("keydown", event => {
    if (document.body.classList.contains("exploring") || event.key !== "/" || event.metaKey || event.altKey || event.ctrlKey ||
        document.querySelector("dialog[open]") || document.getElementById("library").hidden ||
        event.target.closest("input,textarea,select,[contenteditable]")) return;
    event.preventDefault();
    find(true);
  });

})();

});
;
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
;
document.addEventListener("DOMContentLoaded",()=>{
window.shelfStats = (panel,all,el) => {
 panel.replaceChildren();
 const owned=all.filter(b=>!b.ownership||b.ownership==='Owned');
 const total=(field,items=owned)=>items.reduce((sum,b)=>sum+(+b[field]||0),0);
 const unique=k=>new Set(owned.map(b=>b[k]).filter(Boolean)).size;
 const finished=owned.filter(b=>b.reading?.completions||b.reading?.status==='Read').length;
 const count=s=>owned.filter(b=>b.reading?.status===s).length;
 const pages=owned.filter(b=>b.pages),mm=owned.filter(b=>b.thicknessMm);
 const metrics=[['Read',finished+' / '+owned.length],['Reading',count('Reading')+count('Rereading')],['Paused',count('Paused')],['Unread',count('Unread')],['Unrecorded',count(undefined)],['Favourites',owned.filter(b=>b.favourite).length]];
 for(const [name,n] of metrics){
   const cell=el('div');cell.append(el('strong','',n.toLocaleString()),el('div','',name));panel.append(cell);
 }
 const line=el('progress');line.value=finished;line.max=owned.length||1;line.setAttribute('aria-label','Owned books read');
 const years=owned.map(b=>b.year).filter(Boolean);
 const sessions=owned.reduce((sum,b)=>sum+(b.reading?.completions||0),0);
 const summary=[owned.length+' owned',unique('author')+' author credits',unique('group')+' series',unique('setTitle')+' sets',sessions+' completions',Math.max(0,sessions-finished)+' rereads'];
 const details=el('details');details.append(el('summary','','Collection & reading history'));
 const stats=[pages.length&&total('pages').toLocaleString()+' pages across '+pages.length+' editions, '+Math.round(total('pages')/pages.length)+' on average',years.length&&'Edition years '+Math.min(...years)+'–'+Math.max(...years),mm.length&&total('thicknessMm')+' mm across '+mm.length+' measured books',owned.filter(b=>b.p||b.hasSpine||b.images?.spine||b.spineChoice).length+' spine photos on file'];
 const dates=new Map();
 const ratings=new Map(),credits=new Map();
 for(const b of owned){
   if(b.rating)ratings.set(b.rating,(ratings.get(b.rating)||0)+1);
   if(b.author)credits.set(b.author,(credits.get(b.author)||0)+1);
 }
 const top=[...credits].sort((a,b)=>b[1]-a[1]).slice(0,4);
 if(top.length)stats.push('Most collected, '+top.map(([name,n])=>name+' × '+n).join(', '));
 if(ratings.size)stats.push('Ratings, '+[...ratings].sort().map(([n,count])=>n+'★ × '+count).join(', '));
 if(unique('workId'))stats.push(unique('workId')+' identified works across '+owned.filter(b=>b.workId).length+' linked books');
 for(const b of owned)for(const d of b.reading?.dates||[]){
   const key=d.slice(0,7);if(!dates.has(key))dates.set(key,[]);
   dates.get(key).push(b.title);
 }
 details.append(el('p','',stats.filter(Boolean).join(', ')));
 const goal=Number(document.body.dataset?.goal);
 if(goal){
  const now=new Date(),year=new Intl.DateTimeFormat('en',{timeZone:'Europe/Berlin',year:'numeric'}).format(now);
  const month=Number(new Intl.DateTimeFormat('en',{timeZone:'Europe/Berlin',month:'numeric'}).format(now));
  const done=[...dates].reduce((n,[k,v])=>n+(k.startsWith(year)?v.length:0),0),left=Math.max(0,goal-done);
  details.append(el('p','',year+', '+done+' of '+goal+' dated completions, '+left+' left, '+(left/(13-month)).toFixed(1)+' per month including this month'));
 }
 if(!dates.size)details.append(el('p','','No dated activity yet'));
 for(const [date,titles] of [...dates].sort().reverse()){
   const row=el('details'), chart=el('meter');
   chart.max=Math.max(...Array.from(dates.values(),t=>t.length));chart.value=titles.length;
   const head=el('summary','',date+', '+titles.length+'  ');head.append(chart);
   row.append(head,el('p','',titles.join(', ')));details.append(row);
 }
 panel.append(line,el('small','',summary.join(', ')),details);
};

});
;
document.addEventListener("DOMContentLoaded",()=>{
window.bookInfo=({info,b,books,all,el,open,filterBy,dl,links})=>{
 const action=(label,fn)=>{const a=el('button','text',label);a.onclick=fn;return a};
 if(b.group)info.append(action(b.group+(b.order?' · '+b.order:''),()=>filterBy('group',b.group)));
 const title=el('h3','',b.title);title.id='dx-title';info.append(title);
 if(b.subtitle)info.append(el('p','subtitle',b.subtitle));
 if(b.author)info.append(action(b.author,()=>filterBy('author',b.author)));
 const line=[b.publisher,b.year,b.pages&&b.pages+' pages',b.isbn&&'ISBN '+b.isbn].filter(Boolean).join(' · ');
 if(line)info.append(el('p','imprint',line));
 const r=b.reading;
 const status=[r?.status,r?.page!=null?'Page '+r.page+(b.pages?' of '+b.pages+' · '+r.percent+'%':''):'',r?.dates?.at(-1),b.favourite&&'★ Favourite',b.rating&&b.rating+' / 5'].filter(Boolean);
 if(status.length)info.append(el('p','status',status.join(' · ')));
 if(b.review||b.quote){
   const writing=el('details');writing.append(el('summary','',b.spoiler?'Review · spoilers':'Reading notes'));
   if(b.quote)writing.append(el('blockquote','',b.quote));
   if(b.review)writing.append(el('p','review',b.review));
   info.append(writing);
 }
 const edition=el('details','edition');
 edition.append(el('summary','','Details'));
 if(b.description)edition.append(el('p','review',b.description));
 if(dl.children.length)edition.append(dl);
 if(links.children.length)edition.append(links);
 const volumes=all.filter(v=>b.group&&v.group===b.group&&v.author===b.author).sort((a,b)=>a.order-b.order);
 if(volumes.length>1){
   const strip=el('div','volumes');strip.append(el('span','','Series'));
   for(const [i,v] of volumes.entries()){
     const btn=action(String(v.order||i+1),()=>open(books.indexOf(v)));
     btn.title=v.title;btn.setAttribute('aria-label',v.title);btn.disabled=!books.includes(v)||v===b;
     if(v===b)btn.setAttribute('aria-current','true');strip.append(btn);
   }
   edition.append(strip);
 }
 const copy=action('Copy link',async e=>{
   const button=e.currentTarget,address=new URL(location.href);
   address.search='';address.searchParams.set('book',b.id);address.hash='library';
   try{await navigator.clipboard.writeText(address.href);button.textContent='Copied';setTimeout(()=>button.textContent='Copy link',1500)}
   catch{prompt('Book link',address.href)}
 });
 edition.append(copy);info.append(edition);
};

});
;
document.addEventListener("DOMContentLoaded",()=>{

(() => {
 'use strict';
 const shelf=document.getElementById('library');
 const studio=document.body.hasAttribute('data-studio');
 const owner=document.body.hasAttribute('data-owner')||document.body.hasAttribute('data-owner-preview');
 if(!shelf||shelf.dataset.browse==='4')return;
 shelf.dataset.browse='4';
 const photos={"9781399611237":{"ratio":0.1752,"tone":"#ba353e","src":"assets/perf/d922c2aaca3b898437901958.webp","tile":[0,1220,68]},"9781399611251":{"ratio":0.1789,"tone":"#0a9bd5","src":"assets/perf/4562e3520b8f1764103305bb.webp","tile":[0,1288,70]},"9781399611275":{"ratio":0.1888,"tone":"#d18536","src":"assets/perf/70f93f231add716c57e2f583.webp","tile":[0,1358,73]},"9781399611299":{"ratio":0.1679,"tone":"#9bac42","src":"assets/perf/333cdde8c34e084eff6db1df.webp","tile":[0,1431,66]},"9780340960196":{"ratio":0.1765,"tone":"#de9a52","src":"assets/perf/c282918282c0575a3abd2912.webp","tile":[1,129,69]},"9781473655324":{"ratio":0.0944,"tone":"#8d644f","src":"assets/perf/42f95c22bc4c6fdc4f52ad22.webp","tile":[1,294,37]},"9781473233782":{"ratio":0.131,"tone":"#877c5b","src":"assets/perf/4249bb4e180f82c277452dad.webp","tile":[1,331,51]},"9781473233805":{"ratio":0.1333,"tone":"#e67834","src":"assets/perf/24ec1304d068c1ddbf4e4634.webp","tile":[1,382,52]},"9781473233799":{"ratio":0.1599,"tone":"#dc2d3d","src":"assets/perf/a39fe2db4690ac865b3231c3.webp","tile":[1,434,62]},"9781473233812":{"ratio":0.1497,"tone":"#e0af43","src":"assets/perf/95084d30afb80cea84cbfeee.webp","tile":[1,496,59]},"9780441172719":{"ratio":0.2449,"tone":"#a15c41","src":"assets/perf/e2ebcfd2cee036904f9265a3.webp","tile":[1,198,96]},"9780586010808":{"ratio":0.0827,"tone":"#cba08f","src":"assets/perf/adb94be08b5f3d1fbc817986.webp","tile":[0,43,33]},"9780586013557":{"ratio":0.0881,"tone":"#7a7a8e","src":"assets/perf/89bf04dc90206e198c2d6cda.webp","tile":[0,76,34]},"9780586017135":{"ratio":0.0881,"tone":"#a5877b","src":"assets/perf/3f415070d0e367ee6edf263a.webp","tile":[0,110,34]},"9780586058398":{"ratio":0.1646,"tone":"#cf8558","src":"assets/perf/8b03293a2a7bc52292af5e88.webp","tile":[0,144,64]},"9780586071106":{"ratio":0.1814,"tone":"#837a77","src":"assets/perf/74935d360ff6b8b7a0c24364.webp","tile":[0,208,71]},"9780586071113":{"ratio":0.176,"tone":"#7b8b81","src":"assets/perf/323fa1055d8b197c680f2d35.webp","tile":[0,279,69]},"9780008279554":{"ratio":0.0673,"tone":"#332b1d","src":"assets/perf/d78237cc9baddd3fda63f8f0.webp","tile":[0,348,26]},"9780586025949":{"ratio":0.0627,"tone":"#626d5c","src":"assets/perf/cef2cd76bb84b4058c9cf056.webp","tile":[0,374,25]},"9780586057247":{"ratio":0.2176,"tone":"#695f48","src":"assets/perf/d0e2cacd6536f39e2411fb72.webp","tile":[0,399,85]},"9780586008355":{"ratio":0.0603,"tone":"#686384","src":"assets/perf/9b1dc382098b29dd8e6faa40.webp","tile":[0,484,23]},"9780586010167":{"ratio":0.069,"tone":"#516288","src":"assets/perf/a3e1c00cf1c0bd64e7a72163.webp","tile":[0,507,27]},"9780586061992":{"ratio":0.1407,"tone":"#814944","src":"assets/perf/a94bc01646208a667f323a4b.webp","tile":[0,534,55]},"9780008277796":{"ratio":0.1299,"tone":"#918059","src":"assets/perf/1733f9baf81b72e19f88706d.webp","tile":[0,589,51]},"9780006476474":{"ratio":0.1368,"tone":"#d8ac24","src":"assets/perf/b9ca1d65b40542655a9aa32a.webp","tile":[0,640,53]},"9780006480167":{"ratio":0.1367,"tone":"#d5a82f","src":"assets/perf/c1c61fddeace16cb85b43190.webp","tile":[2,790,53]},"9780765370624":{"ratio":0.1111,"tone":"#887566","src":"assets/perf/4f8f850775d5b53ba29bc84e.webp","tile":[0,731,44]},"9780765344151":{"ratio":0.171,"tone":"#ac9b82","src":"assets/perf/608abe2c3a71d10a41975903.webp","tile":[0,830,67]},"9780812550757":{"ratio":0.1408,"tone":"#9e8783","src":"assets/perf/5ddd615663dae3cf9e766857.webp","tile":[0,775,55]},"9780812509250":{"ratio":0.1685,"tone":"#774956","src":"assets/perf/a65860448cf2bbc58e557826.webp","tile":[2,843,66]},"9780812522396":{"ratio":0.1292,"tone":"#495c69","src":"assets/perf/386fd6c26a04b85863650259.webp","tile":[2,909,51]},"9780812575712":{"ratio":0.1592,"tone":"#3e6b8f","src":"assets/perf/1a8bfe37392f4d6ebdc2dc59.webp","tile":[0,897,62]},"9780812565959":{"ratio":0.1699,"tone":"#d9b394","src":"assets/perf/146e430d2494b9cb79284b65.webp","tile":[0,959,66]},"9780765340054":{"ratio":0.1334,"tone":"#aa764c","src":"assets/perf/951e8785006460d3b0b573e6.webp","tile":[0,1025,52]},"9780812571394":{"ratio":0.1319,"tone":"#ac917b","src":"assets/perf/07162d48fa401ea8617fb191.webp","tile":[2,960,51]},"9780765368669":{"ratio":0.1093,"tone":"#745d75","src":"assets/perf/cf88e286c3e99baa932f1cf2.webp","tile":[2,1011,43]},"9780765347985":{"ratio":0.074,"tone":"#7d686c","src":"assets/perf/7708e223c13a6bd89af50799.webp","tile":[0,1077,29]},"9780765398291":{"ratio":0.0622,"tone":"#a3a063","src":"assets/perf/0305c3f8a81bf13e444901ab.webp","tile":[0,1106,24]},"9781529157468":{"ratio":0.1513,"tone":"#504242","src":"assets/perf/3678b4135e1f48fabd08ad01.webp","tile":[2,709,59]},"9781590307281":{"ratio":0.1266,"tone":"#dccac6","src":"assets/perf/6f891d6c66963d01ca5f8f30.webp","tile":[2,408,49]},"9780140624113":{"ratio":0.1169,"tone":"#b9a67a","src":"assets/perf/92a98b0635ebf344fc9279ac.webp","tile":[1,21,46]},"9780141184746":{"ratio":0.0364,"tone":"#a7bbaf","src":"assets/perf/bba40f3243f8e096366d6292.webp","tile":[2,394,14]},"9780140449136":{"ratio":0.1576,"tone":"#2c2c2b","src":"assets/perf/f18660e655f219e3a0ea0bdb.webp","tile":[0,1497,62]},"9781774265215":{"ratio":0.0533,"tone":"#2f4561","src":"assets/perf/e85fc61389e9e5c6ed69dcd1.webp","tile":[1,0,21]},"9780141442259":{"ratio":0.0479,"tone":"#43372d","src":"assets/perf/646c0717a7f2969d61db6161.webp","tile":[1,908,19]},"9798692280657":{"ratio":0.0986,"tone":"#c8c5c1","src":"assets/perf/596192a657c7e29f4987b5be.webp","tile":[0,693,38]},"9781407173474":{"ratio":0.1102,"tone":"#36242e","src":"assets/perf/f410ad6523b1756f67300dd5.webp","tile":[0,0,43]},"9780099529125":{"ratio":0.1589,"tone":"#cd5b52","src":"assets/perf/ecebd329ff945da2fcc95861.webp","tile":[1,67,62]},"9780099282877":{"ratio":0.0797,"tone":"#a74540","src":"assets/perf/68e110a693e21baf7c4ac252.webp","tile":[1,555,31]},"9780752865744":{"ratio":0.0949,"tone":"#926c66","src":"assets/perf/58c2ea6dc3ea17de47ad27d0.webp","tile":[1,871,37]},"9781847496270":{"ratio":0.057,"tone":"#496b64","src":"assets/perf/676c41500e774b5e82b467fd.webp","tile":[2,768,22]},"9781847493774":{"ratio":0.2304,"tone":"#c0655c","src":"assets/perf/3561266319f68a3578f7e180.webp","tile":[0,1130,90]},"9781408894620":{"ratio":0.0985,"tone":"#da61a0","src":"assets/perf/7890a58c61c326d8e56ce282.webp","tile":[1,927,38]},"9781408894637":{"ratio":0.1097,"tone":"#11a3aa","src":"assets/perf/8947500241a357ee35bce85d.webp","tile":[2,0,43]},"9781408894644":{"ratio":0.1379,"tone":"#a696b4","src":"assets/perf/7a6a27df3ad19cb037ca50bd.webp","tile":[2,43,54]},"9781408894651":{"ratio":0.1865,"tone":"#f15631","src":"assets/perf/f181131f1d0ab08e0c6f4111.webp","tile":[2,97,73]},"9781408894750":{"ratio":0.2344,"tone":"#f7d22e","src":"assets/perf/852f5f8e641b2838d1ffe680.webp","tile":[2,170,92]},"9781408894767":{"ratio":0.1527,"tone":"#4fa4d8","src":"assets/perf/521d1e59e085c4cded6145fa.webp","tile":[2,262,60]},"9781408894743":{"ratio":0.1837,"tone":"#f49e2e","src":"assets/perf/9818db2ce3aef194e6261d3e.webp","tile":[2,322,72]},"9780751565362":{"ratio":0.1096,"tone":"#444034","src":"assets/perf/e431ef8df66d432ec8094e6b.webp","tile":[2,1054,43]},"9780008376116":{"ratio":0.1308,"tone":"#b1ab87","src":"assets/perf/319be437a82433e1a398ec32.webp","tile":[2,457,51]},"9780008376123":{"ratio":0.1808,"tone":"#8f7961","src":"assets/perf/b940be5457792b90a92556e4.webp","tile":[2,508,70]},"9780008376130":{"ratio":0.15,"tone":"#78776f","src":"assets/perf/b2b613ec3c28a88f6ae80f12.webp","tile":[2,578,59]},"9780008376147":{"ratio":0.184,"tone":"#a9a993","src":"assets/perf/142544863982c9c2b248d123.webp","tile":[2,637,72]},"9780143303831":{"ratio":0.0707,"tone":"#9d746d","src":"assets/perf/3ca19db2d806adb884cc1eba.webp","tile":[1,586,27]},"9780143303848":{"ratio":0.0741,"tone":"#858995","src":"assets/perf/9acb6260befb1e7a17cf611e.webp","tile":[1,613,29]},"9780143304555":{"ratio":0.0752,"tone":"#97977f","src":"assets/perf/127ba6eeaf096f99e34b789f.webp","tile":[1,642,29]},"9780143304951":{"ratio":0.0758,"tone":"#d1a651","src":"assets/perf/28000ced6c30b9ad3163a430.webp","tile":[1,671,30]},"9780143304999":{"ratio":0.0762,"tone":"#9b898e","src":"assets/perf/cf62df0fc3a9d8ce99f06e54.webp","tile":[1,701,30]},"9780143306641":{"ratio":0.0715,"tone":"#8599a8","src":"assets/perf/34a03a402068ea45e0cf261e.webp","tile":[1,731,28]},"9780143307334":{"ratio":0.0717,"tone":"#907c74","src":"assets/perf/e4c83f3e8827eae7a1a78d2e.webp","tile":[1,759,28]},"9780143308089":{"ratio":0.0735,"tone":"#a8a87d","src":"assets/perf/7a887561020c1ca8f26adfb1.webp","tile":[1,787,29]},"9780143308591":{"ratio":0.0724,"tone":"#d0733d","src":"assets/perf/a0fbafd85ed78ee9a8defe7e.webp","tile":[1,816,28]},"9780143309000":{"ratio":0.068,"tone":"#746c5a","src":"assets/perf/d815285518cb34b816b58ed8.webp","tile":[1,844,27]},"9780753715321":{"ratio":0.1329,"tone":"#b09387","src":"assets/perf/db2516be4021317a39f251b0.webp","tile":[2,1097,52]},"9780521657976":{"ratio":0.068,"tone":"#e7d1a4","src":"assets/perf/17a7e970f13e9f8a2403d58f.webp","tile":[2,1149,27]},"9781949460865":{"ratio":0.1482,"tone":"#565051","src":"assets/perf/37c574a9853c897ee2279014.webp","tile":[2,1176,58]},"The Shadow of Altaris":{"ratio":0.0974,"tone":"#453e39","src":"assets/perf/0b14d171686961e0edf2159d.webp","tile":[2,1234,38]}}, fixture=[{"id":"local-9781399611237","isbn":"9781399611237","title":"The Collected Stories of Philip K. Dick, Volume 1","author":"Philip K. Dick","publisher":"Gollancz","year":2023,"pages":624,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781399611237","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781399611237.webp","coverCandidates":["https://cdn.waterstones.com/bookjackets/large/9781/3996/9781399611237.jpg","https://covers.openlibrary.org/b/isbn/9781399611237-L.jpg?default=false","https://books.google.com/books/content?vid=ISBN9781399611237&printsec=frontcover&img=1&zoom=1"],"referenceCover":"assets/reviewed-covers/87e50c8668b74a47f318.jpg","referenceCrop":null,"referenceSource":"https://www.waterstones.com/books/search/term/9781399611237","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781399611237","Google Books":"https://books.google.com/books?vid=ISBN9781399611237","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781399611237"},"remoteReferenceCover":"https://cdn.waterstones.com/bookjackets/large/9781/3996/9781399611237.jpg","heightMm":196,"widthMm":128},{"id":"local-9781399611251","isbn":"9781399611251","title":"The Collected Stories of Philip K. Dick, Volume 2","author":"Philip K. Dick","publisher":"Gollancz","year":2023,"pages":624,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781399611251","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781399611251.webp","coverCandidates":["https://cdn.waterstones.com/bookjackets/large/9781/3996/9781399611251.jpg","https://covers.openlibrary.org/b/isbn/9781399611251-L.jpg?default=false","https://books.google.com/books/content?vid=ISBN9781399611251&printsec=frontcover&img=1&zoom=1"],"referenceCover":"assets/reviewed-covers/10148f11987703311237.jpg","referenceCrop":null,"referenceSource":"https://www.waterstones.com/books/search/term/9781399611251","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781399611251","Google Books":"https://books.google.com/books?vid=ISBN9781399611251","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781399611251"},"remoteReferenceCover":"https://cdn.waterstones.com/bookjackets/large/9781/3996/9781399611251.jpg","heightMm":196,"widthMm":126},{"id":"local-9781399611275","isbn":"9781399611275","title":"The Collected Stories of Philip K. Dick, Volume 3","author":"Philip K. Dick","publisher":"Gollancz","year":2023,"pages":672,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781399611275","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781399611275.webp","coverCandidates":["https://cdn.waterstones.com/bookjackets/large/9781/3996/9781399611275.jpg","https://covers.openlibrary.org/b/isbn/9781399611275-L.jpg?default=false","https://books.google.com/books/content?vid=ISBN9781399611275&printsec=frontcover&img=1&zoom=1"],"referenceCover":"assets/reviewed-covers/e420146a77be70d21d9f.jpg","referenceCrop":null,"referenceSource":"https://www.waterstones.com/books/search/term/9781399611275","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781399611275","Google Books":"https://books.google.com/books?vid=ISBN9781399611275","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781399611275"},"remoteReferenceCover":"https://cdn.waterstones.com/bookjackets/large/9781/3996/9781399611275.jpg","heightMm":196,"widthMm":126},{"id":"local-9781399611299","isbn":"9781399611299","title":"The Collected Stories of Philip K. Dick, Volume 4","author":"Philip K. Dick","publisher":"Gollancz","year":2023,"pages":624,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781399611299","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781399611299.webp","coverCandidates":["https://store.gollancz.co.uk/cdn/shop/products/9781399611299-original.jpg?v=1763622888&width=1946","https://covers.openlibrary.org/b/isbn/9781399611299-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9781/3996/9781399611299.jpg","https://books.google.com/books/content?vid=ISBN9781399611299&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781399611299","Google Books":"https://books.google.com/books?vid=ISBN9781399611299","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781399611299"},"heightMm":196,"widthMm":128},{"id":"local-9780340960196","isbn":"9780340960196","title":"Dune","author":"Frank Herbert","publisher":"Hodder & Stoughton","year":2015,"pages":592,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9780340960196","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780340960196.webp","coverCandidates":["https://cdn.waterstones.com/bookjackets/large/9780/3409/9780340960196.jpg","https://covers.openlibrary.org/b/isbn/9780340960196-L.jpg?default=false","https://books.google.com/books/content?vid=ISBN9780340960196&printsec=frontcover&img=1&zoom=1","https://www.hachette.co.uk/wp-content/uploads/2023/04/hbg-title-dune-506.jpg?w=437","https://www.bibdsl.co.uk/bds-images/l/978034/9780340960196.jpg"],"referenceCover":"assets/reviewed-covers/64808b44c1e15ef52a3a.jpg","referenceCrop":null,"referenceSource":"https://www.waterstones.com/books/search/term/9780340960196","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780340960196","Google Books":"https://books.google.com/books?vid=ISBN9780340960196","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780340960196"},"repairCovers":["https://www.hachette.co.uk/wp-content/uploads/2023/04/hbg-title-dune-506.jpg?w=437","https://www.bibdsl.co.uk/bds-images/l/978034/9780340960196.jpg","https://covers.openlibrary.org/b/isbn/9780340960196-L.jpg?default=false"],"coverSourceCheck":"ISBN image visually inspected (physical printing not certified)","remoteReferenceCover":"https://cdn.waterstones.com/bookjackets/large/9780/3409/9780340960196.jpg"},{"id":"local-9781473655324","isbn":"9781473655324","title":"Dune Messiah","author":"Frank Herbert","publisher":"Hodder & Stoughton","year":2017,"pages":304,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781473655324","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781473655324.webp","coverCandidates":["https://cdn.waterstones.com/bookjackets/large/9781/4736/9781473655324.jpg","https://covers.openlibrary.org/b/isbn/9781473655324-L.jpg?default=false","https://books.google.com/books/content?vid=ISBN9781473655324&printsec=frontcover&img=1&zoom=1","https://www.bibdsl.co.uk/bds-images/l/978147/9781473655324.jpg"],"referenceCover":"assets/reviewed-covers/239c28b9e4fa34eac143.jpg","referenceCrop":null,"referenceSource":"https://www.waterstones.com/books/search/term/9781473655324","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781473655324","Google Books":"https://books.google.com/books?vid=ISBN9781473655324","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781473655324"},"repairCovers":["https://www.bibdsl.co.uk/bds-images/l/978147/9781473655324.jpg","https://covers.openlibrary.org/b/isbn/9781473655324-L.jpg?default=false"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified","remoteReferenceCover":"https://cdn.waterstones.com/bookjackets/large/9781/4736/9781473655324.jpg"},{"id":"local-9781473233782","isbn":"9781473233782","title":"Children of Dune","author":"Frank Herbert","publisher":"Gollancz","year":2021,"pages":null,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781473233782","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781473233782.webp","coverCandidates":["https://cdn.waterstones.com/bookjackets/large/9781/4732/9781473233782.jpg","https://covers.openlibrary.org/b/isbn/9781473233782-L.jpg?default=false","https://books.google.com/books/content?vid=ISBN9781473233782&printsec=frontcover&img=1&zoom=1","https://www.bibdsl.co.uk/bds-images/l/978147/9781473233782.jpg"],"referenceCover":"assets/reviewed-covers/200547fba55d7d01d124.jpg","referenceCrop":null,"referenceSource":"https://www.waterstones.com/books/search/term/9781473233782","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781473233782","Google Books":"https://books.google.com/books?vid=ISBN9781473233782","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781473233782"},"repairCovers":["https://www.bibdsl.co.uk/bds-images/l/978147/9781473233782.jpg","https://covers.openlibrary.org/b/isbn/9781473233782-L.jpg?default=false"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified","remoteReferenceCover":"https://cdn.waterstones.com/bookjackets/large/9781/4732/9781473233782.jpg"},{"id":"local-9781473233805","isbn":"9781473233805","title":"God Emperor of Dune","author":"Frank Herbert","publisher":"Gollancz","year":2021,"pages":null,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781473233805","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781473233805.webp","coverCandidates":["https://cdn.waterstones.com/bookjackets/large/9781/4732/9781473233805.jpg","https://covers.openlibrary.org/b/isbn/9781473233805-L.jpg?default=false","https://books.google.com/books/content?vid=ISBN9781473233805&printsec=frontcover&img=1&zoom=1","https://www.bibdsl.co.uk/bds-images/l/978147/9781473233805.jpg"],"referenceCover":"assets/reviewed-covers/1c7618ab5de995a741b7.jpg","referenceCrop":null,"referenceSource":"https://www.waterstones.com/books/search/term/9781473233805","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781473233805","Google Books":"https://books.google.com/books?vid=ISBN9781473233805","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781473233805"},"repairCovers":["https://www.bibdsl.co.uk/bds-images/l/978147/9781473233805.jpg","https://covers.openlibrary.org/b/isbn/9781473233805-L.jpg?default=false"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified","remoteReferenceCover":"https://cdn.waterstones.com/bookjackets/large/9781/4732/9781473233805.jpg"},{"id":"local-9781473233799","isbn":"9781473233799","title":"Heretics of Dune","author":"Frank Herbert","publisher":"Gollancz","year":2021,"pages":null,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781473233799","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781473233799.webp","coverCandidates":["https://cdn.waterstones.com/bookjackets/large/9781/4732/9781473233799.jpg","https://covers.openlibrary.org/b/isbn/9781473233799-L.jpg?default=false","https://books.google.com/books/content?vid=ISBN9781473233799&printsec=frontcover&img=1&zoom=1","https://www.bibdsl.co.uk/bds-images/l/978147/9781473233799.jpg"],"referenceCover":"assets/reviewed-covers/85ecdc1ef5a868c0c9e6.jpg","referenceCrop":null,"referenceSource":"https://www.waterstones.com/books/search/term/9781473233799","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781473233799","Google Books":"https://books.google.com/books?vid=ISBN9781473233799","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781473233799"},"repairCovers":["https://www.bibdsl.co.uk/bds-images/l/978147/9781473233799.jpg","https://covers.openlibrary.org/b/isbn/9781473233799-L.jpg?default=false"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified","remoteReferenceCover":"https://cdn.waterstones.com/bookjackets/large/9781/4732/9781473233799.jpg"},{"id":"local-9781473233812","isbn":"9781473233812","title":"Chapterhouse: Dune","author":"Frank Herbert","publisher":"Gollancz","year":2021,"pages":480,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781473233812","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781473233812.webp","coverCandidates":["https://cdn.waterstones.com/bookjackets/large/9781/4732/9781473233812.jpg","https://covers.openlibrary.org/b/isbn/9781473233812-L.jpg?default=false","https://books.google.com/books/content?vid=ISBN9781473233812&printsec=frontcover&img=1&zoom=1","https://www.bibdsl.co.uk/bds-images/l/978147/9781473233812.jpg"],"referenceCover":"assets/reviewed-covers/8ecad6c282356e1b74b2.jpg","referenceCrop":null,"referenceSource":"https://www.waterstones.com/books/search/term/9781473233812","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781473233812","Google Books":"https://books.google.com/books?vid=ISBN9781473233812","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781473233812"},"repairCovers":["https://www.bibdsl.co.uk/bds-images/l/978147/9781473233812.jpg","https://covers.openlibrary.org/b/isbn/9781473233812-L.jpg?default=false"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified","remoteReferenceCover":"https://cdn.waterstones.com/bookjackets/large/9781/4732/9781473233812.jpg"},{"id":"local-9780441172719","isbn":"9780441172719","title":"Dune","author":"Frank Herbert","publisher":"Ace","year":1990,"pages":883,"editionSource":"https://mitpressbookstore.mit.edu/book/9780441172719","editionBasis":"ISBN reused","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780441172719.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780441172719-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/4411/9780441172719.jpg","https://books.google.com/books/content?vid=ISBN9780441172719&printsec=frontcover&img=1&zoom=1","https://www.bibdsl.co.uk/bds-images/l/978044/9780441172719.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780441172719","Google Books":"https://books.google.com/books?vid=ISBN9780441172719","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780441172719"},"repairCovers":["https://www.bibdsl.co.uk/bds-images/l/978044/9780441172719.jpg","https://covers.openlibrary.org/b/isbn/9780441172719-L.jpg?default=false"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"local-9780586010808","isbn":"9780586010808","title":"Foundation","author":"Isaac Asimov","publisher":"Granada","year":1984,"pages":234,"editionSource":"https://richarddalbyslibrary.com/products/isaac-asimov-foundation-granada-publishing-1984-paperbacks","editionBasis":"cover edition","artist":"Tim White","binding":"Paperback","coverEdition":{"url":"https://richarddalbyslibrary.com/cdn/shop/files/2025_05_0511_15OfficeLens_14_1024x1024%402x.jpg?v=1746515482","mode":"photo","status":"candidate source; front file not retrieved"},"coverStatus":"candidate source; front file not retrieved","localCover":"assets/covers/9780586010808.webp","coverCandidates":["https://images02.nicepage.com/f772c7d5668f1dd1f3ae2d3e/d3b0856862415686ba8586fd/foundgranada84-87.jpg","https://richarddalbyslibrary.com/cdn/shop/files/2025_05_0511_15OfficeLens_14_1024x1024%402x.jpg?v=1746515482"],"referenceCover":"assets/edition-covers/9780586010808-front.jpg","referenceCrop":null,"referenceSource":"https://starfarersf.nicepage.io/Foundation.html","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780586010808","Google Books":"https://books.google.com/books?vid=ISBN9780586010808","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780586010808"},"remoteReferenceCover":"https://images02.nicepage.com/f772c7d5668f1dd1f3ae2d3e/d3b0856862415686ba8586fd/foundgranada84-87.jpg","originalYear":1951,"editionFamily":"Tim White / Granada–Grafton","coverFamilyConfirmed":true},{"id":"local-9780586013557","isbn":"9780586013557","title":"Foundation and Empire","author":"Isaac Asimov","publisher":"Granada","year":1984,"pages":240,"editionSource":"https://bearalley.blogspot.com/2011/09/isaac-asimov-sf-cover-gallery.html","editionBasis":"cover edition","artist":"Tim White","binding":"Paperback","coverEdition":{"url":"https://4.bp.blogspot.com/-dxggFNnlMbc/TmVFC1V0fXI/AAAAAAAAVG0/F29t3-K5D18/s1600/Granada-1355-y%2BAsimov%2BFoundation%2Band%2BEmpire.jpg","mode":"wrap","status":"matching jacket artwork"},"coverStatus":"matching jacket artwork","localCover":"assets/covers/9780586013557.webp","coverCandidates":["https://4.bp.blogspot.com/-dxggFNnlMbc/TmVFC1V0fXI/AAAAAAAAVG0/F29t3-K5D18/s1600/Granada-1355-y%2BAsimov%2BFoundation%2Band%2BEmpire.jpg"],"referenceCover":"assets/edition-covers/9780586013557-front.jpg","referenceCrop":null,"referenceSource":"https://bearalley.blogspot.com/2011/09/isaac-asimov-sf-cover-gallery.html","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780586013557","Google Books":"https://books.google.com/books?vid=ISBN9780586013557","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780586013557"},"remoteReferenceCover":"https://4.bp.blogspot.com/-dxggFNnlMbc/TmVFC1V0fXI/AAAAAAAAVG0/F29t3-K5D18/s1600/Granada-1355-y%2BAsimov%2BFoundation%2Band%2BEmpire.jpg","originalYear":1952,"editionFamily":"Tim White / Granada–Grafton","coverFamilyConfirmed":true},{"id":"local-9780586017135","isbn":"9780586017135","title":"Second Foundation","author":"Isaac Asimov","publisher":"Granada","year":1984,"pages":240,"editionSource":"https://bearalley.blogspot.com/2011/09/isaac-asimov-sf-cover-gallery.html","editionBasis":"cover edition","artist":"Tim White","binding":"Paperback","coverEdition":{"url":"https://1.bp.blogspot.com/-s38yyVah-GM/TmVFIT7qjRI/AAAAAAAAVG4/aPfYbkrlfzY/s1600/Granada-1713-w%2BAsimov%2BSecond%2BFoundation.jpg","mode":"wrap","status":"matching jacket artwork"},"coverStatus":"matching jacket artwork","localCover":"assets/covers/9780586017135.webp","coverCandidates":["https://1.bp.blogspot.com/-s38yyVah-GM/TmVFIT7qjRI/AAAAAAAAVG4/aPfYbkrlfzY/s1600/Granada-1713-w%2BAsimov%2BSecond%2BFoundation.jpg"],"referenceCover":"assets/edition-covers/9780586017135-front.jpg","referenceCrop":null,"referenceSource":"https://bearalley.blogspot.com/2011/09/isaac-asimov-sf-cover-gallery.html","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780586017135","Google Books":"https://books.google.com/books?vid=ISBN9780586017135","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780586017135"},"remoteReferenceCover":"https://1.bp.blogspot.com/-s38yyVah-GM/TmVFIT7qjRI/AAAAAAAAVG4/aPfYbkrlfzY/s1600/Granada-1713-w%2BAsimov%2BSecond%2BFoundation.jpg","originalYear":1953,"editionFamily":"Tim White / Granada–Grafton","coverFamilyConfirmed":true},{"id":"local-9780586058398","isbn":"9780586058398","title":"Foundation's Edge","author":"Isaac Asimov","publisher":"Granada","year":1984,"pages":432,"editionSource":"https://www.abebooks.com/Foundations-Edge-Asimov-Isaac-cover-art/1153257285/bd","editionBasis":"cover edition","artist":"Tim White","binding":"Paperback","coverEdition":{"url":"https://3.bp.blogspot.com/-lc_xlJsSyPs/TmVGm-_6wyI/AAAAAAAAVG8/2UmmbykbMXw/s1600/Granada-5839-d%2BAsimov%2BFoundations%2BEdge.jpg","mode":"wrap","status":"matching jacket artwork"},"coverStatus":"matching jacket artwork","localCover":"assets/covers/9780586058398.webp","coverCandidates":["https://3.bp.blogspot.com/-lc_xlJsSyPs/TmVGm-_6wyI/AAAAAAAAVG8/2UmmbykbMXw/s1600/Granada-5839-d%2BAsimov%2BFoundations%2BEdge.jpg"],"referenceCover":"assets/edition-covers/9780586058398-front.jpg","referenceCrop":null,"referenceSource":"https://bearalley.blogspot.com/2011/09/isaac-asimov-sf-cover-gallery.html","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780586058398","Google Books":"https://books.google.com/books?vid=ISBN9780586058398","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780586058398"},"remoteReferenceCover":"https://3.bp.blogspot.com/-lc_xlJsSyPs/TmVGm-_6wyI/AAAAAAAAVG8/2UmmbykbMXw/s1600/Granada-5839-d%2BAsimov%2BFoundations%2BEdge.jpg","originalYear":1982,"editionFamily":"Tim White / Granada–Grafton","coverFamilyConfirmed":true},{"id":"local-9780586071106","isbn":"9780586071106","title":"Foundation and Earth","author":"Isaac Asimov","publisher":"Grafton","year":1987,"pages":510,"editionSource":"https://bearalley.blogspot.com/2011/09/isaac-asimov-sf-cover-gallery.html","editionBasis":"cover edition","artist":"Tim White","binding":"Paperback","coverEdition":{"url":"https://pictures.abebooks.com/inventory/32082287921._SL300_.jpg","mode":"photo","quad":[0.205,0.2,0.823,0.183,0.779,0.88,0.235,0.953],"status":"matching cover photo; low resolution"},"coverStatus":"matching cover photo; low resolution","localCover":"assets/covers/9780586071106.webp","coverCandidates":["https://pictures.abebooks.com/inventory/32082287921._SL300_.jpg"],"referenceSource":"https://starfarersf.nicepage.io/Foundation.html","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780586071106","Google Books":"https://books.google.com/books?vid=ISBN9780586071106","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780586071106"},"originalYear":1986,"editionFamily":"Tim White / Granada–Grafton","referenceCover":"assets/edition-covers/9780586071106-front.jpg","referenceCrop":null,"coverFamilyConfirmed":true},{"id":"local-9780586071113","isbn":"9780586071113","title":"Prelude to Foundation","author":"Isaac Asimov","publisher":"Grafton","year":1989,"pages":460,"editionSource":"https://bearalley.blogspot.com/2011/09/isaac-asimov-sf-cover-gallery.html","editionBasis":"cover edition","artist":"Tim White","binding":"Paperback","coverEdition":{"url":"https://2.bp.blogspot.com/_XhAzekAG0tg/TG2Sukdg7XI/AAAAAAAAEXQ/-v6dZ1qkbDo/s640/PRELUDE%2BTO%2BFOUNDATION.jpg","mode":"front","status":"matching cover artwork"},"coverStatus":"matching cover artwork","localCover":"assets/covers/9780586071113.webp","coverCandidates":["https://2.bp.blogspot.com/_XhAzekAG0tg/TG2Sukdg7XI/AAAAAAAAEXQ/-v6dZ1qkbDo/s640/PRELUDE%2BTO%2BFOUNDATION.jpg"],"referenceCover":"assets/reviewed-covers/9ebfac8cbd643793d9ea.jpg","referenceCrop":null,"referenceSource":"https://bearalley.blogspot.com/2011/09/isaac-asimov-sf-cover-gallery.html","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780586071113","Google Books":"https://books.google.com/books?vid=ISBN9780586071113","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780586071113"},"remoteReferenceCover":"https://2.bp.blogspot.com/_XhAzekAG0tg/TG2Sukdg7XI/AAAAAAAAEXQ/-v6dZ1qkbDo/s640/PRELUDE%2BTO%2BFOUNDATION.jpg","originalYear":1988,"editionFamily":"Tim White / Granada–Grafton","coverFamilyConfirmed":true},{"id":"local-9780008279554","isbn":"9780008279554","title":"I, Robot","author":"Isaac Asimov","publisher":"HarperVoyager","year":2018,"pages":256,"editionSource":"https://www.bol.com/nl/nl/p/i-robot/9200000082079177/","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780008279554.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780008279554-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/0082/9780008279554.jpg","https://books.google.com/books/content?vid=ISBN9780008279554&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780008279554","Google Books":"https://books.google.com/books?vid=ISBN9780008279554","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780008279554"},"originalYear":1950,"editionFamily":"Owner-confirmed painted Voyager style (individual cover review pending)"},{"id":"local-9780586025949","isbn":"9780586025949","title":"The Rest of the Robots","author":"Isaac Asimov","publisher":"HarperCollins Voyager","year":1993,"pages":223,"editionSource":"https://books.google.com/books/about/The_Rest_of_the_Robots.html?id=DnrxkQEACAAJ","editionBasis":"ISBN reused","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780586025949.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780586025949-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/5860/9780586025949.jpg","https://books.google.com/books/content?vid=ISBN9780586025949&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780586025949","Google Books":"https://books.google.com/books?vid=ISBN9780586025949","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780586025949"},"originalYear":1964,"editionFamily":"Owner-confirmed painted Voyager style (individual cover review pending)"},{"id":"local-9780586057247","isbn":"9780586057247","title":"The Complete Robot","author":"Isaac Asimov","publisher":"HarperCollins Voyager","year":1995,"pages":688,"editionSource":"https://www.abebooks.co.uk/9780586057247/Complete-Robot-Isaac-Asimov-Voyager-0586057242/plp","editionBasis":"ISBN reused","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780586057247.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780586057247-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/5860/9780586057247.jpg","https://books.google.com/books/content?vid=ISBN9780586057247&printsec=frontcover&img=1&zoom=1"],"coverReview":"Matched Voyager spine and edition-specific cover","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780586057247","Google Books":"https://books.google.com/books?vid=ISBN9780586057247","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780586057247"},"referenceCover":"assets/reviewed-covers/c75ae8ee0cd4c85db556.jpg","referenceSource":"https://bearalley.blogspot.com/2011/09/isaac-asimov-sf-cover-gallery.html","referenceCrop":null,"artist":"Chris Moore","remoteReferenceCover":"https://4.bp.blogspot.com/-_BAqsPEFrio/T0kvo6peVqI/AAAAAAAAXOQ/uKHERFpjM6I/s1600/Voyager-05724-p%2BAsimov%2BComplete%2BRobot.jpg","originalYear":1982,"editionFamily":"Owner-confirmed painted Voyager style (individual cover review pending)","coverFamilyConfirmed":true},{"id":"local-9780586008355","isbn":"9780586008355","title":"The Caves of Steel","author":"Isaac Asimov","publisher":"HarperCollins Voyager","year":1993,"pages":206,"editionSource":"https://www.campusbooks.com/books/9780586008355-the-caves-of-steel","editionBasis":"ISBN reused","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780586008355.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780586008355-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/5860/9780586008355.jpg","https://books.google.com/books/content?vid=ISBN9780586008355&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780586008355","Google Books":"https://books.google.com/books?vid=ISBN9780586008355","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780586008355"},"originalYear":1954,"editionFamily":"Owner-confirmed painted Voyager style (individual cover review pending)"},{"id":"local-9780586010167","isbn":"9780586010167","title":"The Naked Sun","author":"Isaac Asimov","publisher":"HarperCollins Voyager","year":1993,"pages":203,"editionSource":"https://bearalley.blogspot.com/2011/09/isaac-asimov-sf-cover-gallery.html","editionBasis":"ISBN reused","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780586010167.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780586010167-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/5860/9780586010167.jpg","https://books.google.com/books/content?vid=ISBN9780586010167&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780586010167","Google Books":"https://books.google.com/books?vid=ISBN9780586010167","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780586010167"},"originalYear":1957,"editionFamily":"Owner-confirmed painted Voyager style (individual cover review pending)"},{"id":"local-9780586061992","isbn":"9780586061992","title":"The Robots of Dawn","author":"Isaac Asimov","publisher":"HarperCollins Voyager","year":1994,"pages":477,"editionSource":"https://bearalley.blogspot.com/2011/09/isaac-asimov-sf-cover-gallery.html","editionBasis":"ISBN reused","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780586061992.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780586061992-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/5860/9780586061992.jpg","https://books.google.com/books/content?vid=ISBN9780586061992&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780586061992","Google Books":"https://books.google.com/books?vid=ISBN9780586061992","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780586061992"},"originalYear":1983,"editionFamily":"Owner-confirmed painted Voyager style (individual cover review pending)"},{"id":"local-9780008277796","isbn":"9780008277796","title":"Robots and Empire","author":"Isaac Asimov","publisher":"HarperVoyager","year":2018,"pages":448,"editionSource":"https://www.bol.com/nl/nl/p/robots-and-empire/9200000081755801/","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780008277796.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780008277796-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/0082/9780008277796.jpg","https://books.google.com/books/content?vid=ISBN9780008277796&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780008277796","Google Books":"https://books.google.com/books?vid=ISBN9780008277796","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780008277796"},"originalYear":1985,"editionFamily":"Owner-confirmed painted Voyager style (individual cover review pending)"},{"id":"683e70c8-1c13-451f-b3b7-92e62f885ebc","title":"The Complete Stories, Volume 1","author":"Isaac Asimov","publisher":"HarperCollins","year":1994,"pages":612,"isbn":"9780006476474","revision":1,"hasCover":0,"hasSpine":0,"cover":"https://covers.openlibrary.org/b/isbn/9780006476474-M.jpg?default=false","editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9780006476474","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780006476474.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780006476474-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/0064/9780006476474.jpg","https://books.google.com/books/content?vid=ISBN9780006476474&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780006476474","Google Books":"https://books.google.com/books?vid=ISBN9780006476474","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780006476474"},"originalYear":1990},{"id":"e85cf0a2-47a6-43e6-b5aa-d8f9b872ffec:0","title":"Ender's Game","author":"Orson Scott Card","publisher":"Tor","isbn":"9780765370624","revision":1,"cover":"https://covers.openlibrary.org/b/isbn/9780765370624-M.jpg?default=false","setTitle":"Ender's Game Boxed Set II: Ender's Game, Ender in Exile, Speaker for the Dead","setYear":2013,"year":2013,"editionSource":"https://books.google.com/books/about/Ender_s_Game.html?id=WEW1cC7yaCQC","editionBasis":"boxed-set catalog / ISBN edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780765370624.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780765370624-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/7653/9780765370624.jpg","https://books.google.com/books/content?vid=ISBN9780765370624&printsec=frontcover&img=1&zoom=1","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780765370624.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780765370624.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780765370624","Google Books":"https://books.google.com/books?vid=ISBN9780765370624","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780765370624"},"repairCovers":["https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780765370624.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780765370624.jpg"],"coverSourceCheck":"ISBN image visually inspected (physical printing not certified)","editionFamily":"Tor / film tie-in","referenceCover":"assets/edition-covers/9780765370624.jpg","remoteReferenceCover":"https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780765370624.jpg","referenceCrop":null,"coverFamilyConfirmed":true},{"id":"27f22ee3-b9ca-4656-94d5-56a312d825c2:0","title":"Ender's Game","author":"Orson Scott Card","publisher":"Tor","isbn":"9780765370624","revision":2,"cover":"https://covers.openlibrary.org/b/isbn/9780765370624-M.jpg?default=false","setTitle":"Ender's Game Boxed Set I: Ender's Game, Ender's Shadow, Shadow of the Hegemon","setYear":2013,"year":2013,"editionSource":"https://books.google.com/books/about/Ender_s_Game.html?id=WEW1cC7yaCQC","editionBasis":"boxed-set catalog / ISBN edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780765370624.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780765370624-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/7653/9780765370624.jpg","https://books.google.com/books/content?vid=ISBN9780765370624&printsec=frontcover&img=1&zoom=1","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780765370624.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780765370624.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780765370624","Google Books":"https://books.google.com/books?vid=ISBN9780765370624","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780765370624"},"repairCovers":["https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780765370624.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780765370624.jpg"],"coverSourceCheck":"ISBN image visually inspected (physical printing not certified)","editionFamily":"Tor / film tie-in","referenceCover":"assets/edition-covers/9780765370624.jpg","remoteReferenceCover":"https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780765370624.jpg","referenceCrop":null,"coverFamilyConfirmed":true},{"id":"e85cf0a2-47a6-43e6-b5aa-d8f9b872ffec:1","title":"Ender in Exile","author":"Orson Scott Card","publisher":"Tor","isbn":"9780765344151","revision":1,"cover":"https://covers.openlibrary.org/b/isbn/9780765344151-M.jpg?default=false","setTitle":"Ender's Game Boxed Set II: Ender's Game, Ender in Exile, Speaker for the Dead","setYear":2013,"year":2009,"editionSource":"https://www.bookreporter.com/reviews/ender-in-exile","editionBasis":"boxed-set catalog / ISBN edition","pages":480,"binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780765344151.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780765344151-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/7653/9780765344151.jpg","https://books.google.com/books/content?vid=ISBN9780765344151&printsec=frontcover&img=1&zoom=1","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780765344151.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780765344151.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780765344151","Google Books":"https://books.google.com/books?vid=ISBN9780765344151","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780765344151"},"repairCovers":["https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780765344151.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780765344151.jpg"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"e85cf0a2-47a6-43e6-b5aa-d8f9b872ffec:2","title":"Speaker for the Dead","author":"Orson Scott Card","publisher":"Tor","isbn":"9780812550757","revision":1,"cover":"https://covers.openlibrary.org/b/isbn/9780812550757-M.jpg?default=false","setTitle":"Ender's Game Boxed Set II: Ender's Game, Ender in Exile, Speaker for the Dead","setYear":2013,"year":1994,"editionSource":"https://academic.macmillan.com/academictrade/9780812550757/speakerforthedead/","editionBasis":"boxed-set catalog / ISBN edition","pages":382,"binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780812550757.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780812550757-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/8125/9780812550757.jpg","https://books.google.com/books/content?vid=ISBN9780812550757&printsec=frontcover&img=1&zoom=1","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780812550757.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780812550757.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780812550757","Google Books":"https://books.google.com/books?vid=ISBN9780812550757","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780812550757"},"repairCovers":["https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780812550757.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780812550757.jpg"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"27f22ee3-b9ca-4656-94d5-56a312d825c2:1","title":"Ender's Shadow","author":"Orson Scott Card","publisher":"Tor","isbn":"9780812575712","revision":2,"cover":"https://covers.openlibrary.org/b/isbn/9780812575712-M.jpg?default=false","setTitle":"Ender's Game Boxed Set I: Ender's Game, Ender's Shadow, Shadow of the Hegemon","setYear":2013,"year":2000,"editionSource":"https://www.bookbrowse.com/more_info/index.cfm?book_number=500","editionBasis":"boxed-set catalog / ISBN edition","pages":480,"binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780812575712.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780812575712-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/8125/9780812575712.jpg","https://books.google.com/books/content?vid=ISBN9780812575712&printsec=frontcover&img=1&zoom=1","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780812575712.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780812575712.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780812575712","Google Books":"https://books.google.com/books?vid=ISBN9780812575712","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780812575712"},"repairCovers":["https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780812575712.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780812575712.jpg"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"27f22ee3-b9ca-4656-94d5-56a312d825c2:2","title":"Shadow of the Hegemon","author":"Orson Scott Card","publisher":"Tor","isbn":"9780812565959","revision":2,"cover":"https://covers.openlibrary.org/b/isbn/9780812565959-M.jpg?default=false","setTitle":"Ender's Game Boxed Set I: Ender's Game, Ender's Shadow, Shadow of the Hegemon","setYear":2013,"year":2001,"editionSource":"https://www.bol.com/nl/nl/f/shadow-of-the-hegemon/30370722/","editionBasis":"boxed-set catalog / ISBN edition","pages":451,"binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780812565959.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780812565959-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/8125/9780812565959.jpg","https://books.google.com/books/content?vid=ISBN9780812565959&printsec=frontcover&img=1&zoom=1","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780812565959.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780812565959.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780812565959","Google Books":"https://books.google.com/books?vid=ISBN9780812565959","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780812565959"},"repairCovers":["https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780812565959.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780812565959.jpg"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"local-9780765340054","isbn":"9780765340054","title":"Shadow Puppets","author":"Orson Scott Card","publisher":"Tor","year":2003,"pages":384,"editionSource":"https://us.macmillan.com/books/9780765340054/shadowpuppets/","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780765340054.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780765340054-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/7653/9780765340054.jpg","https://books.google.com/books/content?vid=ISBN9780765340054&printsec=frontcover&img=1&zoom=1","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780765340054.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780765340054.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780765340054","Google Books":"https://books.google.com/books?vid=ISBN9780765340054","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780765340054"},"repairCovers":["https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780765340054.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780765340054.jpg"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"local-9780765347985","isbn":"9780765347985","title":"First Meetings in Ender's Universe","author":"Orson Scott Card","publisher":"Tor","year":2004,"pages":208,"editionSource":"https://books.google.com/books?id=g2NqmAEACAAJ","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780765347985.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780765347985-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/7653/9780765347985.jpg","https://books.google.com/books/content?vid=ISBN9780765347985&printsec=frontcover&img=1&zoom=1","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780765347985.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780765347985.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780765347985","Google Books":"https://books.google.com/books?vid=ISBN9780765347985","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780765347985"},"repairCovers":["https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780765347985.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780765347985.jpg"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"local-9780765398291","isbn":"9780765398291","title":"A War of Gifts","author":"Orson Scott Card","publisher":"Tor","year":2017,"pages":128,"editionSource":"https://books.google.com/books/about/A_War_of_Gifts.html?id=7_gRMQAACAAJ","editionBasis":"catalog edition","binding":"Hardcover","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780765398291.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780765398291-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/7653/9780765398291.jpg","https://books.google.com/books/content?vid=ISBN9780765398291&printsec=frontcover&img=1&zoom=1","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780765398291.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780765398291.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780765398291","Google Books":"https://books.google.com/books?vid=ISBN9780765398291","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780765398291"},"repairCovers":["https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_1000H/9780765398291.jpg","https://images.macmillan.com/folio-assets/macmillan_us_frontbookcovers_350H/9780765398291.jpg"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"local-9781529157468","isbn":"9781529157468","title":"Project Hail Mary","author":"Andy Weir","publisher":"Penguin Random House","year":2022,"pages":null,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781529157468","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781529157468.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9781529157468-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9781/5291/9781529157468.jpg","https://books.google.com/books/content?vid=ISBN9781529157468&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781529157468","Google Books":"https://books.google.com/books?vid=ISBN9781529157468","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781529157468"}},{"id":"local-9781590307281","isbn":"9781590307281","title":"The Art of War","author":"Sun Tzu","publisher":"Shambhala","year":2009,"pages":320,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781590307281","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781590307281.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9781590307281-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9781/5903/9781590307281.jpg","https://books.google.com/books/content?vid=ISBN9781590307281&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781590307281","Google Books":"https://books.google.com/books?vid=ISBN9781590307281","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781590307281"}},{"id":"local-9780140624113","isbn":"9780140624113","title":"Madame Bovary","author":"Gustave Flaubert","publisher":"Penguin","year":2007,"pages":352,"editionSource":"https://www.fnac.com/a2578718/Gustave-Flaubert-Madame-bovary","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780140624113.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780140624113-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/1406/9780140624113.jpg","https://books.google.com/books/content?vid=ISBN9780140624113&printsec=frontcover&img=1&zoom=1","https://www.bibdsl.co.uk/bds-images/l/978014/9780140624113.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780140624113","Google Books":"https://books.google.com/books?vid=ISBN9780140624113","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780140624113"},"repairCovers":["https://www.bibdsl.co.uk/bds-images/l/978014/9780140624113.jpg"],"coverSourceCheck":"ISBN image visually inspected (physical printing not certified)"},{"id":"local-9780141184746","isbn":"9780141184746","title":"One Day in the Life of Ivan Denisovich","author":"Aleksandr Solzhenitsyn","publisher":"Penguin","year":2000,"pages":144,"editionSource":"https://www.penguin.com.au/books/one-day-in-the-life-of-ivan-denisovich-9780141184746","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780141184746.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780141184746-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/1411/9780141184746.jpg","https://books.google.com/books/content?vid=ISBN9780141184746&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780141184746","Google Books":"https://books.google.com/books?vid=ISBN9780141184746","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780141184746"}},{"id":"local-9780140449136","isbn":"9780140449136","title":"Crime and Punishment","author":"Fyodor Dostoyevsky","publisher":"Penguin","year":2003,"pages":720,"editionSource":"https://xlibros.eu/en/books/crime-and-punishment/","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780140449136.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780140449136-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/1404/9780140449136.jpg","https://books.google.com/books/content?vid=ISBN9780140449136&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780140449136","Google Books":"https://books.google.com/books?vid=ISBN9780140449136","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780140449136"}},{"id":"local-9781774265215","isbn":"9781774265215","title":"The Great Gatsby","author":"F. Scott Fitzgerald","publisher":"East India Publishing Company","year":2022,"pages":179,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781774265215","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781774265215.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9781774265215-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9781/7742/9781774265215.jpg","https://books.google.com/books/content?vid=ISBN9781774265215&printsec=frontcover&img=1&zoom=1","https://m.media-amazon.com/images/I/41nk190NVqL._SL500_.jpg","https://eastindiapublishing.com/cdn/shop/products/TheGreatGatsby-01.png?v=1666539243&width=600","https://www.worldofbooks.com/cdn/shop/files/1774265214.jpg?v=1751247376&width=1445"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781774265215","Google Books":"https://books.google.com/books?vid=ISBN9781774265215","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781774265215"},"repairCovers":["https://m.media-amazon.com/images/I/41nk190NVqL._SL500_.jpg","https://eastindiapublishing.com/cdn/shop/products/TheGreatGatsby-01.png?v=1666539243&width=600","https://www.worldofbooks.com/cdn/shop/files/1774265214.jpg?v=1751247376&width=1445"],"coverSourceCheck":"Exact ISBN retailer/publisher image links; image delivery not verified"},{"id":"local-9780141442259","isbn":"9780141442259","title":"The Prince","author":"Niccolò Machiavelli","publisher":"Penguin","year":2011,"pages":176,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9780141442259","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780141442259.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780141442259-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/1414/9780141442259.jpg","https://books.google.com/books/content?vid=ISBN9780141442259&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780141442259","Google Books":"https://books.google.com/books?vid=ISBN9780141442259","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780141442259"}},{"id":"local-9798692280657","isbn":"9798692280657","title":"Pride and Prejudice","author":"Jane Austen","publisher":"Hepburn Classics","year":2020,"pages":361,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/books/OL43380197M/Pride_and_Prejudice","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9798692280657.webp","coverCandidates":["https://m.media-amazon.com/images/I/51hLIfUNTrL._SL500_.jpg","https://covers.openlibrary.org/b/isbn/9798692280657-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9798/6922/9798692280657.jpg","https://books.google.com/books/content?vid=ISBN9798692280657&printsec=frontcover&img=1&zoom=1"],"referenceCover":"assets/reviewed-covers/07634fb36df6fbed92df.jpg","referenceCrop":null,"referenceSource":"https://www.buechertreff.de/details/5807-jane-austen-stolz-und-vorurteil/?itemID=1430677","coverReview":"spine artwork match","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9798692280657","Google Books":"https://books.google.com/books?vid=ISBN9798692280657","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9798692280657","Amazon":"https://www.amazon.com/dp/B08KMB7XVR"},"binding":"Paperback","remoteReferenceCover":"https://m.media-amazon.com/images/I/51hLIfUNTrL._SL500_.jpg"},{"id":"local-9781407173474","isbn":"9781407173474","title":"The Lines We Cross","author":"Randa Abdel-Fattah","publisher":"Scholastic","year":2017,"pages":null,"editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781407173474","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781407173474.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9781407173474-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9781/4071/9781407173474.jpg","https://books.google.com/books/content?vid=ISBN9781407173474&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781407173474","Google Books":"https://books.google.com/books?vid=ISBN9781407173474","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781407173474"}},{"id":"local-9780099529125","isbn":"9780099529125","title":"Catch-22","author":"Joseph Heller","publisher":"Vintage","year":2011,"pages":null,"editionSource":"https://www.penguin.com.au/books/catch-22-50th-anniversary-edition-9780099529125","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780099529125.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780099529125-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/0995/9780099529125.jpg","https://books.google.com/books/content?vid=ISBN9780099529125&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780099529125","Google Books":"https://books.google.com/books?vid=ISBN9780099529125","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780099529125"}},{"id":"local-9780099282877","isbn":"9780099282877","title":"The Talented Mr Ripley","author":"Patricia Highsmith","publisher":"Vintage","year":1999,"pages":272,"editionSource":"https://www.merlinlibrary.com/shop/general-books/the-talented-mr-ripley-patricia-highsmih/","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780099282877.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780099282877-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/0992/9780099282877.jpg","https://books.google.com/books/content?vid=ISBN9780099282877&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780099282877","Google Books":"https://books.google.com/books?vid=ISBN9780099282877","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780099282877"}},{"id":"local-9780752865744","isbn":"9780752865744","title":"Darkly Dreaming Dexter","author":"Jeff Lindsay","publisher":"Orion","year":2005,"pages":288,"editionSource":"https://www.bol.com/nl/nl/f/darkly-dreaming-dexter/30160127/","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780752865744.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780752865744-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/7528/9780752865744.jpg","https://books.google.com/books/content?vid=ISBN9780752865744&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780752865744","Google Books":"https://books.google.com/books?vid=ISBN9780752865744","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780752865744"}},{"id":"local-9781847496270","isbn":"9781847496270","title":"The Time Machine","author":"H. G. Wells","publisher":"Alma Classics","year":2017,"pages":null,"editionSource":"https://www.bloomsbury.com/uk/time-machine-9781847496270/","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781847496270.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9781847496270-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9781/8474/9781847496270.jpg","https://books.google.com/books/content?vid=ISBN9781847496270&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781847496270","Google Books":"https://books.google.com/books?vid=ISBN9781847496270","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781847496270"}},{"id":"local-9781847493774","isbn":"9781847493774","title":"Don Quixote","author":"Miguel de Cervantes","publisher":"Alma Classics","year":2014,"pages":992,"editionSource":"https://www.bol.com/be/nl/p/don-quixote/9200000024772282/","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781847493774.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9781847493774-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9781/8474/9781847493774.jpg","https://books.google.com/books/content?vid=ISBN9781847493774&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781847493774","Google Books":"https://books.google.com/books?vid=ISBN9781847493774","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781847493774"}},{"id":"local-9781408894620","isbn":"9781408894620","title":"Harry Potter and the Philosopher's Stone","author":"J. K. Rowling","publisher":"Bloomsbury","year":2018,"pages":null,"setTitle":"Harry Potter Boxed Set: The Complete Collection (Adult Paperback)","setISBN":"9781408898659","editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781408894620","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781408894620.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9781408894620-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9781/4088/9781408894620.jpg","https://books.google.com/books/content?vid=ISBN9781408894620&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781408894620","Google Books":"https://books.google.com/books?vid=ISBN9781408894620","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781408894620"}},{"id":"local-9781408894637","isbn":"9781408894637","title":"Harry Potter and the Chamber of Secrets","author":"J. K. Rowling","publisher":"Bloomsbury","year":2018,"pages":null,"setTitle":"Harry Potter Boxed Set: The Complete Collection (Adult Paperback)","setISBN":"9781408898659","editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781408894637","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781408894637.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9781408894637-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9781/4088/9781408894637.jpg","https://books.google.com/books/content?vid=ISBN9781408894637&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781408894637","Google Books":"https://books.google.com/books?vid=ISBN9781408894637","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781408894637"}},{"id":"local-9781408894644","isbn":"9781408894644","title":"Harry Potter and the Prisoner of Azkaban","author":"J. K. Rowling","publisher":"Bloomsbury","year":2018,"pages":null,"setTitle":"Harry Potter Boxed Set: The Complete Collection (Adult Paperback)","setISBN":"9781408898659","editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781408894644","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781408894644.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9781408894644-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9781/4088/9781408894644.jpg","https://books.google.com/books/content?vid=ISBN9781408894644&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781408894644","Google Books":"https://books.google.com/books?vid=ISBN9781408894644","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781408894644"}},{"id":"local-9781408894651","isbn":"9781408894651","title":"Harry Potter and the Goblet of Fire","author":"J. K. Rowling","publisher":"Bloomsbury","year":2018,"pages":null,"setTitle":"Harry Potter Boxed Set: The Complete Collection (Adult Paperback)","setISBN":"9781408898659","editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781408894651","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781408894651.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9781408894651-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9781/4088/9781408894651.jpg","https://books.google.com/books/content?vid=ISBN9781408894651&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781408894651","Google Books":"https://books.google.com/books?vid=ISBN9781408894651","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781408894651"}},{"id":"local-9781408894750","isbn":"9781408894750","title":"Harry Potter and the Order of the Phoenix","author":"J. K. Rowling","publisher":"Bloomsbury","year":2018,"pages":null,"setTitle":"Harry Potter Boxed Set: The Complete Collection (Adult Paperback)","setISBN":"9781408898659","editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781408894750","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781408894750.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9781408894750-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9781/4088/9781408894750.jpg","https://books.google.com/books/content?vid=ISBN9781408894750&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781408894750","Google Books":"https://books.google.com/books?vid=ISBN9781408894750","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781408894750"}},{"id":"local-9781408894767","isbn":"9781408894767","title":"Harry Potter and the Half-Blood Prince","author":"J. K. Rowling","publisher":"Bloomsbury","year":2018,"pages":null,"setTitle":"Harry Potter Boxed Set: The Complete Collection (Adult Paperback)","setISBN":"9781408898659","editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781408894767","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781408894767.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9781408894767-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9781/4088/9781408894767.jpg","https://books.google.com/books/content?vid=ISBN9781408894767&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781408894767","Google Books":"https://books.google.com/books?vid=ISBN9781408894767","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781408894767"}},{"id":"local-9781408894743","isbn":"9781408894743","title":"Harry Potter and the Deathly Hallows","author":"J. K. Rowling","publisher":"Bloomsbury","year":2018,"pages":null,"setTitle":"Harry Potter Boxed Set: The Complete Collection (Adult Paperback)","setISBN":"9781408898659","editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9781408894743","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9781408894743.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9781408894743-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9781/4088/9781408894743.jpg","https://books.google.com/books/content?vid=ISBN9781408894743&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9781408894743","Google Books":"https://books.google.com/books?vid=ISBN9781408894743","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9781408894743"}},{"id":"local-9780008376116","isbn":"9780008376116","title":"The Hobbit","author":"J. R. R. Tolkien","publisher":"HarperCollins","year":2020,"pages":null,"setTitle":"The Hobbit and The Lord of the Rings Illustrated Boxed Set","setISBN":"9780008376109","editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9780008376116","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780008376116.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780008376116-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/0083/9780008376116.jpg","https://books.google.com/books/content?vid=ISBN9780008376116&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780008376116","Google Books":"https://books.google.com/books?vid=ISBN9780008376116","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780008376116"}},{"id":"local-9780008376123","isbn":"9780008376123","title":"The Fellowship of the Ring","author":"J. R. R. Tolkien","publisher":"HarperCollins","year":2020,"pages":null,"setTitle":"The Hobbit and The Lord of the Rings Illustrated Boxed Set","setISBN":"9780008376109","editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9780008376123","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780008376123.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780008376123-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/0083/9780008376123.jpg","https://books.google.com/books/content?vid=ISBN9780008376123&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780008376123","Google Books":"https://books.google.com/books?vid=ISBN9780008376123","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780008376123"}},{"id":"local-9780008376130","isbn":"9780008376130","title":"The Two Towers","author":"J. R. R. Tolkien","publisher":"HarperCollins","year":2020,"pages":null,"setTitle":"The Hobbit and The Lord of the Rings Illustrated Boxed Set","setISBN":"9780008376109","editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9780008376130","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780008376130.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780008376130-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/0083/9780008376130.jpg","https://books.google.com/books/content?vid=ISBN9780008376130&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780008376130","Google Books":"https://books.google.com/books?vid=ISBN9780008376130","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780008376130"}},{"id":"local-9780008376147","isbn":"9780008376147","title":"The Return of the King","author":"J. R. R. Tolkien","publisher":"HarperCollins","year":2020,"pages":null,"setTitle":"The Hobbit and The Lord of the Rings Illustrated Boxed Set","setISBN":"9780008376109","editionBasis":"previous catalog","editionSource":"https://openlibrary.org/isbn/9780008376147","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780008376147.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780008376147-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/0083/9780008376147.jpg","https://books.google.com/books/content?vid=ISBN9780008376147&printsec=frontcover&img=1&zoom=1"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780008376147","Google Books":"https://books.google.com/books?vid=ISBN9780008376147","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780008376147"}},{"id":"local-9780143303831","isbn":"9780143303831","title":"Diary of a Wimpy Kid","author":"Jeff Kinney","publisher":"Penguin Viking","year":2008,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555","editionSource":"https://www.penguin.com.au/books/diary-of-a-wimpy-kid-1-9780143303831","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780143303831.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780143303831-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/1433/9780143303831.jpg","https://books.google.com/books/content?vid=ISBN9780143303831&printsec=frontcover&img=1&zoom=1","https://cdn.penguin.com.au/covers/original/9780143303831.jpg","https://cdn.penguin.com.au/covers/400/9780143303831.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780143303831","Google Books":"https://books.google.com/books?vid=ISBN9780143303831","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780143303831"},"repairCovers":["https://cdn.penguin.com.au/covers/original/9780143303831.jpg","https://cdn.penguin.com.au/covers/400/9780143303831.jpg"],"coverSourceCheck":"ISBN image visually inspected (physical printing not certified)"},{"id":"local-9780143303848","isbn":"9780143303848","title":"Diary of a Wimpy Kid: Rodrick Rules","author":"Jeff Kinney","publisher":"Penguin Viking","year":2008,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555","editionSource":"https://www.penguin.com.au/books/rodrick-rules-diary-of-a-wimpy-kid-2-9780143303848","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780143303848.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780143303848-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/1433/9780143303848.jpg","https://books.google.com/books/content?vid=ISBN9780143303848&printsec=frontcover&img=1&zoom=1","https://cdn.penguin.com.au/covers/original/9780143303848.jpg","https://cdn.penguin.com.au/covers/400/9780143303848.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780143303848","Google Books":"https://books.google.com/books?vid=ISBN9780143303848","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780143303848"},"repairCovers":["https://cdn.penguin.com.au/covers/original/9780143303848.jpg","https://cdn.penguin.com.au/covers/400/9780143303848.jpg"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"local-9780143304555","isbn":"9780143304555","title":"Diary of a Wimpy Kid: The Last Straw","author":"Jeff Kinney","publisher":"Penguin Viking","year":2009,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555","editionSource":"https://www.penguin.com.au/books/the-last-straw-diary-of-a-wimpy-kid-3-9780143304555","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780143304555.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780143304555-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/1433/9780143304555.jpg","https://books.google.com/books/content?vid=ISBN9780143304555&printsec=frontcover&img=1&zoom=1","https://cdn.penguin.com.au/covers/original/9780143304555.jpg","https://cdn.penguin.com.au/covers/400/9780143304555.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780143304555","Google Books":"https://books.google.com/books?vid=ISBN9780143304555","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780143304555"},"repairCovers":["https://cdn.penguin.com.au/covers/original/9780143304555.jpg","https://cdn.penguin.com.au/covers/400/9780143304555.jpg"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"local-9780143304951","isbn":"9780143304951","title":"Diary of a Wimpy Kid: Dog Days","author":"Jeff Kinney","publisher":"Penguin Viking","year":2009,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555","editionSource":"https://www.penguin.com.au/books/dog-days-diary-of-a-wimpy-kid-4-9780143304951","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780143304951.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780143304951-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/1433/9780143304951.jpg","https://books.google.com/books/content?vid=ISBN9780143304951&printsec=frontcover&img=1&zoom=1","https://cdn.penguin.com.au/covers/original/9780143304951.jpg","https://cdn.penguin.com.au/covers/400/9780143304951.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780143304951","Google Books":"https://books.google.com/books?vid=ISBN9780143304951","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780143304951"},"repairCovers":["https://cdn.penguin.com.au/covers/original/9780143304951.jpg","https://cdn.penguin.com.au/covers/400/9780143304951.jpg"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"local-9780143304999","isbn":"9780143304999","title":"Diary of a Wimpy Kid: The Ugly Truth","author":"Jeff Kinney","publisher":"Penguin Viking","year":2010,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555","editionSource":"https://www.penguin.com.au/books/the-ugly-truth-diary-of-a-wimpy-kid-5-9780143304999","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780143304999.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780143304999-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/1433/9780143304999.jpg","https://books.google.com/books/content?vid=ISBN9780143304999&printsec=frontcover&img=1&zoom=1","https://cdn.penguin.com.au/covers/original/9780143304999.jpg","https://cdn.penguin.com.au/covers/400/9780143304999.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780143304999","Google Books":"https://books.google.com/books?vid=ISBN9780143304999","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780143304999"},"repairCovers":["https://cdn.penguin.com.au/covers/original/9780143304999.jpg","https://cdn.penguin.com.au/covers/400/9780143304999.jpg"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"local-9780143306641","isbn":"9780143306641","title":"Diary of a Wimpy Kid: Cabin Fever","author":"Jeff Kinney","publisher":"Penguin Viking","year":2011,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555","editionSource":"https://www.penguin.com.au/books/cabin-fever-diary-of-a-wimpy-kid-bk6-9780143306641","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780143306641.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780143306641-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/1433/9780143306641.jpg","https://books.google.com/books/content?vid=ISBN9780143306641&printsec=frontcover&img=1&zoom=1","https://cdn.penguin.com.au/covers/original/9780143306641.jpg","https://cdn.penguin.com.au/covers/400/9780143306641.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780143306641","Google Books":"https://books.google.com/books?vid=ISBN9780143306641","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780143306641"},"repairCovers":["https://cdn.penguin.com.au/covers/original/9780143306641.jpg","https://cdn.penguin.com.au/covers/400/9780143306641.jpg"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"local-9780143307334","isbn":"9780143307334","title":"Diary of a Wimpy Kid: The Third Wheel","author":"Jeff Kinney","publisher":"Penguin Viking","year":2012,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555","editionSource":"https://www.penguin.com.au/books/the-third-wheel-diary-of-a-wimpy-kid-bk7-9780143307334","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780143307334.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780143307334-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/1433/9780143307334.jpg","https://books.google.com/books/content?vid=ISBN9780143307334&printsec=frontcover&img=1&zoom=1","https://cdn.penguin.com.au/covers/original/9780143307334.jpg","https://cdn.penguin.com.au/covers/400/9780143307334.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780143307334","Google Books":"https://books.google.com/books?vid=ISBN9780143307334","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780143307334"},"repairCovers":["https://cdn.penguin.com.au/covers/original/9780143307334.jpg","https://cdn.penguin.com.au/covers/400/9780143307334.jpg"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"local-9780143308089","isbn":"9780143308089","title":"Diary of a Wimpy Kid: Hard Luck","author":"Jeff Kinney","publisher":"Penguin Viking","year":2013,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555","editionSource":"https://www.penguin.com.au/books/hard-luck-diary-of-a-wimpy-kid-8-9780143308089","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780143308089.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780143308089-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/1433/9780143308089.jpg","https://books.google.com/books/content?vid=ISBN9780143308089&printsec=frontcover&img=1&zoom=1","https://cdn.penguin.com.au/covers/original/9780143308089.jpg","https://cdn.penguin.com.au/covers/400/9780143308089.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780143308089","Google Books":"https://books.google.com/books?vid=ISBN9780143308089","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780143308089"},"repairCovers":["https://cdn.penguin.com.au/covers/original/9780143308089.jpg","https://cdn.penguin.com.au/covers/400/9780143308089.jpg"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"local-9780143308591","isbn":"9780143308591","title":"Diary of a Wimpy Kid: The Long Haul","author":"Jeff Kinney","publisher":"Penguin Viking","year":2014,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555","editionSource":"https://www.penguin.com.au/books/the-long-haul-diary-of-a-wimpy-kid-9-9780143308591","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780143308591.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780143308591-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/1433/9780143308591.jpg","https://books.google.com/books/content?vid=ISBN9780143308591&printsec=frontcover&img=1&zoom=1","https://cdn.penguin.com.au/covers/original/9780143308591.jpg","https://cdn.penguin.com.au/covers/400/9780143308591.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780143308591","Google Books":"https://books.google.com/books?vid=ISBN9780143308591","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780143308591"},"repairCovers":["https://cdn.penguin.com.au/covers/original/9780143308591.jpg","https://cdn.penguin.com.au/covers/400/9780143308591.jpg"],"coverSourceCheck":"Publisher/catalog ISBN fallback; image delivery not verified"},{"id":"local-9780143309000","isbn":"9780143309000","title":"Diary of a Wimpy Kid: Old School","author":"Jeff Kinney","publisher":"Puffin","year":2015,"pages":null,"editionSource":"https://www.penguin.com.au/books/old-school-diary-of-a-wimpy-kid-10-9780143309000","editionBasis":"catalog edition","binding":"Paperback","coverStatus":"ISBN candidate, not visually confirmed","localCover":"assets/covers/9780143309000.webp","coverCandidates":["https://covers.openlibrary.org/b/isbn/9780143309000-L.jpg?default=false","https://cdn.waterstones.com/bookjackets/large/9780/1433/9780143309000.jpg","https://books.google.com/books/content?vid=ISBN9780143309000&printsec=frontcover&img=1&zoom=1","https://cdn.penguin.com.au/covers/original/9780143309000.jpg","https://cdn.penguin.com.au/covers/400/9780143309000.jpg"],"coverReview":"unreviewed","lookupLinks":{"Open Library":"https://openlibrary.org/isbn/9780143309000","Google Books":"https://books.google.com/books?vid=ISBN9780143309000","AbeBooks":"https://www.abebooks.com/servlet/SearchResults?isbn=9780143309000"},"repairCovers":["https://cdn.penguin.com.au/covers/original/9780143309000.jpg","https://cdn.penguin.com.au/covers/400/9780143309000.jpg"],"coverSourceCheck":"ISBN image visually inspected (physical printing not certified)"}], series={"9781399611237":{"name":"The Collected Stories","title":"The Collected Stories of Philip K. Dick, Volume 1","author":"Philip K. Dick","pos":1,"h":0.978,"label":"Volume 1"},"9781399611251":{"name":"The Collected Stories","title":"The Collected Stories of Philip K. Dick, Volume 2","author":"Philip K. Dick","pos":2,"h":0.978,"label":"Volume 2"},"9781399611275":{"name":"The Collected Stories","title":"The Collected Stories of Philip K. Dick, Volume 3","author":"Philip K. Dick","pos":3,"h":0.978,"label":"Volume 3"},"9781399611299":{"name":"The Collected Stories","title":"The Collected Stories of Philip K. Dick, Volume 4","author":"Philip K. Dick","pos":4,"h":0.978,"label":"Volume 4"},"9780340960196":{"name":"Dune","title":"Dune","author":"Frank Herbert","pos":1,"h":0.989},"9781473655324":{"name":"Dune","title":"Dune Messiah","author":"Frank Herbert","pos":2,"h":0.989},"9781473233782":{"name":"Dune","title":"Children of Dune","author":"Frank Herbert","pos":3,"h":0.989},"9781473233805":{"name":"Dune","title":"God Emperor of Dune","author":"Frank Herbert","pos":4,"h":0.989},"9781473233799":{"name":"Dune","title":"Heretics of Dune","author":"Frank Herbert","pos":5,"h":0.989},"9781473233812":{"name":"Dune","title":"Chapterhouse: Dune","author":"Frank Herbert","pos":6,"h":0.989},"9780441172719":{"name":"Dune","title":"Dune","author":"Frank Herbert","pos":1,"h":0.902},"9780586010808":{"name":"Foundation","title":"Foundation","author":"Isaac Asimov","pos":1,"h":0.95,"label":"Book 1"},"9780586013557":{"name":"Foundation","title":"Foundation and Empire","author":"Isaac Asimov","pos":2,"h":0.95,"label":"Book 2"},"9780586017135":{"name":"Foundation","title":"Second Foundation","author":"Isaac Asimov","pos":3,"h":0.95,"label":"Book 3"},"9780586058398":{"name":"Foundation","title":"Foundation's Edge","author":"Isaac Asimov","pos":4,"h":0.95,"label":"Book 4"},"9780586071106":{"name":"Foundation","title":"Foundation and Earth","author":"Isaac Asimov","pos":5,"h":0.95,"label":"Book 5"},"9780586071113":{"name":"Foundation","title":"Prelude to Foundation","author":"Isaac Asimov","pos":6,"h":0.95,"label":"Prequel"},"9780008279554":{"name":"Robot stories","title":"I, Robot","author":"Isaac Asimov","pos":1,"h":0.935,"label":"Collection"},"9780586025949":{"name":"Robot stories","title":"The Rest of the Robots","author":"Isaac Asimov","pos":2,"h":0.935,"label":"Collection"},"9780586057247":{"name":"Robot stories","title":"The Complete Robot","author":"Isaac Asimov","pos":3,"h":0.935,"label":"Collection"},"9780586008355":{"name":"Robot novels","title":"The Caves of Steel","author":"Isaac Asimov","pos":1,"h":0.934},"9780586010167":{"name":"Robot novels","title":"The Naked Sun","author":"Isaac Asimov","pos":2,"h":0.934},"9780586061992":{"name":"Robot novels","title":"The Robots of Dawn","author":"Isaac Asimov","pos":3,"h":0.934},"9780008277796":{"name":"Robot novels","title":"Robots and Empire","author":"Isaac Asimov","pos":4,"h":0.934},"9780006476474":{"name":"The Complete Stories","title":"The Complete Stories, Volume 1","author":"Isaac Asimov","pos":1,"h":0.953,"label":"Volume 1"},"9780006480167":{"name":"The Complete Stories","title":"The Complete Stories, Volume 2","author":"Isaac Asimov","pos":2,"h":0.953,"label":"Volume 2"},"9780765370624":{"name":"Ender's Saga","title":"Ender's Game","author":"Orson Scott Card","pos":1,"h":0.883,"label":"Book 1"},"9780812550757":{"name":"Ender's Saga","title":"Speaker for the Dead","author":"Orson Scott Card","pos":2,"h":0.883,"label":"Book 2"},"9780812509250":{"name":"Ender's Saga","title":"Xenocide","author":"Orson Scott Card","pos":3,"h":0.883,"label":"Book 3"},"9780812522396":{"name":"Ender's Saga","title":"Children of the Mind","author":"Orson Scott Card","pos":4,"h":0.883,"label":"Book 4"},"9780765344151":{"name":"Ender's Saga","title":"Ender in Exile","author":"Orson Scott Card","pos":5,"h":0.883,"label":"Companion novel"},"9780812575712":{"name":"Shadow Saga","title":"Ender's Shadow","author":"Orson Scott Card","pos":1,"h":0.883},"9780812565959":{"name":"Shadow Saga","title":"Shadow of the Hegemon","author":"Orson Scott Card","pos":2,"h":0.883},"9780765340054":{"name":"Shadow Saga","title":"Shadow Puppets","author":"Orson Scott Card","pos":3,"h":0.883},"9780812571394":{"name":"Shadow Saga","title":"Shadow of the Giant","author":"Orson Scott Card","pos":4,"h":0.883},"9780765368669":{"name":"Shadow Saga","title":"Shadows in Flight","author":"Orson Scott Card","pos":5,"h":0.883},"9780765347985":{"name":"Ender's Universe","title":"First Meetings in Ender's Universe","author":"Orson Scott Card","pos":1,"h":0.883,"label":"Stories"},"9780765398291":{"name":"Ender's Universe","title":"A War of Gifts","author":"Orson Scott Card","pos":2,"h":0.883,"label":"Novella"},"9781408894620":{"name":"Harry Potter","title":"Harry Potter and the Philosopher's Stone","author":"J. K. Rowling","pos":1,"h":0.987,"label":"Book 1"},"9781408894637":{"name":"Harry Potter","title":"Harry Potter and the Chamber of Secrets","author":"J. K. Rowling","pos":2,"h":0.987,"label":"Book 2"},"9781408894644":{"name":"Harry Potter","title":"Harry Potter and the Prisoner of Azkaban","author":"J. K. Rowling","pos":3,"h":0.987,"label":"Book 3"},"9781408894651":{"name":"Harry Potter","title":"Harry Potter and the Goblet of Fire","author":"J. K. Rowling","pos":4,"h":0.987,"label":"Book 4"},"9781408894750":{"name":"Harry Potter","title":"Harry Potter and the Order of the Phoenix","author":"J. K. Rowling","pos":5,"h":0.987,"label":"Book 5"},"9781408894767":{"name":"Harry Potter","title":"Harry Potter and the Half-Blood Prince","author":"J. K. Rowling","pos":6,"h":0.987,"label":"Book 6"},"9781408894743":{"name":"Harry Potter","title":"Harry Potter and the Deathly Hallows","author":"J. K. Rowling","pos":7,"h":0.987,"label":"Book 7"},"9780751565362":{"name":"Harry Potter","title":"Harry Potter and the Cursed Child","author":"J. K. Rowling, John Tiffany and Jack Thorne","pos":8,"h":0.987,"label":"Playscript"},"9780008376116":{"name":"Middle-earth","title":"The Hobbit","author":"J. R. R. Tolkien","pos":1,"h":1.01,"label":"The Hobbit"},"9780008376123":{"name":"Middle-earth","title":"The Fellowship of the Ring","author":"J. R. R. Tolkien","pos":2,"h":1.01,"label":"The Lord of the Rings I"},"9780008376130":{"name":"Middle-earth","title":"The Two Towers","author":"J. R. R. Tolkien","pos":3,"h":1.01,"label":"The Lord of the Rings II"},"9780008376147":{"name":"Middle-earth","title":"The Return of the King","author":"J. R. R. Tolkien","pos":4,"h":1.01,"label":"The Lord of the Rings III"},"9780143303831":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid","author":"Jeff Kinney","pos":1,"h":0.922},"9780143303848":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: Rodrick Rules","author":"Jeff Kinney","pos":2,"h":0.922},"9780143304555":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: The Last Straw","author":"Jeff Kinney","pos":3,"h":0.922},"9780143304951":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: Dog Days","author":"Jeff Kinney","pos":4,"h":0.922},"9780143304999":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: The Ugly Truth","author":"Jeff Kinney","pos":5,"h":0.922},"9780143306641":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: Cabin Fever","author":"Jeff Kinney","pos":6,"h":0.922},"9780143307334":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: The Third Wheel","author":"Jeff Kinney","pos":7,"h":0.922},"9780143308089":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: Hard Luck","author":"Jeff Kinney","pos":8,"h":0.922},"9780143308591":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: The Long Haul","author":"Jeff Kinney","pos":9,"h":0.922},"9780143309000":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: Old School","author":"Jeff Kinney","pos":10,"h":0.922}}, icons={"search":"<svg class=\"dx-icon\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"10.6\" cy=\"10.6\" r=\"6.8\"/><path d=\"m16 16 5 5\"/><\/svg>","list":"<svg class=\"dx-icon\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3\"/><\/svg>","books":"<svg class=\"dx-icon\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 4v16M7 4v16M11 5v15M15 5l5 14\"/><\/svg>","left":"<svg class=\"dx-icon\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m15 5-7 7 7 7\"/><\/svg>","right":"<svg class=\"dx-icon\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m9 5 7 7-7 7\"/><\/svg>","close":"<svg class=\"dx-icon\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 5l14 14M19 5 5 19\"/><\/svg>","copy":"<svg class=\"dx-icon\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"8\" y=\"8\" width=\"12\" height=\"13\" rx=\"2\"/><path d=\"M15 5V3H4v12h1\"/><\/svg>"};


 for(const p of Object.values(photos))p.src=window.dxPerfAsset(p.src);
 const $=s=>shelf.querySelector('.dx-'+s);
 const rail=$('rail'), index=$('list'), dialog=$('dialog'), search=$('search').querySelector('input');
 const useService = studio || window.siteData?.cloud === true;
 const endpoint = useService ? new URL('/api/library',studio?location.origin:document.querySelector('meta[name="orbit-service"]').content).href : '';
 const cacheKey='dyslexus:shelf:v3:'+endpoint;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className='dx-'+cls;if(text)a.textContent=text;return a};
 const isbn10=n=>{
  if(!/^978\d{10}$/.test(n))return '';
  const stem=n.slice(3,12),check=(11-[...stem].reduce((sum,d,i)=>sum+d*(10-i),0)%11)%11;
  return stem+(check===10?'X':check);
 };
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const short=s=>norm(s).replace(/^(the|an|a) /,'');
 const collator=new Intl.Collator('en',{numeric:true,sensitivity:'base'}),compare=collator.compare;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
 const url=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
 const link=(to,text)=>{const a=el('a','',text+' ↗');a.href=to;a.target='_blank';a.rel='noopener noreferrer';return a};
 const byTitle=new Map(Object.values(series).map(s=>[norm(s.title)+'|'+norm(s.author),s]));
 // The strip coordinates are [sheet, x, width] in pixels. Only load the
 // sheets near the viewport. The full photo remains available for the viewer.
 const sheets=['preview','middle','end'];
 const decoded=new Map();
 function strip(i){
  if(!decoded.has(i)){
   const asset=new Image();
   asset.decoding='async';
   asset.src=window.dxPerfAsset(["assets/perf/c39b8bdf22dbcb82fb230de9.webp", "assets/perf/add057cc0d5a0e6833ac4322.webp", "assets/perf/864552909d0b971e1d23e179.webp"][i]);
   decoded.set(i,asset.decode().then(()=>asset).catch(()=>null));
  }
  return decoded.get(i);
 }
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
   observer.unobserve(target);target.loadPhoto?.();delete target.loadPhoto;
  }
 },{root:rail,rootMargin:'0px 28%'});
 const filter=document.querySelector('#readingFilter');
 const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('dx:'+k))??d}catch{return d}};
 function save(k,v){
  try{localStorage.setItem('dx:'+k,JSON.stringify(v))}
  catch{if(k!=='pos')alert('Storage unavailable. Changes will last for this visit only.')}
 }
 const sort=$('sort'),facet=$('facet');
 // Apply edits to the bundled catalog without changing stable links. Copies
 // sharing an ISBN keep their separate IDs and may be edited individually.
 function localBooks(){
  const rows=fixture.slice();
  const updates=window.siteData?.books;
  if(!Array.isArray(updates))return rows;
  for(const entry of updates){
   if(!entry || typeof entry!=='object')continue;
   const isbn=String(entry.isbn||'').replace(/[^0-9X]/gi,'').toUpperCase();
   if(!isbn && !entry.id)continue;
   let found=false;
   for(let i=0;i<rows.length;i++){
    const old=rows[i];
    if(entry.id ? old.id!==entry.id : old.isbn!==isbn && isbn10(old.isbn)!==isbn)continue;
    found=true;
    rows[i]={...old,...entry,id:old.id,isbn:isbn.length===13?isbn:old.isbn};
   }
   if(!found && entry.title)rows.push({...entry,isbn,id:entry.id||'local-'+isbn});
  }
  return rows;
 }
 function artURL(value){
  // Owner-supplied static images may be local files beside the website.
  if(typeof value==='string' && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value))return value;
  if(typeof value==='string' && /^(?:\.\/)?[a-z0-9_-][a-z0-9_./ -]*\.(?:png|jpe?g|webp|avif)$/i.test(value))return owner&&location.protocol!=='file:'?new URL(value,'https://dragonpro9827.github.io/dyslexus/').href:value;
  return url(value);
 }
 const key=b=>b.id;
 function matches(b){
  const value=filter.value;
  const [field,match]=facet.value?JSON.parse(facet.value):[];
  return studio ? ((!field||String(b[field])===match)&&(!value||(value==='Favourites'?b.favourite:(b.reading?.status||'Unrecorded')===value))) : true;
 }
 function mark(btn,b){
  if(studio){btn.dataset.read=b.reading?.status||'';if(b.reading)btn.setAttribute('aria-description',b.reading.status);}
 }
 function report(){if(!$('report').hidden)window.shelfStats($('report'),all,el)}
 for(const [toggle,target] of [['stats','report'],['filter','options']]) $(toggle).onclick=()=>{
  const panel=$(target);panel.hidden=!panel.hidden;
  if(target==='options'&&panel.hidden){$('report').hidden=true;$('stats').setAttribute('aria-expanded','false')}
  $(toggle).setAttribute('aria-expanded',String(!panel.hidden));report();
 };
 $('surprise').onclick=()=>{if(books.length)open(Math.floor(Math.random()*books.length))};
 function filterBy(field,value){
  dialog.close();filter.value=search.value='';facet.value=JSON.stringify([field,value]);
  if($('options').hidden)$('filter').click();search.oninput();
 }
 function anchor(){
  if(!books.length||!rail.clientWidth)return null;
  const x=rail.getBoundingClientRect().left;
  const btn=[...rail.children].find(node=>node.getBoundingClientRect().right>x+1);
  return btn?{id:btn.dataset.book,isbn:books[btn.dataset.n]?.isbn,offset:btn.getBoundingClientRect().left-x}:null;
 }
 function restoreAt(pos){
  if(typeof pos==='number')rail.scrollLeft=pos;
  else if(pos){
   const btn=cache.get(pos.id)||(pos.isbn&&cache.get(books.find(b=>b.isbn===pos.isbn)?.id));
   if(btn?.parentNode===rail)rail.scrollLeft+=btn.getBoundingClientRect().left-rail.getBoundingClientRect().left-pos.offset;
  }
 }
 const track=rail.nextElementSibling;
 track.onpointerdown=e=>{
  track.setPointerCapture(e.pointerId);
  const fraction=rail.clientWidth/rail.scrollWidth,rect=track.getBoundingClientRect();
  const grip=e.target===track.firstChild?(e.clientX-e.target.getBoundingClientRect().left)/rect.width:fraction/2;
  const move=e=>rail.scrollLeft=rail.scrollWidth*((e.clientX-rect.left)/rect.width-grip);
  track.onpointermove=move;track.onlostpointercapture=()=>track.onpointermove=null;move(e);
 };
 const editionIndex = new Map(fixture.map(b=>[b.isbn,b]));
 const physicalIndex = new Map(fixture.map(b=>[b.id,b]));
 function arrange(input){
  if(!Array.isArray(input))throw Error('Missing catalog');
  input=input.map(row=>{const key=String(row.isbn||'').replace(/[^0-9X]/gi,'');const base=physicalIndex.get(row.id)||editionIndex.get(key);if(!base)return row;const merged={...base,...row};if(["9781399611237","9781399611251","9781399611275","9781399611299"].includes(key)&&row.pages===512)merged.pages=base.pages;for(const field of ['year','pages','publisher','binding','artist'])if(row[field]==null||row[field]==='')merged[field]=base[field];for(const f of ["repairCovers","coverCandidates"])merged[f]=[...new Set([...(Array.isArray(row[f])?row[f]:[]),...(Array.isArray(base[f])?base[f]:[])])];if(base.referenceCover && (key==="9780586057247" || key==="9780765370624" || !row.referenceCover || row.referenceCover===base.remoteReferenceCover)){merged.referenceCover=base.referenceCover;merged.referenceCrop=base.referenceCrop;}if(confirmedCovers[key]){merged.referenceCover=confirmedCovers[key];merged.referenceCrop=null;merged.coverFamilyConfirmed=true;}return merged;});
  return input.filter(b=>typeof b?.id==='string'&&typeof b.title==='string'&&b.title.trim()).map((b,inputPosition)=>{
   const isbn=String(b.isbn||'').replace(/[^\dX]/g,''), known=series[isbn]||byTitle.get(norm(b.title)+'|'+norm(b.author));
   const author=String(b.author||known?.author||''),first=author.split(/,| & | and /)[0].trim();
   const last=first==='Sun Tzu'?'Sun':first.split(/\s+/).pop();
   const key=b.authorSort?norm(b.authorSort):first?norm(last)+' '+norm(first):'~~~~';
   const group=b.series||known?.name||b.setTitle||'',order=b.number??known?.pos??(Number.isInteger(b.volume)?b.volume+1:0);
   const p=photos[isbn]||(Object.hasOwn(photos,b.title)?photos[b.title]:null);
   const words=norm([b.title,b.subtitle,b.tags,b.genre,b.collection,b.language,b.translator,b.binding,author,b.publisher,b.year,isbn,isbn10(isbn),b.setISBN,b.setTitle,group,order||''].join(' '));
   return {...b,inputPosition,isbn,author,key,group,order,words,p,sort:group?({'Foundation':'01','Robot stories':'02','Robot novels':'03','The Complete Stories':'04',"Ender's Saga":'01','Shadow Saga':'02',"Ender's Universe":'03'}[group]||short(group)):short(b.title),height:b.heightMm?clamp(b.heightMm/230,.52,1.15):known?.h||(b.setTitle? .95 : .90+((b.title.length*29)%9)/100),tone:p?.tone||'#485664'};
  }).sort((a,b)=>Number(!a.author)-Number(!b.author)||compare(a.key,b.key)||compare(a.sort,b.sort)||a.order-b.order||compare(short(a.title),short(b.title))||compare(a.isbn,b.isbn)||compare(a.setTitle||'',b.setTitle||'')||compare(a.id,b.id));
 }
 let all=[],books=[],listing=false,focusId='',current=-1,opener=null,pending=null,cache=new Map(),warm=[],startPos=0;

 function reveal(i,focus){
  const btn=cache.get(books[i]?.id);if(!btn)return;
  if(focus)btn.focus({preventScroll:true});
  btn.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function getArt(b,k){
  if(!useService)return "";
  if(b.images?.[k])return new URL((studio?'/api/admin/assets/':'/api/photos/')+b.images[k],endpoint).href;
  if(k!=='cover'&&k!=='spine')return '';
  return b[k==='cover'?'hasCover':'hasSpine']?endpoint+'/'+encodeURIComponent(b.id)+'/'+k+'?v='+(b.revision||0):''}
 function photo(parent,src,rect,ready){
  const img=el('img');img.draggable=false;img.alt='';img.decoding='async';img.referrerPolicy='no-referrer';
  if(rect&&[rect.x,rect.y,rect.width,rect.height].every(Number.isFinite)&&rect.width>0&&rect.height>0&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=1.002&&rect.y+rect.height<=1.002){
   Object.assign(img.style,{width:100/rect.width+'%',height:100/rect.height+'%',left:-100*rect.x/rect.width+'%',top:-100*rect.y/rect.height+'%'});
  }
  img.onload=()=>{img.classList.add('loaded');ready?.(img)};
  img.onerror=()=>img.remove();parent.append(img);
  img.src=src;
 }
 // A crop is specific to the source photograph. Bundled and uploaded spines
 // already contain a single book, even when the previous image was a box set.
 function spineSources(b,small=false){
  const sources=[];
  function add(src,crop){
   if(!src||sources.some(s=>s.src===src))return;
   const valid=crop&&[crop.x,crop.y,crop.width,crop.height].every(Number.isFinite)&&
    crop.x>=0&&crop.y>=0&&crop.width>0&&crop.height>0&&crop.x+crop.width<=1.002&&crop.y+crop.height<=1.002;
   sources.push({src,crop:valid?crop:null});
  }
  if(small)add(getArt(b,'thumb'));
  if(b.images?.spine)add(getArt(b,'spine'));
  add(artURL(b.spine));
  add(artURL(b.spineChoice?.url),b.spineChoice?.crop);
  add(b.p?.src);
  add(getArt(b,'spine'));
  if(!small){
   const displayed=cache.get(b.id)?.querySelector('img.loaded');
   const displayedURL=displayed?.getAttribute?.('src');
   // Reuse a successful fallback instead of retrying a broken remote URL.
   // Keep the full resolution upload ahead of its shelf thumbnail.
   const i=sources.findIndex(a=>a.src===displayedURL);
   if(i>0&&!b.images?.spine)sources.unshift(...sources.splice(i,1));
  }
  return sources;
 }
 function make(b){
  const btn=el('button','spine');btn.type='button';btn.dataset.book=b.id;
  btn.setAttribute('aria-haspopup','dialog');btn.setAttribute('aria-label',[b.title,b.author,b.publisher].filter(Boolean).join(', '));
  btn.style.setProperty('--tone',b.tone);btn.style.setProperty('--height',b.height);
  const ratio=(b.thicknessMm/(b.heightMm||210))||Number(b.spineChoice?.ratio)||b.p?.ratio||.14;
  const width=r=>btn.style.setProperty('--width',clamp(r,.054,.31)*b.height);
  width(ratio);
  const skin=studio?btn:el('div','case');
  if(!studio){
   btn.classList.add('has-case');
   btn.append(skin);
  }
  skin.append(el('span','',b.title));

  const sources=spineSources(b,true);
  if(sources.length){
   btn.loadPhoto=()=>{
    const load=i=>{
     const source=sources[i];if(!source)return;
     if(source.src===b.p?.src && b.p.tile && !studio){
      const [sheet,x,w]=b.p.tile;
      strip(sheet).then(asset=>{
       if(!asset){loadPhoto();return}
       // One shared decoded image, with no change to the spine geometry.
       const style=skin.style;
       style.backgroundImage='url("'+asset.src+'")';
       style.backgroundSize=100*asset.naturalWidth/w+'% 100%';
       style.backgroundPosition=100*x/(asset.naturalWidth-w)+'% 0';
       skin.firstElementChild.style.visibility='hidden';
      });
     }else loadPhoto();
     function loadPhoto(){
      photo(skin,source.src,source.crop);
      const img=skin.querySelector('img');
      img.onerror=()=>{img.remove();load(i+1)};
     }
    };
    load(0);
   };
   observer.observe(btn);
  }
  mark(btn,b);
  if(studio)btn.title=[b.title,b.author,b.publisher].filter(Boolean).join(', ');
  if(!studio){let wait;btn.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!moving)wait=setTimeout(()=>bestCover(books[Number(btn.dataset.n)]||b),160)});btn.addEventListener('pointerleave',()=>clearTimeout(wait));}
  function show(){if(!moving)describe(b.title,b.author)}
  btn.onpointerenter=show;btn.onfocus=()=>{rail.querySelector('[tabindex="0"]')?.setAttribute('tabindex','-1');btn.tabIndex=0;show()};btn.onblur=position;
  btn.addEventListener('pointerdown',()=>{
 if(!studio&&!moving){
 const book=books[Number(btn.dataset.n)];
 if(book)bestCover(book,true);
 }
 },{passive:true});
 btn.onclick=()=>open(Number(btn.dataset.n),btn);
  return btn;
 }
 function describe(primary,secondary){
  const now=$('now');
  if(now.dataset.first===primary && now.dataset.second===secondary)return;
  now.dataset.first=primary;
  now.dataset.second=secondary;
  now.replaceChildren(...[primary,secondary].filter(Boolean).map(label=>el('span','',label)));
 }
 function position(){
  if(listing||!books.length)return;
  const left=rail.scrollLeft,end=rail.scrollWidth-rail.clientWidth;
  $('prev').disabled=left<1;$('next').disabled=left>=end-1;
  $('prev').hidden=$('next').hidden=end<=1;
  if(!rail.clientWidth)return;
  const rect=rail.getBoundingClientRect();
  let lo=0,hi=books.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(cache.get(books[mid].id).getBoundingClientRect().right>rect.left+10)hi=mid;else lo=mid+1}
  const b=books[lo];
  const track=rail.nextElementSibling;
  track.hidden=end<=1;
  track.firstChild.style.width=100*rail.clientWidth/rail.scrollWidth+'%';
  track.firstChild.style.left=100*left/rail.scrollWidth+'%';
  rail.classList.toggle('more-left',left>2);rail.classList.toggle('more-right',left<end-2);
  if(b)describe(b.title,b.author);
  firstVisible=lo;
 }
 let firstVisible=0,frame,savePos,moving=false,settle;
 function scrolling(){
  if(!moving){
   moving=true;
   rail.classList.add('moving');
  }
  clearTimeout(settle);
  settle=setTimeout(()=>{
   moving=false;
   rail.classList.remove('moving');
   scheduleCovers();
   const hovered=rail.querySelector('.has-case:hover');
   if(hovered && !dialog.open){
    const b=books[Number(hovered.dataset.n)];
    if(b)describe(b.title,b.author);
   }
  },165);
 }
 rail.onscroll=()=>{
  scrolling();
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;position()});
  if(!search.value&&!filter.value){clearTimeout(savePos);savePos=setTimeout(()=>{if(!listing&&!search.value&&!filter.value&&!facet.value&&!sort.value&&!reversed)save('pos',anchor())},150)}
 };
 new ResizeObserver(position).observe(rail);
 function shift(dir){
  rail.scrollBy({left:rail.clientWidth*.82*dir,behavior:reduced.matches?'instant':'smooth'});
 }
 $('prev').onclick=()=>shift(-1);$('next').onclick=()=>shift(1);
 rail.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.shiftKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;
  const end=rail.scrollWidth-rail.clientWidth;
  if(e.deltaY>0?rail.scrollLeft>=end-1:rail.scrollLeft<1)return;
  e.preventDefault();scrolling();rail.scrollLeft+=e.deltaY*(e.deltaMode===1?20:e.deltaMode===2?rail.clientWidth:1);
 },{passive:false});
 let drag=null,coast=0;
 function stopCoast(){cancelAnimationFrame(coast);coast=0}
 rail.addEventListener('wheel',stopCoast,{passive:true});
 rail.addEventListener('keydown',stopCoast);
 rail.addEventListener('pointerdown',stopCoast);
 function glide(v){
  let last=performance.now();
  function step(now){
   const dt=clamp(now-last,1,35);last=now;
   const before=rail.scrollLeft;
   rail.scrollLeft+=v*dt;
   v*=Math.exp(-dt/175);
   if(Math.abs(v)>.04&&before!==rail.scrollLeft)coast=requestAnimationFrame(step);
  }
  coast=requestAnimationFrame(step);
 }
 rail.onpointerdown=e=>{
  if(e.pointerType==='mouse'&&e.button===0)drag={x:e.clientX,prev:e.clientX,time:e.timeStamp,left:rail.scrollLeft};
 };
 rail.onpointermove=e=>{
  if(!drag||!(e.buttons&1))return;
  const delta=drag.x-e.clientX;
  if(!drag.active&&Math.abs(delta)<5)return;
  if(!drag.active){rail.setPointerCapture(e.pointerId);drag.active=true}
  drag.v=clamp((drag.prev-e.clientX)/Math.max(1,e.timeStamp-drag.time),-3,3);
  drag.time=e.timeStamp;drag.prev=e.clientX;
  rail.scrollLeft=drag.left+delta;
 };
 rail.onpointerleave=()=>{if(!drag?.active)drag=null;position()};
 rail.onpointercancel=()=>drag=null;
 rail.onpointerup=e=>{
  if(drag?.active&&!reduced.matches&&e.timeStamp-drag.time<70)glide(drag.v);
  drag=null;
 };
 function buildList(){
  const nodes=[];let author,section;
  books.forEach((b,i)=>{
   if(author!==b.author){author=b.author;nodes.push(el('h3','',author||'Other books'))}
   const row=el('button');row.dataset.n=i;row.style.setProperty('--tone',b.tone);
   row.append(el('i'),el('span','',b.title),el('small','',b.group&&b.order?b.group+' '+b.order:[b.publisher,b.year].filter(Boolean).join(', ')));
   row.dataset.book=b.id;if(studio&&b.reading)row.append(el("small","",b.reading.status));row.onclick=()=>open(i,row);nodes.push(row);
   if(studio)window.dispatchEvent(new CustomEvent('book-list-row',{detail:{b,nodes}}));
  });index.replaceChildren(...nodes);
 }
 let reversed=false;
 const panel=$('options'),trigger=$('filter'),reportPanel=$('report');
 const sortChoices=[
  ['', 'Author & series'],['title','Title'],['year','Edition year'],['pages','Pages'],
  ['rating','Rating']
 ];
 const reverseDefault=key=>['year','pages','heightMm','rating'].includes(key);
 const controls=new Map(),matchesLabel=el('span','match-count');
 function syncSort(){
  for(const [key,button] of controls){
   const selected=key===sort.value;
   button.setAttribute('aria-pressed',String(selected));
   const descending=reverseDefault(key)!==reversed;
   button.dataset.order=selected?(descending?'down':'up'):'';
   button.title=selected?(descending?'Descending, click to reverse':'Ascending, click to reverse'):'';
   button.setAttribute('aria-label',button.textContent+(selected?(descending?', descending, reverse order':', ascending, reverse order'):''));
   button.disabled=false;
  }
  matchesLabel.textContent=books.length+(books.length===1?' book':' books');
  $('surprise').disabled=!books.length;
 }
 function fitMenu(){
  if(studio || panel.hidden)return;
  const box=trigger.getBoundingClientRect();
  const base=$('layout').getBoundingClientRect();
  const root=panel.offsetParent?.getBoundingClientRect()||base;
  const above=box.top-18, below=innerHeight-box.bottom-18;
  // Anchor to the toolbar, including when it occupies a second line.
  const up=below<340&&above>below;
  panel.style.maxHeight=Math.max(100,up?above:below)+'px';
  panel.style.top=up?'auto':(box.bottom-root.top+6)+'px';
  panel.style.bottom=up?(root.bottom-box.top+6)+'px':'auto';
 }
 function hideTools(refocus=false){
  if(panel.hidden)return;
  panel.hidden=true;
  reportPanel.hidden=true;
  $('stats').setAttribute('aria-expanded','false');
  trigger.setAttribute('aria-expanded','false');
  if(refocus)trigger.focus({preventScroll:true});
 }
 function buildTools(){
  // Retain the original controls as the single source of filter state.
  panel.id='shelf-options';
  panel.setAttribute('role','group');
  panel.setAttribute('aria-label','Sort and filter books');
  trigger.setAttribute('aria-controls',panel.id);
  const title=el('div','options-title'),done=el('button','done','Done');
  title.append(el('span','','Sort by'),matchesLabel,done);
  done.onclick=()=>hideTools(true);
  const choices=el('div','sort-grid');
  for(const [key,label] of sortChoices){
   const button=el('button','order',label);
   button.onclick=()=>{
    reversed=sort.value===key?!reversed:false;
    sort.value=key;
    sort.onchange();
   };
   choices.append(button);
   controls.set(key,button);
  }
  sort.hidden=true;
  const links=el('div','options-links');
  $('clear').textContent='Reset';
  links.append($('clear'));
  const legacy=el('div','legacy-controls');legacy.hidden=true;
  legacy.append(filter,facet,$('stats'),$('surprise'),reportPanel);
  panel.replaceChildren(title,choices,sort,links,legacy);
  trigger.onclick=()=>{
   if(!panel.hidden)return hideTools();
   panel.hidden=false;
   trigger.setAttribute('aria-expanded','true');
   panel.scrollTop=0;
   fitMenu();
  };
  $('stats').onclick=()=>{
   reportPanel.hidden=!reportPanel.hidden;
   $('stats').setAttribute('aria-expanded',String(!reportPanel.hidden));
   report();
   if(!reportPanel.hidden)panel.scrollTop=panel.scrollHeight;
  };
  document.addEventListener('keydown',e=>{
   if(panel.hidden||e.key!=='Escape'||e.target===search)return;
   e.preventDefault();hideTools(true);
  });
  const dismiss=e=>{
   if(!panel.hidden&&!trigger.contains(e.target)&&!panel.contains(e.target))hideTools();
  };
  document.addEventListener('pointerdown',dismiss);
  document.addEventListener('focusin',dismiss);
  window.addEventListener('resize',fitMenu);
 }
 if(!studio)buildTools();

 // The bundled shelf supplies dimensions from its photos when a physical
 // measurement is unavailable. Sort missing data last in either direction.
 function hue(book){
  const n=parseInt(book.tone.slice(1),16);
  const r=n>>16,g=n>>8&255,b=n&255,max=Math.max(r,g,b),delta=max-Math.min(r,g,b);
  if(delta<22)return 6+max/255;
  return ((r===max?(g-b)/delta:g===max?(b-r)/delta+2:(r-g)/delta+4)+6)%6;
 }
 function sortBooks(){
  const key=sort.value;
  if(!key){if(reversed)books.reverse();return}
  const direction=reverseDefault(key)!==reversed?-1:1;
  const value=book=>key==='tone'?hue(book):key==='heightMm'?book.height:
   key==='position'?book.position??book.inputPosition:book[key];
  books.sort((a,b)=>{
   const av=value(a),bv=value(b);
   if(av==null||bv==null)return Number(av==null)-Number(bv==null);
   return direction*(key==='title'?compare(av,bv):av-bv);
  });
 }
 function draw(restore=0){
  current=-1;
  const terms=norm(/^[\d\s-]{6,}x?$/i.test(search.value)?search.value.replace(/[\s-]/g,''):search.value).split(' ').filter(Boolean);
  books=all.filter(b=>matches(b)&&terms.every(t=>b.words.includes(t)));
  sortBooks();
  if(terms.length){
   const query=norm(search.value),isbn=terms.join('');
   const exact=b=>Number(norm(b.title)===query||!!b.isbn&&b.isbn===isbn);
   books.sort((a,b)=>exact(b)-exact(a));
  }
  const filteredList=!!(filter.value||facet.value||sort.value||reversed);
  if(!studio)syncSort();
  if(studio)$('filter').textContent=filteredList?'Filtered':'Options';
  else $('filter').classList.toggle('has-filter',filteredList);
  const found=!!books.length;
  $('layout').hidden=!all.length;$('none').hidden=found;$('display').hidden=listing||!found;
  $('list').hidden=!listing||!found;
  $('count').textContent=books.length+(books.length===all.length?(books.length===1?' book':' books'):' of '+all.length+' books');

  const nodes=[];
  for(const [i,b] of books.entries()){
   let btn=cache.get(b.id);
   if(!btn){btn=make(b);cache.set(b.id,btn)}
   btn.dataset.n=i;btn.tabIndex=i===0?0:-1;
   const prev=books[i-1];
   btn.classList.toggle('separate',!!prev && (prev.key!==b.key || prev.group!==b.group));
   nodes.push(btn);
  }
  if(rail.children.length!==nodes.length || nodes.some((node,i)=>rail.children[i]!==node))rail.replaceChildren(...nodes);
  restoreAt(restore);index.scrollTop=0;
  requestAnimationFrame(position);
  if(listing)buildList();
 }
 let lastRawCatalog;
 function populate(raw){
  if(dialog.open){pending=raw;return}
  const fingerprint=JSON.stringify(raw);
  if(lastRawCatalog===fingerprint)return;
  const next=arrange(raw);
  if(JSON.stringify(next)===JSON.stringify(all)){
   lastRawCatalog=fingerprint;return;
  }
  lastRawCatalog=fingerprint;
  const saved=anchor()||0,id=rail.querySelector(':focus')?.dataset.book;
  const old=books.find(b=>b.id===id);
  const byID=new Map(next.map(b=>[b.id,b]));
  for(const b of all)if(JSON.stringify(b)!==JSON.stringify(byID.get(b.id))){
   const node=cache.get(b.id),nextBook=byID.get(b.id);
   if(node&&nextBook){
    const same=['title','author','publisher','isbn','height','tone','thicknessMm','heightMm','hasSpine','revision','images','spineChoice'].every(k=>JSON.stringify(nextBook[k])===JSON.stringify(b[k]));
    if(same){node.removeAttribute('aria-description');mark(node,nextBook);continue}
   }
   if(node)observer.unobserve(node);cache.delete(b.id);
  }
  all=next;
  const oldFacet=facet.value;
  facet.replaceChildren(new Option('All books',''));
  for(const field of ['collection','genre','language','binding','publisher','author','group']){
    const group=el('optgroup');group.label=field==='group'?'Series':field;
    for(const text of [...new Set(all.map(b=>b[field]).filter(Boolean))].sort(compare))group.append(new Option(text,JSON.stringify([field,String(text)])));
    if(group.children.length)facet.append(group);
  }
  facet.value=oldFacet;if(facet.selectedIndex<0)facet.selectedIndex=0;
  draw(saved);report();
  if(old&&cache.has(old.id))cache.get(old.id).focus({preventScroll:true});
 }
 function toggleList(){
  if(!listing){startPos=rail.scrollLeft;focusId=''}
  listing=!listing;
  const btn=$('index');btn.setAttribute('aria-pressed',String(listing));
  btn.title=listing?'Show spines':'Book list';btn.setAttribute('aria-label',btn.title);
  btn.innerHTML=listing?icons.books:icons.list;
  draw(startPos);
  if(!listing&&focusId){const pos=books.findIndex(b=>b.id===focusId);if(pos!==-1)reveal(pos,false,true)}
 }
 $('index').onclick=toggleList;
 let filtered=false,prior;
 search.oninput=filter.onchange=facet.onchange=sort.onchange=()=>{
  const active=!!(search.value||filter.value||sort.value||facet.value||reversed);
  if(!filtered&&active)prior=anchor()||read('pos',0);
  filtered=active;focusId='';draw(active?0:prior||read('pos',0));
 };
 search.onkeydown=e=>{
  if(e.key==='Escape'&&search.value){e.preventDefault();search.value='';search.oninput();return}
  if(e.key==='Enter'&&books.length){e.preventDefault();open(0,search)}
  if(e.key==='ArrowDown'&&books.length){e.preventDefault();if(listing)index.querySelector('button').focus();else reveal(0,true)}
 };
 $('clear').onclick=$('reset').onclick=()=>{
  reversed=false;
  search.value=filter.value=facet.value=sort.value='';
  search.oninput();
  if(!studio)hideTools();
  (search.parentElement?.hidden?trigger:search).focus({preventScroll:true});
 };
 document.addEventListener('keydown',e=>{
  if(studio&&e.key==='/'&&!dialog.open&&!shelf.hidden&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('input,textarea,[contenteditable]')){e.preventDefault();search.focus();search.select()}
 });
 rail.onkeydown=e=>{
  if(!books.length)return;
  const dx=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
  let n=Number(e.target.dataset.n);

  if(!dx&&e.key!=='Home'&&e.key!=='End')return;
  e.preventDefault();n=e.key==='Home'?0:e.key==='End'?books.length-1:clamp(n+dx,0,books.length-1);
  reveal(n,true);
 };
 const jacketCache=new Map();
 const imageCache=new Map();
 window.addEventListener('online',()=>{imageCache.clear();jacketCache.clear();});
 function requestArt(src,priority=false){
  if(!src)return Promise.resolve(null);
  if(imageCache.has(src))return imageCache.get(src);
  const task=new Promise(resolve=>{
   const img=new Image();img.referrerPolicy='no-referrer';img.decoding='async';img.fetchPriority=priority?'high':'low';
   let done=false;const finish=value=>{if(done)return;done=true;clearTimeout(timer);img.onload=img.onerror=null;resolve(value)};
   const timer=setTimeout(()=>finish(null),4500);
   img.onload=()=>{if(img.naturalWidth<60||img.naturalHeight<90)return finish(null);if(img.decode)img.decode().catch(()=>{}).then(()=>finish(img));else finish(img)};
   img.onerror=()=>finish(null);img.src=src;
  });imageCache.set(src,task);
 if(imageCache.size>72)imageCache.delete(imageCache.keys().next().value);
 task.then(value=>{if(!value)setTimeout(()=>{if(imageCache.get(src)===task)imageCache.delete(src);},60000);});return task;
 }
 const confirmedCovers=Object.freeze({"9780586013557":"assets/edition-covers/9780586013557-front.jpg","9780586058398":"assets/edition-covers/9780586058398-front.jpg","9780586017135":"assets/edition-covers/9780586017135-front.jpg","9780586010808":"assets/edition-covers/9780586010808-front.jpg","9780586071106":"assets/edition-covers/9780586071106-front.jpg","9780586071113":"assets/reviewed-covers/9ebfac8cbd643793d9ea.jpg","9780586057247":"assets/reviewed-covers/c75ae8ee0cd4c85db556.jpg","9780765370624":"assets/edition-covers/9780765370624.jpg"});
 function covers(b){
  if(b.atlasHideCover)return [];
  const known=artURL(confirmedCovers[b.isbn]),selected=artURL(b.atlasCover),uploaded=getArt(b,'cover');
  const ownerLocal=artURL(b.coverApproved&&b.coverVerifiedByOwner?b.localCover:'');
  const marked=Array.isArray(b.atlasCrop)&&b.atlasCrop.length===4&&b.atlasCrop[0]===0&&b.atlasCrop[1]===0&&b.atlasCrop[2]===1&&b.atlasCrop[3]===1;
  const legacyCollage=selected.includes('cf2f88a20c80ad3f8a78.jpg')||selected.includes('foundgranada84-87.jpg')||/assets\/reviewed-covers\/(?:7d28aa5fca038082b874|dc3012e9c513ec5cb84d|2a93f6b4b4556a78e0ab)\.jpg/i.test(selected);
  const generic=/covers\.openlibrary\.org|books\.google\.com\/books\/content|cdn\.waterstones\.com\/bookjackets/i.test(selected);
  // Uploaded real photos and explicitly confirmed new selections outrank bundled art.
  const personal=selected.startsWith('data:image/')||marked&&!legacyCollage?selected:'';
  if(known)return [...new Set([personal,ownerLocal,known,uploaded].filter(Boolean))];
  const manual=!legacyCollage&&!generic?selected:'';
  // Do not display unreviewed ISBN lookup candidates. Preserve explicit existing photos.
  const reference=artURL(b.referenceCover);
  const localReviewed=/^(?:https:\/\/dragonpro9827\.github\.io\/dyslexus\/|\.\/)?assets\/(?:reviewed-covers|edition-covers)\/[a-z0-9._-]+\.(?:jpg|jpeg|png|webp)$/i.test(reference)?reference:'';
  return [...new Set([personal,uploaded,ownerLocal,manual,localReviewed].filter(Boolean))];
 }
 window.dxCoverSources=covers;
 function coverCrop(b,src){if(src===artURL(confirmedCovers[b.isbn]))return null;return src===artURL(b.atlasCover)?b.atlasCrop:src===artURL(b.referenceCover)?b.referenceCrop:null;}
 function placeCover(front,img,b,src){
  const crop=coverCrop(b,src);img.alt=b.title+' front';img.draggable=false;
  if(Array.isArray(crop)&&crop.length===4&&crop.every(Number.isFinite)&&crop[2]>0&&crop[3]>0){
   Object.assign(img.style,{position:'absolute',width:(100/crop[2])+'%',height:(100/crop[3])+'%',maxWidth:'none',maxHeight:'none',left:(-100*crop[0]/crop[2])+'%',top:(-100*crop[1]/crop[3])+'%',objectFit:'fill',objectPosition:'left top'});
  }
  front.append(img);
 }
 async function bestCover(b,priority=false){
  const sources=covers(b),key=JSON.stringify([b.id,...sources]);
  if(jacketCache.has(key))return jacketCache.get(key);
  const task=(async()=>{for(const src of sources){const img=await requestArt(src,priority);if(img)return {img,src}}return null})();
  jacketCache.set(key,task);
  if(jacketCache.size>100)jacketCache.delete(jacketCache.keys().next().value);
  task.then(value=>{if(!value)setTimeout(()=>{if(jacketCache.get(key)===task)jacketCache.delete(key);},30000);});return task;
 }
 const pager=$('foot');
 let preloadTimer;
 let renderer;
 function model(box,b){
  const label=el('div','typecover');label.append(el('span','',b.title),el('small','',b.author||b.publisher));
  box.replaceChildren(label);
  const mount=()=>{if(box.isConnected&&label.isConnected)window.mountBook(box,b,{cover:covers(b),back:[getArt(b,'back')],spine:spineSources(b)},el)};
  if(!renderer)renderer=new Promise((resolve,reject)=>{
    const script=el('script');script.src='assets/book-3d.js?v=shelf-4';script.onload=resolve;script.onerror=reject;document.head.append(script);
  });
  renderer.then(mount).catch(()=>{renderer=null;
    if(!box.isConnected)return;
    box.dispose?.();box.replaceChildren(label);
    const src=covers(b)[0];if(src)photo(label,src)});
 }
 // The public viewer keeps a single, fixed binding angle. An outer element
 // travels in viewport coordinates while the book rotates in its own space.
 // The editor retains the interactive model and all its metadata controls.
 let held = null;
 const leaveBook = () => {
  if (!held || reduced.matches || !held.trip) return dialog.close();
  if (held.closing) return;
  const h = held;
  h.closing = true;
  dialog.classList.add('returning');
  // Reverse even a half-finished pickup without jumping to the final pose.
  h.trip.playbackRate = -1.32;
  if(h.manipulated){h.turn?.cancel();h.turn=h.volume.animate([{transform:h.volume.style.transform||'rotateX(-13deg) rotateY(33deg)'},{transform:'rotateX(0deg) rotateY(90deg)'}],{duration:Math.max(120,(h.trip.currentTime||665)/1.32),easing:'ease-in',fill:'both'});h.trip.play();}else{h.turn.playbackRate=-1.32;h.trip.play();h.turn.play();}
  h.trip.finished.then(() => {
   if (h === held && dialog.open) dialog.close();
  }, () => {});
 };
 function releaseBook(){
  if(!held)return;
  held.trip?.cancel();
  held.turn?.cancel();
  held.spine?.classList.remove('lifted');
  held=null;
  dialog.classList.remove('returning');
 }
 // Drag the actual six-faced binding; no external 3D library or WebGL required.
 function installRotation(holder,lens,volume,model){
  let yaw=33,pitch=-13,active=null;
  function update(){volume.style.transform='rotateX('+pitch+'deg) rotateY('+yaw+'deg)';}
  function start(){if(model.manipulated)return;model.manipulated=true;model.trip?.finish();model.turn?.cancel();update();}
  holder.removeAttribute('aria-hidden');holder.tabIndex=0;holder.setAttribute('role','group');holder.setAttribute('aria-label','Rotate book with mouse, touch or arrow keys. Press Space to reset.');
  holder.title='Drag to rotate';
  holder.addEventListener('pointerdown',e=>{if(e.button!==0||active)return;e.stopPropagation();e.preventDefault();start();active={id:e.pointerId,x:e.clientX,y:e.clientY};holder.setPointerCapture(e.pointerId);holder.classList.add('rotating');});
  holder.addEventListener('pointermove',e=>{if(active?.id!==e.pointerId)return;const dx=e.clientX-active.x,dy=e.clientY-active.y;active.x=e.clientX;active.y=e.clientY;yaw=(yaw+dx*.53)%360;pitch=(pitch-dy*.48)%360;update();});
  function stop(e){if(active?.id!==e.pointerId)return;active=null;holder.classList.remove('rotating');if(holder.hasPointerCapture(e.pointerId))holder.releasePointerCapture(e.pointerId);}
  holder.addEventListener('pointerup',stop);holder.addEventListener('pointercancel',stop);holder.addEventListener('lostpointercapture',stop);
  holder.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Home'].includes(e.key))return;e.preventDefault();e.stopPropagation();start();if(e.key==='ArrowLeft')yaw-=12;if(e.key==='ArrowRight')yaw+=12;if(e.key==='ArrowUp')pitch-=12;if(e.key==='ArrowDown')pitch+=12;if(e.key===' '||e.key==='Home'){yaw=33;pitch=-13;}update();});
 }
 // Sources are images, never drawn through WebGL. This also handles uploads
 // served without CORS headers and existing crops of the owner's photographs.
 function bindingArt(face,sources,book){
  let i=0;
  function next(){
   if(i===sources.length||!face.isConnected)return;
   const {src,crop}=sources[i++];
   const img=el('img');
   img.alt='';
   img.referrerPolicy='no-referrer';
   img.decoding='async';
   if(crop){
    Object.assign(img.style,{width:100/crop.width+'%',height:100/crop.height+'%',
      left:-100*crop.x/crop.width+'%',top:-100*crop.y/crop.height+'%'});
   }
   img.onerror=next;
   img.onload=()=>{
    if(!face.isConnected)return;
    if(img.naturalWidth<5||img.naturalHeight<30)return next();

    face.append(img);
    if(!reduced.matches && img.animate)img.animate([{opacity:0},{opacity:1}],{duration:245});
   };
   img.src=src;
  }
  next();
 }
 // An original foil-on-cloth design for editions without a jacket image.
 // Only the title and author come from the catalog. No invented cover credits.
 function cloth(front,b){const words=el('div','cloth');const name=el('strong','',b.title);name.style.fontSize=(b.title.length>55?7.3:b.title.length>30?9.5:b.title.length>15?11:13)+'cqw';words.append(name,el('small','',b.author));front.append(words);}
 function present(b,first){
  releaseBook();
  const details=$('details'),caption=el('div','caption'),title=el('h3','',b.title);
  title.id='dx-title';
  caption.append(title);
  if(b.author)caption.append(el('p','byline',b.author));
  const when=Number(b.printingYear||b.year),age=new Date().getFullYear()-when;
  if(Number.isInteger(when)&&when>0&&age>=0){
   caption.append(el('p','edition-note',(b.printingYear?'':'Edition: ')+(age===0?'less than a year old':age+(age===1?' year old':' years old'))));
  }
  const facts=el('div','edition-facts');
  for(const [name,value] of [['Edition',b.year],['Publisher',b.publisher],['Format',b.binding],['Pages',b.pages],['Rating',b.rating?b.rating+' / 5':null]])if(value){const cell=el('div');cell.append(el('span','edition-label',name));if(name==='ISBN'){const copy=el('button','edition-value dx-isbn-copy',String(value));copy.type='button';copy.title='Copy ISBN';copy.onclick=()=>navigator.clipboard?.writeText(String(value)).catch(()=>{});cell.append(copy);cell.classList.add('dx-isbn-fact');}else cell.append(el('span','edition-value',String(value)));facts.append(cell);}
  if(facts.childElementCount)caption.append(facts);

  const holder=el('div','holder'),travel=el('div','travel'),lens=el('div','lens');
  const volume=el('div','volume'),front=el('div','board'),edge=el('div','binding'),back=el('div','rear'),bottom=el('div','bottom-pages'),fore=el('div','fore-pages');
  holder.setAttribute('aria-hidden','true');
  const ratio=clamp(b.widthMm/b.heightMm || .645,.49,.82);
  const thickness=clamp(b.thicknessMm/(b.heightMm||210)||Number(b.spineChoice?.ratio)||b.p?.ratio||.14,.054,.31);
  holder.style.setProperty('--aspect',ratio);
  holder.style.setProperty('--depth',thickness);
  holder.style.setProperty('--tone',b.tone);
  cloth(front,b);
  edge.append(el('span','',b.title));
  const spine=listing?null:cache.get(b.id);
  const skin=spine?.firstElementChild;
  if(skin?.style.backgroundImage){
   for(const prop of ['backgroundImage','backgroundPosition','backgroundSize'])
    edge.style[prop]=skin.style[prop];
   edge.firstElementChild.hidden=true;
  }
  const thumbnail=skin?.querySelector('img.loaded');
  if(thumbnail?.naturalWidth){
   edge.append(thumbnail.cloneNode());
   edge.firstElementChild.hidden=true;
  }
  volume.append(back,el('div','paper'),bottom,fore,edge,front);const backSrc=artURL(b.back)||getArt(b,'back');if(backSrc)bindingArt(back,[{src:backSrc}]);
  lens.append(volume);travel.append(lens);holder.append(travel);
  details.replaceChildren(holder,caption);
  dialog.classList.add('dx-held');
  pager.hidden=true;
  // Measure before showing the dialog: making the shelf inert drops :hover.
  const source=skin?.getBoundingClientRect();
  const bounds=rail.getBoundingClientRect();
  const visible=source && source.height>0 && source.left<bounds.right && source.right>bounds.left
    && source.top<innerHeight && source.bottom>0;
  held={spine:visible?spine:null,volume};installRotation(holder,lens,volume,held);
  if(owner&&window.ownerEditor)caption.append(window.ownerEditor.bookButton(b,edit=>{const {revision,...values}=edit;Object.assign(b,values,{atlasRevision:revision});jacketCache.clear();present(b,false);window.dispatchEvent(new CustomEvent('atlas:book-saved',{detail:b}));}));
  if(visible)spine.classList.add('lifted');
  if(first){
   dialog.showModal();
   $('close').focus({preventScroll:true});
  }
  dialog.scrollTop=0;
  bindingArt(edge,spineSources(b));
  bestCover(b,true).then(result=>{if(!front.isConnected||!result)return;const img=result.img.cloneNode();placeCover(front,img,b,result.src);});
  window.dispatchEvent(new CustomEvent('book-focus',{detail:true}));
  if(reduced.matches||!travel.animate)return;
  const easing='cubic-bezier(.22,.74,.18,1)';

  if(first && visible){
   const end=travel.getBoundingClientRect();
   const x=source.left+source.width/2-end.left-end.width/2;
   const y=source.top+source.height/2-end.top-end.height/2;
   // At 90° the spine faces us half a cover width in front of the origin.
   // Account for that perspective so the first frame matches the shelf.
   const correct=1-ratio/(2*4.347826);
   const sx=source.width/(end.height*thickness)*correct;
   const sy=source.height/end.height*correct;
   const timing={duration:665,easing:'cubic-bezier(.36,.08,.19,1)',fill:'both'};
   held.trip=travel.animate([
    {transform:'translate('+x+'px,'+y+'px) scale('+sx+','+sy+')'},
    {transform:'translate(0px,0px) scale(1,1)'}
   ],timing);
   held.turn=volume.animate([
    {transform:'rotateZ(0deg) rotateX(0deg) rotateY(90deg)'},
    {transform:'rotateZ(0deg) rotateX(-13deg) rotateY(33deg)'}
   ],timing);
  } else {
   travel.animate([{opacity:.1,transform:'translateY(12px) scale(.97)'},{opacity:1,transform:'none'}],{duration:285,easing});
  }
  caption.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],
   {duration:360,delay:first?220:0,fill:'backwards',easing});
 }
 function open(n,origin){
  if(held?.closing)return;
  if(!studio)hideTools();
  if(!books.length)return;
  stopCoast();
  const before=current,first=!dialog.open;
  const active=document.activeElement,wasPaging=pager.contains?.(active);
  if(first)opener=origin||document.activeElement;
  current=(n+books.length)%books.length;
  const b=books[current],prev=books[(current+books.length-1)%books.length],next=books[(current+1)%books.length];
  if(!studio&&/^https?:$/.test(location.protocol)){
   const address=new URL(location.href);
   address.searchParams.delete('entry');
   const method='replaceState';
   // A unique ISBN also resolves against the bundled shelf on a first visit.
   const unique=/^97[89]\d{10}$/.test(b.isbn) && all.filter(row=>row.isbn===b.isbn).length===1 &&
     fixture.filter(row=>row.isbn===b.isbn).length===1;
   address.searchParams.set('book',unique?b.isbn:key(b));address.hash='library';
   history[method]({openedBook:method==='pushState'||!!history.state?.openedBook},'',address);
  }
  if(!studio){
   focusId=b.id;
   present(b,first);
   bestCover(b,true).then(()=>{if(dialog.open&&books[current]===b){[prev,next].forEach(book=>bestCover(book));}});
   return;
  }
  const info=el('div','info'),cover=el('div','jacket'),details=$('details'),dl=el('dl');
  focusId=b.id;
  const add=(name,value)=>{if(!value)return;const dd=el('dd');dd.append(String(value));dl.append(el('dt','',name),dd);return dd};
  for(const [field,label] of Object.entries({originalYear:'First published',language:'Language',translator:'Translator',binding:'Binding',artist:'Cover artist',collection:'Collection',genre:'Genre',heightMm:'Height',widthMm:'Width',thicknessMm:'Thickness'}))if(b[field])add(label,b[field]+(field.endsWith('Mm')?' mm':''));
  if(b.isbn){
   const dd=add('ISBN',b.isbn),copy=el('button','isbn',b.isbn);
   copy.insertAdjacentHTML('beforeend',icons.copy);copy.title='Copy ISBN';copy.setAttribute('aria-label','Copy ISBN '+b.isbn);
   copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(b.isbn);copy.textContent='Copied';setTimeout(()=>{copy.textContent=b.isbn;copy.insertAdjacentHTML('beforeend',icons.copy)},1050)}
    catch{const selection=window.getSelection();selection.selectAllChildren(copy)}
   };dd.replaceChildren(copy);
  }
  if(isbn10(b.isbn)){
   const n=isbn10(b.isbn),copy=el('button','isbn',n);copy.title='Copy ISBN-10';
   copy.onclick=async()=>{try{await navigator.clipboard.writeText(n);copy.textContent='Copied'}catch{prompt('ISBN-10',n)}};
   add('ISBN-10',n).replaceChildren(copy);
  }
  if(b.setTitle&&b.group!==b.setTitle)add('Set',b.setTitle);

  const links=el('div','links');
  if(b.isbn)links.append(link('https://openlibrary.org/isbn/'+encodeURIComponent(b.isbn),'Open Library'));
  if(url(b.spineChoice?.source))links.append(link(url(b.spineChoice.source),b.spineChoice.credit||'Photo source'));
  if(url(b.source))links.append(link(url(b.source),b.credit||'Source'));
  window.bookInfo({info,b,books,all,el,open,filterBy,dl,links});
  $('jacket')?.dispose?.();
  $('sheet').style.setProperty('--tone',b.tone);details.replaceChildren(cover,info);
  if(!studio||document.body.hasAttribute('data-studio-preview'))info.append(pager);
  else $('sheet').append(pager);
  pager.hidden=books.length<2;
  $('position').textContent=(current+1)+' / '+books.length;
  for(const [name,book] of [['prev-book',prev],['next-book',next]]){
   const button=$(name);button.querySelector('span').textContent=book.title;button.title=book.title;button.disabled=books.length<2;
  }
  if(first){dialog.showModal();$('close').focus({preventScroll:true})}
  else if(wasPaging&&!pager.hidden)active.focus({preventScroll:true});
  else if(!dialog.contains?.(document.activeElement))$('close').focus({preventScroll:true});
  dialog.scrollTop=0;model(cover,b);
  window.dispatchEvent(new CustomEvent('book-focus',{detail:true}));
  if(studio)window.dispatchEvent(new CustomEvent('edit-book',{detail:{info,b,cover}}));
  if(!first&&!reduced.matches&&details.animate)details.animate([{opacity:.55,transform:'translateX('+(before<current?7:-7)+'px)'},{opacity:1,transform:'none'}],{duration:150,easing:'ease-out'});
  clearTimeout(preloadTimer);
  if(!navigator.connection?.saveData&&!studio)preloadTimer=setTimeout(()=>{
   warm=[prev,next].map(v=>covers(v)[0]).filter(Boolean).map(src=>{const img=new Image();img.referrerPolicy='no-referrer';img.fetchPriority='low';img.src=src;return img});
  },300);
 }
 $('prev-book').onclick=()=>open(current-1);$('next-book').onclick=()=>open(current+1);
 $('close').onclick=leaveBook;
 dialog.oncancel=e=>{if(held){e.preventDefault();leaveBook()}};
 dialog.onclick=e=>{
  if(e.target===dialog || (held && (e.target===$('sheet')||e.target===$('details'))))leaveBook();
 };
 dialog.onkeydown=e=>{
  if(e.target.closest('input,textarea,select'))return;
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const key=e.key;
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(key))return;
  e.preventDefault();open(key==='Home'?0:key==='End'?books.length-1:current+(key==='ArrowLeft'?-1:1));
 };
 let touch;
 const swipeArea=studio?$('foot'):dialog;
 swipeArea.addEventListener('touchstart',e=>{touch=!e.target.closest('.dx-holder')&&e.touches.length===1?e.touches[0]:null},{passive:true});
 swipeArea.addEventListener('touchend',e=>{
  if(!touch)return;
  const f=e.changedTouches[0],x=f.clientX-touch.clientX,y=f.clientY-touch.clientY;touch=null;
  if(Math.abs(x)>46&&Math.abs(x)>Math.abs(y)*1.6&&books.length>1)open(current+(x<0?1:-1));
 },{passive:true});
 dialog.onclose=()=>{
  if(dialog.open)return;
  releaseBook();
  if(!studio&&/^https?:$/.test(location.protocol)){
   const address=new URL(location.href);
   if(address.searchParams.has('book')){
    address.searchParams.delete('book');history.replaceState(null,'',address)
   }
  }
  window.dispatchEvent(new CustomEvent('book-focus',{detail:false}));$('jacket')?.dispose?.();clearTimeout(preloadTimer);warm=[];$('sheet').append(pager);$('details').replaceChildren();
  if(pending){
   const isbn=books[current]?.isbn;
   populate(pending);pending=null;
   if(isbn&&!cache.has(focusId))focusId=books.find(b=>b.isbn===isbn)?.id||focusId;
  }

  const i=books.findIndex(b=>b.id===focusId);
  if(i>=0){
   if(listing){const t=index.querySelector('[data-n="'+i+'"]');t?.focus({preventScroll:true});t?.scrollIntoView({block:'nearest'})}
   else{reveal(i,true,true);}
  }else if(opener?.isConnected)opener.focus({preventScroll:true});else search.focus();
  opener=null;
 };
 let busy=false;
 async function refresh(){
  if(busy)return;
  busy=true;$('retry').hidden=true;
  const ac=new AbortController(),timeout=setTimeout(()=>ac.abort(),12000);
  try{
   const atlasRequest=fetch(new URL('/api/atlas/books',endpoint),{credentials:'omit',signal:AbortSignal.timeout(3000)}).catch(()=>null);
   const r=await fetch(endpoint,{credentials:'omit',signal:ac.signal,cache:'no-cache'});
   if(!r.ok)throw Error('Shelf unavailable');
   const json=await r.json();if(!Array.isArray(json?.books))throw Error('Invalid response');
   let fresh=json.books.map(({set,...b})=>b);
   try{const response=await atlasRequest;if(response?.ok){const {overrides}=await response.json();const edits=new Map((overrides||[]).map(x=>[x.id,x]));fresh=fresh.map(b=>{const edit=edits.get(b.id);return edit&&edit.isbn===String(b.isbn||'').replace(/[^0-9X]/gi,'')?{...b,...Object.fromEntries(Object.entries(edit).filter(([k])=>k!=='revision')),atlasRevision:edit.revision}:b})}}catch{}
   populate(fresh);
   try{localStorage.setItem(cacheKey,JSON.stringify({books:fresh}))}catch{}
   $('message').textContent=fresh.length?'':'The library is empty.';
  }catch{
   $('message').textContent=all.length?'Showing the saved shelf.':'Could not load the library.';
   $('retry').hidden=false;
  }finally{busy=false;clearTimeout(timeout)}
 }
 $('retry').onclick=refresh;
 let saved;
 if(useService)try{saved=JSON.parse(localStorage.getItem(cacheKey))?.books}catch{}
 window.addEventListener('sky-design',()=>{if(!$('report').hidden)report()});
 const local=!useService;
 if(studio){
  window.shelfEditor={populate,model,arrange,openId(id){if(!books.some(b=>b.id===id))$('clear').click();const n=books.findIndex(b=>b.id===id);if(n>=0)open(n)},visible:()=>books.slice()};
  return;
 }
 // On cold visits show the bundled public catalog immediately while
 // revalidating. An explicitly empty saved catalog must stay empty.
 const preview=!local&&!Array.isArray(saved);
 window.publicShelf=()=>all;window.refreshPublicShelf=refresh;
 populate(local?localBooks():preview?fixture:saved);
 // Warm at most two covers where the reader stopped, including restored positions.
 function scheduleCovers(){
  const stamp=++warmGeneration;
  if(navigator.connection?.saveData || /(^|-)2g$/.test(navigator.connection?.effectiveType))return;
  const run=()=>{
   if(stamp!==warmGeneration||document.hidden||shelf.hidden||listing||moving||dialog.open)return;
   books.slice(firstVisible,firstVisible+2).forEach(book=>bestCover(book));
  };
  if(window.requestIdleCallback)requestIdleCallback(run,{timeout:1600});
  else setTimeout(run,350);
 }
 let warmGeneration=0;
 restoreAt(read('pos',0));
 requestAnimationFrame(scheduleCovers);
 window.addEventListener('dx:tab-selected',e=>{if(e.detail==='library')requestAnimationFrame(scheduleCovers)});
 function linked(quiet=false){
  const target=new URL(location.href).searchParams.get('book');
  if(!target)return;
  const code=target.replace(/^local-/,'').replace(/[\s-]/g,'');
  const choices=all.filter(b=>b.id===target||b.isbn===code);
  if(quiet&&choices.length!==1)return;
  if(!choices.length){$('message').textContent='This book is unavailable.';return}
  if(choices.length>1){filter.value=facet.value='';search.value=code;search.oninput();if(!listing)toggleList();return}
  if(!books.includes(choices[0]))$('clear').click();
  const i=books.indexOf(choices[0]);
  if(i>=0&&!dialog.open&&(!location.hash||location.hash==='#library'))open(i,search);
 }
 window.addEventListener('popstate',()=>{
  if(dialog.open&&!new URL(location.href).searchParams.has('book'))dialog.close();
  else linked();
 });
 queueMicrotask(()=>linked(!local));
 $('message').textContent=all.length?'':'Loading books…';
 if(!local){
  let checked=Date.now();
  window.addEventListener('online',refresh);
  window.addEventListener('focus',()=>{if(Date.now()-checked>15000){checked=Date.now();refresh()}});
 }
 if(!local)refresh().then(()=>{if(!dialog.open)linked()});
})();


});
