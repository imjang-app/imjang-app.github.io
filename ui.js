'use strict';
const MEALS = ['เช้า', 'กลางวัน', 'เย็น', 'ว่าง'];
const MEALPIC = ['egg', 'rice', 'soup', 'banana'];
const WD = ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา'];
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const on = (sel, fn, ev = 'onclick') => $$(sel).forEach((el) => { el[ev] = (e) => fn(el, e); });
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = (s) => new Date(s + 'T00:00');
const today = () => iso(new Date());
const addDays = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
const monday = (s) => addDays(s, -((at(s).getDay() + 6) % 7));
const thDate = (s, o = { day: 'numeric', month: 'short' }) => at(s).toLocaleDateString('th-TH', o);
const num = (v) => Math.round(v).toLocaleString('th-TH');
const toIn = (cm) => (cm ? Math.round((cm / 2.54) * 10) / 10 : '');
const toCm = (i) => (i ? Math.round(i * 254) / 100 : null);

let db = null;
const S = { user: null, me: null, body: null, extra: {}, look: null, tab: 'home', day: today(), view: 0, signup: false, own: [], diet: {}, cat: -1 };

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { t.hidden = true; }, 3500);
}
// ทุกคำขอไปฐานข้อมูลผ่านตรงนี้ ถ้าพลาดจะแจ้งบนจอ
async function q(query) {
  const { data, error } = await query;
  if (error) { toast('ไม่สำเร็จ: ' + error.message); throw error; }
  return data;
}
const mine = (table, cols = '*') => db.from(table).select(cols).eq('user_id', S.user.id);
// ข้อมูลส่วนตัวทั่วไป เก็บเป็นคู่ key/value ของตัวเองเท่านั้น
async function kvGet(key, fallback) {
  const rows = await q(mine('kv').eq('key', key));
  return rows[0] ? rows[0].value : fallback;
}
const kvSet = (key, value) => q(db.from('kv').upsert({ user_id: S.user.id, key, value }));

/* ---------- หน้าจอ ---------- */
let timer = null;
function newView() { clearInterval(timer); return ++S.view; }
function page(html) {
  $('#app').innerHTML = `<div class="deco lights">${DECO.replace(/^<div[^>]*>|<\/div>$/g, '')}</div>${html}<div class="deco scene">${SCENE.replace(/^<div class="deco"[^>]*>|<\/div>$/g, '')}</div>`;
}
const ui = (name, size = 22) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${UI[name]}</svg>`;
function header(title, sub = '', back = null, profile = true) {
  return `<div class="between"><div class="row">${back ? `<button class="plain" data-back="${back}" aria-label="ย้อนกลับ">${ui('back')}</button>` : ''}<div><div class="row" style="gap:6px"><h1>${title}</h1><span class="deco">${XHAT}</span></div><div class="mute">${sub}</div></div></div>${profile ? `<div class="row" style="gap:8px"><button data-reload aria-label="รีเฟรช" style="width:44px;padding:0;border:0;background:var(--soft);color:var(--acc);font-size:22px">↻</button><button data-back="me" aria-label="โปรไฟล์และการตั้งค่า" style="width:44px;padding:0;border:0;background:var(--soft);color:var(--acc)">${ui('user')}</button></div>` : ''}</div>`;
}
if (location.hostname.endsWith('.netlify.app')) document.documentElement.classList.add('netlify');
// ตอนเปิดจากหน้าจอโฮมไม่มีปุ่มรีเฟรชของเบราว์เซอร์ จึงมีให้ในแอป
// โหลดใหม่จริง: เบราว์เซอร์จำไฟล์ไว้ 10 นาที ถ้า reload เฉย ๆ อาจได้แอปเวอร์ชันเก่า
async function freshReload() {
  const urls = [location.href, ...$$('script[src], link[rel="stylesheet"]').map((el) => el.src || el.href)].filter((u) => u.startsWith(location.origin));
  const all = Promise.all(urls.map((u) => fetch(u, { cache: 'reload' }).catch(() => {})));
  await Promise.race([all, new Promise((r) => setTimeout(r, 6000))]);
  location.reload();
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-reload]')) { toast('กำลังโหลดเวอร์ชันล่าสุด…'); freshReload(); } });
// กลับเข้ามาหลังพักไว้นานกว่า 30 นาที ให้โหลดใหม่เอง (ได้ของล่าสุดและวันที่ถูกต้อง)
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > 30 * 60 * 1000) freshReload();
});
function svg(inner, size, plate = true) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 100 100" style="flex-shrink:0">${plate ? '<circle cx="50" cy="50" r="48" fill="#FFE7C2"/>' : ''}<g stroke="${ICON_LINE}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
}
const pic = (k, size) => svg(ICONS[k] || ICONS.smile, size);
const icon = (f, size) => `<span class="ic">${pic(f.i, size)}${f.g ? `<span class="bd">${svg(BADGES[f.g], Math.round(size / 2))}</span>` : ''}</span>`;
function ring(size, fraction, color, big, small) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 190 190" role="img" aria-label="${big} ${small}" style="flex-shrink:0"><circle cx="95" cy="95" r="82" fill="none" style="stroke:var(--line)" stroke-width="18"/><circle cx="95" cy="95" r="82" fill="none" style="stroke:${color}" stroke-width="18" stroke-linecap="round" stroke-dasharray="${Math.max(0.1, 515 * Math.min(1, fraction))} 600" transform="rotate(-90 95 95)"/><text x="95" y="100" text-anchor="middle" style="fill:var(--ink)" font-size="38" font-weight="600">${big}</text><text x="95" y="128" text-anchor="middle" style="fill:var(--mute)" font-size="16">${small}</text></svg>`;
}

