import {CacheableResponsePlugin} from 'workbox-cacheable-response';
import {ExpirationPlugin} from 'workbox-expiration';
import {cleanupOutdatedCaches, precacheAndRoute} from 'workbox-precaching';
import {registerRoute} from 'workbox-routing';
import {CacheFirst, NetworkFirst} from 'workbox-strategies';

interface SWManifestEntry {
  url: string;
  revision: string | null;
}

interface PushNotificationPayload {
  title?: string;
  body?: string;
  url?: string;
  articleId?: string;
  category?: string;
}

interface SWGlobalScope {
  __WB_MANIFEST: Array<SWManifestEntry | string>;
  location: {origin: string};
  skipWaiting: () => Promise<void>;
  clients: {
    claim: () => Promise<void>;
    matchAll: (options?: {type?: 'window' | 'worker' | 'sharedworker' | 'all'; includeUncontrolled?: boolean}) => Promise<
      Array<{
        url: string;
        focus: () => Promise<unknown>;
        navigate: (url: string) => Promise<unknown>;
      }>
    >;
    openWindow: (url: string) => Promise<unknown>;
  };
  registration: {
    showNotification: (
      title: string,
      options?: {
        body?: string;
        icon?: string;
        badge?: string;
        tag?: string;
        data?: {url?: string; articleId?: string};
      },
    ) => Promise<void>;
  };
  addEventListener: (type: string, listener: (event: any) => void) => void;
}

cleanupOutdatedCaches();
precacheAndRoute((self as unknown as SWGlobalScope).__WB_MANIFEST);

registerRoute(
  ({url}) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: 'earth-pulse-fonts',
    plugins: [
      new CacheableResponsePlugin({statuses: [0, 200]}),
      new ExpirationPlugin({maxEntries: 16, maxAgeSeconds: 60 * 60 * 24 * 365}),
    ],
  }),
);

registerRoute(
  ({url}) => url.pathname.startsWith('/src/assets/images/'),
  new CacheFirst({
    cacheName: 'earth-pulse-images',
    plugins: [
      new CacheableResponsePlugin({statuses: [0, 200]}),
      new ExpirationPlugin({maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 30}),
    ],
  }),
);

registerRoute(
  ({url}) => url.pathname.startsWith('/api/articles') || url.pathname.startsWith('/api/environment'),
  new NetworkFirst({
    cacheName: 'earth-pulse-api',
    networkTimeoutSeconds: 5,
    plugins: [
      new CacheableResponsePlugin({statuses: [0, 200]}),
      new ExpirationPlugin({maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 3}),
    ],
  }),
);

(self as unknown as SWGlobalScope).addEventListener('install', () => {
  void (self as unknown as SWGlobalScope).skipWaiting();
});

(self as unknown as SWGlobalScope).addEventListener('activate', (event: {waitUntil: (promise: Promise<unknown>) => void}) => {
  event.waitUntil((self as unknown as SWGlobalScope).clients.claim());
});

(self as unknown as SWGlobalScope).addEventListener(
  'push',
  (event: {data?: {json: () => PushNotificationPayload; text: () => string}; waitUntil: (promise: Promise<unknown>) => void}) => {
    let payload: PushNotificationPayload = {
      title: 'New Earth Pulse Article',
      body: 'Read the latest environmental dispatch from Earth Pulse.',
      url: '/',
    };

    if (event.data) {
      try {
        payload = event.data.json();
      } catch {
        payload.body = event.data.text();
      }
    }

    const title = payload.title || 'New Earth Pulse Article';
    const options = {
      body: payload.body || 'Tap to read on Earth Pulse.',
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: payload.articleId ? `earth-pulse-${payload.articleId}` : 'earth-pulse-dispatch',
      data: {
        url: payload.url || '/',
        articleId: payload.articleId,
      },
    };

    event.waitUntil((self as unknown as SWGlobalScope).registration.showNotification(title, options));
  },
);

(self as unknown as SWGlobalScope).addEventListener(
  'notificationclick',
  (event: {
    notification: {close: () => void; data?: {url?: string; articleId?: string}};
    waitUntil: (promise: Promise<unknown>) => void;
  }) => {
    event.notification.close();
    const scope = self as unknown as SWGlobalScope;
    const origin = scope.location.origin;
    let targetUrl = '/';

    try {
      const parsedUrl = new URL(event.notification.data?.url || '/', origin);
      if (parsedUrl.origin === origin) {
        targetUrl = `${parsedUrl.pathname}${parsedUrl.search}${parsedUrl.hash}`;
      }
    } catch {
      // Ignore malformed notification links and open the app root instead.
    }

    event.waitUntil(
      (async () => {
        const windowClients = await scope.clients.matchAll({type: 'window', includeUncontrolled: true});
        for (const client of windowClients) {
          await client.focus();
          const currentUrl = new URL(client.url);
          const destination = new URL(targetUrl, origin);
          if (
            currentUrl.origin !== destination.origin ||
            currentUrl.pathname !== destination.pathname ||
            currentUrl.search !== destination.search ||
            currentUrl.hash !== destination.hash
          ) {
            await client.navigate(targetUrl);
          }
          return;
        }
        await scope.clients.openWindow(targetUrl);
      })(),
    );
  },
);
