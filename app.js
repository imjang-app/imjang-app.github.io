'use strict';
// ค่าพื้นฐานอยู่ใน ui.js · หน้าแผนและสุขภาพอยู่ใน more.js
const TOPPINGS = [['ไข่ดาว', 120], ['ไข่เจียว', 250], ['ไข่ต้ม', 70], ['กุนเชียง', 150], ['ไก่ทอด', 250], ['หมูกรอบ', 200], ['หมูยอ', 90], ['ไส้กรอก', 130], ['ข้าวเพิ่ม', 80]];
const DRINK_TOPPINGS = [['ไข่มุก', 120], ['วิปครีม', 80], ['น้ำเชื่อม', 60]];

/* ---------- เข้าสู่ระบบ ---------- */
/* ---------- เอาแอปไว้หน้าจอโฮม ---------- */
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function renderInstall(back) {
  newView();
  const card = (title, steps) => `<div class="card"><h2>${title}</h2><ol style="margin:0;padding-left:20px;line-height:1.9">${steps.map((x) => `<li>${x}</li>`).join('')}</ol></div>`;
  const ios = card('iPhone / iPad', ['เปิดแอปนี้ใน <b>Safari</b> (ถ้าเปิดจาก LINE หรือ IG ให้กดเปิดใน Safari ก่อน)', 'แตะปุ่ม <b>แชร์</b> (สี่เหลี่ยมมีลูกศรชี้ขึ้น) ถ้าไม่เห็นให้แตะ <b>⋯</b> ก่อน', 'เลื่อนลง เลือก <b>เพิ่มไปยังหน้าจอโฮม</b>', 'แตะ <b>เพิ่ม</b>']);
  const android = card('Android', ['เปิดแอปนี้ใน <b>Chrome</b>', 'แตะ <b>⋮</b> มุมขวาบน', 'เลือก <b>เพิ่มลงในหน้าจอหลัก</b> หรือ <b>ติดตั้งแอป</b>', 'แตะ <b>ติดตั้ง</b> หรือ <b>เพิ่ม</b>']);
  page(`<div class="col center"><h1>เอาไว้หน้าจอโฮม</h1><span class="mute">เปิดได้จากไอคอนเหมือนแอปทั่วไป</span></div>
    ${/android/i.test(navigator.userAgent) ? android + ios : ios + android}
    <p class="mute center">เปิดจากไอคอนครั้งแรก อาจต้องเข้าสู่ระบบอีกครั้ง</p>
    <button class="pri" id="bk">กลับ</button>`);
  window.scrollTo(0, 0);
  $('#bk').onclick = back;
}

/* ---------- ดึงน้ำหนักจากเครื่องชั่ง ผ่านแอปสุขภาพของ iPhone ---------- */
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
// รับเฉพาะข้อความที่เป็นน้ำหนักล้วน ๆ เช่น "65.2" หรือ "143 lb" กันบันทึกของอื่นที่ค้างในคลิปบอร์ด
function parseWeight(text) {
  const m = /^\s*(\d{2,3}(?:[.,]\d+)?)\s*(kg|กก\.?|lbs?)?\s*$/i.exec(String(text));
  if (!m) return null;
  const n = Math.round(Number(m[1].replace(',', '.')) * (/^lb/i.test(m[2] || '') ? 0.45359237 : 1) * 10) / 10;
  return n >= 25 && n <= 300 ? n : null;
}
async function saveWeight(n) {
  const day = today(), key = 'weight:' + day.slice(0, 7);
  await q(db.from('body').update({ weight: n }).eq('user_id', S.user.id));
  await kvSet(key, { ...(await kvGet(key, {})), [day]: n });
  S.body.weight = n;
}
function renderScale() {
  newView();
  const steps = (title, list) => `<div class="card"><h2>${title}</h2><ol style="margin:0;padding-left:20px;line-height:1.9">${list.map((x) => `<li>${x}</li>`).join('')}</ol></div>`;
  page(`${header('เชื่อมเครื่องชั่ง', 'ดึงน้ำหนักผ่านแอปสุขภาพ', 'home', false)}
    <div class="card"><span>ชั่งเสร็จแล้วกดตามลำดับ</span>
      <button id="run">1. ดึงจากแอปสุขภาพ</button><span class="tiny">แอปคำสั่งลัดจะเปิดขึ้น เสร็จแล้วสลับกลับมาที่อิ่มจัง</span>
      <button class="pri" id="paste">2. วางและบันทึกน้ำหนัก</button><span class="tiny">ถ้า iPhone ถาม ให้แตะ "วาง"</span></div>
    ${steps('ตั้งค่าครั้งเดียว: แอปเครื่องชั่ง', ['ในแอปของเครื่องชั่ง เปิดการเชื่อมกับ <b>แอปสุขภาพ (Apple Health)</b> และอนุญาตน้ำหนัก', 'ชั่ง 1 ครั้ง แล้วดูว่าตัวเลขขึ้นในแอปสุขภาพ'])}
    ${steps('ตั้งค่าครั้งเดียว: คำสั่งลัด', ['เปิดแอป <b>คำสั่งลัด</b> แตะ <b>+</b>', 'เพิ่มการกระทำ <b>ค้นหาตัวอย่างสุขภาพ</b> (Find Health Samples) เลือกประเภท <b>น้ำหนัก</b>', 'เพิ่มตัวกรอง <b>วันที่เริ่มต้น เป็น วันนี้</b> เรียงล่าสุดก่อน จำกัด <b>1</b> รายการ', 'เพิ่ม <b>รับรายละเอียดของตัวอย่างสุขภาพ</b> (Get Details of Health Sample) เลือก <b>ค่า</b>', 'เพิ่ม <b>คัดลอกไปยังคลิปบอร์ด</b> (Copy to Clipboard)', 'ตั้งชื่อคำสั่งลัดว่า <b>imjang</b> (พิมพ์เล็กทั้งหมด)'])}
    <p class="mute center">ใช้ได้กับ iPhone และเครื่องชั่งที่แอปส่งข้อมูลเข้าแอปสุขภาพได้ แอปสุขภาพต้องใช้หน่วยกิโลกรัม</p>`);
  window.scrollTo(0, 0);
  $('#run').onclick = () => { location.href = 'shortcuts://run-shortcut?name=imjang'; };
  $('#paste').onclick = async () => {
    let text;
    try { text = await navigator.clipboard.readText(); } catch { return toast('อ่านคลิปบอร์ดไม่ได้ ลองแตะค้างที่ช่องน้ำหนักในหน้าแรกแล้วกดวาง'); }
    const n = parseWeight(text);
    if (n === null) return toast('ยังไม่มีน้ำหนักให้วาง กดปุ่มที่ 1 ก่อน และต้องชั่งวันนี้');
    await saveWeight(n);
    toast('บันทึกน้ำหนัก ' + n + ' กก. แล้ว');
    go('home');
  };
}

// เปิดลิงก์บนมือถือครั้งแรก: ให้เอาไว้หน้าจอโฮมก่อนสมัคร ไม่งั้นต้องสมัครและดูคลิปสองรอบ
// (บน iPhone แอปในหน้าจอโฮมเก็บข้อมูลแยกจาก Safari)
let installPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  if ($('#gateinstall')) $('#gateinstall').hidden = false;
});
window.addEventListener('appinstalled', () => { if ($('#gatedone')) $('#gatedone').hidden = false; });
const needInstall = () => !installed() && (isIOS() || /android/i.test(navigator.userAgent));
function renderGate() {
  $('#nav').hidden = true;
  newView();
  const ua = navigator.userAgent, android = /android/i.test(ua);
  const line = /\bLine\//i.test(ua), social = !line && /FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|musical_ly/i.test(ua);
  const app = android ? 'Chrome' : 'Safari';
  const steps = (list) => `<div class="card"><ol style="margin:0;padding-left:22px;line-height:2.2">${list.map((x) => `<li>${x}</li>`).join('')}</ol></div>`;
  let body;
  if (line) {
    const out = new URL(location.href);
    out.searchParams.set('openExternalBrowser', '1');
    body = `<p class="center">ตอนนี้เปิดอยู่ใน <b>LINE</b> ซึ่งติดตั้งแอปไม่ได้</p>
      <a id="gateout" href="${esc(out.href)}" style="display:flex;align-items:center;justify-content:center;min-height:56px;border-radius:28px;background:var(--acc);color:#fff;font-weight:600;text-decoration:none">เปิดใน ${app}</a>`;
  } else if (social) {
    body = `<p class="center">ตอนนี้เปิดอยู่ในแอปอื่น ซึ่งติดตั้งไม่ได้<br>กดคัดลอกลิงก์ แล้วเอาไปวางเปิดใน <b>${app}</b></p>
      <button class="pri" id="gatecopy">คัดลอกลิงก์</button>`;
  } else {
    const share = '<svg aria-label="รูปปุ่มแชร์" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-4px;color:var(--acc)"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
    const open = 'กลับไปหน้าจอ แล้ว<b>เปิดจากไอคอนอิ่มจัง</b>';
    const ways = [
      ['ios', 'iPhone', steps(['เปิดใน <b>Safari</b>', `แตะปุ่ม <b>แชร์</b> ${share} (ถ้าไม่เห็น แตะ <b>⋯</b> ก่อน)`, 'เลื่อนลง เลือก <b>เพิ่มไปยังหน้าจอโฮม</b>', 'แตะ <b>เพิ่ม</b> มุมขวาบน', open])],
      ['android', 'Android', `<button class="pri" id="gateinstall" ${installPrompt ? '' : 'hidden'}>ติดตั้งแอป</button>` + steps(['เปิดใน <b>Chrome</b>', 'แตะ <b>⋮</b> มุมขวาบน', 'เลือก <b>เพิ่มลงในหน้าจอหลัก</b> หรือ <b>ติดตั้งแอป</b>', 'แตะ <b>ติดตั้ง</b>', open])],
      ['samsung', 'ซัมซุง', steps(['เปิดในแอป <b>อินเทอร์เน็ต</b> ของซัมซุง', 'แตะ <b>≡</b> มุมขวาล่าง', 'เลือก <b>เพิ่มหน้าไปยัง</b>', 'เลือก <b>หน้าจอโฮม</b> แล้วแตะ <b>เพิ่ม</b>', open])],
    ];
    const first = !android ? 'ios' : /SamsungBrowser/i.test(ua) ? 'samsung' : 'android';
    body = `<div class="seg" style="grid-template-columns:repeat(3,1fr)">${ways.map(([k, t]) => `<button type="button" data-way="${k}" class="${k === first ? 'on' : ''}">${t}</button>`).join('')}</div>
      ${ways.map(([k, , h]) => `<div class="col" data-how="${k}" ${k === first ? '' : 'hidden'}>${h}</div>`).join('')}`;
  }
  page(`<div class="col center"><img src="icon-512.png" alt="" width="104" height="104" style="border-radius:26px">
      <h1>เอาอิ่มจังไว้หน้าจอก่อนนะ</h1><span class="mute">ทำครั้งเดียว แล้วค่อยสมัครในแอป จะได้ไม่ต้องสมัครซ้ำ</span></div>
    ${body}
    <p class="center acc" id="gatedone" hidden><b>ติดตั้งแล้ว! ปิดหน้านี้ แล้วเปิดจากไอคอนอิ่มจังได้เลย</b></p>`);
  window.scrollTo(0, 0);
  on('[data-way]', (el) => {
    $$('[data-way]').forEach((b) => b.classList.toggle('on', b === el));
    $$('[data-how]').forEach((d) => { d.hidden = d.dataset.how !== el.dataset.way; });
  });
  if ($('#gateinstall')) $('#gateinstall').onclick = async () => {
    const e = installPrompt;
    if (!e) return;
    installPrompt = null;
    $('#gateinstall').hidden = true;
    e.prompt();
  };
  if ($('#gatecopy')) $('#gatecopy').onclick = async () => {
    try { await navigator.clipboard.writeText(location.origin + location.pathname); toast('คัดลอกแล้ว ไปวางใน ' + app); } catch { toast('คัดลอกไม่ได้ พิมพ์ ' + location.host + ' ใน ' + app); }
  };
}

