(() => {
 'use strict';
 const preview=document.body.hasAttribute('data-owner-preview');
 const owner=document.body.hasAttribute('data-owner');
 if(!preview&&!owner)return;
 const publicSite='https://dragonpro9827.github.io/dyslexus/';
 const service=location.origin;
 const node=(tag,text,cls)=>{const a=document.createElement(tag);if(text!=null)a.textContent=text;if(cls)a.className=cls;return a};
 const button=(text,action,cls)=>{const a=node('button',text,cls);a.type='button';a.onclick=action;return a};
 const link=(text,url)=>{const a=node('a',text);a.href=url;return a};
 async function request(path,method='GET',data){
  if(preview)throw Error('Local preview — no live database is connected.');
  const res=await fetch(service+path,{method,credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json',...(data?{'Content-Type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{}),signal:AbortSignal.timeout(20000)});
  let value;try{value=await res.json()}catch{throw Error('The server returned an unexpected response. Nothing has been confirmed saved.');}
  if(!res.ok)throw Error(value.error||value.message||('Request failed ('+res.status+')'));
  return value;
 }
 function field(label,initial,options={}){
  const wrap=node('label',label,options.wide?'wide':'');const el=node(options.rows?'textarea':options.choices?'select':'input');
  if(options.rows)el.rows=options.rows;else if(options.choices)for(const [v,t] of options.choices)el.add(new Option(t,v));else el.type=options.type||'text';
  el.value=initial??'';if(options.placeholder)el.placeholder=options.placeholder;if(options.maxLength)el.maxLength=options.maxLength;if(options.required)el.required=true;if(options.min!=null)el.min=options.min;if(options.max!=null)el.max=options.max;
  wrap.append(el);return{wrap,el};
 }
 function panel(title,build){
  const dialog=node('dialog',null,'owner-dialog');dialog.setAttribute('aria-label',title);
  const form=node('form',null,'owner-form'),h=node('h2',title);dialog.append(h,form);
  const state=node('output');state.setAttribute('aria-live','polite');
  const save=node('button','Publish','primary');save.type='submit';
  const cancel=button('Cancel',()=>dialog.close());
  const actions=node('div',null,'owner-actions wide');actions.append(state,cancel,save);
  let working=false;function busy(value){working=value;save.disabled=value;cancel.disabled=value;}
  const api={dialog,form,state,save,actions,busy};
  build(api);form.append(actions);document.body.append(dialog);
  dialog.addEventListener('cancel',e=>{if(working)e.preventDefault()});
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();return api;
 }
 function safeImage(s){try{if(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s))return s;const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
 async function jpeg(file){
  if(!/^image\/(?:jpeg|png|webp|avif)$/.test(file.type)||file.size>20*1024*1024)throw Error('Choose a JPG, PNG, WebP or AVIF under 20 MB.');
  const bitmap=await createImageBitmap(file);try{const max=1100,scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bitmap,0,0,c.width,c.height);let v=c.toDataURL('image/jpeg',.84);if(v.length>850000)v=c.toDataURL('image/jpeg',.65);if(v.length>850000)throw Error('Photo is too large after compression.');return v;}finally{bitmap.close()}
 }
 function bookButton(book,onSaved){return button('Edit book',()=>editBook(book,onSaved),'owner-edit-button')}
 function editBook(b,onSaved){
  panel('Edit '+b.title,({form,state,save,busy,dialog})=>{
   const title=node('small',b.author+' · '+b.isbn,'wide');form.append(title);
   const year=field('Edition year',b.year,{type:'number',min:1400,max:new Date().getFullYear()}),pages=field('Pages',b.pages,{type:'number',min:1,max:100000}),rating=field('Rating',b.rating,{choices:[['','Not rated'],...Array.from({length:5},(_,i)=>[String(i+1),(i+1)+' / 5'])]});
   const cover=field('Front cover URL (empty = automatic)',b.atlasCover||'',{wide:true,placeholder:'https://…'});
   const hide=field('Hide incorrect front cover','',{type:'checkbox',wide:true});hide.wrap.className='owner-check wide';hide.el.checked=!!b.atlasHideCover;
   const img=node('img',null,'owner-cover-preview');img.alt='Selected cover';img.referrerPolicy='no-referrer';
   const control=node('div',null,'owner-cover-controls wide');const upload=field('Upload your front cover','',{type:'file',wide:true});upload.el.accept='image/jpeg,image/png,image/webp,image/avif';
   const search=node('div',null,'owner-tools');for(const [text,u] of Object.entries(b.lookupLinks||{'ISBN search':'https://openlibrary.org/isbn/'+encodeURIComponent(b.isbn)})){const a=link(text,u);a.target='_blank';a.rel='noopener noreferrer';search.append(a)}
   const sources=[b.referenceCover,b.cover,...(b.repairCovers||[]),...(b.coverCandidates||[])].filter(Boolean).map(safeImage).filter(Boolean);const choices=field('ISBN cover candidates','',{wide:true,choices:[['','Choose a cover…'],...Array.from(new Set(sources)).map((s,i)=>[s,'Candidate '+(i+1)+' · '+new URL(s).hostname])]});
   const imageText=node('small','Leave automatic to keep the current working source. Choose a candidate only when it matches your copy.','wide');
   let dataPhoto='',crop=b.atlasCrop||null;
   function render(){const u=safeImage(dataPhoto||cover.el.value)||safeImage(b.referenceCover)||safeImage(b.cover)||sources[0];img.hidden=!u||hide.el.checked;if(u)img.src=u;}
   cover.el.oninput=()=>{dataPhoto='';crop=cover.el.value===b.referenceCover?b.referenceCrop||null:cover.el.value===b.atlasCover?b.atlasCrop||null:null;render()};
   choices.el.onchange=()=>{if(!choices.el.value)return;cover.el.value=choices.el.value;cover.el.oninput();hide.el.checked=false;render()};
   const candidates=node('div',null,'dx-review-candidates wide');for(const src of [...new Set(sources)]){if(!src.startsWith('https:'))continue;const pick=button('Choose',()=>{cover.el.value=src;cover.el.oninput();hide.el.checked=false;render()});const thumb=node('img');thumb.src=src;thumb.alt='Unverified candidate';thumb.loading='lazy';thumb.referrerPolicy='no-referrer';pick.prepend(thumb);candidates.append(pick)}form.append(candidates);
   upload.el.onchange=async()=>{if(!upload.el.files[0])return;busy(true);try{dataPhoto=await jpeg(upload.el.files[0]);cover.el.value='';crop=null;hide.el.checked=false;state.textContent='Photo ready to publish.';render()}catch(e){state.textContent=e.message}finally{busy(false)}};
   hide.el.onchange=render;
   control.append(img,upload.wrap);form.append(year.wrap,pages.wrap,rating.wrap,cover.wrap,choices.wrap,control,hide.wrap,imageText,search);render();
   if(preview){save.textContent='Apply in preview';state.textContent='Local preview only';}
   form.onsubmit=async e=>{e.preventDefault();busy(true);try{
    const v=dataPhoto||cover.el.value.trim();if(v&&!safeImage(v))throw Error('Enter a valid HTTPS image URL.');
    const payload={id:b.id,isbn:b.isbn,revision:b.atlasRevision||0,year:year.el.value?Number(year.el.value):null,pages:pages.el.value?Number(pages.el.value):null,rating:rating.el.value?Number(rating.el.value):null,atlasCover:v||null,atlasHideCover:hide.el.checked,atlasCrop:v&&!hide.el.checked?crop:null};
    const result=preview?{override:{...payload,revision:payload.revision+1}}:await request('/api/atlas/books','PUT',payload);
    if(!result.override)throw Error('The server did not confirm the update.');dialog.close();onSaved(result.override);
   }catch(error){state.textContent=error.message;}finally{busy(false)}};
  });
 }
 function addBook(){panel('Add book',({form,state,save,busy,dialog})=>{
  const isbn=field('ISBN','',{wide:true,required:true,placeholder:'13-digit ISBN'}),title=field('Title','',{wide:true,required:true,maxLength:200}),author=field('Author','',{wide:true,maxLength:160}),publisher=field('Publisher','',{maxLength:160}),year=field('Edition year','',{type:'number',min:1400,max:new Date().getFullYear()}),pages=field('Pages','',{type:'number',min:1,max:100000}),cover=field('Front cover URL','',{wide:true,placeholder:'Optional HTTPS image URL'});
  form.append(isbn.wrap,title.wrap,author.wrap,publisher.wrap,year.wrap,pages.wrap,cover.wrap);
  const lookup=button('Look up ISBN',()=>{const n=isbn.el.value.replace(/[^0-9X]/gi,'');if(n)window.open('https://openlibrary.org/isbn/'+encodeURIComponent(n),'_blank','noopener,noreferrer')});form.append(lookup);
  if(preview){save.disabled=true;state.textContent='Adding books requires the live admin session.';}
  form.onsubmit=async e=>{e.preventDefault();if(preview)return;busy(true);try{
   const n=isbn.el.value.replace(/[^0-9]/g,'');if(!/^97[89]\d{10}$/.test(n)||[...n].reduce((a,d,i)=>a+Number(d)*(i%2?3:1),0)%10)throw Error('Check the ISBN-13 checksum.');
   const url=cover.el.value.trim();if(url&&!safeImage(url))throw Error('Use an HTTPS image URL.');
   const result=await request('/api/library','POST',{books:[{isbn:n,title:title.el.value.trim(),author:author.el.value.trim(),publisher:publisher.el.value.trim(),year:year.el.value?Number(year.el.value):null,pages:pages.el.value?Number(pages.el.value):null,cover:url||'https://covers.openlibrary.org/b/isbn/'+n+'-L.jpg?default=false'}]});
   if(result.added!==1)throw Error('The library did not add this copy. It may already exist.');dialog.close();await window.refreshPublicShelf?.();
  }catch(e){state.textContent=e.message}finally{busy(false)}};
 });}
 const sectionNames={projects:'Projects','math-1':'Math 1',signals:'Signals and Systems',programming:'Programming'};
 async function editEntry(item){
  const section=item.section;
  panel(item.id?'Edit entry':section==='projects'?'New project entry':'New note',({form,state,save,busy,dialog})=>{
   const title=field('Title',item.title||'',{wide:true,required:true,maxLength:120}),summary=field('Summary (optional)',item.summary||'',{wide:true,maxLength:300}),body=field('Content',item.body||'',{wide:true,rows:13,maxLength:40000,placeholder:'Write your notes or paste Markdown…'});
   const extra=node('small','Existing attachments and layout settings are preserved. Use Advanced studio for complex layouts or file management.','wide');form.append(title.wrap,summary.wrap,body.wrap,extra);
   const draftKey='dx:owner-draft:'+section+':'+(item.id||'new');
   if(!preview){const restore=button('Restore local draft',()=>{try{const d=JSON.parse(localStorage.getItem(draftKey));if(!d)return;if(d.revision!==full.revision&&!confirm('This draft predates the current published revision. Restore text anyway?'))return;title.el.value=d.title;summary.el.value=d.summary;body.el.value=d.body;state.textContent='Draft restored. Not published.'}catch{}});form.append(restore);form.addEventListener('input',()=>{try{localStorage.setItem(draftKey,JSON.stringify({title:title.el.value,summary:summary.el.value,body:body.el.value,revision:full.revision}))}catch{}});}
   let full={section,title:'',summary:'',body:'',files:[],design:{},revision:0};
   if(preview){save.disabled=true;state.textContent='Live notes require the authenticated site.';}
   else if(item.id){busy(true);state.textContent='Loading entry…';request('/api/entries/'+encodeURIComponent(item.id)).then(value=>{const entry=value.entry||value;if(!Number.isInteger(entry.revision)||!Array.isArray(entry.files))throw Error('The entry format is not supported. Use Advanced studio.');full=entry;title.el.value=entry.title;summary.el.value=entry.summary||'';body.el.value=entry.body||'';state.textContent='';busy(false);}).catch(e=>{state.textContent=e.message;cancelLoad()});}
   function cancelLoad(){save.disabled=true;form.querySelectorAll('button').forEach(b=>{if(b.type!=='submit')b.disabled=false})}
   form.onsubmit=async e=>{e.preventDefault();if(preview||save.disabled)return;busy(true);try{
    const id=item.id||crypto.randomUUID();const payload={section,title:title.el.value.trim(),summary:summary.el.value,body:body.el.value,files:full.files||[],design:full.design||{},revision:full.revision||0};
    const saved=await request('/api/entries/'+encodeURIComponent(id),'PUT',payload);if(saved.revision!==payload.revision+1)throw Error('The server did not confirm the new revision.');try{localStorage.removeItem(draftKey);if(item.id)localStorage.setItem('dx:owner-previous:'+item.id,JSON.stringify({title:full.title,summary:full.summary,body:full.body,revision:full.revision}))}catch{}dialog.close();await window.refreshPublicEntries?.();
   }catch(e){state.textContent=e.message}finally{busy(false)}};
  });
 }
 function init(){
  document.getElementById('admin-in')?.setAttribute('hidden','');
  const bar=node('div',null,'owner-bar');bar.append(node('span',preview?'Admin preview':'Signed in · Dragonpro9827','owner-label'));
  if(preview){bar.append(link('Public site',publicSite));}
  else{bar.append(link('Advanced studio','/admin?studio=1'),link('Public site',publicSite));const logout=button('Sign out',()=>{const f=document.createElement('form');f.method='POST';f.action='/auth/logout';document.body.append(f);f.submit()});bar.append(logout)}
  document.body.append(bar);
  for(const [section,name] of Object.entries(sectionNames)){const panel=document.getElementById(section),list=panel?.querySelector('.entry-list');if(!list)continue;const tools=node('div',null,'owner-tools');tools.append(button(section==='projects'?'Add entry':'Add note',()=>editEntry({section})));list.before(tools)}
  const shelf=document.getElementById('library');if(shelf){const tools=node('div',null,'owner-tools');tools.append(button('Add book',addBook));if(!preview)tools.append(link('Bulk import / library tools','/admin/atlas'));shelf.prepend(tools)}
 }
 window.ownerEditor={bookButton,editEntry};document.addEventListener('DOMContentLoaded',init,{once:true});
})();
