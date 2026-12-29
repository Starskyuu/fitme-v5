const version = 'a053d08c8b7fbf00';

const root = self.registration.scope;
const prefix = 'fitme-v5:' + root + ':';
const key = prefix + version;

// On static hosts /index.html may redirect to /. A redirected cached response
// cannot be replayed as a navigation, especially when switching wardrobes.
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(key);
  const response = await fetch(root, {cache:'reload',redirect:'error'});
  if(!response.ok || response.redirected || !response.headers.get('Content-Type')?.includes('text/html'))
    throw new Error('Home page could not be cached');
  await cache.put(root+'index.html', response);
  await cache.addAll(['app.webmanifest','180.png','192.png','512.png']);
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if(name.startsWith(prefix) && name!==key) await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if(request.method!=='GET' || !request.url.startsWith(root)) return;
  const page = request.mode==='navigate' && ['','index.html'].includes(request.url.slice(root.length).split(/[?#]/)[0]);
  const path = page ? root+'index.html' : request.url;
  event.respondWith((async () => {
    const cache = await caches.open(key);
    const stored = await cache.match(path);
    if(stored && !stored.redirected) return stored;
    const response = await fetch(request);
    if(page && response.ok && !response.redirected)
      event.waitUntil(cache.put(path, response.clone()));
    return response;
  })());
});