/* ---------- ธีม ---------- */
const prefs = JSON.parse(localStorage.getItem('prefs') || '{"dark":false,"xmas":true}');
function applyTheme() {
  document.documentElement.classList.toggle('dark', prefs.dark);
  document.documentElement.classList.toggle('xmas', prefs.xmas);
  localStorage.setItem('prefs', JSON.stringify(prefs));
}

/* ---------- ตัวละคร ---------- */
const DEFAULT_LOOK = { skin: 1, style: 1, hairc: 0, shirt: 0, bottom: 0, bcol: 0, hat: 6, face: 0, neck: 0, back: 0, hand: 0 };
function avatar(width, look = S.look || DEFAULT_LOOK) {
  const c = { ...DEFAULT_LOOK, ...look };
  const b0 = S.body, x = S.extra;
  let p = 0.6;
  if (b0) p = b0.waist ? (0.65 - b0.waist / b0.height) / 0.25 : (30 - b0.weight / (b0.height / 100) ** 2) / 12;
  const P = Math.max(0, Math.min(1, p));
  const b = 22 + 20 * (1 - P);
  const sh = 21 + 7 * (1 - P) + (x.chest ? (x.chest - 86) * 0.2 : 0);
  const arm = 12 + 7 * (1 - P) + (x.arm ? (x.arm - 27) * 0.4 : 0);
  const leg = 15 + 8 * (1 - P) + (x.thigh ? (x.thigh - 52) * 0.3 : 0);
  const hb = b + (x.hip ? (x.hip - 94) * 0.2 : 0);
  const skin = SKIN[c.skin], hair = HAIRC[c.hairc], shirt = SHIRT[c.shirt];
  const bcolor = c.bottom === 4 ? shirt : BOTTOM[c.bcol];
  const lx = 80 - b * 0.45, rx = 80 + b * 0.45, w = hb - 3;
  const top = `M${80 - w} 152H${80 + w}`;
  const pants = (end) => `${top}L${rx + leg / 2 + 3} ${end}H${rx - leg / 2 - 3}L80 172L${lx + leg / 2 + 3} ${end}H${lx - leg / 2 - 3}Z`;
  const skirt = (end, f) => `${top}L${80 + hb + f} ${end}Q80 ${end + 10} ${80 - hb - f} ${end}Z`;
  const shorts = [pants(180), pants(198), skirt(184, 10), skirt(199, 12), skirt(192, 16)][c.bottom];
  const torso = `M${80 - sh} 110Q80 100 ${80 + sh} 110C${80 + b + 5} 124 ${80 + b} 148 ${80 + b - 3} 160Q80 168 ${80 - b + 3} 160C${80 - b} 148 ${80 - b - 5} 124 ${80 - sh} 110Z`;
  const o = 'stroke="#4A2C14" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  const limb = (d, wd, col) => `<path d="${d}" fill="none" stroke="#4A2C14" stroke-width="${wd + 6}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${wd}" stroke-linecap="round"/>`;
  const item = (k) => (c[k] ? ITEMS[k][2][c[k] - 1][1] : '');
  const hp = `fill="${hair}" ${o}`;
  let s = `<ellipse cx="80" cy="212" rx="46" ry="6" fill="#4A2C14" opacity=".15"/>${item('back')}`;
  if (c.style === 1) s += `<path d="M30 70C26 18 60 12 80 12C104 12 134 20 130 70L134 100Q118 112 106 100L54 100Q42 112 26 100Z" ${hp}/>`;
  if (c.style === 2) s += `<path d="M30 66C24 18 60 10 80 10C106 10 136 20 130 66L142 152Q122 166 110 146L50 146Q38 166 18 152Z" ${hp}/>`;
  if (c.style === 3) s += `<circle cx="80" cy="18" r="17" ${hp}/>`;
  s += limb(`M${lx} 170L${lx} 200`, leg, skin) + limb(`M${rx} 170L${rx} 200`, leg, skin);
  s += `<ellipse cx="${lx - 2}" cy="206" rx="14" ry="8" fill="#FFFDF7" ${o}/><ellipse cx="${rx + 2}" cy="206" rx="14" ry="8" fill="#FFFDF7" ${o}/>`;
  s += limb(`M${80 - sh + 2} 116L${80 - b - 14} 150`, arm, skin) + limb(`M${80 + sh - 2} 116L${80 + b + 14} 150`, arm, skin);
  s += `<path d="${shorts}" fill="${bcolor}" ${o}/><path d="${torso}" fill="${shirt}" ${o}/>`;
  s += `<ellipse cx="80" cy="64" rx="${Math.round(43 + 6 * (1 - P))}" ry="43" fill="${skin}" ${o}/>`;
  s += '<circle cx="64" cy="70" r="4.5" fill="#4A2C14"/><circle cx="96" cy="70" r="4.5" fill="#4A2C14"/><circle cx="65.5" cy="68.5" r="1.5" fill="#FFF"/><circle cx="97.5" cy="68.5" r="1.5" fill="#FFF"/>';
  s += `<ellipse cx="53" cy="82" rx="8" ry="5" fill="#FF9C8A" opacity=".8"/><ellipse cx="107" cy="82" rx="8" ry="5" fill="#FF9C8A" opacity=".8"/><path d="M70 82q10 10 20 0" fill="none" ${o}/>`;
  if (c.style === 0) s += `<path d="M36 66C28 26 56 14 82 14C112 14 134 34 124 66C114 60 100 50 92 36C80 54 60 62 36 66Z" ${hp}/>`;
  if (c.style >= 1 && c.style <= 3) s += `<path d="M37 62C38 30 58 20 80 20C104 20 122 32 123 62C108 60 96 50 90 38C78 54 58 62 37 62Z" ${hp}/>`;
  if (c.style === 4) s += `<g ${hp}>${[[42, 52], [48, 34], [65, 22], [85, 20], [104, 28], [117, 44], [121, 62]].map(([px, py]) => `<circle cx="${px}" cy="${py}" r="15"/>`).join('')}</g>`;
  s += item('neck') + item('face') + item('hat') + (c.hand ? `<g transform="translate(${80 + b + 14} 150)">${item('hand')}</g>` : '');
  return `<svg role="img" aria-label="ตัวละครของฉัน" width="${width}" height="${Math.round((width * 220) / 160)}" viewBox="0 0 160 220" style="flex-shrink:0">${s}</svg>`;
}
// มีเวอร์ชันใหม่บนเว็บ → เด้งปุ่มให้กดอัปเดต (ไม่รีโหลดเอง เพราะอาจกรอกอะไรค้างอยู่)
(() => {
  const files = () => $$('script[src], link[rel="stylesheet"]').map((el) => el.src || el.href).filter((u) => u.startsWith(location.origin));
  const read = (cache) => Promise.all(files().map(async (u) => {
    const r = await fetch(u, { cache });
    if (!r.ok) throw new Error(r.status);
    return r.text();
  }));
  let mine = null, busy = false;
  async function check() {
    if (busy || !mine || document.hidden || $('#newver')) return;
    busy = true;
    try {
      const [had, now] = [await mine, await read('no-cache')];
      if (had && now.some((t, i) => t !== had[i]) && !$('#newver')) {
        const bar = document.createElement('div');
        bar.id = 'newver';
        bar.setAttribute('role', 'status');
        bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:900;max-width:420px;margin:auto;display:flex;align-items:center;gap:10px;padding:10px 10px 10px 16px;border-radius:26px;background:var(--card);border:2.5px solid var(--acc);box-shadow:0 4px 0 var(--acc)';
        bar.innerHTML = '<b style="flex:1;font-size:14px">มีของใหม่ในอิ่มจัง</b><button type="button" class="pri" style="flex:0 0 auto;padding:0 16px">อัปเดตเลย</button>';
        bar.querySelector('button').onclick = (e) => { e.target.disabled = true; e.target.textContent = 'กำลังอัปเดต…'; freshReload(); };
        document.body.appendChild(bar);
      }
    } catch { /* ออฟไลน์: ไว้เช็กรอบหน้า */ }
    busy = false;
  }
  addEventListener('load', () => {
    // force-cache = เนื้อไฟล์ชุดเดียวกับที่หน้านี้เพิ่งโหลดมาใช้
    mine = read('force-cache').catch(() => { mine = null; return null; });
    mine.then(() => setTimeout(check, 1500));
  });
  document.addEventListener('visibilitychange', check);
  setInterval(check, 3 * 60 * 1000);
})();
