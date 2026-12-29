// Cache the app shell only, never any broadcaster requests, audio or HLS media.
const CACHE = "radio-shell-v3";
const SHELL = ["./","./index.html","./styles.css","./theme.js","./app.js","./radio-player.js","./stations.js","./discovered.js","./presets.js","./library.js","./features.js","./extras.js","./more.js","./schedule.js","./ui.js","./qr.js","./brand-light.png","./brand-dark.png","./manifest.webmanifest","./icon-192.png","./icon-512.png","./logos/default.webp"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key==="shell-v1"||(key.startsWith("radio-shell-")&&key!==CACHE)).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const {request}=event;
  const url=new URL(request.url);
  if(request.method!=="GET"||url.origin!==location.origin||request.headers.has("range")||["audio","video"].includes(request.destination))return;
  const relative="."+url.pathname;
  const allowed=SHELL.includes(relative)||url.pathname.startsWith("/logos/")||url.pathname==="/vendor/hls.mjs";
  if(!allowed && request.mode!=="navigate")return;
  const key=request.mode==="navigate"?"./":request;
  event.respondWith(fetch(request).then(async response=>{
    if(response.ok&&response.type==="basic"){
      try{const cache=await caches.open(CACHE);await cache.put(key,response.clone());}catch{}
    }
    return response;
  }).catch(async()=>await caches.match(key)||Response.error()));
});
