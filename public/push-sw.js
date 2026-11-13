self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => { event.waitUntil(self.clients.claim()); });

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data?.json() || {}; } catch { /* use fallback */ }
  const url = data.page === 'tasks' ? '/login?erpPage=tasks' : data.page === 'hr' ? '/login?erpPage=hr&hrTab=leaves' : data.page === 'dashboard' ? '/login' : '/login?erpPage=followup';
  event.waitUntil(self.registration.showNotification(data.title || 'Criti Care update', {
    body: data.body || 'Open the app to view your update.', tag: data.tag || 'erp-update',
    icon: '/app-icons/icon-192.png',
    data: { url },
  }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const paths = ['/login', '/login?erpPage=tasks', '/login?erpPage=followup', '/login?erpPage=hr&hrTab=leaves'];
  const path = paths.includes(event.notification.data?.url) ? event.notification.data.url : '/login';
  const url = new URL(path, self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
    for (const client of windows) {
      if (new URL(client.url).origin === self.location.origin) {
        await client.navigate(url);
        return client.focus();
      }
    }
    return self.clients.openWindow(url);
  }));
});
