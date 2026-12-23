import { reportExpiredSession } from '../../utils/erpSession';
import { getApiBaseUrl } from '../../utils/apiBase';
import { playNotificationSound, unlockNotificationAudio, useNotificationSound } from './notificationSound';
import React, { useCallback, useEffect, useState } from 'react';
import { BellRing, CheckCircle2, Send, Smartphone, Volume2, X } from 'lucide-react';

const api = getApiBaseUrl();
const errorMessage = (error: unknown) => error instanceof TypeError ? 'Cannot reach the notification API. Check the backend URL, connection and allowed frontend origin, then retry.' : error instanceof Error ? error.message : 'Could not enable notifications.';
const supported = () => window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
let publicKey: Promise<string> | undefined;
const pending = new Map<string, Promise<void>>();
const DISMISS_KEY = 'criticare:push-banner-dismissed';
const ENABLED_KEY = 'criticare:push-enabled';
const readDismissed = () => { try { return localStorage.getItem(DISMISS_KEY) === '1'; } catch { return false; } };
const readEnabled = () => { try { return localStorage.getItem(ENABLED_KEY) === '1'; } catch { return false; } };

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
    reportExpiredSession(response.status, token);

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
  try { localStorage.removeItem(DISMISS_KEY); localStorage.removeItem(ENABLED_KEY); } catch { /* optional */ }
  if (!('serviceWorker' in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration('/');
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  await subscription.unsubscribe();
  try { await caches.delete('criticare-push-api'); } catch { /* optional */ }
  if (token) await fetch(`${api}/api/erp/push/unsubscribe`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ endpoint: subscription.endpoint }) }).catch(() => {});
}

export function usePushSetup(token?: string) {
  useNotificationSound(Boolean(token));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [enabled, setEnabled] = useState(() => readEnabled() && supported() && Notification.permission === 'granted');
  const [available] = useState(supported);
  const enable = useCallback(async () => {
    setBusy(true); setMessage('');
    try {
      if (!supported()) throw new Error('Use HTTPS and a supported browser. On iPhone, install with Add to Home Screen and open the installed app.');
      if (!token) throw new Error('Please log out and log in again to enable notifications.');
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') throw new Error('Allow notifications in your browser or phone settings to receive alerts.');
      await syncSubscription(token); setEnabled(true);
      try { localStorage.setItem(ENABLED_KEY, '1'); localStorage.setItem(DISMISS_KEY, '1'); } catch { /* optional */ }
      setMessage('Background notifications enabled on this device.');
    } catch (error) { setEnabled(false); setMessage(error instanceof Error ? error.message : 'Could not enable notifications.'); }
    finally { setBusy(false); }
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    const restore = async () => {
      if (!token || !supported() || Notification.permission !== 'granted') return;
      try { await syncSubscription(token); if (!cancelled) { setEnabled(true); setMessage(''); try { localStorage.setItem(ENABLED_KEY, '1'); } catch { /* optional */ } } }
      catch (error) { if (!cancelled) { if (!readEnabled()) setEnabled(false); setMessage(errorMessage(error)); } }
    };
    void restore();
    const onVisible = () => { if (!document.hidden) void restore(); };
    window.addEventListener('online', restore);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('criticare:notification-permission', restore);
    return () => { cancelled = true; document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('online', restore); window.removeEventListener('criticare:notification-permission', restore); };
  }, [token]);

  const testSound = async () => {
    const unlocked = await unlockNotificationAudio();
    const played = unlocked && await playNotificationSound(true);
    setMessage(played ? 'Test tone played. If you cannot hear it, check media volume and site sound permission. Background push sound also needs phone notification sound enabled.' : 'Sound is blocked on this device. Allow site sound, turn up media volume, then tap Test sound again.');
  };
  const test = async (background = false) => {
    void unlockNotificationAudio();
    setBusy(true); setMessage('');
    try {
      if (!token) throw new Error('Please log in again.');
      await syncSubscription(token);
      const response = await fetch(`${api}/api/erp/push/test`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ background }) });
      reportExpiredSession(response.status, token);

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not send test notification.');
      setMessage(background ? 'Background test saved on the server. Close this app now; expect a push in 30-90 seconds. Keep internet on and do not log out.' : 'Test queued. Check your device notifications.');
    } catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  };
  return { busy, message, enabled, available, enable, test, testSound, testBackground: () => test(true) };
}

export type PushSetup = ReturnType<typeof usePushSetup>;

export const PushNotifications: React.FC<{ setup: PushSetup; compact?: boolean }> = ({ setup, compact }) => {
  const [dismissed, setDismissed] = useState(readDismissed);
  const dismiss = () => { setDismissed(true); try { localStorage.setItem(DISMISS_KEY, '1'); } catch { /* optional */ } };

  const title = setup.busy ? 'Setting up notifications…' : setup.enabled ? 'Notifications are on' : 'Turn on notifications';
  const subtitle = setup.enabled ? 'This device receives attendance, leave, task and visit alerts.' : 'Get alerts for attendance, leave, tasks and visits — even when the app is closed.';
  const primary = (
    <button type="button" disabled={setup.busy} onClick={setup.enabled ? () => setup.test() : setup.enable}
      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#111827] px-4 text-xs font-bold uppercase tracking-wide text-white shadow-sm transition hover:bg-black disabled:opacity-60">
      {setup.enabled ? <Send className="h-3.5 w-3.5" /> : <BellRing className="h-3.5 w-3.5" />}
      {setup.enabled ? 'Send test' : 'Enable'}
    </button>
  );
  const soundControl = <button type="button" onClick={() => void setup.testSound()} className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100"><Volume2 className="h-4 w-4" />Test sound</button>;
  const secondary = setup.enabled && (
    <button type="button" disabled={setup.busy} onClick={setup.testBackground}
      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-white px-4 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 disabled:opacity-60">
      <Smartphone className="h-3.5 w-3.5" /> Test while app is closed
    </button>
  );
  const status = setup.message && (
    <p role="status" className="mt-3 rounded-xl bg-blue-50/80 px-3 py-2 text-xs leading-5 text-blue-900">{setup.message}</p>
  );

  if (!compact) {
    return <div className="border-b border-slate-100 px-4 py-3">
      <div className="flex flex-wrap gap-2 [&>button]:flex-1">{primary}{secondary}{soundControl}</div>
      {status}
    </div>;
  }

  // Once enabled and dismissed, the banner stays out of the way (tests remain in the bell panel).
  if (setup.enabled || dismissed || (readEnabled() && typeof Notification !== 'undefined' && Notification.permission === 'granted')) return null;

  return <div className="shrink-0 px-4 pt-1 pb-2 sm:px-6 lg:px-7">
    <div className="relative overflow-hidden rounded-2xl border border-white/70 bg-white/70 p-4 shadow-[0_8px_30px_-12px_rgba(30,64,175,0.25)] backdrop-blur">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-md ${setup.enabled ? 'bg-gradient-to-br from-emerald-500 to-teal-400' : 'bg-gradient-to-br from-blue-600 to-cyan-400'}`}>
            {setup.enabled ? <CheckCircle2 className="h-5 w-5" /> : <BellRing className="h-5 w-5" />}
          </span>
          <div className="min-w-0 pr-6 sm:pr-0">
            <div className="text-sm font-bold text-slate-900">{title}</div>
            <div className="text-xs leading-5 text-slate-500">{subtitle}</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 sm:shrink-0">{soundControl}{secondary}{primary}</div>
        {setup.enabled && (
          <button type="button" onClick={dismiss} aria-label="Hide notification banner"
            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 sm:static sm:shrink-0">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {status}
    </div>
  </div>;
};
