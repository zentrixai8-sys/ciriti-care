self.addEventListener('install', (event) => { event.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', (event) => { event.waitUntil(self.clients.claim()); });
const pages = [
  'tasks', 'followup', 'attendance', 'leaves', 'notices', 'enquiry', 'targets',
  'service-calls', 'workshop-calls', 'pms', 'amc', 'so', 'quotation', 'billing',
  'payments', 'expenses', 'hr', 'dashboard', 'reports', 'orthopaedic-implant',
];
const API_KEY = 'criticare-push-api';

// Never let a slow/sleeping backend hold the push event open: the OS kills a
// cold-started worker that waits too long, which drops alerts while the app is closed.
const withTimeout = (promise, ms) => Promise.race([promise, new Promise((resolve) => setTimeout(resolve, ms))]);

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data?.json() || {}; } catch { try { data = { body: event.data?.text() }; } catch { /* fallback */ } }
  const targetPage = pages.includes(data.page) ? data.page : '';
  const targetTab = data.page === 'hr' ? (data.tab || 'leaves') : (data.tab || '');
  const url = targetPage === 'hr'
    ? `/login?erpPage=hr&hrTab=${encodeURIComponent(targetTab || 'leaves')}`
    : targetPage
      ? `/login?erpPage=${encodeURIComponent(targetPage)}`
      : '/login';
  const acknowledge = (stage) => {
    if (!data.receipt?.url || !data.receipt?.token) return Promise.resolve();
    return withTimeout(fetch(data.receipt.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: data.receipt.id, token: data.receipt.token, stage }), keepalive: true }).catch(() => {}), 4000);
  };
  // Show the notification FIRST (required on Chrome/Safari when the app is closed),
  // receipts are best-effort afterwards.
  event.waitUntil((async () => {
    let stage = 'shown';
    try {
      await self.registration.showNotification(data.title || 'Criti Care update', {
        body: data.body || 'Open the app to view your update.',
        tag: data.tag || 'erp-update',
        renotify: true, // a reused tag must still ring/vibrate, otherwise it silently replaces the old alert
        requireInteraction: true,
        silent: false,
        vibrate: [200, 100, 200],
        timestamp: Date.now(),
        icon: '/app-icons/icon-192-brand.png',
        badge: '/app-icons/icon-192.png',
        data: { url, page: targetPage, tab: targetTab },
      });
    } catch (error) { stage = 'failed'; console.error(error); }
    // Notify one visible window: it can play the foreground tone after user interaction.
    // The system notification above still requests sound for background/locked devices.
    if (stage === 'shown') {
      try {
        const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        const visible = windows.filter(client => client.visibilityState === 'visible');
        const target = visible.find(client => client.focused) || visible[0];
        target?.postMessage({ type: 'criticare:push-received', id: String(data.tag || data.receipt?.id || data.title || 'erp-update').replace(/^enquiry-/, 'enq-') });
      } catch { /* System notification delivery does not depend on an open window. */ }
    }
    await acknowledge(stage);
  })());
});

// Browsers rotate push subscriptions (expiry, app update, storage clean-up). Without
// this handler the server keeps sending to the dead endpoint and the closed app gets nothing.
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(API_KEY);
      const saved = await cache.match('/__push-config');
      if (!saved) return;
      const { api, publicKey } = await saved.json();
      const raw = atob(publicKey.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - publicKey.length % 4) % 4));
      const applicationServerKey = Uint8Array.from(raw, (c) => c.charCodeAt(0));
      const subscription = event.newSubscription || await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
      const oldEndpoint = event.oldSubscription?.endpoint || (await (await cache.match('/__push-endpoint'))?.text());
      if (!oldEndpoint) return;
      await fetch(api + '/api/push/resubscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ oldEndpoint, subscription }) });
      await cache.put('/__push-endpoint', new Response(subscription.endpoint));
    } catch { /* App restores the subscription on next open. */ }
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const rawData = event.notification.data || {};
  const targetPage = pages.includes(rawData.page) ? rawData.page : '';
  const targetTab = rawData.tab || (targetPage === 'hr' ? 'leaves' : '');
  const fallbackUrl = targetPage === 'hr'
    ? `/login?erpPage=hr&hrTab=${encodeURIComponent(targetTab || 'leaves')}`
    : targetPage
      ? `/login?erpPage=${encodeURIComponent(targetPage)}`
      : '/login';
  const path = typeof rawData.url === 'string' && rawData.url.startsWith('/login') ? rawData.url : fallbackUrl;
  const destination = new URL(path, self.location.origin);
  // Even a second alert for the same page must cause a fresh navigation/state update.
  destination.searchParams.set('_notification', Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
  const url = destination.href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const appWindows = windows.filter(client => {
      try { return new URL(client.url).origin === self.location.origin; }
      catch { return false; }
    }).sort((a, b) => Number(b.focused) - Number(a.focused));

    for (const client of appWindows) {
      try {
        const current = new URL(client.url);
        if (/^\/login\/?$/.test(current.pathname) && targetPage) {
          client.postMessage({ type: 'criticare:notification-navigate', page: targetPage, tab: targetTab, url });
          await client.focus().catch(() => {});
          return;
        }
        const navigated = await client.navigate(url);
        if (navigated) {
          navigated.postMessage({ type: 'criticare:notification-navigate', page: targetPage, tab: targetTab, url });
          await navigated.focus().catch(() => {});
          return;
        }
      } catch { /* Try another app window or open a fresh one. */ }
    }
    return self.clients.openWindow(url);
  })());
});