function renderAuth() {
  if (needInstall()) return renderGate();
  $('#nav').hidden = true;
  newView();
  page(`
    <div class="col center">${avatar(96, DEFAULT_LOOK)}<h1>อิ่มจัง</h1></div>
    <div class="seg"><button id="in" class="${S.signup ? '' : 'on'}">เข้าสู่ระบบ</button><button id="up" class="${S.signup ? 'on' : ''}">สมัครใหม่</button></div>
    <form id="f" class="card">
      <label>ชื่อผู้ใช้ (a-z ตัวเลข _ ยาว 3–20)<input name="u" autocomplete="username" autocapitalize="none" required pattern="[a-zA-Z0-9_]{3,20}"></label>
      <label>รหัสผ่าน (อย่างน้อย 8 ตัว)<input name="p" type="password" minlength="8" required autocomplete="${S.signup ? 'new-password' : 'current-password'}"></label>
      ${S.signup ? `<label>พิมพ์รหัสผ่านอีกครั้ง<input name="p2" type="password" required autocomplete="new-password"></label>` : ''}
      <button class="pri">${S.signup ? 'สมัครและเริ่มใช้' : 'เข้าสู่ระบบ'}</button>
    </form>
    <p class="mute center">เจ้าของแอปเห็นชื่อผู้ใช้และวันที่เข้าใช้ ไม่เห็นรหัสผ่าน<br>ลืมรหัส ให้บอกเจ้าของแอปรีเซ็ต<br>อย่าใช้รหัสเดียวกับธนาคารหรือบัญชีสำคัญ</p>
    ${installed() ? '' : '<button id="how">วิธีเอาแอปไว้หน้าจอโฮม</button>'}`);
  if ($('#how')) $('#how').onclick = () => renderInstall(renderAuth);
  $('#in').onclick = () => { S.signup = false; renderAuth(); };
  $('#up').onclick = () => { S.signup = true; renderAuth(); };
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target.elements;
    const email = `${f.u.value.trim().toLowerCase()}@${CONFIG.emailDomain}`;
    const password = f.p.value;
    if (S.signup && password !== f.p2.value) return toast('รหัสผ่านสองช่องไม่ตรงกัน');
    const { data, error } = S.signup ? await db.auth.signUp({ email, password }) : await db.auth.signInWithPassword({ email, password });
    if (error) return toast(S.signup ? 'สมัครไม่ได้: ' + error.message : 'ชื่อหรือรหัสผ่านไม่ถูก');
    if (!data.session) return toast('เจ้าของแอปต้องปิด Confirm email ใน Supabase ก่อน');
    await start(data.user);
  };
}

/* ---------- ข้อมูลร่างกายและเป้าหมาย ---------- */
// เป้าที่คำนวณให้อัตโนมัติ
function autoTarget(b) {
  const bmr = 10 * b.weight + 6.25 * b.height - 5 * b.age + (b.sex === 'm' ? 5 : -161);
  return Math.max(1200, Math.round((bmr * b.activity + Number(b.goal)) / 10) * 10);
}
// เป้าแคลที่ใช้จริง: ถ้าตั้งเองไว้ใช้ค่านั้น
const target = (b) => S.diet?.kcal || autoTarget(b);
function macroGoals(diet) {
  const kcal = diet.kcal || autoTarget(S.body);
  // น้ำหนักอ้างอิง: ถ้า BMI เกิน 25 ใช้น้ำหนักที่ BMI 25 แทนน้ำหนักจริง
  const refWeight = Math.min(S.body.weight, 25 * (S.body.height / 100) ** 2);
  const protein = diet.p ?? Math.round(refWeight * (diet.lift ? 1.6 : 1.2));
  const fat = diet.f ?? Math.round((kcal * 0.3) / 9);
  const carb = diet.c ?? Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carb, fat };
}

/* ---------- ตั้งเป้าเอง ---------- */
function renderGoals() {
  newView();
  const auto = macroGoals({ lift: S.diet.lift });
  const fields = [['kcal', 'แคลต่อวัน (kcal)', auto.kcal, 1000, 6000], ['p', 'โปรตีน (g)', auto.protein, 10, 400], ['c', 'คาร์บ (g)', auto.carb, 0, 900], ['f', 'ไขมัน (g)', auto.fat, 10, 300]];
  page(`${header('ตั้งเป้าเอง', 'เว้นว่างช่องไหน แอปคำนวณช่องนั้นให้', 'home', false)}
    <form class="card" id="gf">
      ${fields.map(([k, label, hint]) => `<label>${label}<input data-g="${k}" type="text" inputmode="numeric" autocomplete="off" placeholder="อัตโนมัติ ${hint}" value="${S.diet[k] ?? ''}"></label>`).join('')}
      <button class="pri">บันทึกเป้า</button></form>
    <button id="reset">กลับไปใช้ค่าอัตโนมัติ</button>`);
  const save = async (next) => {
    await kvSet('diet', next);
    S.diet = next;
    toast('บันทึกเป้าแล้ว');
    go('home');
  };
  $('#gf').onsubmit = async (e) => {
    e.preventDefault();
    const next = { lift: !!S.diet.lift };
    for (const [k, label, , min, max] of fields) {
      const text = $(`[data-g="${k}"]`).value.trim();
      if (!text) continue;
      const n = Math.round(Number(text.replace(',', '')));
      if (!(n >= min && n <= max)) return toast(`${label} กรอกได้ ${min}–${max}`);
      next[k] = n;
    }
    await save(next);
  };
  $('#reset').onclick = () => save({ lift: !!S.diet.lift });
}

function bodyForm() {
  const b = S.body || { weight: '', height: '', age: '', sex: 'f', activity: 1.375, goal: 0, waist: '' };
  const opt = (v, cur, t) => `<option value="${v}" ${Number(v) === Number(cur) || v === cur ? 'selected' : ''}>${t}</option>`;
  return `<form id="bf" class="card">
    <div class="grid">
      <label>น้ำหนัก (กก.)<input name="weight" type="number" step="0.1" min="25" max="300" required value="${esc(b.weight)}"></label>
      <label>ส่วนสูง (ซม.)<input name="height" type="number" step="0.1" min="100" max="250" required value="${esc(b.height)}"></label>
      <label>อายุ<input name="age" type="number" min="10" max="100" required value="${esc(b.age)}"></label>
      <label>รอบเอว (นิ้ว)<input name="waist" type="number" step="0.1" min="12" max="98" value="${b.waist ? Math.round((b.waist / 2.54) * 10) / 10 : ''}"></label>
    </div>
    <label>เพศ<select name="sex">${opt('f', b.sex, 'หญิง')}${opt('m', b.sex, 'ชาย')}</select></label>
    <label>กิจกรรมในแต่ละวัน<select name="activity">${opt(1.2, b.activity, 'นั่งเป็นส่วนใหญ่')}${opt(1.375, b.activity, 'ออกกำลัง 1–3 วัน/สัปดาห์')}${opt(1.55, b.activity, 'ออกกำลัง 3–5 วัน/สัปดาห์')}${opt(1.725, b.activity, 'ออกกำลัง 6–7 วัน/สัปดาห์')}</select></label>
    <label>เป้าหมาย<select name="goal">${opt(-300, b.goal, 'ลดน้ำหนัก')}${opt(0, b.goal, 'รักษาน้ำหนัก')}${opt(300, b.goal, 'เพิ่มน้ำหนัก')}</select></label>
    <button class="pri">บันทึก</button>
    <span class="mute">เป้าแคลคำนวณด้วยสูตร Mifflin-St Jeor เป็นค่าประมาณ ไม่ใช่คำแนะนำทางการแพทย์</span>
  </form>`;
}
function bindBody(after) {
  $('#bf').onsubmit = async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    for (const k of ['weight', 'height', 'age', 'activity', 'goal']) v[k] = Number(v[k]);
    v.waist = v.waist ? Math.round(v.waist * 254) / 100 : null; // กรอกเป็นนิ้ว เก็บเป็นซม. ให้เทียบกับส่วนสูงได้
    S.body = await q(db.from('body').upsert({ user_id: S.user.id, ...v }).select().single());
    toast('บันทึกแล้ว');
    after();
  };
}

// คลัง = เมนูมาตรฐาน + เมนูของฉัน + สินค้าที่ใครก็ได้สแกนไว้ (c: -2)
const allFoods = () => FOODS.concat(
  S.own.map((x) => ({ n: x.name, k: x.kcal, c: -1, i: 'smile', g: '', prod: (S.shared || []).find((b) => b.name === x.name) })),
  // เมนูที่คนแรกสร้างแล้วเลือกแชร์
  (S.menus || []).filter((m) => !(S.hidden || []).includes(m.name) && !S.own.some((x) => x.name === m.name) && !(S.shared || []).some((b) => b.name === m.name) && !FOODS.some((x) => x.n === m.name)).map((m) => ({ n: m.name, k: m.kcal, c: -2, i: 'smile', g: '', menu: m })),
  // สินค้ามีบาร์โค้ดแชร์กันทุกคน (ยกเว้นที่เราลบออกจากคลังตัวเอง) ส่วนเมนูทำเองเป็นของใครของมัน
  (S.shared || []).filter((b) => !(S.hidden || []).includes(b.name) && !S.own.some((x) => x.name === b.name)).map((b) => ({ n: b.name, k: b.kcal, c: { 'อาหาร': 0, 'ขนม': 5, 'เครื่องดื่ม': 6 }[productType(b.serving)] ?? -2, i: 'smile', g: '', prod: b })),
);
// เวลาที่เพิ่มเข้าคลัง: สินค้าใช้ created_at ส่วนเมนูของฉันจำเวลาไว้ใน kv (ของเก่าที่ไม่มีเวลา เรียงตาม id)
const addedAt = (f) => {
  const own = f.c === -1 && S.own.find((x) => x.name === f.n);
  return S.added?.[f.n] || (f.menu?.created_at && Date.parse(f.menu.created_at)) || (f.prod?.created_at && Date.parse(f.prod.created_at)) || (own ? own.id : 0);
};
async function markAdded(name) {
  S.added = { ...(await kvGet('added', {})), [name]: Date.now() };
  await kvSet('added', S.added);
}
const loadShared = async () => {
  await Promise.all([
    q(db.from('barcodes').select('*')).then((r) => { S.shared = r; }, () => { S.shared ||= []; }),
    q(db.from('shared_menus').select('*')).then((r) => { S.menus = r; }, () => { S.menus ||= []; }),
  ]);
};
const norm = (s) => s.toLowerCase().replace(/[่-์\s]/g, '').replace(/กระ/g, 'กะ');
function suggest(text) {
  const n = norm(text);
  if (n.length < 2) return [];
  const grams = (s) => new Set(Array.from({ length: s.length - 1 }, (_, i) => s.slice(i, i + 2)));
  const a = grams(n);
  return allFoods().map((f) => {
    const m = norm(f.n);
    const b = grams(m);
    const hit = [...a].filter((g) => b.has(g)).length;
    return { f, p: m.includes(n) ? 2 : (2 * hit) / (a.size + b.size || 1) };
  }).filter((x) => x.p >= 0.4).sort((x, y) => y.p - x.p).slice(0, 8).map((x) => x.f);
}

const foodByName = (name) => allFoods().find((f) => name === f.n || name.startsWith(f.n + ' ')) || { i: 'smile', g: '' };

