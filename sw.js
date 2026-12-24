// Retire the bookshelf's offline shell. Only clear caches created by this site.
self.addEventListener('install', e => e.waitUntil(self.skipWaiting()))
self.addEventListener('activate', e => e.waitUntil((async () => {
  await self.clients.claim()
  const keys = await caches.keys()
  await Promise.all(keys.filter(k=>k.startsWith('dyslexus-public-')).map(k=>caches.delete(k)))
  const windows=await self.clients.matchAll({type:'window'})
  await self.registration.unregister()
  for (const w of windows) {
    if([self.registration.scope,self.registration.scope+'index.html'].includes(w.url.split(/[?#]/)[0]))
      await w.navigate(w.url).catch(()=>{})
  }
})()))
