// Loaded by the generated service worker (see workbox.importScripts in vite.config.js)
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data.json();
  } catch {
    // Still show something: browsers require a visible notification per push
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Timetable Tracker', {
      body: data.body || 'Open the app for updates',
      tag: data.tag,
      icon: '/icons/icon-192.png',
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) =>
      list.length ? list[0].focus() : self.clients.openWindow('/')
    )
  );
});
