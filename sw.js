// รับแจ้งเตือนตอนแอปปิดอยู่ (ไม่เก็บแคชไฟล์ แอปจึงได้ของล่าสุดเสมอ)
self.addEventListener('push', (e) => {
  const m = e.data ? e.data.json() : {};
  // ทำให้เด่น: มีกระดิ่งนำหน้า · Android สั่นยาว ค้างจนกว่าจะปัด และเด้งใหม่แม้อันเก่ายังอยู่ (iPhone ใช้เสียงและแบบตามที่ตั้งในเครื่อง)
  const title = m.title || 'อิ่มจัง';
  e.waitUntil(self.registration.showNotification(title.startsWith('🔔') ? title : `🔔 ${title}`, {
    body: m.body || '', tag: m.tag, renotify: !!m.tag, icon: 'icon-512.png',
    silent: false, requireInteraction: true, vibrate: [500, 200, 500, 200, 800],
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then((open) => (open[0] ? open[0].focus() : clients.openWindow('./'))));
});
