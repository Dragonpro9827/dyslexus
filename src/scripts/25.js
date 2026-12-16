document.addEventListener("DOMContentLoaded",()=>{
(() => {
  if(location.protocol!=="file:"){document.getElementById("edit-trigger")?.setAttribute("hidden","");const admin=document.getElementById("admin-in");if(admin)admin.hidden=false;return;}
  const dialog=document.querySelector("#editor"), initial=window.siteData;
  if(!dialog || !initial)return;
  // A published revision has its own draft so an older browser copy cannot
  // silently replace new writing from another device.
  const hash=s=>{let h=2166136261; for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
  const key="atlas:draft:"+location.pathname+":"+hash(JSON.stringify(initial));
  const clone=obj=>JSON.parse(JSON.stringify(obj));
  let draft=clone(initial), saved=false;
  try{
    const old=JSON.parse(localStorage.getItem(key));
    if(old?.posts && Array.isArray(old.projects)&&Array.isArray(old.books)){
      draft=old;saved=true;
    }
  }catch{}
  const make=(tag,text,cls)=>{
    const n=document.createElement(tag);
    if(text!=null)n.textContent=text;
    if(cls)n.className=cls;
    return n;
  };
  const button=(name,action,cls)=>{
    const b=make("button",name,cls);b.type="button";b.onclick=action;return b;
  };
  const title=make("div",null,"ed-head"), tabs=make("nav"), pane=make("div",null,"ed-pane");
  const footer=make("div",null,"ed-foot"),state=make("output",saved?"Draft restored":"Changes stay on this device");
  const close=button("Close",()=>dialog.close());
  title.append(make("h2","Edit site"),close);
  tabs.setAttribute("aria-label","Edit section");
  const sections={profile:"Profile",books:"Library",projects:"Projects","math-1":"Math 1",signals:"Signals and Systems",programming:"Programming"};
  let section="profile",position=0,bookID="",preview=false;
  function save(){
    try{localStorage.setItem(key,JSON.stringify(draft));state.textContent="Draft saved on this device"}
    catch{state.textContent="Draft in memory only. Download before leaving."}
  }
  function field(key,label,value,onChange,options={}){
    const wrap=make("label",label,options.full?"wide":"");
    const control=make(options.list?"select":options.rows?"textarea":"input");
    control.name=key;
    if(options.rows)control.rows=options.rows;
    else if(options.list){
      for(const row of options.list){
        const [id,name]=Array.isArray(row)?row:[row,row];
        control.add(new Option(name,id));
      }
    }else control.type=options.type||"text";
    control.value=value??"";
    if(options.hint)control.placeholder=options.hint;
    if(options.min!=null)control.min=options.min;
    if(options.max!=null)control.max=options.max;
    control.addEventListener(options.list?"change":"input",()=>{
      onChange(control.value);if(!options.browse)save();
    });
    wrap.append(control);return wrap;
  }
  function profile(){
    const sample=make("div",null,"ed-sample wide");
    const name=make("strong",draft.name), bio=make("span",draft.bio);
    sample.append(name,bio);
    const grid=make("div",null,"ed-grid");
    grid.append(sample,
      field("name","Name",draft.name,v=>name.textContent=draft.name=v),
      field("font","Typeface",draft.font,v=>document.body.dataset.font=draft.font=v,
        {list:["Inter","Helvetica","Plex","System","Mono"]}),
      field("bio","About",draft.bio,v=>bio.textContent=draft.bio=v,{full:true,rows:2}),
      field("github","GitHub",draft.github,v=>draft.github=v,{hint:"Username"}),
      field("instagram","Instagram",draft.instagram,v=>draft.instagram=v,{hint:"@username"}));
    pane.append(grid,make("p","Leave a social handle blank to hide its link."));
  }
  function books(){
    const catalog=new Map(window.publicShelf().map(b=>[b.id,b]));
    for(const patch of draft.books)if(patch.id)catalog.set(patch.id,{...catalog.get(patch.id),...patch});
    const rows=[...catalog.values()];
    const book=catalog.get(bookID)||rows[0];
    const add=button("Add book",()=>{
      bookID="copy-"+Date.now();
      draft.books.push({id:bookID,title:"New book",author:"",isbn:""});
      save();draw();pane.querySelector('[name="title"]').select();
    });
    if(!book){pane.append(add);return}
    bookID=book.id;
    const nav=make("div",null,"ed-row");
    nav.append(field("book","Book",bookID,id=>{bookID=id;draw()},{
      browse:true,list:rows.map(b=>[b.id,[b.title,b.author].filter(Boolean).join(" — ")])
    }),add);
    function patch(k,v){
      let row=draft.books.find(b=>b.id===book.id);
      if(!row){row={id:book.id};draft.books.push(row)}
      row[k]=v;
    }
    const grid=make("div",null,"ed-grid");
    grid.append(
      field("title","Title",book.title,v=>patch("title",v)),
      field("author","Author",book.author,v=>patch("author",v)),
      field("year","Year of this copy",book.year,v=>patch("year",v?Number(v):null),
        {type:"number",min:1,max:new Date().getFullYear()}),
      field("rating","Rating",book.rating??"",v=>patch("rating",v?Number(v):null),
        {list:[["","Not rated"],["1","1 / 5"],["2","2 / 5"],["3","3 / 5"],["4","4 / 5"],["5","5 / 5"]]}),
      field("cover","Front cover",book.cover,v=>patch("cover",v.trim()),{hint:"https:// or a local image path",full:true}),
      field("spine","Spine",book.spine,v=>patch("spine",v.trim()),{hint:"https:// or a local image path",full:true}));
    if(!window.publicShelf().some(b=>b.id===bookID)){
      grid.append(field("isbn","ISBN for automatic cover lookup",book.isbn,v=>patch("isbn",v),{full:true}));
      grid.append(button("Remove new book",()=>{draft.books=draft.books.filter(b=>b.id!==bookID);bookID="";save();draw()}));
    }
    pane.append(nav,grid);
  }
  function posts(){
    const rows=section==="projects"?draft.projects:draft.posts[section];
    const nav=make("div",null,"ed-row"), post=rows[position];
    const add=button("New entry",()=>{
      rows.unshift({title:"Untitled",body:""});position=0;preview=false;
      save();draw();pane.querySelector('[name="title"]').select();
    });
    if(!post){pane.append(add);return}
    nav.append(field("entry","Entry",String(position),v=>{position=Number(v);draw()},
      {list:rows.map((r,i)=>[String(i),r.title||"Untitled"]),browse:true}),
      add,button(preview?"Write":"Preview",()=>{preview=!preview;draw()}));
    pane.append(nav);
    if(preview){
      const stage=make("div",null,"entry-list ed-preview");
      stage.dataset.section=section;
      window.renderJournal(stage,{projects:[post],posts:{[section]:[post]}});
      pane.append(stage);return;
    }
    const grid=make("div",null,"ed-grid");
    grid.append(field("title","Title",post.title,v=>{
      post.title=v;nav.querySelector("select").selectedOptions[0].textContent=v||"Untitled";
    }),field("date","Date (optional)",post.date,v=>post.date=v,{type:"date"}),
      field("body","Text",post.body,v=>post.body=v,{full:true,rows:10}));
    const help=make("details");
    help.append(make("summary","Formatting"),make("pre","## Heading\n? Question\nAnswer on the next line\n= Equation\n[Link](https://example.com)\n~~~c main.c\nint main(void) { return 0; }\n~~~\n[signals]  PDF\n[trace]  C walkthrough"));
    const del=button("Remove entry",()=>{
      if(!confirm("Remove this entry from the draft?"))return;
      rows.splice(position,1);position=0;save();draw();
    });
    pane.append(grid,help,del);
  }
  function clearPane(){
    for(const a of pane.querySelectorAll('a[href^="blob:"]'))URL.revokeObjectURL(a.href);
    pane.replaceChildren();pane.scrollTop=0;
  }
  function draw(){
    clearPane();
    for(const t of tabs.children)t.setAttribute("aria-pressed",String(t.dataset.key===section));
    if(section==="profile")profile();
    else if(section==="books")books();
    else posts();
  }
  for(const [id,label] of Object.entries(sections)){
    const tab=button(label,()=>{section=id;position=0;preview=false;draw()});
    tab.dataset.key=id;tabs.append(tab);
  }
  const reset=button("Discard draft",()=>{
    if(!confirm("Reset all sections to the current page?"))return;
    try{localStorage.removeItem(key)}catch{}
    draft=clone(initial);position=0;preview=false;
    document.body.dataset.font=draft.font;state.textContent="Draft discarded";draw();
  });
  const download=button("Download index.html",()=>{
    if(!draft.name.trim()){state.textContent="Enter a name in Profile first";return}
    if(draft.books.some(b=>b.year!=null&&(!Number.isInteger(b.year)||b.year<1||b.year>new Date().getFullYear())||b.title!=null&&!b.title.trim())){
      state.textContent="Check book titles and years";return;
    }
    for(const k of ["instagram","github"]){
      if(draft[k]&&!/^@?[a-zA-Z0-9._-]+$/.test(draft[k].trim())){
        state.textContent="Enter a username for "+k;return;
      }
    }
    const html=window.exportSite({...draft,cloud:false});
    const a=make("a");a.href=URL.createObjectURL(new Blob([html],{type:"text/html;charset=utf-8"}));
    a.download="index.html";dialog.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    state.textContent="Replace index.html in GitHub to publish";
  },"ed-export");
  footer.append(state,reset,download);
  dialog.append(title,tabs,pane,footer);
  function open(){
    if(document.querySelector("dialog[open]") || document.body.classList.contains("exploring"))return;
    document.body.dataset.font=draft.font;draw();dialog.showModal();
  }
  dialog.onclose=()=>{
    document.body.dataset.font=initial.font;
    if(location.hash==="#edit")history.replaceState(null,"",location.href.split("#")[0]);
  };
  document.getElementById("edit-trigger").onclick=open;
  document.addEventListener("keydown",event=>{
    if(event.altKey&&event.code==="KeyE"){event.preventDefault();open()}
  });
  window.addEventListener("hashchange",()=>{if(location.hash==="#edit")open()});
  if(location.hash==="#edit")open();
})();

});