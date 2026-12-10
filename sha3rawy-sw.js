const CACHE='sha3rawy-study-v26';
const SHELL='./sha3rawy-4.0.html';
const PRECACHE=['./','./index.html',SHELL,'./sha3rawy.webmanifest','./sha3rawy-icon.png','./sha3rawy-icon-192.png','./sha3rawy-icon-512.png','./sha3rawy-icon-maskable-512.png','./sha3rawy-3-rc1.html','./file-guard.js'];
self.addEventListener(install,e=>e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(PRECACHE.map(u=>c.add(u)))).then(()=>self.skipWaiting())));
self.addEventListener(activate,e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener(fetch,e=>{
  const u=new URL(e.request.url);
  if(e.request.method!==GET||!(u.origin===self.location.origin||['cdn.jsdelivr.net','unpkg.com'].includes(u.hostname)))return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    try{
      const r=await fetch(e.request);
      if(r.ok||r.type===opaque)await c.put(e.request,r.clone());
      return r;
    }catch(err){
      const r=await c.match(e.request,{ignoreSearch:u.origin===self.location.origin});
      if(r)return r;
      if(e.request.mode===navigate){const s=await c.match(SHELL);if(s)return s}
      throw err;
    }
  }));
});
