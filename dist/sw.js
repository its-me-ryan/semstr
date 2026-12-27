const CACHE='semstr-static-0.5.1',files=['./','./index.html','./style.css','./desk.svg','./mark.svg','./tide.svg','./site.webmanifest','./schedule.js','./cloud.js','./app.js','./guide.js','./academics.js','./parser.js','./data.js'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(files))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('semstr-static-')&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!files.some(x=>new URL(x,self.registration.scope).href===event.request.url))return;
 event.respondWith(caches.open(CACHE).then(c=>c.match(event.request)).then(v=>v||fetch(event.request)))
});