/* ---------- หน้าหลัก ---------- */
let homePage = 0;
const homeRing = (fraction, big, font) => ring(130, fraction, 'var(--acc)', big, '').replace('width="130" height="130"', 'style="width:100%;max-width:132px;height:auto"').replace('y="100"', 'y="108"').replace('font-size="38"', `font-size="${font}"`);
async function renderHome() {
  const v = newView();
  const day = today();
  // น้ำหนักรายวันเก็บแยกเป็นรายเดือน จะได้เทียบกับครั้งก่อนได้
  const monthKey = 'weight:' + day.slice(0, 7);
  const lastMonthKey = 'weight:' + addDays(day.slice(0, 8) + '01', -1).slice(0, 7);
  const [times, foods, water, diet, weights, lastMonth, fast, , savedPF] = await Promise.all([logTimes(day), q(mine('food_logs').eq('day', day).order('id')), q(mine('water_logs').eq('day', day)), kvGet('diet', { lift: false }), kvGet(monthKey, {}), kvGet(lastMonthKey, {}), kvGet('if', { plan: 2, start: 12, since: null }), S.shared || loadShared(), logMacros(day)]);
  const { ml } = await kvGet('water', { ml: 250 }); // ขนาดแก้ว/ขวดที่ผู้ใช้ตั้งเอง
  if (v !== S.view) return;
  const history = { ...lastMonth, ...weights };
  const prevDay = Object.keys(history).filter((d) => d < day).sort().pop();
  const weightNote = () => {
    const now = weights[day];
    if (!now) return prevDay ? `ครั้งก่อน ${history[prevDay]} กก. (${thDate(prevDay)})` : 'ยังไม่ได้ชั่งวันนี้';
    const d = prevDay ? Math.round((now - history[prevDay]) * 10) / 10 : 0;
    return 'บันทึกแล้ว' + (prevDay ? (d === 0 ? ' · เท่าครั้งก่อน' : ` · ${d < 0 ? 'ลดลง' : 'เพิ่มขึ้น'} ${Math.abs(d)} กก.`) : '');
  };
  const eaten = foods.reduce((a, x) => a + x.kcal, 0);
  const goal = target(S.body);
  const left = goal - eaten;
  let glasses = water[0]?.glasses || 0;
  const nutri = foods.map((x) => nutrientsOf(x.name)).filter(Boolean);
  const nu = (i, k, name, unit, note, max) => {
    const has = nutri.filter((x) => x[i] != null);
    const sum = Math.round(has.reduce((a, x) => a + x[i], 0));
    return `<div class="col center" style="gap:2px">${pic(k, 36)}<span style="font-size:12px">${name}</span><b${has.length && sum > max ? ' style="color:var(--acc)"' : ''}>${has.length ? `${num(sum)} ${unit}` : '—'}</b><span class="tiny">${note}</span></div>`;
  };
  // โปรตีน คาร์บ ไขมัน: เป้าคิดจากน้ำหนักและเป้าแคล ส่วนในอาหารเป็นค่าประมาณ
  const known = foods.map((x) => macrosOfLog(x, savedPF)).filter(Boolean);
  const got = (k) => known.reduce((a, x) => a + x[k], 0);
  S.diet = diet;
  let { protein, carb, fat } = macroGoals(diet);
  const macro = (k, name, value, want, color) => `<div class="col center" style="gap:2px">${pic(k, 36)}<b style="font-size:18px;color:${color}">${num(value)} g</b><div class="bar"><i style="width:${Math.min(100, (value / want) * 100)}%;background:${color}"></i></div><span style="font-size:12px">${name}</span><span class="tiny">เป้า ${num(want)} g</span></div>`;
  const missing = foods.length - known.length;
  const pageWidth = () => $('#big').clientWidth + 16; // 16 = ช่องว่างระหว่างหน้า
  const markDot = () => $$('[data-pg]').forEach((d) => d.classList.toggle('on', Number(d.dataset.pg) === homePage));
  const tickIf = () => {
    const el = $('#ifring');
    if (!el) return;
    const p = fastPhase(fast, Date.now());
    el.innerHTML = homeRing(p.fraction, fastBig(p), 32) + `<span style="font-size:12px">${p.label}</span><span class="tiny">IF ${FASTS[fast.plan][0]} ›</span>`;
    const b = $('#ifact');
    if (b) { const fasting = !p.idle && !p.eating; b.textContent = fasting ? '🍽 เริ่มกิน' : '⏸ เริ่มอดอาหาร'; b.dataset.k = fasting ? 'eat' : 'fast'; }
  };
  const draw = () => {
    // สองหน้าวางเรียงกัน ปัดซ้ายขวาได้
    $('#big').innerHTML = `<div class="col slide"><div style="display:grid;grid-template-columns:auto 1fr 1fr;gap:6px;align-items:center"><button class="plain col center" id="body" style="gap:0;padding:0;min-width:0">${avatar(92)}<span style="font-size:12px;text-decoration:underline;color:var(--acc)">${esc(S.body.weight)} กก.${S.body.waist ? ' · เอว ' + toIn(S.body.waist) + ' นิ้ว' : ''}</span></button><div class="col center" style="gap:2px;min-width:0">${homeRing(eaten / goal, num(Math.abs(left)), 46)}<span style="font-size:12px">${left >= 0 ? 'กินได้อีก' : 'เกินเป้า'}</span><span class="tiny">เป้า ${num(goal)} kcal</span></div><button class="plain col center" id="ifgo" style="gap:2px;padding:0;min-width:0" aria-label="อดอาหารแบบ IF"><span id="ifring" class="col center" style="width:100%;gap:2px"></span></button></div>
         <div class="grid" style="--n:3;border-top:2px dashed var(--line);padding-top:8px">${macro('egg', 'โปรตีน', got('p'), protein, 'var(--p)')}${macro('rice', 'คาร์บ', got('c'), carb, '#A67C00')}${macro('avocado', 'ไขมัน', got('f'), fat, '#7B4BB7')}</div>
         <div class="row" style="justify-content:center;gap:8px">${diet.p ? '' : `<button id="lift" aria-pressed="${diet.lift}" style="font-size:13px">${diet.lift ? '✓ ' : ''}ฉันเล่นเวท</button>`}<button data-back="goals" style="font-size:13px">แก้เป้าเอง</button></div>
         <div class="tiny center">${diet.kcal || diet.p || diet.c != null || diet.f ? 'ใช้เป้าที่ตั้งเอง · ' : ''}ค่าประมาณ ไม่ได้วัดจริง${missing ? ' · ไม่รวม ' + missing + ' รายการที่ไม่มีข้อมูล' : ''}</div></div>
      <div class="col slide"><div class="col center">${ring(150, (glasses * ml) / 2000, 'var(--p)', num(glasses * ml), '/ 2,000 มล.')}<div class="row"><button id="wm" aria-label="ลดน้ำ ${ml} มล.">−</button>${pic('water', 40)}<button id="wp" class="pri" aria-label="เพิ่มน้ำ ${ml} มล.">+ ${num(ml)} มล.</button></div></div>
         <div class="grid" style="--n:4">${nu(0, 'sugar', 'น้ำตาล', 'g', 'ไม่เกิน 24 g', 24)}${nu(1, 'salt', 'โซเดียม', 'mg', 'ไม่เกิน 2,000', 2000)}${nu(2, 'egg', 'คอเลสฯ', 'mg', 'ติดตามไว้', Infinity)}${nu(3, 'veg', 'ใยอาหาร', 'g', 'อย่างน้อย 25 g', Infinity)}</div>
         <div class="tiny center">ค่าประมาณ · นับเท่าที่มีข้อมูล${foods.length > nutri.length ? ' · ไม่รวม ' + (foods.length - nutri.length) + ' รายการที่ไม่มีข้อมูล' : ''}</div></div>`;
    $('#big').scrollLeft = homePage * pageWidth();
    markDot();
    if ($('#body')) $('#body').onclick = () => go('body');
    $('#ifgo').onclick = () => go('fasting');
    tickIf();
    if ($('#lift')) $('#lift').onclick = async () => {
      diet.lift = !diet.lift;
      ({ protein, carb, fat } = macroGoals(diet));
      draw();
      await kvSet('diet', diet);
    };
    const setWater = async (n) => { glasses = Math.max(0, Math.min(30, n)); draw(); await q(db.from('water_logs').upsert({ user_id: S.user.id, day, glasses })); };
    if ($('#wp')) { $('#wp').onclick = () => setWater(glasses + 1); $('#wm').onclick = () => setWater(glasses - 1); }
  };
  page(`${header('วันนี้', thDate(day) + ' · ' + esc(S.me.username))}
    <div class="card" id="fire" role="button" tabindex="0" style="cursor:pointer"></div>
    <div class="card"><div id="big" class="col"></div><div class="dots">${[0, 1].map((i) => `<button class="plain" data-pg="${i}" aria-label="หน้า ${i + 1}" style="width:44px"><i></i></button>`).join('')}</div></div>
    <button type="button" class="pri" id="ifact" style="min-height:48px"></button>
    <div class="card" id="todaylog" role="button" tabindex="0" style="cursor:pointer"><div class="between"><h2>วันนี้กินอะไรไปแล้ว</h2><span class="acc">${num(eaten)} kcal ›</span></div>
    ${foods.map((x) => `<div class="row">${logPic(x.name, 44)}<div class="grow"><div style="font-weight:600;font-size:14px">${esc(x.name)}</div>${times[x.id] ? `<div class="tiny">${esc(times[x.id])} น.</div>` : ''}</div><b>${num(x.kcal)}</b></div>`).join('') || '<span class="mute">ยังไม่ได้บันทึก</span>'}</div>
    <button type="button" id="otherdays">📅 ดูที่กินวันอื่น</button>
    <form class="card" id="wf"><div class="between"><h2>น้ำหนักวันนี้ (กก.)</h2><span class="tiny">${weightNote()}</span></div>
    <div class="row"><input id="kg" type="text" inputmode="decimal" autocomplete="off" aria-label="น้ำหนักวันนี้" placeholder="${esc(S.body.weight)}" value="${weights[day] ?? ''}" style="text-align:center;font-weight:600"><button class="pri" style="flex-shrink:0">บันทึก</button></div>
    <button type="button" class="link" data-back="progress">ดูกราฟความก้าวหน้า</button>
    ${isIOS() ? '<button type="button" class="link" id="scale">ดึงจากเครื่องชั่ง (แอปสุขภาพ)</button>' : ''}</form>
    ${installed() ? '' : '<button id="how">วิธีเอาแอปไว้หน้าจอโฮม</button>'}
    <div class="grid"><button class="pri" id="add">${ui('log')} บันทึก</button><button id="lib">${ui('book')} คลังอาหาร</button></div>`);
  timer = setInterval(tickIf, 1000);
  $('#ifact').onclick = async (e) => { const b = e.currentTarget; b.disabled = true; try { await ifStart(fast, b.dataset.k || 'fast'); } catch { toast('ไม่สำเร็จ ลองใหม่อีกครั้ง'); } b.disabled = false; tickIf(); };
  drawFire().catch(() => {});
  $('#todaylog').onclick = () => { S.day = today(); go('diary'); };
  $('#otherdays').onclick = () => { S.day = addDays(today(), -1); go('diary'); };
  $('#todaylog').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } };
  draw();
  on('[data-pg]', (el) => $('#big').scrollTo({ left: Number(el.dataset.pg) * pageWidth(), behavior: 'smooth' }));
  $('#big').onscroll = () => { homePage = Math.round($('#big').scrollLeft / pageWidth()); markDot(); };
  $('#add').onclick = () => { S.day = today(); S.tab = 'diary'; drawNav(); window.scrollTo(0, 0); renderAdd(mealNow()); };
  if ($('#how')) $('#how').onclick = () => renderInstall(() => go('home'));
  $('#lib').onclick = () => go('library');
  if ($('#scale')) $('#scale').onclick = renderScale;
  $('#wf').onsubmit = async (e) => {
    e.preventDefault();
    const n = Math.round(Number($('#kg').value.trim().replace(',', '.')) * 10) / 10;
    if (!(n >= 25 && n <= 300)) return toast('กรอกน้ำหนัก 25–300 กก.');
    await saveWeight(n);
    toast('บันทึกน้ำหนักแล้ว');
    go('home');
  };
}

