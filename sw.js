// L'app resta apribile senza rete. Le foto aeree non vengono conservate qui.
const V='valchero-vigoleno-20261224',F=["./", "index.html", "app.js", "lib/three.module.min.js", "lib/OrbitControls.js", "dati/quote.bin", "dati/luoghi.json", "dati/campi.webp", "manifest.webmanifest", "icona-192.png", "icona-180.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('valchero-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request))))});
