import { api } from '../../lib/api';

/**
 * Web Push aboneliği (özellik: push, docs/features/README.md).
 * enablePush(): izin ister, service worker'ı kaydeder, aboneliği backend'e yazar.
 */

function base64UrlToUint8Array(value: string) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  const raw = atob(padded);
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

export function pushSupported() {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export type PushResult = 'enabled' | 'denied' | 'unsupported' | 'unavailable';

export async function enablePush(): Promise<PushResult> {
  if (!pushSupported()) return 'unsupported';
  const { data } = await api.get<{ publicKey: string | null }>('/api/push/public-key');
  if (!data.publicKey) return 'unavailable';
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return 'denied';
  const registration = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToUint8Array(data.publicKey),
    }));
  await api.post('/api/push/subscriptions', subscription.toJSON());
  return 'enabled';
}

export async function disablePush() {
  if (!pushSupported()) return;
  const registration = await navigator.serviceWorker.getRegistration('/sw.js');
  const subscription = await registration?.pushManager.getSubscription();
  if (subscription) {
    await api.delete('/api/push/subscriptions', { data: { endpoint: subscription.endpoint } }).catch(() => undefined);
    await subscription.unsubscribe();
  }
}
