const V="v20261217n";
self.addEventListener("install",e=>{self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const put=(r,x)=>{if(x&&x.ok){const y=x.clone();caches.open(V).then(c=>c.put(r,y))}return x};
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);if(u.origin!==location.origin)return;
const p=u.pathname,fresh=r.mode==="navigate"||p==="/"||p.endsWith(".html")||p.endsWith("state.json")||p.endsWith("manifest.json")||p.endsWith("sitemap.xml");
if(fresh){/* page + data: network first, but never wait more than 4s when we have a copy (slow/blocked networks) */
 const net=fetch(r,{cache:"no-cache"}).then(x=>put(r,x));
 e.respondWith(Promise.race([net,new Promise(res=>setTimeout(()=>res(null),4000))]).then(x=>x||caches.match(r).then(m=>m||net)).catch(()=>caches.match(r).then(m=>m||caches.match("/"))));
 e.waitUntil(net.catch(()=>{}));return}
/* assets: instant from cache; versioned (?v=) are immutable, others refresh in the background */
e.respondWith(caches.match(r).then(m=>{if(m){if(!u.search.includes("v="))e.waitUntil(fetch(r).then(x=>put(r,x)).catch(()=>{}));return m}
 return fetch(r).then(x=>put(r,x))}))});
