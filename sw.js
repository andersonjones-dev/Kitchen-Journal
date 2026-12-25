// Bump VERSION on every change so phones save a fresh copy. Only caches with this app's own prefix are touched.
const PREFIX='kitchen-journal-',VERSION=PREFIX+'v14';
const FILES=['./','index.html','config.js','manifest.webmanifest','vendor/three.min.js','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/favicon-32.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIX)&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 const u=new URL(req.url);
 if(u.hostname.endsWith('supabase.co'))return; // never cache account data
 if(req.mode==='navigate'){
  e.respondWith(new Promise(res=>{let done=false;const fall=()=>caches.match('index.html').then(r=>{if(!done){done=true;res(r||Response.error())}});
   const t=setTimeout(fall,3000);
   fetch(req).then(r=>{clearTimeout(t);if(!done){done=true;res(r);const cp=r.clone();caches.open(VERSION).then(c=>c.put('index.html',cp))}}).catch(()=>{clearTimeout(t);fall()})}));return}
 if(u.origin===location.origin||u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){
  e.respondWith(caches.match(req).then(hit=>{const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque')){const cp=r.clone();caches.open(VERSION).then(c=>c.put(req,cp))}return r}).catch(()=>hit);return hit||net}))}
});
