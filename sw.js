// รับแจ้งเตือนตอนแอปปิดอยู่ (ไม่เก็บแคชไฟล์ แอปจึงได้ของล่าสุดเสมอ)
self.addEventListener('push', (e) => {
  const m = e.data ? e.data.json() : {};
  e.waitUntil(self.registration.showNotification(m.title || 'อิ่มจัง', { body: m.body || '', tag: m.tag, icon: 'icon-512.png' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then((open) => (open[0] ? open[0].focus() : clients.openWindow('./'))));
});
