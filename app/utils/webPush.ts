// This device and Web Push: notifications while EduSmart is closed. Browser only.

const FLAG = 'edusmart.push-device';

type ApiCall = <T = unknown>(url: string, options?: { method?: string; body?: unknown }) => Promise<T>;

const supported = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** The server's VAPID key (base64url) as the bytes PushManager wants. */
function keyBytes(base64url: string): Uint8Array {
  const padded = (base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Whether this device gets notifications by push (then the open app does not show its own copy). */
export function pushOnThisDevice(): boolean {
  try {
    return supported() && Notification.permission === 'granted' && localStorage.getItem(FLAG) === '1';
  } catch {
    return false;
  }
}

/**
 * Signs this device up for the signed-in user's notifications. Call after the user allowed
 * notifications. Safe to call on every visit: it keeps the server's record pointing at whoever
 * is signed in now. Returns false when the browser or the server has no push.
 */
export async function subscribeThisDevice(api: ApiCall): Promise<boolean> {
  if (!supported() || Notification.permission !== 'granted') return false;
  try {
    const res = await api<{ data?: { publicKey?: string | null } }>('/push/public-key', { method: 'GET' });
    const publicKey = res?.data?.publicKey;
    if (!publicKey) return false;

    await navigator.serviceWorker.register('/sw.js');
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription())
      ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) as BufferSource }));
    await api('/push/subscribe', { method: 'POST', body: sub.toJSON() });
    localStorage.setItem(FLAG, '1');
    return true;
  } catch (err) {
    console.warn('Push sign-up failed:', err);
    return false;
  }
}

/**
 * On sign-out: stop this device getting the old user's notifications. Tells the server while the
 * token still works (best effort), then drops the subscription in the browser, which the push
 * service reports as gone if the server call did not get through.
 */
export async function unsubscribeThisDevice(apiBase: string, token: string | null): Promise<void> {
  try {
    localStorage.removeItem(FLAG);
  } catch {
    // Storage blocked: nothing to clear.
  }
  if (!supported()) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return;
    if (token) {
      await fetch(`${apiBase}/push/unsubscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      }).catch(() => null);
    }
    await sub.unsubscribe();
  } catch {
    // Best effort: the server forgets the device when the push service says it is gone.
  }
}