/* ---------- ไดอารี่ ---------- */
async function renderDiary() {
  const v = newView();
  const day = S.day, start = monday(day);
  const [rows, times, savedPF] = await Promise.all([q(mine('food_logs').gte('day', start).lte('day', addDays(start, 6)).order('id')), logTimes(day), kvGet('logpf:' + day.slice(0, 7), {}).catch(() => ({}))]);
  if (v !== S.view) return;
  const goal = target(S.body);
  const sum = (list) => list.reduce((a, x) => a + x.kcal, 0);
  const list = rows.filter((x) => x.day === day);
  // เรียงตามเวลาที่กิน รายการที่ไม่มีเวลาอยู่ท้าย
  const sorted = [...list].sort((x, y) => (times[x.id] || '99').localeCompare(times[y.id] || '99') || x.id - y.id);
  page(`${header('ไดอารี่', thDate(day, { weekday: 'long', day: 'numeric', month: 'long' }))}
    <div class="between"><button id="prev" aria-label="สัปดาห์ก่อน">‹</button><span class="mute">${thDate(start)} – ${thDate(addDays(start, 6))}</span><button id="next" aria-label="สัปดาห์ถัดไป">›</button></div>
    <div class="cal">${WD.map((w, i) => {
      const d = addDays(start, i);
      const part = Math.min(1, sum(rows.filter((x) => x.day === d)) / goal);
      return `<button class="plain col center" data-day="${d}" style="gap:2px;border-radius:18px;${d === day ? 'background:var(--soft)' : ''}" aria-label="${thDate(d)}"><svg width="38" height="38" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="var(--card)" style="stroke:var(--line)" stroke-width="5"/><circle cx="20" cy="20" r="16" fill="none" style="stroke:var(--acc)" stroke-width="5" stroke-dasharray="${part * 101} 101" transform="rotate(-90 20 20)"/><text x="20" y="25" text-anchor="middle" font-size="13" style="fill:var(--ink)">${w}</text></svg><b>${at(d).getDate()}</b></button>`;
    }).join('')}</div>
    <label>เลือกดูวันอื่น<input type="date" id="jump" value="${day}" max="${today()}"></label>
    ${day === today() ? '' : '<button type="button" id="gotoday">กลับมาวันนี้</button>'}
    <div class="between"><h2>ที่กินไป</h2><span class="acc">${num(sum(list))} / ${num(goal)}</span></div>
    ${(() => {
      const known = list.map((x) => macrosOfLog(x, savedPF)).filter(Boolean);
      const total = (key) => num(Math.round(known.reduce((a, m) => a + m[key], 0)));
      return known.length ? `<div class="grid" style="--n:3;gap:6px">${[['🥩', 'โปรตีน', 'p'], ['🍞', 'คาร์บ', 'c'], ['🧀', 'ไขมัน', 'f']].map(([i, t, k]) => `<div class="card center" style="padding:8px 2px;gap:0"><b>${i} ${total(k)} ก.</b><span class="tiny">${t}</span></div>`).join('')}</div>${known.length < list.length ? `<span class="tiny center">นับเฉพาะ ${known.length} จาก ${list.length} รายการที่มีข้อมูล</span>` : ''}` : '';
    })()}
    <button class="pri" id="addfood">+ บันทึกอาหาร</button>
    <div class="card">${sorted.map((x) => `<div class="row" style="font-size:14px">${logPic(x.name, 40)}<button class="plain row grow" data-edit="${x.id}" aria-label="แก้ ${esc(x.name)}" style="padding:0;min-width:0;text-align:left;font-size:14px;justify-content:flex-start;border-radius:0"><span class="grow" style="text-align:left">${esc(x.name)}${times[x.id] ? `<span class="tiny" style="display:block">${esc(times[x.id])} น.</span>` : ''}</span><span class="mute">${num(x.kcal)}</span><span class="acc" aria-hidden="true">›</span></button><button class="plain" data-del="${x.id}" aria-label="ลบ ${esc(x.name)}" style="width:44px;min-height:44px;padding:0;display:grid;place-items:center;color:var(--acc);flex-shrink:0">${TRASH}</button></div>`).join('') || '<span class="mute">ยังไม่ได้บันทึก</span>'}</div>`);
  on('[data-day]', (el) => { S.day = el.dataset.day; renderDiary(); });
  $('#jump').onchange = (e) => { const d = e.target.value; if (!d || d > today()) { e.target.value = day; return; } S.day = d; renderDiary(); };
  if ($('#gotoday')) $('#gotoday').onclick = () => { S.day = today(); renderDiary(); };
  $('#prev').onclick = () => { S.day = addDays(day, -7); renderDiary(); };
  $('#next').onclick = () => { S.day = addDays(day, 7); renderDiary(); };
  on('[data-del]', (el) => deleteLog(list.find((x) => String(x.id) === el.dataset.del)));
  $('#addfood').onclick = () => renderAdd(mealNow());
  on('[data-edit]', (el) => renderEditLog(list.find((x) => String(x.id) === el.dataset.edit)));
}
const TRASH = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 13a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-13M9 7V4h6v3"/></svg>';
async function deleteLog(row) {
  if (!confirm(`ลบ "${row.name}" (${num(row.kcal)} kcal) ออกจากบันทึกไหม`)) return;
  try {
    await q(db.from('food_logs').delete().eq('id', row.id));
  } catch { return toast('ลบไม่สำเร็จ ลองใหม่อีกครั้ง'); }
  toast('ลบแล้ว');
  renderDiary();
}
async function deleteOwnFood(name) {
  const menu = sharedMenu(name);
  const mineShared = menu && menu.user_id === S.user.id;
  if (!confirm(`ลบเมนู "${name}" ออกจากคลังไหม\nรายการที่เคยบันทึกว่ากินไปแล้วจะยังอยู่${mineShared ? '\nเมนูนี้คุณแชร์ไว้ เพื่อนจะไม่เห็นในคลังแล้วด้วย' : ''}`)) return;
  try {
    if (mineShared) {
      await q(db.from('shared_menus').delete().eq('id', menu.id));
      S.menus = S.menus.filter((m) => m.id !== menu.id);
    }
    for (const row of S.own.filter((x) => x.name === name)) {
      await q(db.from('foods').delete().eq('id', row.id));
      S.own = S.own.filter((x) => x.id !== row.id);
    }
    if ((S.shared || []).some((b) => b.name === name) || sharedMenu(name)) {
      S.hidden = [...new Set([...(S.hidden || []), name])];
      await kvSet('hidden', S.hidden);
    }
  } catch { return toast('ลบไม่สำเร็จ ลองใหม่อีกครั้ง'); }
  S.tab = 'library';
  go('library');
  toast('ลบออกจากคลังแล้ว');
}
// โปรตีน/ไขมันเฉพาะรายการ (เมนูที่ปรับสัดส่วน) เก็บใน kv รายเดือน { id: [โปรตีน, ไขมัน, แคลตอนนั้น] }
const logMacros = (day) => kvGet('logpf:' + day.slice(0, 7), {});
async function noteMacros(row, pf) {
  const all = await logMacros(row.day);
  all[row.id] = pf;
  await kvSet('logpf:' + row.day.slice(0, 7), all);
}
function macrosOfLog(row, saved) {
  const o = saved[row.id];
  if (!o) return macrosOf(row.name);
  const k = o[2] ? row.kcal / o[2] : 1, p = o[0] * k, f = o[1] * k;
  return { p, f, c: Math.max(0, (row.kcal - 4 * p - 9 * f) / 4) };
}
// ก่อนเปลี่ยนสูตรของเมนู จำค่าเดิมให้มื้อที่เคยบันทึกไว้ จะได้ไม่เปลี่ยนย้อนหลัง
async function freezeMacros(name) {
  const logs = (await q(mine('food_logs'))).filter((x) => x.name.replace(/ \(×[\d.]+\)$/, '').split(' + ')[0] === name);
  for (const month of new Set(logs.map((x) => x.day.slice(0, 7)))) {
    const all = await kvGet('logpf:' + month, {});
    logs.filter((x) => x.day.startsWith(month) && !all[x.id]).forEach((x) => {
      const m = macrosOf(x.name);
      if (m) all[x.id] = [Math.round(m.p * 10) / 10, Math.round(m.f * 10) / 10, x.kcal];
    });
    await kvSet('logpf:' + month, all);
  }
}
// เวลาที่กินของแต่ละรายการ เก็บใน kv แยกรายเดือน { id: 'HH:MM' }
const logTimes = (day) => kvGet('logtimes:' + day.slice(0, 7), {});
async function setTime(row, time) {
  const all = await logTimes(row.day);
  if (time) all[row.id] = time; else delete all[row.id];
  await kvSet('logtimes:' + row.day.slice(0, 7), all);
}
// จำเวลาเฉพาะที่บันทึกของวันนี้ (ย้อนหลังไม่รู้เวลาจริง) พลาดได้ ไม่กระทบการบันทึกอาหาร
async function noteTime(row, time) {
  if (!row || !time) return;
  try { await setTime(row, time); } catch { /* ใส่เวลาเองทีหลังได้ */ }
}
// แก้รายการที่บันทึกไปแล้ว: ชื่อ จำนวน แคล มื้อ เวลา
async function renderEditLog(row) {
  const loading = newView();
  const [times, savedPF, dayRows] = await Promise.all([logTimes(row.day), kvGet('logpf:' + row.day.slice(0, 7), {}).catch(() => ({})), q(db.from('food_logs').select().eq('day', row.day)).catch(() => [])]);
  const others = (dayRows || []).filter((x) => x.id !== row.id).reduce((a, x) => a + x.kcal, 0);
  let goal = 0;
  try { goal = target(S.body) || 0; } catch { goal = 0; }
  const oldTime = times[row.id] || '';
  if (loading !== S.view) return;
  const macro = macrosOfLog(row, savedPF), nutri = nutrientsOf(row.name) || [];
  const m = row.name.match(/^(.*?)(?: \(×([\d.]+)\))?$/);
  const oldBase = m[1], oldQty = Number(m[2]) || 1;
  let qty = oldQty;
  const serv = servOf(oldBase);
  const baseW = () => (serv ? serv[0] : Number($('#bw')?.value) || 0);
  page(`<button class="link" id="back">‹ ไดอารี่</button><h1>แก้รายการ</h1>
    <div class="card center" id="hero" style="gap:8px"></div>
    <form class="card" id="ef">
      <label>ชื่อ<input name="name" required maxlength="105" value="${esc(oldBase)}"></label>
      <label id="grl">กินไปกี่ ${serv ? serv[1] : 'กรัม'}<input id="gr" type="number" step="any" min="0" inputmode="decimal" placeholder="${serv ? '' : 'ใส่น้ำหนักต่อ 1 ที่ก่อน'}" style="font-size:20px;font-weight:700"></label>
      ${serv ? '' : `<label>1 ที่ (จาน/ชาม) หนักกี่กรัม <span class="tiny">ใส่ครั้งเดียว แอปจำไว้ให้</span><input id="bw" type="number" step="any" min="1" max="5000" inputmode="decimal" placeholder="เช่น 250"></label>`}
      <div class="grid" style="--n:5;gap:6px">${[0.5, 1, 1.5, 2, 3].map((v) => `<button type="button" data-qp="${v}" style="padding:0 4px">${v === 0.5 ? '½' : v === 1.5 ? '1½' : v}</button>`).join('')}</div>
      <div class="row"><span class="grow">หรือนับเป็นที่ (จาน/ชิ้น/ขวด)</span><button type="button" id="m" aria-label="ลดจำนวน">−</button><input id="q" type="number" step="any" min="0.01" max="100" inputmode="decimal" style="width:84px;text-align:center;font-weight:700" aria-label="จำนวน"><button type="button" id="p" aria-label="เพิ่มจำนวน">+</button></div>
      <label>แคลรวม (kcal)<input name="kcal" type="number" inputmode="numeric" min="0" max="10000" required value="${row.kcal}"></label>
      <span class="mute">กินมื้อไหน</span>
      <div class="grid" style="--n:4;gap:6px">${MEALS.map((t, i) => `<button type="button" data-meal="${i}" style="padding:0 4px">${t}</button>`).join('')}</div>
      <input type="hidden" name="meal" value="${row.meal}">
      <label>กินตอนกี่โมง<input name="time" type="time" value="${oldTime}"></label>
      <button class="pri">บันทึกการแก้ไข</button>
      <button type="button" id="rm" class="row" style="justify-content:center;gap:8px;color:var(--acc)">${TRASH}ลบรายการนี้</button></form>
    <div class="card" id="nutri"></div>`);
  const drawNutri = () => {
    const r = qty / oldQty, val = (x) => (x == null || Number.isNaN(x) ? '—' : num(Math.round(x * r)));
    const line = (icon, label, x, unit) => `<div class="between" style="padding:8px 0;border-top:1.5px solid var(--line)"><span>${icon} ${label}</span><b>${val(x)}${x == null ? '' : ' ' + unit}</b></div>`;
    $('#nutri').innerHTML = `<div class="between"><h2>โภชนาการ</h2><b class="acc">${num(Number($('#ef').elements.kcal.value) || 0)} kcal</b></div>
      ${macro || nutri.some((x) => x != null) ? `<div>${line('🥩', 'โปรตีน', macro?.p, 'ก.')}${line('🍞', 'คาร์บ', macro?.c, 'ก.')}${line('🧀', 'ไขมัน', macro?.f, 'ก.')}${line('🍬', 'น้ำตาล', nutri[0], 'ก.')}${line('🧂', 'โซเดียม', nutri[1], 'มก.')}${line('🥚', 'คอเลสเตอรอล', nutri[2], 'มก.')}${line('🥦', 'ใยอาหาร', nutri[3], 'ก.')}</div>
      <span class="tiny">ค่าประมาณ ตามจำนวนที่เลือก · — คือยังไม่มีข้อมูล</span>` : '<span class="mute">รายการนี้มีแค่แคล ยังไม่มีข้อมูลโภชนาการ</span>'}`;
  };
  newView();
  const form = $('#ef').elements;
  const drawHero = () => {
    const kc = Math.round(Number(form.kcal.value) || 0), r = qty / oldQty;
    const pf = (x) => (x == null || Number.isNaN(x) ? '—' : num(Math.round(x * r)));
    const total = others + kc, pct = goal ? Math.min(100, Math.round((total / goal) * 100)) : 0;
    const walk = Math.round(kc / 4);
    $('#hero').innerHTML = `<div class="row" style="gap:14px;justify-content:center">${logPic(row.name, 84)}<div class="col" style="gap:0;align-items:flex-start"><span class="big pop" style="font-size:40px;line-height:1.1">${num(kc)}</span><span class="mute">kcal · ${esc(oldBase)}</span></div></div>
      ${macro ? `<div class="row" style="gap:6px;justify-content:center;flex-wrap:wrap"><span class="chip">🥩 ${pf(macro?.p)} ก.</span><span class="chip">🍞 ${pf(macro?.c)} ก.</span><span class="chip">🧀 ${pf(macro?.f)} ก.</span></div>` : ''}
      ${goal ? `<div class="col" style="gap:4px;width:100%;align-items:center"><div class="bar" style="width:100%"><i style="width:${pct}%;background:${total > goal ? 'var(--acc)' : '#3E8E6A'}"></i></div><span class="tiny">วันนี้รวม ${num(total)} / ${num(goal)} kcal (${pct}%)</span></div>` : ''}
      <span class="tiny">เท่ากับเดินเร็วประมาณ ${num(walk)} นาที</span>`;
    $$('[data-qp]').forEach((b) => b.classList.toggle('on', Math.abs(Number(b.dataset.qp) - qty) < 0.001));
    $$('[data-meal]').forEach((b) => b.classList.toggle('on', Number(b.dataset.meal) === Number(form.meal.value)));
  };
  // ปรับจำนวนแล้วแคลเปลี่ยนตามสัดส่วน (ยังพิมพ์ทับเองได้)
  let perOne = row.kcal / oldQty;
  form.time.oninput = () => { if (form.time.value) form.meal.value = String(mealAt(form.time.value)); drawHero(); };
  form.kcal.oninput = () => { perOne = Number(form.kcal.value) / qty; drawNutri(); drawHero(); };
  const set = (next) => {
    qty = Math.round(next * 1000) / 1000;
    if (document.activeElement !== $('#q')) $('#q').value = qty;
    if (baseW() > 0 && document.activeElement !== $('#gr')) $('#gr').value = Math.round(qty * baseW() * 10) / 10;
    form.kcal.value = Math.min(10000, Math.round(perOne * qty));
    drawNutri();
    drawHero();
  };
  $('#q').value = qty;
  if (baseW() > 0) $('#gr').value = Math.round(qty * baseW() * 10) / 10;
  drawNutri();
  drawHero();
  on('[data-qp]', (el) => set(Number(el.dataset.qp)));
  on('[data-meal]', (el) => { form.meal.value = el.dataset.meal; drawHero(); });
  $('#q').oninput = () => { const v = Number($('#q').value); if (v > 0 && v <= 100) set(v); };
  $('#gr').oninput = () => { const v = Number($('#gr').value) / baseW(); if (v > 0 && v <= 100) set(v); };
  if ($('#bw')) $('#bw').oninput = () => { if (baseW() > 0) { $('#gr').placeholder = ''; $('#gr').value = Math.round(qty * baseW() * 10) / 10; } };
  $('#m').onclick = () => set(Math.max(0.25, qty - (qty <= 1 ? 0.25 : 0.5)));
  $('#p').onclick = () => set(Math.min(100, qty + (qty < 1 ? 0.25 : 0.5)));
  $('#back').onclick = renderDiary;
  $('#rm').onclick = () => deleteLog(row);
  $('#ef').onsubmit = async (e) => {
    e.preventDefault();
    const base = form.namedItem('name').value.replace(/×/g, 'x').trim();
    if (!base) return toast('ใส่ชื่อก่อน');
    const btn = $('#ef .pri');
    btn.disabled = true;
    try {
      // เปลี่ยนชื่อแล้วให้โปรตีน คาร์บ ไขมัน ตามไปด้วย
      if (base !== oldBase && S.myPF?.[oldBase] && !S.myPF[base]) {
        S.myPF = { ...S.myPF, [base]: S.myPF[oldBase] };
        await kvSet('myfoods', S.myPF);
      }
      await q(db.from('food_logs').update({ name: base + (qty !== 1 ? ` (×${qty})` : ''), kcal: Math.round(Number(form.kcal.value)), meal: Number(form.meal.value) }).eq('id', row.id));
      if (form.time.value !== oldTime) await setTime(row, form.time.value);
      if (!serv && baseW() > 0) {
        S.myServ = { ...(await kvGet('myserv', {})), [base]: [Math.round(baseW() * 10) / 10, 'กรัม'] };
        await kvSet('myserv', S.myServ);
      }
      toast('แก้แล้ว');
      renderDiary();
    } catch {
      btn.disabled = false;
      toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง');
    }
  };
}

