// Runs in the background on the phone, only to show a notification when a search has finished.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let m = {}; try { m = e.data.json(); } catch { /* show the usual words */ }
  e.waitUntil(self.registration.showNotification(String(m.title || 'Quo Vadis'), { body: String(m.body || 'Your search has finished.'), icon: '/icons/192.png', tag: 'search' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => (l[0] ? l[0].focus() : self.clients.openWindow('/'))));
});
