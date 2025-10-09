
const CACHE_NAME = 'pog-final-cache-v1';
const RESOURCES = ['.','index.html','app.js','manifest.json','style.css','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install', evt=>{ self.skipWaiting(); evt.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(RESOURCES))); });
self.addEventListener('activate', evt=> evt.waitUntil(self.clients.claim()));
self.addEventListener('fetch', evt=>{ evt.respondWith(caches.match(evt.request).then(r=> r || fetch(evt.request).then(resp=>{ if(evt.request.method==='GET'){ caches.open(CACHE_NAME).then(c=> c.put(evt.request, resp.clone())); } return resp; }))); });
