// Courtplan service worker: keeps the app's own files on the device so it starts without a network.
// build.sh fills in the version and the file list. Video files (blob:) and other addresses are never touched.
const V='courtplan-__BUILD__',FILES=__FILES__;
// always from the server, never from the browser's own cache (it may still hold the old version for a few minutes)
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
// a new version waits until the page says „Neu laden“: it never takes over in the middle of work
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('courtplan-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);if(u.origin!==location.origin)return;
 e.respondWith((async()=>{
  const hit=await caches.match(r,{ignoreSearch:true});if(hit)return hit;
  // the legal pages are pages of their own
  if(r.mode==='navigate'&&!u.pathname.includes('/recht/')){const i=await caches.match('./index.html');if(i)return i}
  return fetch(r);
 })());
});
