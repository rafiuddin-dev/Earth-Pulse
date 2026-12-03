import {useCallback, useEffect, useState} from 'react';
import type {EarthPulseArticle} from '../types';

const PREFS_STORAGE_KEY = 'earth_pulse_alert_prefs_v1';
const LAST_SEEN_KEY = 'earth_pulse_last_article_id_v1';

export interface AlertPrefs {
  enabled: boolean;
  topics: string[];
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function useArticleAlerts(onArticleSelect?: (article: EarthPulseArticle) => void) {
  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    supported ? Notification.permission : 'unsupported',
  );
  const [prefs, setPrefs] = useState<AlertPrefs>(() => {
    try {
      const saved = localStorage.getItem(PREFS_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as AlertPrefs;
    } catch {
      // ignore storage errors
    }
    return {enabled: false, topics: ['All']};
  });
  const [pushRegistered, setPushRegistered] = useState(false);
  const [latestNotificationBanner, setLatestNotificationBanner] = useState<EarthPulseArticle | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');

  const persistPrefs = useCallback((next: AlertPrefs) => {
    setPrefs(next);
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const showDeviceNotification = useCallback(
    async (article: EarthPulseArticle, titlePrefix = 'New on Earth Pulse') => {
      if (!supported || Notification.permission !== 'granted') {
        setLatestNotificationBanner(article);
        return false;
      }

      const title = `${titlePrefix}: ${article.title}`;
      const options: NotificationOptions = {
        body: article.excerpt || 'Tap to read the latest environmental article.',
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: `earth-pulse-${article.id}`,
        data: {url: `/?article=${encodeURIComponent(article.id)}`, articleId: article.id},
      };

      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            await reg.showNotification(title, options);
            return true;
          }
        }
        const n = new Notification(title, options);
        n.onclick = () => {
          window.focus();
          onArticleSelect?.(article);
          n.close();
        };
        return true;
      } catch {
        setLatestNotificationBanner(article);
        return false;
      }
    },
    [onArticleSelect, supported],
  );

  const registerPushSubscription = useCallback(async (topics: string[]) => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      return false;
    }
    try {
      const reg = await navigator.serviceWorker.ready;
      let subscription = await reg.pushManager.getSubscription();
      if (!subscription) {
        const keyRes = await fetch('/api/notifications/vapid-key');
        if (!keyRes.ok) return false;
        const {publicKey} = (await keyRes.json()) as {publicKey: string};
        const appServerKey = urlBase64ToUint8Array(publicKey);
        subscription = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: appServerKey.buffer as ArrayBuffer,
        });
      }

      const subRes = await fetch('/api/notifications/subscribe', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({subscription: subscription.toJSON(), categories: topics}),
      });
      if (subRes.ok) {
        setPushRegistered(true);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const enableAlerts = useCallback(async () => {
    if (!supported) {
      setStatusMessage('Browser notifications are unavailable here, so in-app article alerts are enabled.');
      persistPrefs({...prefs, enabled: true});
      return false;
    }

    const result = await Notification.requestPermission();
    setPermission(result);

    if (result === 'granted') {
      const next = {...prefs, enabled: true};
      persistPrefs(next);
      const subscribed = await registerPushSubscription(next.topics);
      setStatusMessage(
        subscribed
          ? 'Device push alerts enabled for new Earth Pulse articles.'
          : 'Browser notifications enabled for new Earth Pulse articles.',
      );
      return true;
    }

    setStatusMessage('Notification permission was declined. Enable notifications in your browser settings to receive phone alerts.');
    return false;
  }, [persistPrefs, prefs, registerPushSubscription, supported]);

  const disableAlerts = useCallback(async () => {
    persistPrefs({...prefs, enabled: false});
    setPushRegistered(false);
    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager.getSubscription();
        if (sub) {
          await fetch('/api/notifications/unsubscribe', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({endpoint: sub.endpoint}),
          });
          await sub.unsubscribe();
        }
      } catch {
        // ignore
      }
    }
    setStatusMessage('New article alerts paused.');
  }, [persistPrefs, prefs]);

  const updateTopics = useCallback(
    async (topics: string[]) => {
      const normalized = topics.length === 0 ? ['All'] : topics;
      const next = {...prefs, topics: normalized};
      persistPrefs(next);
      if (next.enabled && permission === 'granted') {
        await registerPushSubscription(normalized);
      }
    },
    [permission, persistPrefs, prefs, registerPushSubscription],
  );

  const sendTestAlert = useCallback(async () => {
    let endpoint = '';
    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager.getSubscription();
        endpoint = sub?.endpoint || '';
      } catch {
        // ignore
      }
    }

    const res = await fetch('/api/notifications/test', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({endpoint}),
    });

    if (!res.ok) {
      setStatusMessage('Unable to fetch the latest article for alert preview.');
      return;
    }

    const data = (await res.json()) as {ok: boolean; pushedRemote: boolean; article: EarthPulseArticle};
    if (!data.pushedRemote) {
      const shown = await showDeviceNotification(data.article, 'Earth Pulse Dispatch');
      if (shown) {
        setStatusMessage(`Sent notification preview for "${data.article.title}".`);
      } else {
        setLatestNotificationBanner(data.article);
        setStatusMessage('In-app article alert preview displayed.');
      }
    } else {
      setStatusMessage(`Push notification dispatched to your device for "${data.article.title}".`);
    }
  }, [showDeviceNotification]);

  const notifyIfNewArticle = useCallback(
    (latest: EarthPulseArticle | undefined) => {
      if (!latest) return;
      try {
        const prevId = localStorage.getItem(LAST_SEEN_KEY);
        localStorage.setItem(LAST_SEEN_KEY, latest.id);
        if (prevId && prevId !== latest.id && prefs.enabled) {
          const matchesTopic =
            prefs.topics.includes('All') ||
            latest.categories.some((c) => prefs.topics.includes(c));
          if (matchesTopic) {
            void showDeviceNotification(latest);
          }
        }
      } catch {
        // ignore
      }
    },
    [prefs.enabled, prefs.topics, showDeviceNotification],
  );

  // Listen to real-time SSE stream for instant new article alerts
  useEffect(() => {
    const source = new EventSource('/api/articles/stream');
    source.addEventListener('new-article', (evt) => {
      try {
        const article = JSON.parse((evt as MessageEvent).data) as EarthPulseArticle;
        localStorage.setItem(LAST_SEEN_KEY, article.id);
        if (prefs.enabled) {
          const matchesTopic =
            prefs.topics.includes('All') ||
            article.categories.some((c) => prefs.topics.includes(c));
          if (matchesTopic) {
            void showDeviceNotification(article);
          }
        }
      } catch {
        // ignore
      }
    });

    return () => source.close();
  }, [prefs.enabled, prefs.topics, showDeviceNotification]);

  // Re-sync existing push subscription on mount if already enabled
  useEffect(() => {
    if (prefs.enabled && permission === 'granted') {
      void registerPushSubscription(prefs.topics);
    }
  }, [permission, prefs.enabled, prefs.topics, registerPushSubscription]);

  return {
    supported,
    permission,
    prefs,
    pushRegistered,
    statusMessage,
    latestNotificationBanner,
    dismissBanner: () => setLatestNotificationBanner(null),
    enableAlerts,
    disableAlerts,
    updateTopics,
    sendTestAlert,
    notifyIfNewArticle,
  };
}
