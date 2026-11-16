self.addEventListener('install', (event) => { event.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', (event) => { event.waitUntil(self.clients.claim()); });
const pages = ['tasks', 'followup', 'attendance', 'leaves', 'notices', 'enquiry', 'targets'];
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data?.json() || {}; } catch { /* fallback */ }
  const url = data.page === 'hr' ? '/login?erpPage=hr&hrTab=leaves' : pages.includes(data.page) ? '/login?erpPage=' + data.page : '/login';
  const acknowledge = async (stage) => {
    if (!data.receipt?.url || !data.receipt?.token) return;
    try { await fetch(data.receipt.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: data.receipt.id, token: data.receipt.token, stage }) }); } catch { /* Receipts must not block display. */ }
  };
  event.waitUntil((async () => {
    const received = acknowledge('received');
    try {
      await self.registration.showNotification(data.title || 'Criti Care update', {
        body: data.body || 'Open the app to view your update.', tag: data.tag || 'erp-update',
        icon: '/app-icons/icon-192.png', data: { url },
      });
      await Promise.all([received, acknowledge('shown')]);
    } catch (error) { await Promise.all([received, acknowledge('failed')]); throw error; }
  })());
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const paths = ['/login', '/login?erpPage=hr&hrTab=leaves', ...pages.map((page) => '/login?erpPage=' + page)];
  const path = paths.includes(event.notification.data?.url) ? event.notification.data.url : '/login';
  const url = new URL(path, self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
    for (const client of windows) {
      if (new URL(client.url).origin === self.location.origin) { await client.navigate(url); return client.focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
