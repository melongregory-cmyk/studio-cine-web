// Studio Ciné : met en cache l'appli après la première visite (fonctionne ensuite hors connexion).
const C='studio-cine-202612021902';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  const net=()=>fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res});
  const html=r.mode==='navigate'||/\.(html|js|webmanifest)$/.test(new URL(r.url).pathname);
  e.respondWith(html?net().catch(()=>caches.match(r)):caches.match(r).then(m=>m||net()))});
