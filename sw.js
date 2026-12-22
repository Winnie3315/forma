const prefix='forma-'+self.registration.scope+'-',cacheName=prefix+'v1';
const assets=['./','./index.html','./app.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const local=assets.map(path=>new URL(path,self.registration.scope).href);
self.addEventListener('install',event=>event.waitUntil(
  caches.open(cacheName).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())
));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!local.includes(req.url))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    try{
      const response=await fetch(req);
      if(response.ok&&!response.redirected)await cache.put(req,response.clone());
      return response;
    }catch{
      return (await cache.match(req))||Response.error();
    }
  })());
});
