import React, { useCallback, useEffect, useState } from 'react';

const api = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const errorMessage = (error: unknown) => error instanceof TypeError ? 'Cannot reach the notification API. Check the backend URL, connection and allowed frontend origin, then retry.' : error instanceof Error ? error.message : 'Could not enable notifications.';
const supported = () => window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
let publicKey: Promise<string> | undefined;
const pending = new Map<string, Promise<void>>();

async function syncSubscription(token: string) {
  if (pending.has(token)) return pending.get(token)!;
  const job = (async () => {
    if (!publicKey) publicKey = fetch(`${api}/api/erp/push/config`).then(async (response) => {
      const config = await response.json();
      if (!response.ok || !config.publicKey) throw new Error('Push notifications need server configuration.');
      return config.publicKey as string;
    }).catch((error) => { publicKey = undefined; throw error; });
    const key = await publicKey;
    await navigator.serviceWorker.register('/push-sw.js', { updateViaCache: 'none' });
    const registration = await Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Notification worker did not start. Reload the page and try again.')), 15000))]);
    const raw = atob(key.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - key.length % 4) % 4));
    const applicationServerKey = Uint8Array.from(raw, (character) => character.charCodeAt(0));
    let subscription = await registration.pushManager.getSubscription();
    const oldKey = subscription?.options.applicationServerKey;
    if (subscription && oldKey && Array.from(new Uint8Array(oldKey)).join(',') !== Array.from(applicationServerKey).join(',')) {
      await subscription.unsubscribe(); subscription = null;
    }
    subscription ||= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
    const response = await fetch(`${api}/api/erp/push/subscribe`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ subscription }) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not enable notifications.');
    // Let the service worker re-register by itself if the browser rotates the subscription
    // while the app is closed (pushsubscriptionchange in push-sw.js).
    try {
      const cache = await caches.open('criticare-push-api');
      await cache.put('/__push-config', new Response(JSON.stringify({ api: api || location.origin, publicKey: key })));
      await cache.put('/__push-endpoint', new Response(subscription.endpoint));
    } catch { /* optional */ }
  })();
  pending.set(token, job);
  try { await job; } finally { pending.delete(token); }
}

export async function disablePush(token?: string) {
  if (!('serviceWorker' in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration('/');
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  await subscription.unsubscribe();
  try { await caches.delete('criticare-push-api'); } catch { /* optional */ }
  if (token) await fetch(`${api}/api/erp/push/unsubscribe`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ endpoint: subscription.endpoint }) }).catch(() => {});
}

export function usePushSetup(token?: string) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [available] = useState(supported);
  const enable = useCallback(async () => {
    setBusy(true); setMessage('');
    try {
      if (!supported()) throw new Error('Use HTTPS and a supported browser. On iPhone, install with Add to Home Screen and open the installed app.');
      if (!token) throw new Error('Please log out and log in again to enable notifications.');
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') throw new Error('Allow notifications in your browser or phone settings to receive alerts.');
      await syncSubscription(token); setEnabled(true);
      setMessage('Background notifications enabled on this device.');
    } catch (error) { setEnabled(false); setMessage(error instanceof Error ? error.message : 'Could not enable notifications.'); }
    finally { setBusy(false); }
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    const restore = async () => {
      if (!token || !supported() || Notification.permission !== 'granted') return;
      try { await syncSubscription(token); if (!cancelled) { setEnabled(true); setMessage(''); } }
      catch (error) { if (!cancelled) { setEnabled(false); setMessage(errorMessage(error)); } }
    };
    void restore();
    const onVisible = () => { if (!document.hidden) void restore(); };
    window.addEventListener('online', restore);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('criticare:notification-permission', restore);
    return () => { cancelled = true; document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('online', restore); window.removeEventListener('criticare:notification-permission', restore); };
  }, [token]);

  const test = async (background = false) => {
    setBusy(true); setMessage('');
    try {
      if (!token) throw new Error('Please log in again.');
      await syncSubscription(token);
      const response = await fetch(`${api}/api/erp/push/test`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ background }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not send test notification.');
      setMessage(background ? 'Background test saved on the server. Close this app now; expect a push in 30?90 seconds. Keep internet on and do not log out.' : 'Test queued. Check your device notifications.');
    } catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  };
  return { busy, message, enabled, available, enable, test, testBackground: () => test(true) };
}

export type PushSetup = ReturnType<typeof usePushSetup>;
export const PushNotifications: React.FC<{ setup: PushSetup; compact?: boolean }> = ({ setup, compact }) => {

  return <div className={compact ? 'shrink-0 border-b border-amber-200/60 bg-amber-50 px-4 py-2' : 'border-b border-slate-100 px-4 py-3'}>
    <button disabled={setup.busy} onClick={setup.enabled ? () => setup.test() : setup.enable} className={compact ? 'flex min-h-9 w-full items-center justify-between gap-2 text-left text-xs font-semibold text-amber-900' : 'min-h-11 w-full rounded-xl bg-blue-50 px-3 text-sm font-semibold text-blue-700 disabled:opacity-60'}>
      {setup.busy ? 'Setting up notifications...' : setup.enabled ? 'Send test notification' : compact ? 'Enable notifications for attendance, leave, tasks and visits' : 'Enable push notifications'}
      {compact && <span className="shrink-0 rounded-lg bg-amber-200/60 px-2 py-1 text-[10px]">{setup.enabled ? 'Test' : 'Enable'}</span>}
    </button>
    {setup.enabled && <button type="button" disabled={setup.busy} onClick={setup.testBackground} className="mt-1 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 disabled:opacity-50">Test while app is closed</button>}
    {setup.message && <p role="status" className="mt-1 text-xs leading-5 text-slate-600">{setup.message}</p>}
  </div>;
};
