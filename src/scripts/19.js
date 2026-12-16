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