
const STATIC = 'quran-static-v1';
const API_CACHE = 'quran-api-v1';
const AUDIO_CACHE = 'quran-audio-v1';
const FILES = [
  '/',
  '/index.html',
  '/style.css',
  '/app.js',
  '/manifest.json',
  '/icons/icon-192.svg',
  '/icons/icon-512.svg'
];

self.addEventListener('install', evt => {
  evt.waitUntil(caches.open(STATIC).then(cache => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', evt => {
  evt.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', evt => {
  const req = evt.request;
  if(req.url.includes('api.quran.gading.dev')){
    evt.respondWith(caches.open(API_CACHE).then(async cache=>{
      try{ const res = await fetch(req); if(res && res.ok){ cache.put(req, res.clone()); return res; } }catch(e){ const cached = await cache.match(req); if(cached) return cached; return new Response(JSON.stringify({error:'offline'}), {status:503, headers:{'Content-Type':'application/json'}); }
    }));
    return;
  }
  if(req.url.includes('cdn.islamic.network/quran/audio')){
    evt.respondWith(caches.open(AUDIO_CACHE).then(async cache=>{
      try{ const res = await fetch(req); if(res && res.ok){ cache.put(req, res.clone()); return res; } }catch(e){ const cached = await cache.match(req); if(cached) return cached; return new Response(null, {status:503}); }
    }));
    return;
  }
  evt.respondWith(caches.match(req).then(cached => cached || fetch(req).catch(()=> caches.match('/'))));
});
