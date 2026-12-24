// Keeps the game on the phone after the first visit. Raise V when any file changes.
const V='enka-1',CORE=['./','index.html','manifest.webmanifest','tex/poster.webp','js/main.js','js/world.js','js/zombies.js','js/weapon.js','js/post.js','js/fx.js','js/audio.js','js/three.module.min.js','icons/180.png'],DATA=['data/a.bin','data/b.bin','data/c.bin'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('enka-')&&k!==V)await caches.delete(k);await clients.claim();
  const c=await caches.open(V);for(const u of DATA)if(!await c.match(u))await c.add(u).catch(()=>{})})()));
addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
  if(r.mode==='navigate'){e.respondWith(fetch(r).catch(()=>caches.match('index.html')));return}
  e.respondWith(caches.open(V).then(async c=>await c.match(r,{ignoreSearch:true})||fetch(r)))});