// ผลค้นหาแบบแถว: รูป ชื่อ แคลต่อที่ คาร์บ/โปรตีน/ไขมัน และปุ่ม + บันทึก 1 ที่ทันที
function rowMacros(f) {
  if (f.prod && [f.prod.protein, f.prod.carb, f.prod.fat].some((x) => x != null)) return { c: f.prod.carb, p: f.prod.protein, f: f.prod.fat };
  const m = macrosOf(f.n);
  if (m) return m;
  return f.menu?.protein != null ? { c: null, p: f.menu.protein, f: f.menu.fat } : null;
}
function foodRows(list) {
  const g = (x) => (x == null ? '–' : num(Math.round(Number(x))));
  return list.map((f, i) => {
    const m = rowMacros(f), sv = servOf(f.n);
    const per = sv ? `${num(sv[0])} ${sv[1]}` : f.prod?.serving ? esc(f.prod.serving) : '1 ที่';
    return `<div style="display:flex;align-items:center;gap:6px;padding:10px 0;border-top:1.5px solid var(--line)">
      <button type="button" class="plain" data-open="${i}" style="flex:1;min-width:0;display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:12px;padding:0;height:auto;text-align:left;border:0;border-radius:0;background:none;box-shadow:none">
        <span style="flex:0 0 64px;display:flex;justify-content:center">${foodPic(f, 60)}</span>
        <span style="min-width:0;display:flex;flex-direction:column;gap:2px"><b style="overflow-wrap:anywhere">${esc(f.n)}</b>
          <span class="mute" style="font-size:13px;font-weight:300">${num(f.k)} แคลอรี · ${per}</span>
          ${m ? `<span style="font-size:13px;display:flex;gap:12px;flex-wrap:wrap"><span aria-label="คาร์บ">🍞 ${g(m.c)} ก.</span><span aria-label="โปรตีน">🥩 ${g(m.p)} ก.</span><span aria-label="ไขมัน">🧀 ${g(m.f)} ก.</span></span>` : ''}</span></button>
      <button type="button" data-quick="${i}" aria-label="เลือกปริมาณ ${esc(f.n)} ก่อนบันทึก" style="flex:0 0 44px;width:44px;height:44px;min-height:44px;padding:0;border-radius:50%;border:2.5px solid var(--acc);background:var(--card);color:var(--acc);font-size:26px;line-height:1;display:flex;align-items:center;justify-content:center">+</button></div>`;
  }).join('');
}
const aiButton = (text) => `<button type="button" id="ai" style="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:52px;height:auto;background:var(--soft);border:2.5px solid var(--acc);color:var(--acc);font-weight:700">✨ ถาม AI ว่า “${esc(text)}” กี่แคล</button>`;
const ROW_KEY = '<span class="tiny">🍞 คาร์บ · 🥩 โปรตีน · 🧀 ไขมัน · กด + เลือกปริมาณก่อนบันทึก</span>';
async function quickLog(food, meal, btn) {
  btn.disabled = true;
  try {
    const time = S.day === today() ? timeNow() : '';
    const logged = await q(db.from('food_logs').insert({ day: S.day, meal: time ? mealAt(time) : meal, name: food.n.slice(0, 120), kcal: Math.round(food.k) }).select().single());
    if (food.menu?.protein != null) await noteMacros(logged, [Number(food.menu.protein), Number(food.menu.fat) || 0, food.k]).catch(() => {});
    await noteTime(logged, time).catch(() => {});
    await noteMeal(S.day, Math.round(food.k), time).catch(() => {});
    toast(`บันทึก ${food.n} แล้ว`);
    btn.textContent = '✓';
    setTimeout(() => { btn.textContent = '+'; btn.disabled = false; }, 1500);
  } catch {
    btn.disabled = false;
    toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง');
  }
}
function renderAdd(meal) {
  page(`<button class="link" id="back">‹ ไดอารี่</button><h1>บันทึกอาหาร</h1>
    <input id="s" type="search" placeholder="พิมพ์ชื่อเมนู เช่น กระเพรา" aria-label="พิมพ์ชื่อเมนู">
    <button id="scan">สแกนบาร์โค้ดสินค้า</button>
    <button id="ocrgo">ไม่มีบาร์โค้ด? ถ่ายฉลากโภชนาการ</button>
    <button id="build">+ สร้างเมนูเอง (ใส่วัตถุดิบ คิดแคลให้)</button>
    <button id="aigo" style="background:var(--soft);border:2.5px solid var(--acc);color:var(--acc);font-weight:700">✨ ถาม AI ว่ากี่แคล</button>
    <button class="link" id="aiown">โควตา AI เต็ม? ถาม AI ของฉันเอง (คัดลอกคำสั่ง)</button>
    <div id="res"></div>`);
  newView();
  $('#back').onclick = renderDiary;
  if ($('#aigo')) $('#aigo').onclick = () => {
    const text = $('#s').value.trim();
    if (text) return askAi(text, meal, () => renderAdd(meal));
    $('#s').focus();
    toast('พิมพ์ชื่ออาหารก่อน แล้วกดถาม AI');
  };
  $('#aiown').onclick = () => {
    const text = $('#s').value.trim();
    if (text) return renderAiOwn(text, meal, () => renderAdd(meal));
    $('#s').focus();
    toast('พิมพ์ชื่ออาหารก่อน');
  };
  $('#scan').onclick = () => renderScan(meal, () => renderAdd(meal));
  $('#ocrgo').onclick = () => renderLabelFood(meal, () => renderAdd(meal));
  $('#build').onclick = () => renderBuild($('#s').value.trim(), (f) => renderChosen(meal, f), () => renderAdd(meal));
  const show = () => {
    const text = $('#s').value.trim();
    const list = text ? suggest(text) : allFoods().filter((f) => ['โจ๊กหมูใส่ไข่', 'กะเพราหมูสับ', 'ไข่ต้ม', 'กล้วยหอม'].includes(f.n));
    $('#res').className = 'card';
    $('#res').innerHTML = `<span class="mute">${text ? (list.length ? 'ใกล้เคียง' : 'ไม่พบในคลัง') : 'กินบ่อย'}</span>
      ${list.length ? ROW_KEY : ''}<div>${foodRows(list)}</div>
      ${text ? aiButton(text) + '<button id="new">+ เพิ่มเป็นเมนูใหม่</button>' : ''}`;
    if ($('#ai')) $('#ai').onclick = () => askAi(text, meal, () => renderAdd(meal));
    on('[data-open]', (el) => renderChosen(meal, list[el.dataset.open]));
    on('[data-quick]', (el) => renderChosen(meal, list[el.dataset.quick]));
    if ($('#new')) $('#new').onclick = () => renderNewFood(text, (f) => renderChosen(meal, f), () => renderAdd(meal));
  };
  $('#s').oninput = show;
  show();
}
const ingButton = (id, text) => `<button type="button" id="${id}" style="display:flex;align-items:center;justify-content:center;gap:10px;min-height:54px;background:var(--soft);border:2.5px solid var(--acc);color:var(--acc);font-weight:700;box-shadow:0 4px 0 var(--acc)"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><path d="M4 20h4L19 9a2.800 2.800 0 0 0-4-4L4 16zM13.500 6.500l4 4"/></svg>${text}</button>`;
function renderChosen(meal, food) {
  if (food.prod) return renderProduct(meal, food.prod, () => go('library'));
  const drink = CATS[food.c] === 'เครื่องดื่ม';
  const serv = servOf(food.n);
  const tops = serv || CATS[food.c] === 'ของว่าง' ? [] : drink ? DRINK_TOPPINGS : TOPPINGS;
  const count = tops.map(() => 0);
  let qty = 1;
  const mineRow = food.once ? null : S.own.find((x) => x.name === food.n);
  const total = () => Math.round((food.k + tops.reduce((a, t, i) => a + t[1] * count[i], 0)) * qty);
  page(`<button class="link" id="back">‹ เลือกใหม่</button>
    <div class="card center"><div id="fpic">${foodPic(food, photoOf(food) ? 140 : 72)}</div><h2>${esc(food.n)}</h2><span class="big" id="k"></span>${serv ? `<span class="mute">ฉลากบอก <b>${num(food.k)} kcal ต่อ ${num(serv[0])} ${serv[1]}</b></span>` : ''}${mineRow ? `<label class="link" style="display:flex;flex-direction:row;align-items:center;justify-content:center;gap:8px;min-height:44px;cursor:pointer">${CAM}${photoOf(food) ? 'เปลี่ยนรูปเมนู' : 'ถ่ายรูป / แนบรูปเมนู'}<input id="fphoto" type="file" accept="image/*" hidden></label>` : ''}</div>
    ${mineRow && !serv ? ingButton('again', 'ครั้งนี้ใส่ไม่เท่าเดิม ปรับวัตถุดิบ') : ''}
    ${food.menu && !serv ? ingButton('fork', 'ของฉันใส่ไม่เท่านี้ ปรับวัตถุดิบ') : ''}
    ${!mineRow && !food.once && !drink && FOODS.some((x) => x.n === food.n) ? ingButton('custom', 'ทำเอง? แก้หรือเพิ่มวัตถุดิบ') : ''}
    ${tops.length ? `<span class="mute">ท็อปปิ้ง (แตะซ้ำได้ 2)</span><div id="tops" style="display:flex;gap:8px;overflow-x:auto;padding:2px 0 6px;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain">${tops.map((t, i) => `<button class="tile" data-t="${i}" style="flex:0 0 auto;white-space:nowrap;padding:10px 16px"></button>`).join('')}</div>` : ''}
    ${serv ? `<label>กินไปกี่ ${serv[1]}<input id="grams" type="number" step="any" min="0" inputmode="decimal" value="${serv[0]}"></label>` : `<span class="mute">กินไปเท่าไร</span>${portionButtons()}`}
    <div class="row"><span class="grow">${serv ? 'หรือนับเป็นหน่วยบริโภค' : 'หรือปรับเอง'}</span><button id="m" aria-label="ลดจำนวน">−</button><b id="q"></b><button id="p" aria-label="เพิ่มจำนวน">+</button></div>
    ${whenFields(meal)}
    <button class="pri" id="save">บันทึก</button>
    ${food.menu && S.me.is_owner ? '<button type="button" class="link" id="unshare">เลิกแชร์ให้ทุกคน (เจ้าของแอป)</button>' : ''}
    ${mineRow || food.menu ? `<button type="button" id="rmfood" class="row" style="justify-content:center;gap:8px;color:var(--acc)">${TRASH}ลบเมนูนี้ออกจากคลัง</button>` : ''}`);
  newView();
  bindWhen();
  if ($('#rmfood')) $('#rmfood').onclick = () => deleteOwnFood(food.n);
  if ($('#unshare')) $('#unshare').onclick = async () => {
    if (!confirm(`เอา "${food.n}" ออกจากคลังของทุกคนไหม`)) return;
    try {
      await q(db.from('shared_menus').delete().eq('id', food.menu.id));
      S.menus = S.menus.filter((m) => m.id !== food.menu.id);
      S.tab = 'library';
      go('library');
      toast('เลิกแชร์แล้ว');
    } catch { toast('ไม่สำเร็จ ลองใหม่อีกครั้ง'); }
  };
  if ($('#fork')) $('#fork').onclick = () => renderBuild(food.n, (f) => renderChosen(meal, f), () => renderChosen(meal, food), food.menu.items.length ? food.menu.items : [{ label: `${food.n} 1 ที่`, kcal: food.k, p: Number(food.menu.protein) || 0, f: Number(food.menu.fat) || 0 }]);
  const remake = async (row, fallback) => {
    const view = S.view;
    const last = await kvGet('ing:' + row.id, []);
    if (view !== S.view) return;
    renderBuild(row.name, (f) => renderChosen(meal, f), () => renderChosen(meal, food), last.length ? last : fallback, row);
    if (!last.length && !fallback.length) toast('เมนูนี้สร้างไว้ก่อนที่แอปจะจำวัตถุดิบ ใส่ใหม่รอบนี้ครั้งเดียว');
  };
  if ($('#custom')) $('#custom').onclick = () => {
    // เคยทำเมนูนี้เองแล้ว ให้ปรับอันเดิม ไม่สร้างอันใหม่ซ้ำในคลัง
    const made = S.own.find((x) => x.name === `${food.n} (ทำเอง)`);
    if (made) return remake(made, starterRows(food));
    renderBuild(food.n, (f) => renderChosen(meal, f), () => renderChosen(meal, food), starterRows(food));
  };
  if ($('#again')) $('#again').onclick = () => remake(mineRow, []);
  if ($('#fphoto')) $('#fphoto').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      await savePic(mineRow, await smallPhoto(file));
      $('#fpic').innerHTML = foodPic(food, 140);
      toast('ใส่รูปแล้ว');
    } catch { toast('ใส่รูปไม่สำเร็จ ลองรูปอื่น'); }
  };
  const draw = () => {
    $('#k').textContent = num(total()) + ' kcal';
    $('#q').textContent = Math.round(qty * 100) / 100;
    if (serv && document.activeElement !== $('#grams')) $('#grams').value = Math.round(qty * serv[0] * 10) / 10;
    markPortion(qty);
    $$('[data-t]').forEach((b) => {
      const i = Number(b.dataset.t);
      b.classList.toggle('on', count[i] > 0);
      b.textContent = `${tops[i][0]} ${count[i] ? '×' + count[i] : '+' + tops[i][1]}`;
    });
  };
  draw();
  $('#back').onclick = () => renderAdd(meal);
  $('#m').onclick = () => { qty = Math.max(0.25, qty - (qty <= 1 ? 0.25 : 0.5)); draw(); };
  $('#p').onclick = () => { qty = Math.min(serv ? 100 : 5, qty + (qty < 1 ? 0.25 : 0.5)); draw(); };
  if (serv) $('#grams').oninput = () => { qty = Math.round((Math.max(0, Number($('#grams').value) || 0) / serv[0]) * 1000) / 1000; draw(); };
  on('[data-part]', (el) => { qty = Number(el.dataset.part); draw(); });
  $$('[data-t]').forEach((b) => { b.onclick = () => { const i = b.dataset.t; count[i] = (count[i] + 1) % 3; draw(); }; });
  $('#save').onclick = async () => {
    if (!(qty > 0)) return toast('ใส่ปริมาณที่กินก่อน');
    if (total() > 10000) return toast('เกิน 10,000 kcal ลองเช็กปริมาณอีกที');
    $('#save').disabled = true;
    const extra = tops.map((t, i) => (count[i] ? `${t[0]}${count[i] > 1 ? '×' + count[i] : ''}` : '')).filter(Boolean);
    const name = (food.n + (extra.length ? ' + ' + extra.join(', ') : '') + (qty !== 1 ? ` (×${qty})` : '')).slice(0, 120);
    const logged = await q(db.from('food_logs').insert({ day: S.day, meal: Number($('#meal').value), name, kcal: total() }).select().single());
    if (food.once) await noteMacros(logged, food.once).catch(() => {});
    if (food.menu?.protein != null) await noteMacros(logged, [Number(food.menu.protein), Number(food.menu.fat) || 0, food.k]).catch(() => {});
    const time = $('#time').value;
    await noteTime(logged, time);
    await noteMeal(S.day, total(), time);
    renderDiary();
  };
}
// ชื่อซ้ำกับเมนูในแอป ของตัวเอง หรือสินค้าที่แชร์ → เสนอชื่อใหม่ให้ คืน null ถ้าผู้ใช้ไม่เอา
function freeName(n) {
  const taken = (x) => FOODS.some((f) => f.n === x) || S.own.some((f) => f.name === x) || (S.shared || []).some((f) => f.name === x) || !!sharedMenu(x);
  if (!taken(n)) return n;
  const base = n.replace(/ \(ทำเอง( \d+)?\)$/, '').slice(0, 66);
  let next = `${base} (ทำเอง)`;
  for (let i = 2; taken(next); i++) next = `${base} (ทำเอง ${i})`;
  return confirm(`มีเมนูชื่อ "${n}" แล้ว\nบันทึกของคุณแยกเป็น "${next}" ไหม\n(กดยกเลิก ถ้าอยากตั้งชื่อเอง)`) ? next : null;
}
function renderNewFood(name, done, back) {
  page(`<button class="link" id="back">‹ กลับ</button><h1>เมนูใหม่</h1>
    <form id="nf" class="card"><label>ชื่อเมนู<input name="name" required maxlength="80" value="${esc(name)}"></label>
    <label>แคลอรี่ต่อ 1 ที่<input name="kcal" type="number" min="0" max="5000" required></label><button class="pri">เพิ่ม</button></form>`);
  newView();
  $('#back').onclick = back;
  $('#nf').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target.elements;
    const typed = f.name.value.trim();
    const free = freeName(typed);
    if (!free) return f.name.focus();
    const row = await q(db.from('foods').insert({ name: free, kcal: Number(f.kcal.value) }).select().single());
    S.own.push(row);
    await markAdded(row.name);
    if (free === typed && !/\(ทำเอง/.test(free)) await offerShare(free, row.kcal, null, null, []);
    done({ n: row.name, k: row.kcal, c: -1, i: 'smile', g: '' });
  };
}

