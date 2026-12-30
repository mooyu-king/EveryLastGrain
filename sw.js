const cacheName = 'every-last-grain-shell-v12-arcade-1058356d9d5d';
const shell = ["/arcade/arcade.js","/arcade/arcade.css",'/', '/guide/', '/assets/style.css', '/assets/app.js', '/assets/guide.js', '/assets/first-dig.webp', '/assets/mark-64.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(shell)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((name) => name.startsWith('every-last-grain-shell-') && name !== cacheName)
    .map((name) => caches.delete(name)))));
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !shell.includes(url.pathname)) return;
  event.respondWith(fetch(event.request).catch(async () => (await caches.match(event.request)) || Response.error()));
});
