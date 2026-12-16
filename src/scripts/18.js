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