/* Earth Pulse Service Worker Push & Notification Handlers */

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Earth Pulse',
    body: 'A new environmental dispatch has been published on PF Earth.',
    url: '/',
    tag: 'earth-pulse-article',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: payload.tag,
      data: { url: payload.url || '/' },
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'EARTH_PULSE_NOTIFY') {
    const { title, body, url, tag } = event.data.payload || {};
    event.waitUntil(
      self.registration.showNotification(title || 'Earth Pulse Dispatch', {
        body: body || 'New environmental article available.',
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: tag || 'earth-pulse-article',
        data: { url: url || '/' },
      })
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          if ('postMessage' in client) {
            client.postMessage({ type: 'OPEN_ARTICLE_URL', url: targetUrl });
          }
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
