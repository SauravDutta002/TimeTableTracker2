import { API_BASE_URL } from '../config';
import { readJson } from './api';

export const pushSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export const pushEnabled = () =>
  pushSupported() && Notification.permission === 'granted' && localStorage.getItem('push_enabled') === '1';

function keyToBytes(key) {
  const base64 = (key + '='.repeat((4 - (key.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

const within = (ms, promise, message) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms))]);

const getRegistration = () => within(10000, navigator.serviceWorker.ready, 'App is still installing. Try again');

const post = (path, body) =>
  fetch(`${API_BASE_URL}/api/push/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** Register this device for alerts. Repeated on every app open, in case the server restarted. */
export async function enablePush({ reportId, sessionId }, welcome = false) {
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error('Notifications are blocked in your browser settings');
  }
  const keyResp = await fetch(`${API_BASE_URL}/api/push/key`);
  const key = keyToBytes((await readJson(keyResp)).key);

  const registration = await getRegistration();
  let sub = await registration.pushManager.getSubscription();
  const current = sub?.options?.applicationServerKey && new Uint8Array(sub.options.applicationServerKey);
  if (sub && (!current || current.join() !== key.join())) {
    // The server restarted with new keys, so the old subscription no longer works
    await sub.unsubscribe();
    sub = null;
  }
  if (!sub) {
    sub = await within(
      60000, // A phone's first registration can take over 30 seconds
      registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }),
      "Your browser's notification service didn't answer. Try again"
    );
  }

  const resp = await post('subscribe', { subscription: sub, reportId, sessionId, welcome });
  if (!resp.ok) throw new Error((await readJson(resp)).error);
  localStorage.setItem('push_enabled', '1');
}

/** Stop alerts on this device. */
export async function disablePush(reportId) {
  localStorage.removeItem('push_enabled');
  try {
    const registration = pushSupported() ? await navigator.serviceWorker.getRegistration() : null;
    const sub = registration && (await registration.pushManager.getSubscription());
    if (!sub) return;
    await post('unsubscribe', { reportId, endpoint: sub.endpoint }).catch(() => {});
    await sub.unsubscribe();
  } catch (err) {
    console.log('[Alerts]', err.message);
  }
}
