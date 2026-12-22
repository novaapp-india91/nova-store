// Kwiknook notification service worker
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;padding:24px;background:#0a0c14;color:#e9ecf5"><h2>Internet nahi hai</h2><p>Kwiknook chalane ke liye internet chalu karo, phir app dobara kholo.</p>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: 'Kwiknook', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Kwiknook', {
    body: d.body || '',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    vibrate: [300, 150, 300, 150, 300],
    requireInteraction: true,
    data: { url: d.url || self.registration.scope },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  const base = (u) => u.split('#')[0].split('?')[0];
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) {
      if (base(c.url) === base(url)) {
        try { await c.focus(); } catch (_) {}
        try { if (c.navigate && c.url !== url) await c.navigate(url); } catch (_) {}
        return;
      }
    }
    try { await self.clients.openWindow(url); }
    catch (_) { try { await self.clients.openWindow(self.registration.scope); } catch (__) {} }
  })());
});
