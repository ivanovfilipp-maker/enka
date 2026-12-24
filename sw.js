// Keeps the game on the phone after the first visit. Raise V when code changes, D when data/ changes.
const V='enka-2',D='enka-data-1',CORE=['./','index.html','manifest.webmanifest','tex/poster.webp','js/main.js','js/world.js','js/zombies.js','js/weapon.js','js/post.js','js/fx.js','js/audio.js','js/three.module.min.js','icons/180.png'],DATA=['data/a.bin','data/b.bin','data/c.bin'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('enka-')&&k!==V&&k!==D){const o=await caches.open(k),d=await caches.open(D);for(const u of DATA){const r=await o.match(u);if(r&&!await d.match(u))await d.put(u,r)}await caches.delete(k)}await clients.claim();
  const c=await caches.open(D);for(const u of DATA)if(!await c.match(u))await c.add(u).catch(()=>{})})()));
addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
  if(r.mode==='navigate'){e.respondWith(fetch(r).catch(()=>caches.match('index.html')));return}
  e.respondWith((async()=>{for(const k of[V,D]){const m=await(await caches.open(k)).match(r,{ignoreSearch:true});if(m)return m}return fetch(r)})())});