/* ---------- คลังอาหาร ---------- */
// เวลา "HH:MM" อยู่มื้อไหน: เช้า 04–11, กลางวัน 11–15, เย็น 17–22, ที่เหลือเป็นของว่าง
function mealAt(time) { const h = Number(time.slice(0, 2)); return h >= 4 && h < 11 ? 0 : h >= 11 && h < 15 ? 1 : h >= 17 && h < 22 ? 2 : 3; }
const timeNow = () => new Date().toTimeString().slice(0, 5);
function mealNow() { return mealAt(timeNow()); }
// ช่องเวลา + มื้อ ตอนบันทึกอาหาร: ของวันนี้ใส่เวลาตอนนี้ให้ และเลือกมื้อตามเวลา (กดเปลี่ยนเองได้)
function whenFields(meal) {
  const time = S.day === today() ? timeNow() : '';
  const pick = time ? mealAt(time) : meal;
  return `<label>กินตอนกี่โมง<input id="time" type="time" value="${time}"></label>
    <input type="hidden" id="meal" value="${pick}">`;
}
function bindWhen() { $('#time').oninput = () => { if ($('#time').value) $('#meal').value = String(mealAt($('#time').value)); }; }
function renderLibrary() {
  const v = newView();
  page(`${header('คลังอาหาร', `${FOODS.length} เมนู · แคลเป็นค่าประมาณตัวอย่าง`)}
    ${libSeg('library')}
    <input id="s" type="search" placeholder="ค้นหาเมนู เช่น กะเพรา" aria-label="ค้นหาเมนู">
    <div class="grid" style="--n:2;gap:6px"><button class="pri" id="scan" style="padding:6px 4px;font-size:14px">สแกนบาร์โค้ด</button><button class="pri" id="ocrgo" style="padding:6px 4px;font-size:14px">ถ่ายฉลาก</button><button class="pri" id="build" style="padding:6px 4px;font-size:14px">+ สร้างจากวัตถุดิบ</button><button class="pri" id="new" style="padding:6px 4px;font-size:14px">+ เมนูที่รู้แคล</button></div>
    <button id="aigo" style="background:var(--soft);border:2.5px solid var(--acc);color:var(--acc);font-weight:700">✨ ถาม AI ว่ากี่แคล</button>
    <button class="link" id="aiown">โควตา AI เต็ม? ถาม AI ของฉันเอง (คัดลอกคำสั่ง)</button>
    <div id="cats" style="display:flex;gap:6px;overflow-x:auto;position:relative;padding:2px 0 4px;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain">${['ทั้งหมด', ...CATS, 'ของฉัน'].map((c, i) => `<button data-c="${i - 1}" style="flex:0 0 auto;white-space:nowrap;padding:0 18px;font-size:14px">${c}</button>`).join('')}</div>
    <span class="mute">แตะเมนูเพื่อบันทึกลงวันนี้</span>
    <div class="grid" style="--n:3" id="grid"></div>`);
  const show = () => {
    const text = $('#s').value.trim();
    const mineCat = S.cat === CATS.length;
    const list = allFoods().filter((f) => (S.cat === -1 || (mineCat ? f.c === -1 : f.c === S.cat)) && f.n.includes(text)).sort((a, b) => ((a.c < 0 || a.prod ? 0 : 1) - (b.c < 0 || b.prod ? 0 : 1)) || addedAt(b) - addedAt(a)); // ที่เพิ่มกันเองขึ้นก่อน
    $$('[data-c]').forEach((b) => b.classList.toggle('on', Number(b.dataset.c) === S.cat));
    // ตอนค้นหา โชว์เป็นแถวพร้อมสารอาหาร ตอนเลื่อนดูเฉย ๆ เป็นตารางรูปเหมือนเดิม
    $('#grid').className = text ? 'card' : 'grid';
    $('#grid').innerHTML = text && list.length ? ROW_KEY + `<div>${foodRows(list.slice(0, 60))}</div>` : list.map((f, i) => `<button class="tile" data-f="${i}">${foodPic(f, 64)}<b>${esc(f.n)}</b><span class="tiny">${num(f.k)} kcal${perText(f)}${(f.prod && f.c !== -1) || f.menu ? ' · แชร์' : ''}</span></button>`).join('') || '<span class="mute">ไม่พบ</span>';
    on('[data-f], [data-open]', (el) => { S.day = today(); S.tab = 'diary'; drawNav(); renderChosen(mealNow(), list[el.dataset.f ?? el.dataset.open]); });
    on('[data-quick]', (el) => { S.day = today(); S.tab = 'diary'; drawNav(); renderChosen(mealNow(), list[el.dataset.quick]); });
  };
  $('#s').oninput = show;
  on('[data-c]', (el) => { S.cat = Number(el.dataset.c); show(); });
  // หมวดที่เลือกไว้อาจอยู่นอกจอ เลื่อนแถวให้เห็น
  const chosen = $(`[data-c="${S.cat}"]`);
  if (chosen) $('#cats').scrollLeft = chosen.offsetLeft - ($('#cats').clientWidth - chosen.offsetWidth) / 2;
  $('#aiown').onclick = () => {
    const text = $('#s').value.trim();
    if (text) { S.day = today(); return renderAiOwn(text, mealNow(), () => go('library')); }
    $('#s').focus();
    toast('พิมพ์ชื่ออาหารก่อน');
  };
  if ($('#aigo')) $('#aigo').onclick = () => {
    const text = $('#s').value.trim();
    if (text) { S.day = today(); return askAi(text, mealNow(), () => go('library')); }
    $('#s').focus();
    toast('พิมพ์ชื่ออาหารก่อน แล้วกดถาม AI');
  };
  $('#new').onclick = () => renderNewFood('', () => renderLibrary(), renderLibrary);
  $('#scan').onclick = () => { S.day = today(); renderScan(mealNow(), () => go('library')); };
  $('#ocrgo').onclick = () => { S.day = today(); renderLabelFood(mealNow(), () => go('library')); };
  $('#build').onclick = () => renderBuild('', () => renderLibrary(), renderLibrary);
  show();
  loadShared().then(() => { if (v === S.view) show(); });
}

