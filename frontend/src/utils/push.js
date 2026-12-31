import { API_BASE_URL, BACKGROUND_ALERTS } from '../config';

export const pushSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export const pushEnabled = () =>
  BACKGROUND_ALERTS && pushSupported() && Notification.permission === 'granted' && localStorage.getItem('push_enabled') === '1';

function keyToBytes(key) {
  const base64 = (key + '='.repeat((4 - (key.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

function getRegistration() {
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise((_, reject) => setTimeout(() => reject(new Error('App is still installing. Try again')), 10000)),
  ]);
}

/** Register this device for alerts. Safe to call again whenever the token changes. */
export async function enablePush(token) {
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error('Notifications are blocked in your browser settings');
  }
  const creds = JSON.parse(localStorage.getItem('cuims_creds') || 'null');
  if (!creds) throw new Error('Please log out and sign in again first');

  const headers = { 'Content-Type': 'application/json', 'x-session-token': token };
  const keyResp = await fetch(`${API_BASE_URL}/api/push/key`, { headers });
  if (!keyResp.ok) throw new Error('Session expired. Reopen the app and try again');
  const key = keyToBytes((await keyResp.json()).key);

  const registration = await getRegistration();
  let sub = await registration.pushManager.getSubscription();
  const current = sub?.options?.applicationServerKey && new Uint8Array(sub.options.applicationServerKey);
  if (sub && (!current || current.join() !== key.join())) {
    // The server restarted with new keys, so the old subscription no longer works
    await sub.unsubscribe();
    sub = null;
  }
  if (!sub) {
    sub = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  }

  const resp = await fetch(`${API_BASE_URL}/api/push/subscribe`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ subscription: sub, password: creds.password }),
  });
  if (!resp.ok) throw new Error('Could not turn on alerts. Try again');
  localStorage.setItem('push_enabled', '1');
}

/** End the server session and stop alerts on this device. */
export async function serverLogout(token) {
  localStorage.removeItem('push_enabled');
  let sub = null;
  try {
    const registration = pushSupported() ? await navigator.serviceWorker.getRegistration() : null;
    sub = registration ? await registration.pushManager.getSubscription() : null;
  } catch {
    // Still end the server session below
  }
  await fetch(`${API_BASE_URL}/api/logout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-session-token': token },
    body: JSON.stringify({ endpoint: sub?.endpoint }),
  }).catch(() => {});
  if (sub) await sub.unsubscribe().catch(() => {});
}
