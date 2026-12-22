const BASE='/dyslexus/';
const CACHE='dyslexus-public-44bafc0bef689813';
const files=["assets/build/site.cfd9f13b43fac427.css","assets/build/shelf.69e59470d23c5cd4.js","assets/build/sky.8e7078a3eededeb9.js","assets/build/journal.4f69911e73637c23.js"];
const shell=[BASE,...files.map(p=>BASE+p)];
self.addEventListener('install',event=>{
  // A new shell takes over only when its files have been cached together.
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    const response=await fetch(BASE,{cache:'no-cache'});
    if(!response.ok)throw Error('Missing homepage');
    const page=await response.clone().text();
    if(!files.every(file=>page.includes(file)))throw Error('Mixed release, retry after deployment');
    await cache.addAll(shell.slice(1));
    await cache.put(BASE,response);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    await Promise.all(names.filter(k=>k.startsWith('dyslexus-public-')&&k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(BASE))return;
  const path=url.pathname.slice(BASE.length);
  const page=request.mode==='navigate'&&(path===''||path==='index.html');
  const immutable=files.includes(path)||/^assets\/perf\/[a-f0-9]{24}\.(webp|woff2?)$/.test(path);
  const art=/^assets\/[\w./-]+\.(webp|jpe?g|png|woff2?|js|css)$/i.test(path);
  if(!page&&!immutable&&!art)return;
  // The URL (including book queries) stays in the address bar. All
  // navigations use the same release as the active worker.
  const result=(async()=>{
    const cache=await caches.open(CACHE).catch(()=>null);
    const key=page?BASE:request;
    const cached=await cache?.match(key).catch(()=>null);
    if(cached&&(immutable||page))return {response:cached};
    try{
      const response=await fetch(request);
      if(!response.ok&&cached)return {response:cached};
      const saved=cache&&response.status===200&&response.type==='basic'
        ? cache.put(key,response.clone()).catch(()=>{}) : undefined;
      return {response,saved};
    }catch(error){
      if(cached)return {response:cached};
      throw error;
    }
  })();
  event.respondWith(result.then(r=>r.response));
  event.waitUntil(result.then(r=>r.saved).catch(()=>{}));
});
