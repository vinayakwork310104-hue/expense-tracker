// Newest version when online, last saved version when offline.
const N = 'aet-5', SHELL = ['./', 'css/app.css', 'icon.svg', 'manifest.webmanifest', ...['app', 'store', 'calc', 'parse', 'categories', 'hindi', 'dates', 'art', 'demo', 'sync', 'config'].map(f => `js/${f}.js`)];
addEventListener('install', e => e.waitUntil(caches.open(N).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== N).map(x => caches.delete(x)))).then(() => clients.claim())));
const keep = (q, r) => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(N).then(x => x.put(q, c)); } return r; };
addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(caches.match(q).then(h => h || fetch(q).then(r => keep(q, r))));
  else if (u.origin === location.origin) e.respondWith(fetch(q, { cache: 'no-cache' }).then(r => keep(q, r)).catch(() => caches.match(q, { ignoreSearch: true }).then(h => h || (q.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(c => c[0] ? c[0].focus() : clients.openWindow('./'))); });
