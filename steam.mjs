// Read only Roman's public Steam Community profile. No sign-in or API key.
import fs from 'node:fs'
import {chromium} from 'playwright-core'
const profile='https://steamcommunity.com/id/Dyslexus'
const uid='76561198291780759'
const previous=fs.existsSync('previous.json')?JSON.parse(fs.readFileSync('previous.json','utf8')):{}
const data={uid,profile,name:'Roman',games:previous.games||{},checked:Date.now()}
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({locale:'en-US',timezoneId:'UTC',viewport:{width:1250,height:2000}})
await page.route('**/*',route=>{
 const req=route.request()
 if(['image','font','media'].includes(req.resourceType()))return route.abort()
 const u=new URL(req.url())
 if(!['steamcommunity.com','steamstatic.com','steampowered.com','steamusercontent.com'].some(k=>u.hostname===k||u.hostname.endsWith('.'+k)))return route.abort()
 return route.continue()
})
async function visit(path){
 const r=await page.goto(profile+path+(path.includes('?')?'&':'?')+'l=english',{waitUntil:'domcontentloaded',timeout:35000})
 if(!r.ok())throw Error('Steam returned '+r.status())
 await page.waitForTimeout(1400)
}
const latest=[]
const embedded=JSON.parse(fs.readFileSync('index.html','utf8').split('<script id="data" type="application/json">')[1].split('</script>')[0]).games
const existing=new Map(embedded.map(g=>[g.id,g]))
const getGame=id=>data.games[id]??={id:+id}
try{
 await visit('/')
 const info=await page.evaluate(()=>{
 const txt=document.body.innerText
 return {name:document.title.split('::').pop().trim(),account:document.querySelector('[id^="commentthread_Profile_"]')?.id,avatar:[...document.images].find(x=>x.width===164)?.currentSrc,total:Math.max(0,...Array.from(txt.matchAll(/([\d,]+)\s+Achievements\b/gi),m=>Number(m[1].replaceAll(',',''))||0)),recent:[...document.links].map(x=>[x.href.match(/\/(?:achievements|stats)\/(\d+)/)?.[1],x.innerText.match(/(\d+)\s*\/\s*(\d+)\s*Achievements/i)]).filter(([id,m])=>id&&m).map(([id,m])=>[id,+m[1],+m[2]])}
 })
 if(!info.account?.includes(uid)&&info.name!=='Roman')throw Error('Steam profile identity unavailable')
 data.name=info.name;data.avatar=info.avatar;data.total=info.total>=Math.max(...embedded.map(g=>g.c||0))?info.total:null;console.log('Steam showcase total',data.total)
 for(let [k,c,t] of info.recent){Object.assign(getGame(k),{c,t});latest.push(+k)}
 console.log('Verified profile, recent games:',latest)
 let library={}
 try{
 await visit('/games/?tab=all')
 await page.waitForFunction(()=>document.querySelectorAll('a[href*="/app/"],a[href*="/achievements/"]').length>3,null,{timeout:10000}).catch(()=>{})
 for(let n=0;n<28;n++){
 const part=await page.evaluate(()=>{
 let out={}
 for(let link of [...document.images,...document.links]){
 const id=(link.currentSrc||link.src||link.href||'').match(/\/(?:app|apps|achievements|stats)\/(\d+)(?:[/?#]|$)/)?.[1]
 if(!id)continue
 let row=link
 for(let i=0;i<9&&row;i++,row=row.parentElement){
 const text=row.innerText||''
 if(text.length>900)break
 if(!/Game Content|Total Played|Game Stats|hrs on record|hours on record|last played|achievements\s*\d+/i.test(text))continue
 const n=link.alt?.trim()||text.split('\n').map(s=>s.trim()).filter(Boolean)[0]
 if(!n||/^(DOWNLOAD|INSTALL|My Game|Total played)/i.test(n))break
 const m=text.match(/Achievements\s*(\d+)\s*\/\s*(\d+)/i),h=text.match(/Total Played\s*([\d.,]+\s*(?:hours?|minutes?))/i)
 out[id]={id:+id,n,...(m?{c:+m[1],t:+m[2]}:{}),...(h?{h:h[1]}:{})}
 break
 }
 }
 return out
 })
 Object.assign(library,part)
 if(await page.evaluate(()=>window.scrollY+innerHeight>=document.documentElement.scrollHeight-4))break
 await page.mouse.wheel(0,1600);await page.waitForTimeout(220)
 }
 for(let [k,g] of Object.entries(library)){
   if(!existing.has(+k)&&!g.t&&!g.h)continue
   if(existing.has(+k))g.n=existing.get(+k).n
   Object.assign(getGame(k),g)
 }
 console.log('Library titles',Object.keys(library).length)
 }catch(e){console.log('Public library unavailable',e.message.slice(0,90))}
 async function achievements(id){
 await visit('/achievements/'+id)
 await page.waitForFunction(()=>/[\d,]+\s*\/\s*[\d,]+\s+achievements unlocked/i.test(document.body.innerText)||document.querySelectorAll('h1').length>4,null,{timeout:8000}).catch(()=>{})
 const meta=await page.evaluate(()=>{
 const t=document.body.innerText,m=t.match(/([\d,]+)\s*\/\s*([\d,]+)\s+achievements unlocked/i)||t.match(/Achievements:\s*([\d,]+)\s*\/\s*([\d,]+)/i)
 return m?{c:+m[1].replaceAll(',',''),t:+m[2].replaceAll(',',''),n:document.title.split('::')[1]?.trim()}:null
 })
 if(!meta?.t||meta.t>5000)return console.log(id,'no public list')
 const rows=new Map()
 for(let n=0;n<Math.min(190,8+Math.ceil(meta.t/10));n++){
 const batch=await page.evaluate(()=>{
 let results=[]
 for(const title of document.querySelectorAll('h1')){
 const box=title.parentElement?.parentElement, row=box?.parentElement?.parentElement,im=row?.querySelector('img')
 if(!im||!im.src.includes('/images/apps/')||row.querySelectorAll('h1').length!==1)continue
 const n=title.innerText.trim(),s=row.innerText,desc=box.innerText.slice(n.length).trim()
 const unlocked=s.match(/Unlocked\s+([^\n]+)/i),pct=s.match(/(\d+(?:[.,]\d+)?)%/),hash=im.src.match(/\/([a-f0-9]{40}\.jpg)/)?.[1]
 const at=unlocked?Math.floor(Date.parse(unlocked[1]+' UTC')/1000)||1:0
 results.push({n,d:desc,at,icon:hash,...(pct?{r:+pct[1].replace(',','.')}:{} )})
 }
 return results
 })
 for(let a of batch)rows.set(a.n+'|'+a.icon,a)
 if(rows.size>=meta.t||await page.evaluate(()=>window.scrollY+innerHeight>=document.documentElement.scrollHeight-3))break
 await page.mouse.wheel(0,1250);await page.waitForTimeout(190)
 }
 const a=Array.from(rows.values()),g=getGame(id),seed=existing.get(+id)
 const missing=(seed?.a||[]).filter(x=>x.hidden&&!a.some(z=>z.n===x.n))
 if(a.length+missing.length===meta.t)for(let {n,d,at,icon} of missing)a.push({n,d,at,icon,hidden:1})
 const c=a.filter(x=>x.at).length
 console.log('App',id,'Steam',meta.c,meta.t,'loaded',c,a.length)
 if(a.length===meta.t&&c===meta.c){Object.assign(g,meta,{a,updated:Date.now()})}
 else Object.assign(g,{c:meta.c,t:meta.t})
 }
 const priority=[306020,960090,346900,261550,905370,230410,1332010,920210,640590,2060130,313120]
 const todo=[...new Set([...latest,...priority,...embedded.filter(g=>g.t&&g.c<g.t).map(g=>g.id),...Object.values(data.games).filter(g=>g.t).map(g=>g.id)])].filter(k=>{
 let g=data.games[k]
 if(g?.tried&&!g.updated&&Date.now()-g.tried<21600000&&!latest.includes(k))return false
 return !g?.updated||g.c!==g.a?.filter(x=>x.at).length||g.t!==g.a?.length||Date.now()-g.updated>86400000
 }).sort((a,b)=>Number(latest.includes(b))-Number(latest.includes(a))||(data.games[a]?.tried||0)-(data.games[b]?.tried||0))
 for(let k of todo.slice(0,previous.checked?4:9)){
 getGame(k).tried=Date.now()
 try{await achievements(k)}catch(e){console.log('Skipped',k,e.message.slice(0,90))}
 await page.waitForTimeout(1200)
 }
 if(!info.recent.length&&!Object.keys(library).length&&!Object.values(data.games).some(x=>x.updated>=data.checked))throw Error('Steam game details are not public. Last successful snapshot retained.')
 fs.writeFileSync('steam.json',JSON.stringify(data))
}finally{await browser.close()}
