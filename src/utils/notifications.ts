const NOTIF_PREF_KEY = 'earth-pulse-push-enabled';
const LAST_SEEN_POST_KEY = 'earth-pulse-last-post-id';

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator
  );
}

export function getSavedPushPreference(): boolean {
  try {
    return localStorage.getItem(NOTIF_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

export function savePushPreference(enabled: boolean) {
  try {
    localStorage.setItem(NOTIF_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function getLastSeenPostId(): string | null {
  try {
    return localStorage.getItem(LAST_SEEN_POST_KEY);
  } catch {
    return null;
  }
}

export function saveLastSeenPostId(postId: string) {
  try {
    localStorage.setItem(LAST_SEEN_POST_KEY, postId);
  } catch {
    // ignore
  }
}

export async function requestPushPermission(): Promise<NotificationPermission> {
  if (!isPushSupported()) return 'denied';
  const result = await Notification.requestPermission();
  if (result === 'granted') {
    savePushPreference(true);
  }
  return result;
}

export async function triggerServiceWorkerNotification(payload: {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}): Promise<boolean> {
  if (!isPushSupported() || Notification.permission !== 'granted') {
    return false;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    if (registration.active) {
      registration.active.postMessage({
        type: 'EARTH_PULSE_NOTIFY',
        payload,
      });
      return true;
    }
    await registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: payload.tag || 'earth-pulse-article',
      data: { url: payload.url || '/' },
    });
    return true;
  } catch {
    try {
      new Notification(payload.title, {
        body: payload.body,
        icon: '/pwa-192x192.png',
      });
      return true;
    } catch {
      return false;
    }
  }
}
