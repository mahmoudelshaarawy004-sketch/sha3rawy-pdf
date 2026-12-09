const CACHE='sha3rawy-study-v21';
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./sha3rawy-2.html','./sha3rawy.webmanifest','./sha3rawy-icon.png'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!(u.origin===self.location.origin||['cdn.jsdelivr.net','unpkg.com'].includes(u.hostname)))return;e.respondWith(caches.open(CACHE).then(async c=>{try{const r=await fetch(e.request);if(r.ok||r.type==='opaque')await c.put(e.request,r.clone());return r}catch(err){const r=await c.match(e.request);if(r)return r;throw err}}))});