/* ---------- แต่งตัวละคร ---------- */
async function unlocked() {
  const [foods, moves] = await Promise.all([q(mine('food_logs', 'day')), q(mine('exercise_logs', 'id'))]);
  return { 'บันทึกครบ 7 วัน': new Set(foods.map((x) => x.day)).size >= 7, 'ออกกำลังกาย 10 ครั้ง': moves.length >= 10, 'ถึงน้ำหนักเป้าหมาย': !!S.extra.goalW && S.body && S.body.weight <= S.extra.goalW };
}
async function renderCreator(done) {
  const v = newView();
  const open = await unlocked();
  if (v !== S.view) return;
  const look = { ...DEFAULT_LOOK, ...(S.look || {}) };
  const tabs = [['look', 'หน้าตา'], ['outfit', 'ชุด'], ...Object.entries(ITEMS).map(([k, x]) => [k, x[0]])];
  let tab = 'look';
  page(`${header('สร้างตัวละคร', 'แตะเพื่อลองใส่', null, false)}<div class="card center" id="av"></div>
    <div class="grid" style="--n:7;gap:3px" id="tabs"></div><div id="opts" class="col" style="min-height:210px"></div><button class="pri" id="ok">เสร็จแล้ว</button>`);
  const swatch = (key, label, colors) => `<div class="row" style="gap:6px"><span style="width:44px;font-size:13px">${label}</span>${colors.map((c, i) => `<button data-k="${key}" data-v="${i}" aria-label="${label} ${i + 1}" style="width:44px;padding:0;background:${c};border:3px solid ${look[key] === i ? 'var(--acc)' : 'var(--line)'}"></button>`).join('')}</div>`;
  const chips = (key, label, names) => `<div class="row" style="gap:4px"><span style="width:44px;font-size:13px">${label}</span>${names.map((n, i) => `<button class="grow ${look[key] === i ? 'on' : ''}" data-k="${key}" data-v="${i}" style="padding:0;font-size:13px">${n}</button>`).join('')}</div>`;
  const draw = () => {
    $('#av').innerHTML = avatar(140, look);
    $('#tabs').innerHTML = tabs.map(([k, n]) => `<button data-tab2="${k}" class="${k === tab ? 'on' : ''}" style="padding:0;font-size:12px;border-radius:16px">${n}</button>`).join('');
    if (tab === 'look') $('#opts').innerHTML = swatch('skin', 'ผิว', SKIN) + chips('style', 'ทรงผม', STYLES) + swatch('hairc', 'สีผม', HAIRC);
    else if (tab === 'outfit') $('#opts').innerHTML = chips('bottom', 'ล่าง', BOTTOMS) + swatch('shirt', 'เสื้อ', SHIRT) + swatch('bcol', 'สีล่าง', BOTTOM);
    else {
      const [, box, items] = ITEMS[tab];
      $('#opts').innerHTML = `<div class="grid" style="--n:3"><button class="tile ${look[tab] === 0 ? 'on' : ''}" data-k="${tab}" data-v="0" style="min-height:96px;justify-content:center">ไม่ใส่</button>${items.map(([n, art, lock], i) => {
        const locked = lock && !open[lock];
        return `<button class="tile ${look[tab] === i + 1 ? 'on' : ''}" ${locked ? 'disabled' : `data-k="${tab}" data-v="${i + 1}"`} style="min-height:96px;justify-content:center;${locked ? 'opacity:.6;border-style:dashed' : ''}"><svg width="56" height="52" viewBox="${box}">${art}</svg><span>${locked ? 'ล็อก · ' : ''}${n}</span>${locked ? `<span class="tiny">${lock}</span>` : ''}</button>`;
      }).join('')}</div>`;
    }
    on('[data-tab2]', (el) => { tab = el.dataset.tab2; draw(); });
    on('[data-k]', (el) => { look[el.dataset.k] = Number(el.dataset.v); draw(); });
  };
  draw();
  $('#ok').onclick = async () => { S.look = look; await kvSet('look', look); done(); };
}

/* ---------- เริ่มต้นใช้งาน ---------- */
function renderOnboarding() {
  newView();
  const d = { w: '', h: '', a: '', g: '', sex: 'f', chest: '', waist: '', hip: '', days: 3, min: 30, cardio: 0, level: 0 };
  const inp = (label, key, min, max, req) => `<label>${label}<input name="${key}" type="number" step="0.1" min="${min}" max="${max}" ${req ? 'required' : ''} value="${d[key]}"></label>`;
  const pick = (title, key, names, values) => `<div class="col"><h2>${title}</h2><div class="row" style="flex-wrap:wrap;gap:4px">${names.map((n, i) => `<button type="button" class="grow ${d[key] === values[i] ? 'on' : ''}" data-q="${key}" data-v="${values[i]}">${n}</button>`).join('')}</div></div>`;
  const step1 = () => {
    page(`${header('มารู้จักกันก่อน', 'ขั้นที่ 1 จาก 3 · ข้อมูลสุขภาพ', null, false)}<form id="f1" class="col" style="gap:12px">
      <div class="grid">${inp('น้ำหนัก (กก.)', 'w', 25, 300, true)}${inp('ส่วนสูง (ซม.)', 'h', 100, 250, true)}${inp('อายุ (ปี)', 'a', 10, 100, true)}${inp('น้ำหนักเป้าหมาย', 'g', 25, 300)}</div>
      <label>เพศกำเนิด (ใช้คำนวณพลังงาน)<select name="sex"><option value="f">หญิง</option><option value="m">ชาย</option></select></label>
      <h2>สัดส่วน (นิ้ว) <span class="tiny">ไม่รู้ก็ข้ามได้</span></h2><div class="grid" style="--n:3">${inp('รอบอก', 'chest', 12, 98)}${inp('รอบเอว', 'waist', 12, 98)}${inp('สะโพก', 'hip', 12, 98)}</div>
      <button class="pri">ถัดไป</button></form>`);
    $('#f1').elements.sex.value = d.sex;
    $('#f1').onsubmit = (e) => { e.preventDefault(); Object.assign(d, Object.fromEntries(new FormData(e.target))); step2(); };
  };
  const step2 = () => {
    page(`${header('ออกกำลังกายยังไงดี', 'ขั้นที่ 2 จาก 3', null, false)}
      ${pick('สัปดาห์ละกี่วัน', 'days', ['1', '2', '3', '4', '5', '6'], [1, 2, 3, 4, 5, 6])}${pick('ครั้งละกี่นาที', 'min', ['20', '30', '45', '60'], [20, 30, 45, 60])}${pick('คาร์ดิโอที่ชอบ', 'cardio', ['เดิน', 'วิ่ง', 'ปั่นจักรยาน', 'ว่ายน้ำ', 'เต้น'], [0, 1, 2, 3, 4])}
      <div class="grid"><button id="b">ย้อนกลับ</button><button class="pri" id="n">สร้างตัวละคร</button></div>`);
    on('[data-q]', (el) => { d[el.dataset.q] = Number(el.dataset.v); step2(); });
    $('#b').onclick = step1;
    $('#n').onclick = save;
  };
  const save = async () => {
    const w = Number(d.w), g = Number(d.g) || w;
    const row = { user_id: S.user.id, weight: w, height: Number(d.h), age: Math.round(Number(d.a)), sex: d.sex, activity: d.days >= 5 ? 1.725 : d.days >= 3 ? 1.55 : 1.375, goal: g < w ? -300 : g > w ? 300 : 0, waist: toCm(Number(d.waist)) };
    S.body = await q(db.from('body').upsert(row).select().single());
    S.extra = { goalW: g, chest: toCm(Number(d.chest)), hip: toCm(Number(d.hip)) };
    await kvSet('extra', S.extra);
    await kvSet('workout', { days: d.days, min: d.min, cardio: d.cardio });
    renderCreator(() => go('workout'));
  };
  step1();
}

