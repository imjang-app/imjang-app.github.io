/* ---------- ตั้งเวลาแจ้งเตือน ---------- */
'use strict';
const pushOK = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const keyBytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function currentSub() {
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}
// ปิดแจ้งเตือนของเครื่องนี้ (ใช้ตอนกดปิด และตอนออกจากระบบ)
async function pushOff() {
  if (!pushOK()) return;
  const sub = await currentSub();
  if (!sub) return;
  await q(db.from('push_subs').delete().eq('endpoint', sub.endpoint));
  await sub.unsubscribe();
}

async function renderRemind() {
  const v = newView();
  const head = header('แจ้งเตือน', 'ตั้งเวลาของคุณเอง (เวลาไทย)', 'me', false);
  if (!pushOK()) {
    page(`${head}<div class="card"><span>เครื่องนี้ยังรับแจ้งเตือนไม่ได้</span><span class="mute">iPhone ต้องเป็น iOS 16.4 ขึ้นไป เอาแอปไว้หน้าจอโฮม แล้วเปิดจากไอคอน</span><button id="how">วิธีเอาแอปไว้หน้าจอโฮม</button></div>`);
    $('#how').onclick = () => renderInstall(renderRemind);
    return;
  }
  const [cfg, sub, key] = await Promise.all([kvGet('remind', { water: ['10:00', '14:00', '18:00'], weight: '07:00' }), currentSub(), q(db.rpc('push_public_key'))]);
  if (v !== S.view) return;
  let water = [...cfg.water];
  page(`${head}
    <form class="card" id="nf">
      <span class="${sub ? 'acc' : 'mute'}">${sub ? 'เครื่องนี้เปิดแจ้งเตือนอยู่' : 'เครื่องนี้ยังไม่ได้เปิดแจ้งเตือน'}</span>
      <h2>กินน้ำ</h2><div class="col" id="times"></div><button type="button" id="more">+ เพิ่มเวลา</button>
      <h2>ชั่งน้ำหนัก</h2>
      <label class="check"><input type="checkbox" id="won" ${cfg.weight ? 'checked' : ''}>เตือนให้บันทึกน้ำหนัก</label>
      <input type="time" id="wt" value="${cfg.weight || '07:00'}" aria-label="เวลาเตือนชั่งน้ำหนัก">
      <button class="pri">${sub ? 'บันทึกเวลา' : 'เปิดแจ้งเตือน'}</button></form>
    ${sub ? '<button id="off">ปิดแจ้งเตือนเครื่องนี้</button>' : ''}
    <p class="mute center">แจ้งเตือนตามเวลาที่ตั้ง อาจช้าได้ประมาณ 1 นาที</p>`);
  const draw = () => {
    $('#times').innerHTML = water.map((t, i) => `<div class="row"><input class="grow" type="time" data-t="${i}" value="${t}" aria-label="เวลาเตือนกินน้ำ ${i + 1}"><button type="button" data-rm="${i}" aria-label="ลบเวลา ${i + 1}">ลบ</button></div>`).join('') || '<span class="mute">ไม่เตือนกินน้ำ</span>';
    $('#more').hidden = water.length >= 8;
    $$('[data-t]').forEach((el) => { el.oninput = () => { water[el.dataset.t] = el.value; }; });
    on('[data-rm]', (el) => { water.splice(Number(el.dataset.rm), 1); draw(); });
  };
  draw();
  $('#more').onclick = () => { water.push('12:00'); draw(); };
  $('#nf').onsubmit = async (e) => {
    e.preventDefault();
    if (!key) return toast('ระบบแจ้งเตือนยังไม่พร้อม ลองใหม่ในอีก 1 นาที');
    // ต้องขออนุญาตทันทีที่กดปุ่ม ไม่งั้น iPhone ไม่ยอมถาม
    if ((await Notification.requestPermission()) !== 'granted') return toast('ยังไม่ได้อนุญาตแจ้งเตือน เปิดได้ในการตั้งค่าของเครื่อง');
    const next = { water: [...new Set(water.filter(Boolean))].sort(), weight: $('#won').checked ? $('#wt').value || null : null };
    try {
      await navigator.serviceWorker.register('sw.js');
      const reg = await navigator.serviceWorker.ready;
      const s = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) }));
      const { endpoint, keys } = s.toJSON();
      await q(db.from('push_subs').upsert({ endpoint, user_id: S.user.id, p256dh: keys.p256dh, auth: keys.auth }));
    } catch (err) {
      return toast('เปิดแจ้งเตือนไม่ได้: ' + err.message);
    }
    await kvSet('remind', next);
    toast('บันทึกเวลาแจ้งเตือนแล้ว');
    renderRemind();
  };
  if ($('#off')) $('#off').onclick = async () => { await pushOff(); toast('ปิดแจ้งเตือนแล้ว'); renderRemind(); };
}
