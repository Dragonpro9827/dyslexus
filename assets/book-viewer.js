window.bookInfo=({info,b,books,all,el,open,filterBy,dl,links})=>{
 const action=(label,fn)=>{const a=el('button','text',label);a.onclick=fn;return a};
 if(b.group)info.append(action(b.group+(b.order?' · '+b.order:''),()=>filterBy('group',b.group)));
 const title=el('h3','',b.title);title.id='dx-title';info.append(title);
 if(b.subtitle)info.append(el('p','subtitle',b.subtitle));
 if(b.author)info.append(action(b.author,()=>filterBy('author',b.author)));
 const r=b.reading;
 const status=[r?.status,r?.page!=null?'Page '+r.page+(b.pages?' of '+b.pages+' · '+r.percent+'%':''):'',r?.dates?.at(-1),b.favourite&&'★ Favourite',b.rating&&b.rating+' / 5'].filter(Boolean);
 if(status.length)info.append(el('p','status',status.join('   ·   ')));
 if(b.review||b.quote){
   let target=info;
   if(b.spoiler){target=el('details');target.append(el('summary','','Review · spoilers'));info.append(target)}
   if(b.quote)target.append(el('blockquote','',b.quote));
   if(b.review)target.append(el('p','review',b.review));
 }
 if(b.description){const d=el('details');d.append(el('summary','','Description'),el('p','review',b.description));info.append(d)}
 if(dl.children.length){
   const edition=el('details');edition.open=!b.review;
   edition.append(el('summary','','Edition details'),dl,links);info.append(edition);
 }
 const actions=el('div','links');
 actions.append(action('Copy link',async e=>{
   const target=e.currentTarget,address=new URL(location.href);
   address.search='';address.searchParams.set('book',b.id);address.hash='library';
   try{await navigator.clipboard.writeText(address.href);target.textContent='Copied'}catch{prompt('Book link',address.href)}
 }));
 const volumes=all.filter(v=>b.group&&v.group===b.group&&v.author===b.author).sort((a,b)=>a.order-b.order);
 const next=volumes[volumes.indexOf(b)+1];
 if(next&&books.includes(next)) actions.append(action('Next in series →',()=>open(books.indexOf(next))));
 info.append(actions);
 if(volumes.length>1){
   const strip=el('div','volumes');
   for(const [i,v] of volumes.entries()){
     const btn=action(String(v.order||i+1),()=>open(books.indexOf(v)));
     btn.title=v.title;btn.setAttribute('aria-label',v.title);btn.disabled=!books.includes(v)||v===b;
     if(v===b)btn.setAttribute('aria-current','true');strip.append(btn);
   }
   info.append(strip);
 }
};