/* ---------- ฉัน ---------- */
function renderMe() {
  newView();
  page(`${header(esc(S.me.username), 'ร่างกายและเป้าหมาย', 'home', false)}
    <div class="card center">${avatar(90)}<button id="dress">แต่งตัวละคร</button></div>
    ${bodyForm()}
    <div class="card">
      <label class="check"><input type="checkbox" id="dark" ${prefs.dark ? 'checked' : ''}>โหมดมืด</label>
      <label class="check"><input type="checkbox" id="xmas" ${prefs.xmas ? 'checked' : ''}>ธีมคริสต์มาส</label>
    </div>
    ${S.me.is_owner ? '<button class="pri" id="friends">ใครใช้แอปบ้าง</button>' : ''}
    <button data-back="remind">ตั้งเวลาแจ้งเตือน</button>
    <button id="how">วิธีเอาแอปไว้หน้าจอโฮม</button>
    <button id="watch">ดูคลิปแนะนำ</button>
    <button id="refs">ที่มาของตัวเลข</button>
    <button id="out">ออกจากระบบ</button>
    <button class="link" id="del">ลบบัญชีและข้อมูลทั้งหมด</button>`);
  bindBody(renderMe);
  $('#dress').onclick = () => renderCreator(renderMe);
  $('#dark').onchange = (e) => { prefs.dark = e.target.checked; applyTheme(); };
  $('#xmas').onchange = (e) => { prefs.xmas = e.target.checked; applyTheme(); };
  if ($('#friends')) $('#friends').onclick = renderFriends;
  $('#refs').onclick = () => go('refs');
  $('#how').onclick = () => renderInstall(renderMe);
  $('#watch').onclick = () => { const back = () => go('me'); renderIntro(back, back); };
  $('#out').onclick = async () => { await pushOff().catch(() => {}); await db.auth.signOut(); location.reload(); };
  $('#del').onclick = async () => {
    if (!confirm('ลบบัญชีและข้อมูลทั้งหมดถาวร กู้คืนไม่ได้ ยืนยันไหม')) return;
    await q(db.rpc('delete_me'));
    await db.auth.signOut();
    location.reload();
  };
}

// เติมไฟ: เข้ามาบันทึกอาหารติดกันทุกวัน ไฟยิ่งลุก · วันนี้ยังไม่จดไม่เป็นไร ไฟดับเมื่อขาดทั้งวัน
const FIRE_STEPS = [[0, 'ยังไม่มีไฟ', 'จดมื้อแรกเพื่อจุดไฟ'], [1, 'ไฟเริ่มติด', 'จดต่อเนื่องถึง 3 วัน ไฟจะลุกขึ้น'], [3, 'ไฟกำลังลุก', 'ถึง 7 วัน ไฟจะลุกแรง'], [7, 'ไฟลุกแรง', 'ถึง 14 วัน ไฟจะโชน'], [14, 'ไฟโชน', 'ถึง 30 วัน ไฟจะเป็นสีเหลือง'], [30, 'ไฟสีเหลือง', 'ถึง 60 วัน ไฟจะเป็นสีเขียว'], [60, 'ไฟสีเขียว', 'ถึง 90 วัน ไฟจะเป็นสีฟ้า'], [90, 'ไฟสีฟ้า', 'ถึง 120 วัน ไฟจะเป็นสีม่วง'], [120, 'ไฟสีม่วง', 'ถึง 300 วัน ไฟจะเป็นสายรุ้ง'], [300, 'ไฟสายรุ้ง', 'ไฟสูงสุดแล้ว รักษาไว้นะ']];
// สีไฟต่อระดับ: [หมุนสี (องศา), แถบ] · 30 เหลือง 60 เขียว 90 ฟ้า 120 ม่วง 300 สายรุ้ง (หมุนสีวนเอง)
const FIRE_HUE = { 5: [32, 'linear-gradient(90deg,#FFD23F,#F6A623)'], 6: [105, 'linear-gradient(90deg,#8BD450,#2E9E4F)'], 7: [200, 'linear-gradient(90deg,#4FC3F7,#2B6FD6)'], 8: [265, 'linear-gradient(90deg,#B07CF0,#7A3FC8)'], 9: [0, 'linear-gradient(90deg,#FF4D4D,#FFD23F,#4CD964,#3FA7FF,#B07CF0)'] };
async function drawFire() {
  const box = $('#fire');
  if (!box) return;
  const view = S.view, t = today();
  const months = [t.slice(0, 7)];
  for (let i = 0; i < 3; i++) months.push(addDays(months[i] + '-01', -1).slice(0, 7));
  const [rows, ...ws] = await Promise.all([q(mine('food_logs', 'day').gte('day', addDays(t, -400))), ...months.map((m) => kvGet('weight:' + m, {}).catch(() => ({})))]);
  if (view !== S.view || !$('#fire')) return;
  const days = new Set(rows.map((x) => x.day)), doneToday = days.has(t);
  const wdays = new Set(Object.entries(Object.assign({}, ...ws)).filter(([, v]) => v).map(([d]) => d));
  const longest = (set) => { let best = 0, run = 0; [...set].sort().forEach((x, i, a) => { run = i && addDays(a[i - 1], 1) === x ? run + 1 : 1; best = Math.max(best, run); }); return best; };
  let streak = 0, d = doneToday ? t : addDays(t, -1);
  while (days.has(d)) { streak++; d = addDays(d, -1); }
  const best = longest(days), bestW = longest(wdays);
  const lv = FIRE_STEPS.reduce((a, x, i) => (streak >= x[0] ? i : a), 0), step = FIRE_STEPS[lv], next = FIRE_STEPS[lv + 1];
  const frac = next ? (streak - step[0]) / (next[0] - step[0]) : 1, hue = FIRE_HUE[lv];
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday(t), i));
  const sub = !streak ? step[2] : doneToday ? `วันนี้เติมไฟแล้ว · ${step[2]}` : 'วันนี้ยังไม่ได้เติมไฟ จดมื้อเดียวก็พอ ไม่งั้นไฟจะดับ';
  const ring = (x, i) => { const on = days.has(x), now = x === t; return `<div class="col center" style="gap:4px;flex:1;min-width:0"><span aria-label="${x}: ${on ? 'จดแล้ว' : 'ยังไม่จด'}" style="width:40px;height:40px;border-radius:50%;box-sizing:border-box;border:5px solid ${on ? '#E8833A' : 'var(--line)'};background:${on ? '#FFF1E4' : 'transparent'};display:flex;align-items:center;justify-content:center;font-size:${on ? 17 : 13}px;font-weight:600;color:${now ? '#D6313D' : 'var(--mute)'}">${on ? '🔥' : WD[i]}</span><span class="tiny" style="${now ? 'color:#D6313D;font-weight:700' : ''}">${at(x).getDate()}</span></div>`; };
  box.innerHTML = `<h2 style="margin:0 0 8px">สถิติบันทึกต่อเนื่อง</h2>
    <div class="row" style="gap:10px;align-items:flex-end"><span class="${streak ? 'flame' : ''}${lv === 9 ? ' rainbow' : ''}" style="font-size:44px;line-height:1;${!streak ? 'filter:grayscale(1);opacity:.45' : hue && lv !== 9 ? `filter:hue-rotate(${hue[0]}deg) saturate(1.2)` : ''}" aria-hidden="true">🔥</span><b style="font-size:40px;line-height:1">${num(streak)}</b><span style="padding-bottom:4px">วัน</span><span class="tiny grow" style="text-align:right;padding-bottom:6px">${step[1]}</span></div>
    <div class="bar" style="width:100%;height:8px;margin:8px 0 4px"><i style="width:${Math.max(4, Math.round(frac * 100))}%;background:${hue ? hue[1] : 'linear-gradient(90deg,#F6A623,#D6313D)'}"></i></div>
    <span class="tiny">${sub}</span>
    <div class="grid" style="--n:2;margin:12px 0 8px"><div class="col center" style="gap:0"><b style="font-size:20px">${num(best)} วัน</b><span class="tiny">บันทึกอาหารนานที่สุด</span></div><div class="col center" style="gap:0"><b style="font-size:20px">${num(bestW)} วัน</b><span class="tiny">บันทึกน้ำหนักนานที่สุด</span></div></div>
    <div class="row" style="gap:2px;border-top:1.5px solid var(--line);padding-top:10px">${week.map(ring).join('')}</div>`;
  box.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); box.click(); } };
  box.onclick = () => { if (!doneToday) { const b = $('#add'); if (b) b.click(); } else { S.day = t; go('diary'); } };
}

async function renderFriends() {
  const list = (await q(db.from('profiles').select('username, created_at, last_seen, id').order('last_seen', { ascending: false }))).filter((p) => p.id !== S.user.id);
  const date = (v) => new Date(v).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
  newView();
  page(`<button class="link" id="back">‹ ฉัน</button><h1>ใครใช้แอปบ้าง</h1><span class="mute">${list.length} คน · วันนี้เข้า ${list.filter((p) => p.last_seen === today()).length} คน</span>
    ${list.map((p) => `<div class="card"><b>${esc(p.username)}</b><span class="mute">สมัคร ${date(p.created_at)} · เข้าล่าสุด ${date(p.last_seen)}</span></div>`).join('')}`);
  $('#back').onclick = renderMe;
}

/* ---------- โครงหลัก ---------- */
const SCREENS = {
  home: renderHome, diary: renderDiary, library: renderLibrary, me: renderMe,
  plan: () => renderPlan(), health: () => renderHealth(), workout: () => renderWorkout(), exercise: () => renderExercise(),
  fasting: () => renderFasting(), period: () => renderPeriod(), bowel: () => renderBowel(), body: () => renderBody(), refs: () => renderRefs(),
  progress: () => renderProgress(), goals: () => renderGoals(), recipes: () => renderRecipes(), remind: () => renderRemind(),
};
const NAV = [['library', 'book', 'คลังอาหาร'], ['diary', 'log', 'บันทึก'], ['home', 'home', 'หน้าหลัก'], ['health', 'heart', 'สุขภาพ'], ['plan', 'cal', 'วางแผน']];
const UNDER_HEALTH = ['progress', 'workout', 'exercise', 'fasting', 'period', 'bowel', 'body'];
function drawNav() {
  const cur = UNDER_HEALTH.includes(S.tab) ? 'health' : S.tab === 'recipes' ? 'library' : S.tab;
  $('#nav').hidden = false;
  $('#nav').innerHTML = NAV.map(([k, i, t]) => (k === 'home'
    ? `<button data-tab="${k}" class="home"><span class="orb">${ui(i, 34)}</span>${t}</button>`
    : `<button data-tab="${k}" class="${k === cur ? 'on' : ''}">${ui(i)}<span>${t}</span></button>`)).join('');
  on('[data-tab]', (el) => { S.day = today(); go(el.dataset.tab); });
}
function go(tab) {
  S.tab = tab;
  drawNav();
  window.scrollTo(0, 0);
  SCREENS[tab]();
}
// ปุ่มย้อนกลับและปุ่มโปรไฟล์บนหัวทุกหน้า
document.addEventListener('click', (e) => { const b = e.target.closest('[data-back]'); if (b) go(b.dataset.back); });
async function start(user, skipIntro = false) {
  S.user = user;
  // ถามฐานข้อมูลรอบเดียว (เดิมต่อกันหลายรอบ ทำให้เปิดแอปช้า)
  q(db.from('profiles').update({ last_seen: today() }).eq('id', user.id)).catch(() => {});
  const [me, hidden, myNU, myServ, body, own, extra, look, diet, myPF, added, seenIntro] = await Promise.all([q(db.from('profiles').select('*').eq('id', user.id).single()), kvGet('hidden', []), kvGet('mynu', {}), kvGet('myserv', {}), q(mine('body')), q(mine('foods').order('id')), kvGet('extra', {}), kvGet('look', null), kvGet('diet', { lift: false }), kvGet('myfoods', {}), kvGet('added', {}), skipIntro ? true : kvGet('intro', false)]);
  S.me = me;
  [S.hidden, S.myNU, S.myServ] = [hidden, myNU, myServ];
  S.myPF = myPF;
  S.added = added;
  loadShared();
  S.pics = {};
  S.diet = diet;
  S.body = body[0] || null;
  S.own = own;
  loadPics().catch(() => {});
  S.extra = extra;
  S.look = look;
  $('#nav').hidden = true;
  if (!skipIntro && !seenIntro) return renderIntro(async () => { await kvSet('intro', true); await start(user, true); });
  if (!S.body) return renderOnboarding();
  if (!S.look) return renderCreator(() => go('home'));
  go('home');
}
async function boot() {
  applyTheme();
  if (!CONFIG.url || !CONFIG.key) {
    $('#app').innerHTML = '<div class="card center"><h2>ยังไม่ได้ตั้งค่า</h2><span class="mute">ใส่ Project URL และ Publishable key ในไฟล์ config.js</span></div>';
    return;
  }
  if (!window.supabase) { $('#app').innerHTML = '<p class="center">โหลดระบบไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วเปิดใหม่</p>'; return; }
  db = window.supabase.createClient(CONFIG.url, CONFIG.key);
  const { data } = await db.auth.getSession();
  if (data.session) await start(data.session.user).catch(async () => { await db.auth.signOut(); renderAuth(); });
  else renderAuth();
}
boot();
