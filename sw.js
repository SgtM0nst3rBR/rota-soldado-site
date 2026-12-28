const C='rota-v1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{ if(e.request.method!=='GET'||/ytimg|youtube/.test(new URL(e.request.url).hostname))return;
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();if(r.ok||r.type==='opaque')caches.open(C).then(k=>k.put(e.request,c));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
