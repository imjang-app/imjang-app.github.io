'use strict';
// แผนอาหาร และหน้ากลุ่มสุขภาพ

/* ---------- วางแผนอาหาร ---------- */
const P = { view: 'week', month: null, budget: '', avoid: '', paste: '', clean: true };
// เมนูในแอปที่นับว่าคลีน: ต้ม นึ่ง ย่าง น้ำมันน้อย ไม่ทอด ไม่หวาน
const CLEAN = ['กะเพราคลีน', 'ก๋วยเตี๋ยวน้ำใสหมู', 'สุกี้น้ำ', 'ข้าวต้มปลา', 'แกงส้มผักรวม', 'แกงป่า', 'แกงเลียง', 'ต้มยำน้ำใส', 'ต้มจืดเต้าหู้หมูสับ', 'ซุปฟัก', 'ยำทูน่า', 'สลัดอกไก่', 'อกไก่ย่าง', 'ปลาเผา', 'ปลานึ่งมะนาว', 'ผัดผักรวม', 'ไข่ต้ม', 'ไข่ตุ๋น', 'กล้วยน้ำว้า', 'กล้วยหอม', 'แตงโม', 'ฝรั่ง', 'ส้ม', 'อะโวคาโด', 'น้ำเปล่า', 'กาแฟดำ', 'น้ำมะพร้าว', 'นมจืด'];
const EMPTY_DAY = () => ['', '', '', ''];
// เมนูที่ AI คิดเอง (ไม่อยู่ในคลัง) เก็บเป็น "ชื่อ|แคล"
const freeOf = (s) => { const m = /^(.+)\|(\d{1,5})$/.exec(s || ''); return m ? { n: m[1], k: Number(m[2]) } : null; };
const planName = (s) => freeOf(s)?.n || s;
async function renderPlan(mode = 'browse', slot = 0) {
  const v = newView();
  const day = S.day;
  const month = day.slice(0, 7);
  const weekDays = WD.map((_, i) => addDays(monday(day), i));
  const months = [...new Set([month, ...weekDays.map((d) => d.slice(0, 7)), addDays(day, 1).slice(0, 7)])];
  const data = {};
  for (const m of months) data[m] = await kvGet('plan:' + m, {});
  if (v !== S.view) return;
  const get = (d) => data[d.slice(0, 7)]?.[d] || EMPTY_DAY();
  const save = async (d, slots) => { const m = d.slice(0, 7); data[m][d] = slots; await kvSet('plan:' + m, data[m]); };
  const kcal = (name) => freeOf(name)?.k ?? (allFoods().find((f) => f.n === name)?.k || 0);
  const goal = target(S.body);

  if (mode === 'pick') {
    page(`${header('เลือกเมนู', thDate(day) + ' · มื้อ' + MEALS[slot], null, false)}<button class="link" id="close">‹ แผนอาหาร</button>
      <input id="s" type="search" placeholder="ค้นหาเมนู" aria-label="ค้นหาเมนู"><div id="res" class="col"></div>`);
    $('#close').onclick = () => renderPlan();
    const show = () => {
      const text = $('#s').value.trim();
      const list = allFoods().filter((f) => f.n.includes(text)).slice(0, 40);
      $('#res').innerHTML = list.map((f, i) => `<button class="card row left" data-i="${i}" style="flex-direction:row">${icon(f, 40)}<span class="grow">${esc(f.n)}</span><span class="acc">${num(f.k)}</span></button>`).join('') || '<span class="mute">ไม่พบ</span>';
      on('[data-i]', async (el) => { const a = get(day).slice(); a[slot] = list[el.dataset.i].n; await save(day, a); renderPlan(); });
    };
    $('#s').oninput = show;
    return show();
  }
  if (mode === 'ai') return renderAi(day, goal, get, save);

  const slots = get(day);
  // ปุ่มบันทึกว่ากิน: เฉพาะวันนี้และวันที่ผ่านมา · มื้อที่มีเมนูนี้ในไดอารี่แล้วขึ้นว่ากินแล้ว
  const past = day <= today();
  const eaten = past && slots.some(Boolean) ? await q(mine('food_logs').eq('day', day)) : [];
  if (v !== S.view) return;
  const wasEaten = (name, i) => eaten.some((l) => l.name === name && Number(l.meal) === i);
  const logBtn = (name, i) => {
    if (!past || !(freeOf(name) || allFoods().some((f) => f.n === name))) return '';
    return wasEaten(planName(name), i)
      ? '<span class="acc" style="flex:0 0 auto;font-size:13px;font-weight:700;padding:0 4px">✓ กินแล้ว</span>'
      : `<button class="pri" data-eat="${i}" aria-label="บันทึกว่ากิน ${esc(planName(name))}" style="flex:0 0 auto;width:auto;min-height:44px;padding:0 14px;font-size:14px">บันทึก</button>`;
  };
  const total = slots.reduce((a, n) => a + kcal(n), 0);
  const first = day.slice(0, 8) + '01';
  const inMonth = new Date(at(day).getFullYear(), at(day).getMonth() + 1, 0).getDate();
  const days = P.view === 'week' ? weekDays : Array.from({ length: inMonth }, (_, i) => addDays(first, i));
  const lead = P.view === 'week' ? 0 : (at(first).getDay() + 6) % 7;
  const planned = weekDays.filter((d) => get(d).some(Boolean)).length;
  page(`${header('แผนอาหาร', thDate(day, { month: 'long', year: 'numeric' }) + ' · เป้า ' + num(goal) + ' kcal ต่อวัน')}
    <div class="seg"><button data-view="week" class="${P.view === 'week' ? 'on' : ''}">สัปดาห์นี้</button><button data-view="month" class="${P.view === 'month' ? 'on' : ''}">ทั้งเดือน</button></div>
    <div class="between"><button id="prev" aria-label="ก่อนหน้า">‹</button><span class="mute">${P.view === 'week' ? thDate(weekDays[0]) + ' – ' + thDate(weekDays[6]) : thDate(day, { month: 'long' })}</span><button id="next" aria-label="ถัดไป">›</button></div>
    <div class="cal">${WD.map((w) => `<span class="mute">${w}</span>`).join('')}${'<span></span>'.repeat(lead)}${days.map((d) => { const n = get(d).filter(Boolean).length; return `<button data-d="${d}" class="${d === day ? 'sel' : d === today() ? 'today' : ''}" style="${n && d !== day ? 'background:var(--soft)' : ''}">${at(d).getDate()}<span style="font-size:10px">${'•'.repeat(n) || '&nbsp;'}</span></button>`; }).join('')}</div>
    <div class="between"><h2>${thDate(day, { weekday: 'long', day: 'numeric', month: 'short' })}</h2><span class="acc">${num(total)} kcal</span></div>
    ${slots.map((name, i) => `<div class="card row" style="flex-direction:row;padding:4px 10px"><button class="plain grow left" data-slot="${i}" style="min-height:54px">${name ? icon(foodByName(planName(name)), 46) : pic(MEALPIC[i], 46)}<span class="col grow" style="gap:0"><b style="font-size:14px">${name ? esc(planName(name)) : 'ใส่เมนู'}</b><span class="tiny">${MEALS[i]}${name ? ' · ' + num(kcal(name)) + ' kcal' : ''}</span></span></button>${name ? logBtn(name, i) + `<button class="link" data-rm="${i}" aria-label="เอาออก">✕</button>` : ''}</div>`).join('')}
    <div class="mute center">สัปดาห์นี้วางแผนแล้ว ${planned} / 7 วัน · รวม ${num(weekDays.reduce((a, d) => a + get(d).reduce((b, n) => b + kcal(n), 0), 0))} kcal</div>
    <button id="copy">คัดลอกไปวันถัดไป</button><button id="ai" class="pri">ให้ AI คิดเมนู</button>`);
  const move = (dir) => {
    if (P.view === 'week') S.day = addDays(day, dir * 7);
    else { const d = at(first); d.setMonth(d.getMonth() + dir); S.day = iso(d); }
    renderPlan();
  };
  on('[data-view]', (el) => { P.view = el.dataset.view; renderPlan(); });
  $('#prev').onclick = () => move(-1);
  $('#next').onclick = () => move(1);
  on('[data-d]', (el) => { S.day = el.dataset.d; renderPlan(); });
  on('[data-slot]', (el) => renderPlan('pick', Number(el.dataset.slot)));
  on('[data-rm]', async (el) => { const a = slots.slice(); a[el.dataset.rm] = ''; await save(day, a); renderPlan(); });
  on('[data-eat]', async (el) => {
    const i = Number(el.dataset.eat), food = freeOf(slots[i]) ? { n: freeOf(slots[i]).n, k: freeOf(slots[i]).k } : allFoods().find((f) => f.n === slots[i]);
    el.disabled = true;
    try {
      const time = day === today() ? timeNow() : '';
      const logged = await q(db.from('food_logs').insert({ day, meal: i, name: food.n.slice(0, 120), kcal: Math.round(food.k) }).select().single());
      if (food.menu?.protein != null) await noteMacros(logged, [Number(food.menu.protein), Number(food.menu.fat) || 0, food.k]).catch(() => {});
      await noteTime(logged, time).catch(() => {});
      await noteMeal(day, Math.round(food.k), time).catch(() => {});
      toast(`บันทึก ${food.n} เป็นมื้อ${MEALS[i]}แล้ว`);
      renderPlan();
    } catch {
      el.disabled = false;
      toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง');
    }
  });
  $('#copy').onclick = async () => { await save(addDays(day, 1), slots.slice()); toast('คัดลอกไป ' + thDate(addDays(day, 1)) + ' แล้ว'); renderPlan(); };
  $('#ai').onclick = () => renderPlan('ai');
}
// คำสั่งให้ผู้ใช้เอาไปถาม AI ของตัวเอง ไม่ส่งข้อมูลสุขภาพผ่านลิงก์
function renderAi(day, goal, get, save) {
  const prompt = () => `ช่วยคิดเมนูอาหาร 1 วัน แบบที่สั่งเดลิเวอรี่ได้ (Grab, LINE MAN, Foodpanda) หรือซื้อตามร้านทั่วไปในไทย คิดเมนูเองได้เลย ไม่ต้องจำกัดรายการ${P.clean ? ' เน้นแบบคลีนจริง ๆ (ต้ม นึ่ง ย่าง น้ำมันน้อย ไม่ทอด ไม่หวาน โปรตีนสูง ผักเยอะ เช่น สลัดอกไก่ ข้าวกล้องกับปลา/อกไก่ย่าง ต้มจืด ยำ โจ๊ก/ข้าวต้ม ผลไม้ นมจืด หรือร้านคลีนในแอปเดลิเวอรี่)' : ''} รวมประมาณ ${goal} kcal${P.budget.trim() ? ' งบ ' + P.budget.trim() : ''}${P.avoid.trim() ? ' ห้ามใส่ ' + P.avoid.trim() : ''}\nตอบ 4 บรรทัดเท่านั้น ไม่ต้องอธิบาย รูปแบบ (ตัวเลขคือ kcal โดยประมาณของ 1 ที่)\nเช้า: ชื่อเมนู | 400\nกลางวัน: ชื่อเมนู | 600\nเย็น: ชื่อเมนู | 600\nว่าง: ชื่อเมนู | 150`;
  const step = (n, t) => `<div class="row"><span class="num">${n}</span><h2>${t}</h2></div>`;
  page(`${header('ให้ AI คิดเมนู', 'สำหรับ ' + thDate(day), null, false)}<button class="link" id="close">‹ แผนอาหาร</button>
    ${step(1, 'บอกเงื่อนไข')}<div class="seg"><button data-clean="">ทั่วไป</button><button data-clean="1">คลีน</button></div><input id="budget" placeholder="งบต่อวัน เช่น 200 บาท" aria-label="งบต่อวัน" value="${esc(P.budget)}"><input id="avoid" placeholder="ไม่กิน / แพ้ เช่น กุ้ง" aria-label="ไม่กินหรือแพ้" value="${esc(P.avoid)}">
    ${step(2, 'คัดลอกคำสั่ง')}<textarea id="prompt" readonly rows="5" aria-label="คำสั่งสำหรับ AI"></textarea><button class="pri" id="docopy">คัดลอก</button>
    ${step(3, 'เปิด AI แล้ววางคำสั่ง')}<div class="grid" style="--n:3">${[['ChatGPT', 'https://chatgpt.com/'], ['Gemini', 'https://gemini.google.com/'], ['Claude', 'https://claude.ai/new']].map(([t, u]) => `<a class="card center" href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`).join('')}</div>
    ${step(4, 'วางคำตอบกลับมา')}<textarea id="paste" rows="4" placeholder="เช้า: ข้าวมันไก่ | 620&#10;กลางวัน: ..." aria-label="วางคำตอบจาก AI">${esc(P.paste)}</textarea><div id="picks" class="col"></div>
    <span class="tiny">แคลที่ AI บอกเป็นค่าประมาณ ตรวจส่วนผสมและสิ่งที่แพ้เองก่อนสั่งทุกครั้ง</span>`);
  const draw = () => {
    $$('[data-clean]').forEach((b) => b.classList.toggle('on', !!b.dataset.clean === P.clean));
    $('#prompt').value = prompt();
    const picks = [];
    P.paste.split('\n').forEach((line) => {
      const clean = line.replace(/[*#>`]/g, '');
      const i = MEALS.findIndex((m) => clean.includes(m + ':') || clean.includes(m + ' :') || clean.includes(m + '：'));
      if (i < 0 || picks.some((p) => p.i === i)) return;
      const rest = clean.slice(clean.search(/[:：]/) + 1).trim();
      const [namePart, ...kp] = rest.split('|');
      const name = namePart.replace(/\(.*?kcal.*?\)/i, '').trim().slice(0, 40);
      const kc = Number(((kp.join(' ') || rest).match(/(\d{2,5})\s*(?:kcal|แคล)?\s*\)?\s*$/i) || [])[1]);
      const hit = allFoods().filter((f) => name.includes(f.n)).sort((x, y) => y.n.length - x.n.length)[0];
      if (!name) return;
      if (kc > 0 && kc <= 5000) picks.push({ i, name, k: kc, free: !(hit && hit.n === name) });
      else if (hit) picks.push({ i, name: hit.n, k: hit.k, free: false });
    });
    $('#picks').innerHTML = P.paste.trim() ? `<div class="card"><b>อ่านได้ ${picks.length} มื้อ</b>${picks.map((p) => `<div class="between"><span>${MEALS[p.i]} · ${esc(p.name)}</span><span class="acc">${num(p.k)}</span></div>`).join('')}</div>${picks.length ? '<button class="pri" id="apply">ใส่ลงแผน</button>' : ''}` : '';
    if ($('#apply')) $('#apply').onclick = async () => { const a = get(day).slice(); picks.forEach((p) => { a[p.i] = p.free ? p.name.replace(/\|/g, ' ') + '|' + p.k : p.name; }); await save(day, a); P.paste = ''; renderPlan(); };
  };
  ['budget', 'avoid', 'paste'].forEach((k) => { $('#' + k).oninput = (e) => { P[k] = e.target.value; draw(); }; });
  on('[data-clean]', (el) => { P.clean = !!el.dataset.clean; draw(); });
  $('#close').onclick = () => renderPlan();
  $('#docopy').onclick = async () => {
    try { await navigator.clipboard.writeText(prompt()); toast('คัดลอกแล้ว'); } catch { $('#prompt').select(); toast('กดคัดลอกจากกล่องข้อความเอง'); }
  };
  draw();
}

/* ---------- กราฟความก้าวหน้า ---------- */
ICONS.chart = '<path d="M20 22v58h62" fill="none"/><path d="M30 66l16-18 13 9 20-27" fill="none"/>';
function weightChart(points) {
  // points: [[วันที่, กก.]] เรียงจากเก่าไปใหม่
  const values = points.map((p) => p[1]);
  const low = Math.min(...values) - 0.5, high = Math.max(...values) + 0.5;
  const first = at(points[0][0]).getTime(), span = at(points[points.length - 1][0]).getTime() - first;
  const x = (d) => (span ? 36 + ((at(d).getTime() - first) / span) * 272 : 172);
  const y = (v) => 14 + ((high - v) / (high - low)) * 108;
  const line = points.map(([d, v]) => `${x(d).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 320 150" width="100%" role="img" aria-label="กราฟน้ำหนัก">
    ${[high - 0.5, low + 0.5].map((v) => `<line x1="34" x2="312" y1="${y(v)}" y2="${y(v)}" style="stroke:var(--line)" stroke-dasharray="4 4"/><text x="0" y="${y(v) + 4}" font-size="11" style="fill:var(--mute)">${Math.round(v * 10) / 10}</text>`).join('')}
    <polyline points="${line}" fill="none" style="stroke:var(--acc)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${points.map(([d, v]) => `<circle cx="${x(d)}" cy="${y(v)}" r="4" style="fill:var(--acc)"/>`).join('')}
    ${[points[0], points[points.length - 1]].slice(0, span ? 2 : 1).map(([d], i) => `<text x="${x(d)}" y="144" font-size="11" text-anchor="${span ? (i ? 'end' : 'start') : 'middle'}" style="fill:var(--mute)">${thDate(d)}</text>`).join('')}
  </svg>`;
}
async function renderProgress() {
  const v = newView();
  const day = today();
  // น้ำหนัก 3 เดือนล่าสุด
  const months = [day.slice(0, 7)];
  for (let i = 0; i < 2; i++) months.push(addDays(months[i] + '-01', -1).slice(0, 7));
  const [rows, ...logs] = await Promise.all([q(mine('food_logs').gte('day', addDays(day, -6)).lte('day', day)), ...months.map((m) => kvGet('weight:' + m, {}))]);
  if (v !== S.view) return;
  const points = Object.entries(Object.assign({}, ...logs)).sort((a, b) => a[0].localeCompare(b[0]));
  const change = points.length > 1 ? Math.round((points[points.length - 1][1] - points[0][1]) * 10) / 10 : 0;
  const goal = target(S.body);
  const days = Array.from({ length: 7 }, (_, i) => addDays(day, i - 6));
  const kcal = days.map((d) => rows.filter((r) => r.day === d).reduce((a, r) => a + r.kcal, 0));
  const top = Math.max(goal, ...kcal);
  page(`${header('ความก้าวหน้า', 'น้ำหนักและแคลของคุณ', 'health', false)}${trackbar('progress')}
    <div class="card"><div class="between"><h2>น้ำหนัก</h2><span class="acc">${points.length > 1 ? (change === 0 ? 'เท่าเดิม' : (change < 0 ? 'ลดลง ' : 'เพิ่มขึ้น ') + Math.abs(change) + ' กก.') : ''}</span></div>
      ${points.length ? weightChart(points) : '<span class="mute">ยังไม่มีข้อมูล บันทึกน้ำหนักได้ที่หน้าหลัก</span>'}
      ${points.length === 1 ? '<span class="tiny">บันทึกอีกวันจะเห็นเป็นเส้นกราฟ</span>' : ''}</div>
    <div class="card"><div class="between"><h2>แคล 7 วัน</h2><span class="tiny">เป้า ${num(goal)}</span></div>
      <div class="grid" style="--n:7;gap:6px;align-items:end">${days.map((d, i) => `<div class="col center" style="gap:4px"><span class="tiny" style="font-size:10px">${kcal[i] ? num(kcal[i]) : ''}</span><div style="width:100%;height:${Math.max(4, Math.round((kcal[i] / top) * 100))}px;border-radius:6px;background:${kcal[i] > goal ? 'var(--bad)' : 'var(--acc)'}"></div><span class="tiny">${at(d).getDate()}</span></div>`).join('')}</div></div>`);
}

/* ---------- สุขภาพ ---------- */
function trackbar(cur) {
  return `<div class="track">${[['progress', 'chart', 'กราฟ'], ['workout', 'dumbbell', 'ออกกำลัง'], ['fasting', 'moon', 'IF'], ['period', 'drop', 'ประจำเดือน'], ['bowel', 'poo', 'ขับถ่าย'], ['body', 'tape', 'สัดส่วน']].map(([k, i, t]) => `<button data-back="${k}" class="${k === cur ? 'on' : ''}">${pic(i, 44)}<span>${t}</span></button>`).join('')}</div>`;
}
// ก้าวจากแอปสุขภาพของ iPhone: คำสั่งลัด imjangsteps คัดลอกจำนวนก้าววันนี้ แล้วแอปอ่านจากคลิปบอร์ด
function parseSteps(text) {
  const m = /^\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?\s*(?:ก้าว|steps?|count)?\s*$/i.exec(String(text));
  const n = m ? Number(m[1].replace(/,/g, '')) : NaN;
  return n >= 0 && n <= 100000 ? n : null;
}
function parseMinutes(text) {
  const m = /^\s*(\d+(?:\.\d+)?)\s*(?:นาที|min(?:ute)?s?\.?)?\s*$/i.exec(String(text));
  const n = m ? Math.round(Number(m[1])) : NaN;
  return n >= 0 && n <= 600 ? n : null;
}
// ย้อนหลัง: คำสั่งลัดคัดลอกมาบรรทัดละวัน เช่น 2026-12-15=8432 (ปี พ.ศ. ก็รับ)
function parseDays(text, max) {
  const out = {}, oldest = addDays(today(), -60);
  for (const line of String(text).split(/\r?\n/)) {
    const m = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})\s*=\s*(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?/.exec(line);
    if (!m) continue;
    const y = Number(m[1]) - (Number(m[1]) > 2400 ? 543 : 0);
    const d = `${y}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    const n = Math.round(Number(m[4].replace(/,/g, '') + (m[5] || '')));
    if (d < oldest || d > today() || n > max) continue;
    out[d] = (out[d] || 0) + n;
  }
  return Object.keys(out).length ? out : null;
}
async function saveStepDays(days) {
  for (const month of new Set(Object.keys(days).map((d) => d.slice(0, 7)))) {
    const data = await kvGet('health:' + month, {});
    for (const [d, n] of Object.entries(days)) if (d.startsWith(month)) data[d] = { ...(data[d] || {}), steps: n };
    await kvSet('health:' + month, data);
  }
}
const HK_EX = 'จากแอปสุขภาพ';
const isHk = (name) => name === HK_EX || name.endsWith(` (${HK_EX})`);
async function saveHealthExercise(day, minutes) {
  const old = (await q(mine('exercise_logs').eq('day', day))).filter((x) => isHk(x.name));
  const prev = old[0];
  if (minutes) {
    // ดึงซ้ำ: เก็บชื่อกีฬาและ kcal ที่ผู้ใช้แก้ไว้
    const kcal = prev && prev.name !== HK_EX && prev.minutes ? Math.round((prev.kcal * minutes) / prev.minutes) : Math.round((4 * S.body.weight * minutes) / 60);
    await q(db.from('exercise_logs').insert({ day, name: prev ? prev.name : HK_EX, minutes, kcal }));
  }
  for (const x of old) await q(db.from('exercise_logs').delete().eq('id', x.id));
}
const HK = {
  steps: { title: 'ดึงก้าวจากแอปสุขภาพ', run: '1. ดึงก้าววันนี้', shortcut: 'imjangsteps', parse: parseSteps, none: 'ยังไม่มีจำนวนก้าวให้วาง กดปุ่มที่ 1 ก่อน', done: (n) => `บันทึก ${num(n)} ก้าวแล้ว`, note: 'ใช้ได้กับ iPhone',
    setup: ['เปิดแอป <b>คำสั่งลัด</b> แตะ <b>+</b>', 'เพิ่ม <b>ค้นหาตัวอย่างสุขภาพ</b> (Find Health Samples) ประเภท <b>ก้าว</b> (Steps)', 'ตัวกรอง <b>วันที่เริ่มต้น คือวันนี้</b>', 'เพิ่ม <b>คำนวณสถิติ</b> (Calculate Statistics) เลือก <b>ผลรวม</b> (Sum)', 'เพิ่ม <b>คัดลอกไปยังคลิปบอร์ด</b> (Copy to Clipboard)', 'ตั้งชื่อว่า <b>imjangsteps</b> (พิมพ์เล็ก ติดกัน)'] },
  ex: { title: 'ดึงออกกำลังกายจากแอปสุขภาพ', run: '1. ดึงนาทีออกกำลังกายวันนี้', shortcut: 'imjangex', parse: parseMinutes, none: 'ยังไม่มีจำนวนนาทีให้วาง กดปุ่มที่ 1 ก่อน', done: (n) => (n ? `บันทึกออกกำลังกาย ${num(n)} นาทีแล้ว` : 'วันนี้แอปสุขภาพยังไม่มีนาทีออกกำลังกาย'), note: 'ใช้ได้กับ iPhone · แอปสุขภาพมักนับนาทีออกกำลังกายจาก Apple Watch ถ้าไม่มีนาฬิกาอาจได้ 0 · แคลเป็นค่าประมาณ',
    setup: ['เปิดแอป <b>คำสั่งลัด</b> กดค้างที่ <b>imjangsteps</b> แล้วแตะ <b>ทำสำเนา</b> (Duplicate)', 'เปิดอันที่ได้ แตะ <b>Steps</b> เปลี่ยนเป็น <b>Exercise Time</b> (นาทีออกกำลังกาย)', 'เปลี่ยนชื่อเป็น <b>imjangex</b> (พิมพ์เล็ก ติดกัน)', 'กด ▶ ลองหนึ่งครั้ง ถ้าถามสิทธิ์ให้กดอนุญาต'] },
};
// แอปบนหน้าจอโฮมของ iPhone โหลดไฟล์เองไม่ได้ (ขึ้นจอขาว) ต้องส่งไปเปิดใน Safari
function shortcutHref(file) {
  const url = new URL(`shortcuts/${file}.shortcut`, location.href).href;
  return isIOS() && installed() ? url.replace(/^https:/, 'x-safari-https:') : url;
}
function weekSetup(kind) {
  const type = kind === 'steps' ? '<b>ก้าว</b> (Steps)' : '<b>Exercise Time</b>', name = HK[kind].shortcut + 'week';
  return ['เปิดแอป <b>คำสั่งลัด</b> แตะ <b>+</b>',
    `เพิ่ม <b>ค้นหาตัวอย่างสุขภาพ</b> ประเภท ${type}`,
    'ตัวกรอง <b>วันที่เริ่มต้น อยู่ในช่วงที่ผ่านมา 7 วัน</b>',
    'ในกล่องเดียวกัน <b>จัดกลุ่มตาม</b> เลือก <b>วัน</b>',
    'เพิ่ม <b>ทำซ้ำกับแต่ละรายการ</b> (Repeat with Each)',
    'เพิ่ม <b>ข้อความ</b> (Text) แล้วลากให้อยู่ <b>ข้างใน</b> การทำซ้ำ',
    'ในข้อความ ใส่ตัวแปร <b>รายการที่ทำซ้ำ</b> (Repeat Item) พิมพ์ <b>=</b> แล้วใส่ตัวแปร <b>รายการที่ทำซ้ำ</b> อีกอัน',
    'แตะตัวแปร<b>อันแรก</b> เลือก <b>วันที่เริ่มต้น</b> (Start Date) รูปแบบวันที่เลือก <b>กำหนดเอง</b> (Custom) พิมพ์ <b>yyyy-MM-dd</b>',
    'แตะตัวแปร<b>อันที่สอง</b> เลือก <b>ค่า</b> (Value)',
    'เพิ่ม <b>คัดลอกไปยังคลิปบอร์ด</b> ไว้<b>ล่างสุด นอกการทำซ้ำ</b> ให้คัดลอก <b>ผลลัพธ์การทำซ้ำ</b> (Repeat Results)',
    `ตั้งชื่อว่า <b>${name}</b> แล้วกด ▶ ควรเห็นบรรทัดละวัน เช่น 2026-12-15=8432`];
}
function healthCard(kind, save, saveDays) {
  const k = HK[kind], list = (items) => `<ol style="margin:0;padding-left:20px;line-height:1.9">${items.map((x) => `<li>${x}</li>`).join('')}</ol>`;
  const summary = 'min-height:44px;display:flex;align-items:center;font-weight:600';
  $('#edit').innerHTML = `<div class="card"><h2>${k.title}</h2>
    <button type="button" id="hkrun">${k.run}</button><span class="tiny">แอปคำสั่งลัดจะเปิดขึ้น เสร็จแล้วสลับกลับมาที่อิ่มจัง</span>
    <button type="button" class="pri" id="hkpaste">2. วางและบันทึก</button><span class="tiny">ถ้า iPhone ถาม ให้แตะ “วาง”</span>
    <button type="button" id="hkweek">ดึงย้อนหลัง 7 วัน</button><span class="tiny">เสร็จแล้วกลับมากด “2. วางและบันทึก” เหมือนกัน</span>
    <details open><summary style="${summary}">ครั้งแรก: ติดตั้งคำสั่งลัด</summary>
      <div class="col" style="gap:8px">${[[k.shortcut, 'ติดตั้งอันของวันนี้'], [k.shortcut + 'week', 'ติดตั้งอันย้อนหลัง 7 วัน']].map(([f, t]) => `<a href="${esc(shortcutHref(f))}" ${isIOS() && installed() ? '' : 'target="_blank" rel="noopener"'} style="display:flex;align-items:center;justify-content:center;min-height:48px;border-radius:26px;border:2.5px solid var(--acc);background:var(--soft);color:var(--acc);font-weight:700;text-decoration:none">⬇️ ${t}</a><button type="button" class="link" data-copylink="${f}" style="min-height:40px;font-size:13px">ไม่ไป? คัดลอกลิงก์ไปวางใน Safari</button>`).join('')}</div>
      ${list(['กดปุ่มด้านบน แล้วกด <b>ดาวน์โหลด</b>', 'แตะไฟล์ที่โหลดมา แล้วกด <b>เพิ่มคำสั่งลัด</b>', 'ครั้งแรกที่ดึง ถ้าถามสิทธิ์ ให้กด <b>อนุญาต</b>', 'ติดตั้งครั้งเดียว ครั้งต่อไปกดปุ่มดึงได้เลย และไม่ต้องเปลี่ยนชื่อไฟล์'])}</details>
    <details><summary style="${summary}">ติดตั้งไม่ได้? สร้างเอง</summary><b>ของวันนี้</b>${list(k.setup)}<b>ย้อนหลัง 7 วัน</b>${list(weekSetup(kind))}</details>
    <span class="tiny">${k.note}</span></div>`;
  $('#hkrun').onclick = () => { location.href = 'shortcuts://run-shortcut?name=' + k.shortcut; };
  on('[data-copylink]', async (el) => {
    try { await navigator.clipboard.writeText(new URL(`shortcuts/${el.dataset.copylink}.shortcut`, location.href).href); toast('คัดลอกแล้ว เปิด Safari แล้ววางในช่องที่อยู่เว็บ'); } catch { toast('คัดลอกไม่ได้ ลองใหม่อีกครั้ง'); }
  });
  $('#hkweek').onclick = () => { location.href = 'shortcuts://run-shortcut?name=' + k.shortcut + 'week'; };
  $('#hkpaste').onclick = async () => {
    let text;
    try { text = await navigator.clipboard.readText(); } catch { return toast('อ่านคลิปบอร์ดไม่ได้ ลองใหม่แล้วแตะ “วาง”'); }
    const days = parseDays(text, kind === 'steps' ? 100000 : 600);
    if (days) {
      try { await saveDays(days); } catch { return toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง'); }
      return toast(`บันทึกแล้ว ${Object.keys(days).length} วัน`);
    }
    const n = k.parse(text);
    if (n === null) return toast(k.none);
    try { await save(n); } catch { return toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง'); }
    toast(k.done(n));
  };
  $('#edit').scrollIntoView({ block: 'nearest' });
}
// ไอคอนของกิจกรรมที่บันทึก ดูจากหมวดที่ชื่อนั้นอยู่
const SPORTS = [['แบดมินตัน', 'ball'], ['วิ่ง', 'jog'], ['เดิน', 'walk'], ['ปั่นจักรยาน', 'bike'], ['ว่ายน้ำ', 'bike'], ['เวท / ฟิตเนส', 'dumbbell'], ['ฟุตบอล', 'ball'], ['บาสเกตบอล', 'ball'], ['วอลเลย์บอล', 'ball'], ['เทนนิส', 'ball'], ['เต้น / แอโรบิก', 'dance'], ['โยคะ / พิลาทิส', 'dumbbell'], ['มวย', 'glove'], ['อื่น ๆ', 'dumbbell']];
const actIcon = (name) => (name === HK_EX ? 'shoe' : SPORTS.find(([n]) => name === `${n} (${HK_EX})`)?.[1] || ACTS.find(([, , list]) => list.some(([n]) => n === name))?.[0] || 'dumbbell');
const actRows = (rows) => rows.map((x) => `<div class="row" style="gap:10px">${pic(actIcon(x.name), 52)}<span class="col grow" style="gap:0;min-width:0;text-align:left"><b style="overflow-wrap:anywhere">${x.name === HK_EX ? 'ออกกำลังกาย (จากแอปสุขภาพ)' : esc(x.name)}</b><span class="mute" style="font-size:13px">⏱️ ${num(x.minutes)} นาที</span>${isHk(x.name) ? `<button type="button" class="link" data-hkedit="${x.id}" style="align-self:flex-start;padding:4px 0;min-height:36px;font-size:13px">✏️ ${x.name === HK_EX ? 'เลือกว่าออกอะไร' : 'แก้กีฬา / kcal'}</button>` : ''}</span><b style="flex-shrink:0;padding:6px 10px;border-radius:99px;background:var(--soft);color:var(--acc);font-size:14px">🔥 ${num(x.kcal)}</b><button type="button" class="link" data-exdel="${x.id}" aria-label="ลบ" style="flex-shrink:0;min-width:40px;min-height:44px;padding:0 4px">✕</button></div>`).join('');
function editHkRow(btn, x) {
  $('#hkform')?.remove();
  btn.closest('.row').insertAdjacentHTML('afterend', `<form id="hkform" class="col" style="background:var(--soft);border-radius:18px;padding:12px">
    <label>ออกอะไร<select name="s">${SPORTS.map(([n]) => `<option ${x.name === `${n} (${HK_EX})` ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label>เบิร์นกี่ kcal (ดูจากแอปสุขภาพได้)<input name="k" type="number" inputmode="numeric" min="0" max="10000" value="${x.kcal}" required></label>
    <button class="pri">บันทึก</button><button type="button" id="hkcancel">ยกเลิก</button></form>`);
  const f = $('#hkform');
  f.scrollIntoView({ block: 'nearest' });
  $('#hkcancel').onclick = () => f.remove();
  f.onsubmit = async (e) => {
    e.preventDefault();
    f.querySelector('.pri').disabled = true;
    await q(db.from('exercise_logs').insert({ day: x.day, name: `${f.elements.s.value} (${HK_EX})`, minutes: x.minutes, kcal: Math.round(Number(f.elements.k.value)) }));
    await q(db.from('exercise_logs').delete().eq('id', x.id));
    toast('บันทึกแล้ว');
    renderHealth();
  };
}
let healthTab = 'ex';
async function renderHealth() {
  const v = newView();
  const day = today(), month = day.slice(0, 7);
  const [water, weekMoves, now, before] = await Promise.all([q(mine('water_logs').eq('day', day)), q(mine('exercise_logs').gte('day', addDays(day, -6)).lte('day', day).order('id')), kvGet('health:' + month, {}), kvGet('health:' + addDays(day, -7).slice(0, 7), {})]);
  const { ml } = await kvGet('water', { ml: 250 });
  if (v !== S.view) return;
  const rec = now[day] || {};
  let cups = water[0]?.glasses || 0;
  const moves = weekMoves.filter((x) => x.day === day);
  const minutes = moves.reduce((a, x) => a + x.minutes, 0);
  const week = Array.from({ length: 7 }, (_, i) => addDays(day, i - 6));
  const burned = week.map((d) => weekMoves.reduce((a, x) => a + (x.day === d ? x.kcal : 0), 0));
  const maxBurn = Math.max(1, ...burned);
  const steps = week.map((d) => (now[d] || before[d] || {}).steps || 0);
  const max = Math.max(1, ...steps);
  const stat = (key, k, label, value) => `<button class="tile" data-stat="${key}" style="padding:8px 2px;gap:2px;min-width:0">${pic(k, 40)}<b style="font-size:13px">${value}</b><span class="mute" style="font-size:11px">${label}</span></button>`;
  page(`${header('สุขภาพ', thDate(day, { weekday: 'long', day: 'numeric', month: 'short' }))}${trackbar(null)}
    <div class="card center"><h2 id="wt"></h2><div class="grid" style="--n:${Math.min(8, Math.ceil(2000 / ml))};gap:2px;width:100%" id="cups"></div><div class="row"><button id="wm" aria-label="ลดน้ำ ${ml} มล.">−</button><button id="wp" class="pri" aria-label="เพิ่มน้ำ ${ml} มล.">+ ${num(ml)} มล.</button></div>
    <details style="width:100%"><summary class="tiny" style="min-height:36px;display:flex;align-items:center;justify-content:center">⚙️ เปลี่ยนขนาดแก้ว</summary><form class="row" id="sizef" style="width:100%"><label class="grow" style="text-align:left">กดครั้งละ (มล.)<input id="size" type="text" inputmode="numeric" autocomplete="off" value="${ml}"></label><button style="align-self:flex-end">ตั้งค่า</button></form><span class="tiny">เช่น ขวดคริสตัล 600</span></details></div>
    <div class="grid" style="--n:4;gap:6px">${stat('sleep', 'moon', 'การนอน', rec.sleep ? rec.sleep + ' ชม.' : '—')}${stat('steps', 'shoe', 'ก้าวเดิน', rec.steps ? num(rec.steps) : '—')}${stat('ex', 'dumbbell', 'ออกกำลัง', minutes + ' นาที')}${stat('mood', 'smile', 'ความรู้สึก', esc(rec.mood || '—'))}</div>
    <div id="edit"></div>
    <div class="seg"><button type="button" data-htab="ex">ออกกำลังกาย</button><button type="button" data-htab="steps">ก้าวเดิน</button></div>
    <div class="card" id="exrep"><div class="between"><h2>ออกกำลังกายวันนี้</h2><b class="acc">${num(burned[6])} kcal</b></div>
      ${actRows(moves) || '<span class="mute center">วันนี้ยังไม่ได้ออก ไปขยับกันหน่อย</span>'}
      ${moves.length ? `<div class="between" style="border-top:1.5px solid var(--line);padding-top:8px"><span>รวม ${num(minutes)} นาที</span><b>${num(burned[6])} kcal</b></div>` : ''}
      <div class="grid" style="gap:8px"><button type="button" id="exadd">+ บันทึกเอง</button><button type="button" id="hkex">📲 ดึงจากสุขภาพ</button></div>
      <b>7 วัน · รวม ${num(burned.reduce((a, x) => a + x, 0))} kcal</b>
      <div class="grid" style="--n:7;align-items:end;height:112px">${week.map((d, i) => `<button type="button" data-bar="${i}" aria-pressed="false" aria-label="${thDate(d)} เบิร์น ${num(burned[i])} kcal" style="display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;height:112px;min-height:0;min-width:0;padding:0;border:0;border-radius:12px;background:none;box-shadow:none;color:inherit;font-weight:inherit"><span class="tiny">${burned[i] ? num(burned[i]) : ''}</span><span style="display:block;width:100%;height:${Math.round((burned[i] / maxBurn) * 66) + 4}px;border-radius:10px;background:var(--acc)"></span><span class="tiny">${at(d).getDate()}</span></button>`).join('')}</div>
      <span class="tiny center">แตะแท่งเพื่อดูวันนั้น</span>
      <div id="exday" class="col" aria-live="polite"></div>
      <span class="tiny">kcal เป็นค่าประมาณจากเวลาและน้ำหนักของคุณ</span></div>
    <div class="card" id="steprep"><div class="between"><h2>ก้าว 7 วัน</h2><b class="acc">รวม ${num(steps.reduce((a, x) => a + x, 0))} ก้าว</b></div><div class="grid" style="--n:7;align-items:end;height:112px">${week.map((d, i) => `<button type="button" data-step="${i}" aria-pressed="false" aria-label="${thDate(d)} ${num(steps[i])} ก้าว" style="display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;height:112px;min-height:0;min-width:0;padding:0;border:0;border-radius:12px;background:none;box-shadow:none;color:inherit;font-weight:inherit"><span class="tiny">${steps[i] >= 1000 ? (Math.floor(steps[i] / 100) / 10) + 'k' : steps[i] || ''}</span><span style="display:block;width:100%;height:${Math.round((steps[i] / max) * 66) + 4}px;border-radius:10px;background:var(--acc)"></span><span class="tiny">${at(d).getDate()}</span></button>`).join('')}</div>
      <span class="tiny center">${steps.some(Boolean) ? 'แตะแท่งเพื่อดูวันนั้น' : 'ยังไม่มีข้อมูลก้าว กด “ดึงก้าวจากแอปสุขภาพ” แล้วเลือกดึงย้อนหลัง 7 วัน'}</span>
      <div id="stepday" class="col" aria-live="polite"></div>
      <button type="button" id="hk">📲 ดึงก้าวจากแอปสุขภาพ</button></div>`);
  const showTab = () => {
    $$('[data-htab]').forEach((b) => b.classList.toggle('on', b.dataset.htab === healthTab));
    $('#exrep').style.display = healthTab === 'ex' ? '' : 'none';
    $('#steprep').style.display = healthTab === 'steps' ? '' : 'none';
  };
  on('[data-htab]', (el) => { healthTab = el.dataset.htab; $('#edit').innerHTML = ''; showTab(); });
  showTab();
  const drawWater = () => { $('#wt').textContent = `น้ำ ${num(cups * ml)} / 2,000 มล.`; $('#cups').innerHTML = Array.from({ length: Math.ceil(2000 / ml) }, (_, i) => `<div class="center col">${pic(i < cups ? 'water' : 'glass0', 34)}</div>`).join(''); };
  const setWater = async (n) => { cups = Math.max(0, Math.min(30, n)); drawWater(); await q(db.from('water_logs').upsert({ user_id: S.user.id, day, glasses: cups })); };
  drawWater();
  $('#sizef').onsubmit = async (e) => {
    e.preventDefault();
    const next = Number($('#size').value.trim());
    if (!(Number.isInteger(next) && next >= 100 && next <= 2000)) return toast('กรอกขนาด 100–2,000 มล.');
    // ปริมาณที่ดื่มไปแล้ววันนี้ให้คงเดิมใกล้ที่สุด
    const kept = cups ? Math.max(1, Math.min(30, Math.round((cups * ml) / next))) : 0;
    await kvSet('water', { ml: next });
    if (kept !== cups) await setWater(kept);
    toast('ตั้งเป็นครั้งละ ' + num(next) + ' มล. แล้ว');
    renderHealth();
  };
  $('#wm').onclick = () => setWater(cups - 1);
  $('#wp').onclick = () => setWater(cups + 1);
  const put = async (key, value) => { now[day] = { ...rec, [key]: value }; await kvSet('health:' + month, now); renderHealth(); };
  on('[data-bar]', (el) => {
    const d = week[el.dataset.bar], rows = weekMoves.filter((x) => x.day === d), box = $('#exday');
    const close = box.dataset.day === d;
    $$('[data-bar]').forEach((b) => { const sel = !close && b === el; b.setAttribute('aria-pressed', sel); b.style.background = sel ? 'var(--soft)' : 'none'; });
    box.dataset.day = close ? '' : d;
    box.innerHTML = close ? '' : `<div class="col" style="border-top:1.5px solid var(--line);padding-top:10px"><b>${thDate(d, { weekday: 'long', day: 'numeric', month: 'short' })}</b>${rows.length ? `${actRows(rows)}<div class="between"><span>รวม ${num(rows.reduce((a, x) => a + x.minutes, 0))} นาที</span><b class="acc">เบิร์น ${num(rows.reduce((a, x) => a + x.kcal, 0))} kcal</b></div>` : '<span class="mute">วันนั้นไม่ได้บันทึกออกกำลังกาย</span>'}<button type="button" data-exadd="${d}">+ บันทึกออกกำลังกายวันนี้</button></div>`.replace('ออกกำลังกายวันนี้</button>', d === today() ? 'ออกกำลังกายวันนี้</button>' : 'ย้อนหลังของวันนั้น</button>');
    if (!close) box.scrollIntoView({ block: 'nearest' });
  });
  on('[data-step]', (el) => {
    const i = el.dataset.step, d = week[i], box = $('#stepday');
    const close = box.dataset.day === d;
    $$('[data-step]').forEach((b) => { const sel = !close && b === el; b.setAttribute('aria-pressed', sel); b.style.background = sel ? 'var(--soft)' : 'none'; });
    box.dataset.day = close ? '' : d;
    box.innerHTML = close ? '' : `<div class="between" style="border-top:1.5px solid var(--line);padding-top:10px;gap:10px">${pic('shoe', 52)}<b class="grow" style="text-align:left">${thDate(d, { weekday: 'long', day: 'numeric', month: 'short' })}</b><b class="acc">${steps[i] ? num(steps[i]) + ' ก้าว' : 'ไม่มีข้อมูล'}</b></div>`;
    if (!close) box.scrollIntoView({ block: 'nearest' });
  });
  $('#exrep').addEventListener('click', async (e) => {
    const add = e.target.closest('[data-exadd]');
    if (add) { S.day = add.dataset.exadd; return go('exercise'); }
    const del = e.target.closest('[data-exdel]');
    if (del) {
      if (!del.dataset.sure) {
        del.dataset.sure = '1';
        del.textContent = 'ลบ?';
        setTimeout(() => { delete del.dataset.sure; del.textContent = '✕'; }, 3000);
        return;
      }
      del.disabled = true;
      await q(db.from('exercise_logs').delete().eq('id', del.dataset.exdel));
      toast('ลบแล้ว');
      return renderHealth();
    }
    const b = e.target.closest('[data-hkedit]');
    const x = b && weekMoves.find((m) => String(m.id) === b.dataset.hkedit);
    if (x) editHkRow(b, x);
  });
  $('#exadd').onclick = () => { S.day = day; go('exercise'); };
  $('#hk').onclick = () => healthCard('steps', (n) => put('steps', n), async (days) => { await saveStepDays(days); renderHealth(); });
  $('#hkex').onclick = () => healthCard('ex', async (n) => { await saveHealthExercise(day, n); renderHealth(); }, async (days) => { for (const [d, n] of Object.entries(days)) await saveHealthExercise(d, n); renderHealth(); });
  on('[data-stat]', (el) => {
    const key = el.dataset.stat;
    if (key === 'ex') { S.day = day; return go('exercise'); }
    if (key === 'mood') {
      $('#edit').innerHTML = `<div class="card"><h2>วันนี้รู้สึกยังไง</h2><div class="row" style="flex-wrap:wrap">${['สดชื่น', 'ปกติ', 'เหนื่อย', 'เครียด', 'ง่วง'].map((m) => `<button data-mood="${m}" class="${rec.mood === m ? 'on' : ''}">${m}</button>`).join('')}</div></div>`;
      return on('[data-mood]', (b) => put('mood', b.dataset.mood));
    }
    const [title, max2, step] = key === 'sleep' ? ['นอนกี่ชั่วโมง', 24, 0.5] : ['เดินกี่ก้าว', 100000, 1];
    $('#edit').innerHTML = `<form class="card" id="ef"><label>${title}<input name="v" type="number" min="0" max="${max2}" step="${step}" required value="${esc(rec[key] || '')}"></label><button class="pri">บันทึก</button></form>`;
    $('#ef').onsubmit = (e) => { e.preventDefault(); put(key, Number(e.target.elements.v.value)); };
  });
}

/* ---------- ตารางออกกำลังกาย ---------- */
const CARDIO = ['เดินเร็ว', 'จ๊อกกิ้ง', 'ปั่นจักรยาน', 'ว่ายน้ำ', 'เต้น'];
const CARDIO_ICON = ['walk', 'jog', 'bike', 'swim', 'dance'];
const SETS = { A: [['squat', 'สควอต'], ['pushup', 'วิดพื้น'], ['row', 'ดึงยาง'], ['plank', 'แพลงก์']], B: [['lunge', 'ลันจ์'], ['bridge', 'สะพานก้น'], ['press', 'ดันไหล่'], ['deadbug', 'เดดบั๊ก']] };
const seg = (cur) => `<div class="seg"><button data-back="workout" class="${cur === 'workout' ? 'on' : ''}">ตารางสัปดาห์</button><button data-back="exercise" class="${cur === 'exercise' ? 'on' : ''}">บันทึกกิจกรรม</button></div>`;
async function renderWorkout() {
  const v = newView();
  const w = await kvGet('workout', { days: 3, min: 30, cardio: 0 });
  if (v !== S.view) return;
  const plan = { 1: ['W'], 2: ['W', 'W'], 3: ['W', 'W', 'F'], 4: ['W', 'C', 'W', 'F'], 5: ['W', 'C', 'W', 'C', 'F'], 6: ['W', 'C', 'W', 'C', 'W', 'F'] }[w.days];
  const pos = { 1: [2], 2: [0, 3], 3: [0, 2, 5], 4: [0, 1, 3, 5], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] }[w.days];
  let n = 0, aer = 0, str = 0;
  const rows = WD.map((d, i) => {
    const k = pos.includes(i) ? plan[pos.indexOf(i)] : 'R';
    let t = 'พัก', ico = 'moon', set = null;
    if (k === 'W') { set = n % 2 ? 'B' : 'A'; n++; str++; t = 'เวท ' + set; ico = 'dumbbell'; }
    if (k === 'C') { aer += w.min; t = CARDIO[w.cardio]; ico = CARDIO_ICON[w.cardio]; }
    if (k === 'F') { aer += w.min; t = 'ฟรีเดย์'; ico = 'smile'; }
    return `<div class="card" style="padding:6px 10px;gap:4px;${k === 'R' ? 'background:transparent;box-shadow:none' : ''}"><div class="row"><b style="width:24px">${d}</b>${pic(ico, 42)}<span class="grow" style="font-weight:600">${t}</span><span class="mute">${k === 'R' ? '' : w.min + ' นาที'}</span></div>${set ? `<div class="grid" style="--n:4;padding-left:30px">${SETS[set].map(([key, name]) => `<div class="col center" style="gap:0">${pic(key, 46)}<span style="font-size:10px">${name}</span></div>`).join('')}</div>` : ''}</div>`;
  }).join('');
  page(`${header('ออกกำลังกาย', 'ตารางประจำสัปดาห์', 'health', false)}${trackbar('workout')}${seg('workout')}
    <h2>กี่วันต่อสัปดาห์</h2><div class="grid" style="--n:6;gap:6px">${[1, 2, 3, 4, 5, 6].map((d) => `<button data-days="${d}" class="${d === w.days ? 'on' : ''}" style="padding:0">${d}</button>`).join('')}</div>
    ${rows}<div class="grid"><div class="card center">${pic('walk', 34)}<b>${aer} / 150</b><span class="tiny">นาทีคาร์ดิโอ</span></div><div class="card center">${pic('dumbbell', 34)}<b>${str} / 2</b><span class="tiny">วันเวท</span></div></div>
    <span class="mute">${aer < 150 ? 'เดินเร็วเพิ่มอีก ' + (150 - aer) + ' นาทีในสัปดาห์นี้' : 'ครบเกณฑ์แล้ว เก่งมาก'}</span><button class="link" data-back="refs">เกณฑ์มาจากไหน</button>`);
  on('[data-days]', async (el) => { await kvSet('workout', { ...w, days: Number(el.dataset.days) }); renderWorkout(); });
}
// กิจกรรมเพิ่มเติมจากตาราง METy (ค่า MET สำหรับเด็กและวัยรุ่น) แยกลงหมวดเดิม
const MORE_ACTS = {
  walk: [['เดิน 3.2 กม./ชม.', 3.4], ['เดิน 4.0 กม./ชม.', 3.7], ['เดิน 4.8 กม./ชม.', 4.5], ['เดิน 5.6 กม./ชม.', 5.5], ['เดิน 6.4 กม./ชม.', 6.0]],
  jog: [['วิ่งจ็อกกิ้งช้า', 6.7], ['วิ่งจ็อกกิ้งทั่วไป', 8.4], ['วิ่งจ็อกกิ้งเร็ว', 8.8], ['วิ่ง 5.6 กม./ชม.', 8.0], ['วิ่ง 6.4 กม./ชม.', 8.3], ['วิ่ง 7.2 กม./ชม.', 8.6], ['วิ่ง 8.0 กม./ชม.', 9.3], ['เกมวิ่งออกกำลังกาย', 7.7]],
  bike: [['ว่ายน้ำทั่วไป', 8.6], ['ว่ายน้ำฟรีสไตล์ 0.9 เมตรต่อวินาที', 8.8], ['ว่ายน้ำฟรีสไตล์ 1.0 เมตรต่อวินาที', 9.2], ['ว่ายน้ำฟรีสไตล์ 1.1 เมตรต่อวินาที', 10.1], ['ระบำใต้น้ำ', 9.5]],
  dumbbell: [['กระโดดเชือก', 7.4], ['กระโดดตบ', 4.8], ['ยิมนาสติก', 2.7], ['ออกกำลังกายด้วยดัมเบล', 2.9], ['Bench Press', 1.8], ['Leg Press', 2.7]],
  dance: [['เต้นแอโรบิก', 4.8], ['เกมเต้นออกกำลังกาย', 5.0]],
  ball: [['ฟุตบอล', 8.7], ['ฝึกเลี้ยงฟุตบอล', 5.8], ['บาสเกตบอล', 7.5], ['วอลเลย์บอล', 5.3], ['แฮนด์บอล', 5.8], ['มินิฮอกกี้', 3.6], ['คิกบอล', 8.6], ['อัลติเมตฟริสบี', 6.1], ['รับส่งลูกบอล', 4.1], ['เทนนิส', 6.7], ['ปิงปอง', 4.2], ['มินิกอล์ฟ', 3.9], ['โบว์ลิ่ง', 5.7], ['อินไลน์สเกต', 5.4], ['สกี', 6.2], ['เกมโบว์ลิ่งเคลื่อนไหว', 2.5], ['เกมบาสเกตบอลเคลื่อนไหว', 2.6], ['เกมกอล์ฟเคลื่อนไหว', 2.4]],
  glove: [['ซ้อมมวยกับกระสอบทราย', 5.1]],
};
for (const [icon, , list] of ACTS) for (const a of MORE_ACTS[icon] || []) if (!list.some(([n]) => n === a[0])) list.push(a);
// ชนิดกีฬาที่มีค่าแคล: [ชื่อ, คำค้นไทย+อังกฤษ, หมวด, MET]
const SPORT_LIST = [["ฟุตบอล","ฟุตบอล Football","ball",8.7],["บาสเกตบอล","บาสเกตบอล Basketball","ball",7.5],["วอลเลย์บอล","วอลเลย์บอล Volleyball","ball",5.3],["แฮนด์บอล","แฮนด์บอล Handball","ball",5.8],["มินิฮอกกี้","มินิฮอกกี้ Mini Floor Hockey","ball",3.6],["อัลติเมตฟริสบี","อัลติเมตฟริสบี Ultimate Frisbee","ball",6.1],["คิกบอล","คิกบอล Kickball","ball",8.6],["เทนนิส","เทนนิส Tennis","ball",6.7],["ปิงปอง","ปิงปอง Table Tennis","ball",4.2],["ซ้อมมวยกับกระสอบทราย","ซ้อมมวยกระสอบทราย Boxing Bag Training","glove",5.1],["ว่ายน้ำทั่วไป","ว่ายน้ำทั่วไป Swimming","bike",8.6],["ระบำใต้น้ำ","ระบำใต้น้ำ Artistic Swimming","bike",9.5],["เดิน 3.2 กม./ชม.","เดิน 3.2 กม./ชม. Walking 3.2 km/h","walk",3.4],["เดิน 4.0 กม./ชม.","เดิน 4.0 กม./ชม. Walking 4.0 km/h","walk",3.7],["เดิน 4.8 กม./ชม.","เดิน 4.8 กม./ชม. Walking 4.8 km/h","walk",4.5],["เดิน 5.6 กม./ชม.","เดิน 5.6 กม./ชม. Walking 5.6 km/h","walk",5.5],["เดิน 6.4 กม./ชม.","เดิน 6.4 กม./ชม. Walking 6.4 km/h","walk",6.0],["วิ่งจ็อกกิ้งช้า","วิ่งจ็อกกิ้งช้า Slow Jogging","jog",6.7],["วิ่งจ็อกกิ้งทั่วไป","วิ่งจ็อกกิ้งทั่วไป Jogging","jog",8.4],["วิ่งจ็อกกิ้งเร็ว","วิ่งจ็อกกิ้งเร็ว Fast Jogging","jog",8.8],["วิ่ง 5.6 กม./ชม.","วิ่ง 5.6 กม./ชม. Running 5.6 km/h","jog",8.0],["วิ่ง 6.4 กม./ชม.","วิ่ง 6.4 กม./ชม. Running 6.4 km/h","jog",8.3],["วิ่ง 7.2 กม./ชม.","วิ่ง 7.2 กม./ชม. Running 7.2 km/h","jog",8.6],["วิ่ง 8.0 กม./ชม.","วิ่ง 8.0 กม./ชม. Running 8.0 km/h","jog",9.3],["อินไลน์สเกต","อินไลน์สเกต Inline Skating","bike",5.4],["สกี","สกี Skiing","ball",6.2],["ออกกำลังกายด้วยดัมเบล","ออกกำลังกายด้วยดัมเบล Dumbbell Training","dumbbell",2.9],["Bench Press","เบนช์เพรส Bench Press","dumbbell",1.8],["Leg Press","เลกเพรส Leg Press","dumbbell",2.7],["กระโดดเชือก","กระโดดเชือก Jump Rope","dumbbell",7.4],["กระโดดตบ","กระโดดตบ Jumping Jacks","dumbbell",4.8],["เต้นแอโรบิก","เต้นแอโรบิก Aerobic Dance","dance",4.8],["ยิมนาสติก","ยิมนาสติก Gymnastics","dumbbell",2.7],["มินิกอล์ฟ","มินิกอล์ฟ Mini Golf","ball",3.9],["โบว์ลิ่ง","โบว์ลิ่ง Bowling","ball",5.7]];
const ACT_WORDS = {};
for (const [n, words, icon, met] of SPORT_LIST) {
  ACT_WORDS[n] = words;
  if (!ACTS.some(([, , l]) => l.some(([x]) => x === n))) ACTS.find(([i]) => i === icon)[2].push([n, met]);
}
let actCat = 0, actPick = '';
async function renderExercise() {
  const v = newView();
  const day = S.day;
  const rows = await q(mine('exercise_logs').eq('day', day).order('id'));
  if (v !== S.view) return;
  const [, , list] = ACTS[actCat];
  page(`${header('ออกกำลังกาย', thDate(day, { weekday: 'long', day: 'numeric', month: 'short' }), 'health', false)}${trackbar('workout')}${seg('exercise')}
    <div class="between"><button id="prev" aria-label="วันก่อนหน้า">‹</button><span class="acc">${num(rows.reduce((a, x) => a + x.kcal, 0))} kcal</span><button id="next" aria-label="วันถัดไป">›</button></div>
    <label>วันที่ออก (เลือกย้อนหลังได้)<input type="date" id="exdate" value="${day}" max="${today()}"></label>
    <label>ค้นหาชนิดกีฬา<input type="search" id="acq" autocomplete="off" placeholder="เช่น แบด ว่ายน้ำ วิ่ง"></label>
    <div id="acres" class="col" style="gap:6px" aria-live="polite"></div>
    <details id="acats"><summary class="tiny" style="min-height:40px;display:flex;align-items:center;justify-content:center">หรือเลือกตามหมวด</summary><div class="grid" style="--n:4">${ACTS.map(([i, t], k) => `<button type="button" class="tile ${k === actCat ? 'on' : ''}" data-cat="${k}">${pic(i, 44)}<span>${t}</span></button>`).join('')}</div></details>
    <form id="mf" class="card"><label>กิจกรรม<select name="a">${list.map(([name], i) => `<option value="${i}" ${name === actPick ? 'selected' : ''}>${name}</option>`).join('')}</select></label>
    <label>กี่นาที<input name="min" type="number" min="1" max="600" value="30" required></label><button class="pri">บันทึก</button><span class="tiny">แคลประมาณจากค่า MET และน้ำหนักของคุณ</span></form>
    <div class="card">${rows.map((x) => `<div class="row"><span class="grow">${esc(x.name)} · ${x.minutes} นาที</span><span class="mute">${num(x.kcal)} kcal</span><button class="link" data-del="${x.id}" aria-label="ลบ">✕</button></div>`).join('') || '<span class="mute">ยังไม่ได้บันทึก</span>'}</div>`);
  on('[data-cat]', async (el) => { actCat = Number(el.dataset.cat); actPick = ''; await renderExercise(); if ($('#acats')) $('#acats').open = true; });
  $('#acq').oninput = (e) => {
    const t = e.target.value.trim().toLowerCase();
    const hits = t ? ACTS.flatMap(([icon, , l], k) => l.filter(([n]) => (n + ' ' + (ACT_WORDS[n] || '')).toLowerCase().includes(t)).map(([n]) => ({ icon, k, n }))).slice(0, 25) : [];
    $('#acres').innerHTML = hits.map((h, i) => `<button type="button" class="row" data-hit="${i}" style="gap:10px;justify-content:flex-start;text-align:left;border-radius:20px;padding:6px 12px">${pic(h.icon, 38)}<span class="grow">${esc(h.n)}</span></button>`).join('') || (t ? '<span class="mute center">ไม่เจอ ลองคำอื่น หรือเลือกตามหมวด</span>' : '');
    on('[data-hit]', async (el) => {
      const h = hits[el.dataset.hit];
      actCat = h.k; actPick = h.n;
      await renderExercise();
      $('#mf')?.scrollIntoView({ block: 'center' });
    });
  };
  $('#exdate').onchange = (e) => { const d = e.target.value; if (!d || d > today()) { e.target.value = day; return; } S.day = d; renderExercise(); };
  $('#prev').onclick = () => { S.day = addDays(day, -1); renderExercise(); };
  $('#next').onclick = () => { S.day = addDays(day, 1); renderExercise(); };
  $('#mf').onsubmit = async (e) => {
    e.preventDefault();
    const [name, met] = list[e.target.elements.a.value];
    const minutes = Number(e.target.elements.min.value);
    await q(db.from('exercise_logs').insert({ day, name: name.slice(0, 80), minutes, kcal: Math.round((met * S.body.weight * minutes) / 60) }));
    renderExercise();
  };
  on('[data-del]', async (el) => { await q(db.from('exercise_logs').delete().eq('id', el.dataset.del)); renderExercise(); });
}

/* ---------- IF ---------- */
const FASTS = [['12:12', 12, 'เริ่มต้น'], ['14:10', 14, 'ง่าย'], ['16:8', 16, 'นิยม'], ['18:6', 18, 'ปานกลาง'], ['20:4', 20, 'ยาก'], ['23:1', 23, 'ยากมาก']];
async function renderFasting() {
  const v = newView();
  const [f, sub] = await Promise.all([kvGet('if', { plan: 2 }), pushOK() ? currentSub().catch(() => null) : null]);
  if (v !== S.view) return;
  const alerting = f.notify && sub;
  const hours = FASTS[f.plan][1], H = 3600000;
  const hm = (ms) => new Date(ms).toTimeString().slice(0, 5);
  const active = !fastPhase(f, Date.now()).idle;
  page(`${header('อดอาหารแบบ IF', 'เริ่มนับเองเมื่อคุณบันทึกอาหารมื้อแรก', 'health', false)}${trackbar('fasting')}
    <div class="grid" style="--n:3">${FASTS.map(([label, , level], i) => `<button class="tile ${i === f.plan ? 'on' : ''}" data-plan="${i}" style="min-height:54px;justify-content:center"><b>${label}</b><span class="tiny">${level}</span></button>`).join('')}</div>
    <div class="card center" id="clock"></div>
    <div class="mute center">${active ? `กินได้ ${hm(f.first)} – ${hm(f.first + (24 - hours) * H)} แล้วอดถึง ${hm(f.first + 24 * H)}` : `บันทึกอาหารมื้อแรกแล้วจะเริ่มนับ กิน ${24 - hours} ชม. อด ${hours} ชม.`}</div>
    <label class="between" style="flex-direction:row">มื้อแรกกินตอน<input type="time" id="first" style="width:auto" value="${active ? hm(f.first) : ''}"></label>
    <div class="grid" style="--n:2;gap:8px"><button class="pri" id="gofast">⏸ เริ่มอดอาหาร</button><button class="pri" id="goeat">🍽 เริ่มกิน</button></div>
    ${active ? '<button id="reset">ล้างเวลา</button>' : ''}
    <button id="alert">${alerting ? 'แจ้งเตือนเริ่มกิน / เริ่มอด: เปิดอยู่ (แตะเพื่อปิด)' : 'เปิดแจ้งเตือนเริ่มกิน / เริ่มอด'}</button>
    <div class="warn">ไม่เหมาะกับคนอายุต่ำกว่า 18 ปี ตั้งครรภ์หรือให้นม มีประวัติความผิดปกติของการกิน หรือเป็นเบาหวาน ถ้าเวียนหัวหรือไม่สบายให้หยุดแล้วกินอาหาร</div>`);
  const tick = () => {
    const p = fastPhase(f, Date.now());
    $('#clock').innerHTML = ring(230, p.fraction, 'var(--acc)', fastBig(p), p.label).replace('font-size="38"', 'font-size="31"');
  };
  tick();
  timer = setInterval(tick, 1000);
  const put = async (patch) => { await kvSet('if', { ...f, ...patch }); renderFasting(); };
  on('[data-plan]', (el) => put({ plan: Number(el.dataset.plan) }));
  $('#first').onchange = (e) => {
    if (!e.target.value) return;
    const [h, m] = e.target.value.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    if (d > Date.now()) d.setDate(d.getDate() - 1);
    put({ first: d.getTime() });
  };
  $('#gofast').onclick = async () => { await ifStart(f, 'fast'); renderFasting(); };
  $('#goeat').onclick = async () => { await ifStart(f, 'eat'); renderFasting(); };
  if ($('#reset')) $('#reset').onclick = () => put({ first: null });
  $('#alert').onclick = async () => {
    if (alerting) return put({ notify: false });
    if (sub) return put({ notify: true });
    await kvSet('if', { ...f, notify: true });
    toast('กด "เปิดแจ้งเตือน" ในหน้านี้อีกครั้ง');
    renderRemind();
  };
}
// ตอนนี้อยู่ช่วงไหน และเหลืออีกเท่าไร (ms) เริ่มนับจาก f.first = เวลาที่บันทึกมื้อแรก
function fastPhase(f, now) {
  const H = 3600000, eat = (24 - FASTS[f.plan][1]) * H, into = now - f.first;
  if (!f.first || into < 0 || into >= 24 * H) return { idle: true, fraction: 0, label: 'รอมื้อแรก' };
  return into < eat
    ? { eating: true, left: eat - into, fraction: into / eat, label: 'เหลือเวลากิน' }
    : { left: 24 * H - into, fraction: (into - eat) / (24 * H - eat), label: 'เหลือเวลาอด' };
}
// เริ่มอดทันที = ทำเหมือนช่วงกินเพิ่งจบ · เริ่มกินทันที = เริ่มช่วงกินตอนนี้ (ใช้ได้ทั้งหน้าหลักและหน้า IF)
async function ifStart(f, kind) {
  const H = 3600000, eat = (24 - FASTS[f.plan ?? 2][1]) * H;
  const first = kind === 'fast' ? Date.now() - eat : Date.now();
  await kvSet('if', { ...f, plan: f.plan ?? 2, first });
  f.first = first;
  toast(kind === 'fast' ? 'เริ่มอดอาหารแล้ว' : 'เริ่มกินแล้ว');
}
const fastBig = (p) => {
  if (p.idle) return '--:--';
  const s = Math.ceil(p.left / 1000), two = (n) => String(n).padStart(2, '0');
  return `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
};
// เรียกหลังบันทึกอาหาร ถ้าเป็นมื้อแรกของรอบ ให้เริ่มจับเวลา (พลาดได้ ไม่กระทบการบันทึกอาหาร)
async function noteMeal(day, kcal, time) {
  if (day !== today() || !(kcal > 0)) return;
  try {
    const f = await kvGet('if', { plan: 2, notify: false });
    const now = Date.now(), eat = (24 - FASTS[f.plan][1]) * 3600000;
    if (f.first && (now - f.first < eat || iso(new Date(f.first)) === today())) return;
    // ถ้าระบุเวลาที่กินจริงไว้ (และไม่ใช่เวลาในอนาคต) เริ่มนับจากเวลานั้น
    let first = now;
    if (time) { const d = new Date(), [h, m] = time.split(':').map(Number); d.setHours(h, m, 0, 0); first = Math.min(now, d.getTime()); }
    await kvSet('if', { ...f, first });
  } catch { /* เน็ตหลุด ตั้งเวลาเองได้ในหน้า IF */ }
}

/* ---------- ประจำเดือน ---------- */
let periodMonth = null;
async function renderPeriod() {
  const v = newView();
  const data = await kvGet('period', { days: [], tags: {} });
  if (v !== S.view) return;
  const first = periodMonth || today().slice(0, 8) + '01';
  const count = new Date(at(first).getFullYear(), at(first).getMonth() + 1, 0).getDate();
  const starts = [...data.days].sort().filter((d) => !data.days.includes(addDays(d, -1)));
  const gaps = starts.slice(1).map((d, i) => Math.round((at(d) - at(starts[i])) / 86400000)).filter((g) => g >= 15 && g <= 60);
  const cycle = gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : 28;
  const next = starts.length ? addDays(starts[starts.length - 1], cycle) : null;
  const left = next ? Math.round((at(next) - at(today())) / 86400000) : null;
  const tags = data.tags[today()] || [];
  page(`${header('ประจำเดือน', thDate(first, { month: 'long', year: 'numeric' }), 'health', false)}${trackbar('period')}
    <div class="card center"><span class="mute">รอบถัดไปประมาณ</span><span class="big">${next === null ? 'แตะวันที่เพื่อเริ่มบันทึก' : left >= 0 ? 'อีก ' + left + ' วัน' : 'เลยมา ' + -left + ' วัน'}</span>${next ? `<span class="tiny">${thDate(next)} · รอบเฉลี่ย ${cycle} วัน${gaps.length ? '' : ' (ค่าตั้งต้น)'}</span>` : ''}</div>
    <div class="between"><button id="prev" aria-label="เดือนก่อน">‹</button><span class="mute">${thDate(first, { month: 'long' })}</span><button id="next" aria-label="เดือนถัดไป">›</button></div>
    <div class="cal">${WD.map((w) => `<span class="mute">${w}</span>`).join('')}${'<span></span>'.repeat((at(first).getDay() + 6) % 7)}${Array.from({ length: count }, (_, i) => addDays(first, i)).map((d) => `<button data-d="${d}" class="${data.days.includes(d) ? 'mark' : d === next ? 'due' : d === today() ? 'today' : ''}">${at(d).getDate()}</button>`).join('')}</div>
    <h2>ปริมาณและอาการวันนี้</h2><div class="grid" style="--n:4">${['น้อย', 'ปานกลาง', 'มาก', 'ปวดท้อง', 'ปวดหัว', 'สิว', 'อยากหวาน', 'อารมณ์แปรปรวน'].map((t) => `<button data-tag="${t}" class="${tags.includes(t) ? 'on' : ''}" style="padding:0 4px;font-size:13px">${t}</button>`).join('')}</div>
    <span class="tiny">วันคาดการณ์เป็นค่าประมาณ ใช้คุมกำเนิดไม่ได้</span>`);
  const save = async () => { await kvSet('period', data); renderPeriod(); };
  const move = (n) => { const d = at(first); d.setMonth(d.getMonth() + n); periodMonth = iso(d); renderPeriod(); };
  $('#prev').onclick = () => move(-1);
  $('#next').onclick = () => move(1);
  on('[data-d]', (el) => { const d = el.dataset.d; data.days = data.days.includes(d) ? data.days.filter((x) => x !== d) : [...data.days, d]; save(); });
  on('[data-tag]', (el) => { const t = el.dataset.tag; data.tags[today()] = tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t]; save(); });
}

/* ---------- ขับถ่าย ---------- */
const KINDS = [['pebble', 'เม็ดแข็ง'], ['log', 'ปกติ'], ['swirl', 'นุ่มดี'], ['soft', 'เหลว'], ['water', 'เป็นน้ำ']];
const COLORS = [['น้ำตาล', '#9A6238'], ['น้ำตาลเข้ม', '#5A3418'], ['เหลือง', '#D9A521'], ['เขียว', '#5E7D3A'], ['ดำ', '#1C1714'], ['แดง', '#B3261E'], ['ซีด เทา', '#D8CFC0']];
async function renderBowel() {
  const v = newView();
  const key = 'bowel:' + today().slice(0, 7);
  const list = await kvGet(key, []);
  if (v !== S.view) return;
  let kind = 2, color = 0;
  page(`${header('บันทึกการขับถ่าย', 'แตะรูปทรง แล้วแตะสี', 'health', false)}${trackbar('bowel')}
    <div class="grid" style="--n:3">${KINDS.map(([k, t], i) => `<button class="tile" data-kind="${i}">${POOP[k]}<span>${t}</span></button>`).join('')}</div>
    <h2>สี</h2><div class="grid" style="--n:4">${COLORS.map(([t, c], i) => `<button class="tile" data-color="${i}" style="min-height:72px;justify-content:center"><span style="width:32px;height:32px;border-radius:16px;border:2px solid var(--ink);background:${c}"></span><span style="font-size:11px">${t}</span></button>`).join('')}</div>
    <div class="warn" id="warn" hidden>สีดำ แดง หรือซีดเทา อาจมาจากอาหารหรือยา ถ้าไม่แน่ใจหรือเป็นซ้ำ ควรพบแพทย์</div><button class="pri" id="save">บันทึก</button>
    <div class="card"><h2>เดือนนี้ ${list.length} ครั้ง</h2>${list.slice(-8).reverse().map((x) => `<div class="between"><span>${thDate(x.day)}</span><span class="mute">${KINDS[x.kind][1]} · ${COLORS[x.color][0]}</span></div>`).join('')}</div>`);
  const draw = () => {
    $$('[data-kind]').forEach((b) => b.classList.toggle('on', Number(b.dataset.kind) === kind));
    $$('[data-color]').forEach((b) => b.classList.toggle('on', Number(b.dataset.color) === color));
    $('#warn').hidden = color < 4;
  };
  on('[data-kind]', (el) => { kind = Number(el.dataset.kind); draw(); });
  on('[data-color]', (el) => { color = Number(el.dataset.color); draw(); });
  $('#save').onclick = async () => { await kvSet(key, [...list, { day: today(), kind, color }].slice(-200)); toast('บันทึกแล้ว'); renderBowel(); };
  draw();
}

/* ---------- ร่างกายของฉัน ---------- */
const PARTS = [['weight', 'น้ำหนัก', 'กก.', 60], ['chest', 'รอบอก', 'นิ้ว', 34], ['waist', 'รอบเอว', 'นิ้ว', 30], ['hip', 'สะโพก', 'นิ้ว', 37], ['arm', 'ต้นแขน', 'นิ้ว', 11], ['thigh', 'ต้นขา', 'นิ้ว', 20]];
function renderBody() {
  newView();
  const read = (k) => (k === 'weight' ? Number(S.body.weight) : k === 'waist' ? toIn(S.body.waist) : toIn(S.extra[k])) || null;
  const vals = Object.fromEntries(PARTS.map(([k]) => [k, read(k)]));
  const startAt = S.extra.start || {};
  const LIMIT = { weight: [25, 300], waist: [12, 98] }; // ตรงกับช่วงที่ฐานข้อมูลรับ
  const note = (k, unit) => {
    const d = startAt[k] && vals[k] ? Math.round((vals[k] - startAt[k]) * 10) / 10 : 0;
    return !vals[k] ? 'ยังไม่ได้วัด' : d === 0 ? 'เท่าวันเริ่ม' : (d < 0 ? 'ลดลง ' : 'เพิ่มขึ้น ') + Math.abs(d) + ' ' + unit;
  };
  // วาดเฉพาะตัวละคร ไม่วาดทั้งหน้า จะได้ไม่เสียช่องที่กำลังพิมพ์
  const preview = () => {
    const ratio = vals.waist ? toCm(vals.waist) / S.body.height : null;
    $('#me').innerHTML = `${avatar(120)}${ratio ? `<span class="${ratio < 0.5 ? 'acc' : 'warn'}">เอวต่อส่วนสูง ${ratio.toFixed(2)} ${ratio < 0.5 ? '· ต่ำกว่า 0.5 ตามเกณฑ์' : '· 0.5 ขึ้นไป ควรดูแล'}</span>` : ''}`;
  };
  const draw = () => {
    page(`${header('ร่างกายของฉัน', 'กรอกตัวเลขแล้วตัวละครเปลี่ยนตาม', 'health', false)}${trackbar('body')}
      <div class="card center" id="me"></div>
      ${PARTS.map(([k, label, unit]) => `<label class="card row" style="flex-direction:row;padding:6px 12px"><div class="grow"><b>${label} (${unit})</b><div class="tiny" id="note-${k}">${note(k, unit)}</div></div><input data-k="${k}" type="text" inputmode="decimal" autocomplete="off" placeholder="—" value="${vals[k] ?? ''}" style="width:110px;text-align:center;font-weight:600"></label>`).join('')}
      <button class="pri" id="save">บันทึกวันนี้</button><button id="dress">แต่งตัวละคร</button><button class="link" data-back="refs">เกณฑ์เอวต่อส่วนสูงมาจากไหน</button>`);
    preview();
    $$('input[data-k]').forEach((el) => {
      el.onchange = () => {
        const k = el.dataset.k;
        const [, , unit] = PARTS.find((p) => p[0] === k);
        const [min, max] = LIMIT[k] || [1, 99];
        const n = Math.round(Number(el.value.trim().replace(',', '.')) * 10) / 10;
        if (!(n >= min && n <= max)) {
          if (el.value.trim()) toast(`กรอกได้ ${min}–${max} ${unit}`);
          el.value = vals[k] ?? '';
          return;
        }
        vals[k] = n;
        el.value = n;
        // ตัวละครเปลี่ยนทันทีก่อนบันทึก
        if (k === 'weight') S.body.weight = n; else if (k === 'waist') S.body.waist = toCm(n); else S.extra[k] = toCm(n);
        $('#note-' + k).textContent = note(k, unit);
        preview();
      };
    });
    $('#dress').onclick = () => renderCreator(() => go('body'));
    $('#save').onclick = async () => {
      S.extra.start = { ...vals, ...startAt };
      await q(db.from('body').update({ weight: S.body.weight, waist: S.body.waist }).eq('user_id', S.user.id));
      await kvSet('extra', S.extra);
      await kvSet('measure:' + today(), vals);
      // ให้ประวัติน้ำหนักบนหน้าแรกตรงกัน
      if (vals.weight) {
        const key = 'weight:' + today().slice(0, 7);
        await kvSet(key, { ...(await kvGet(key, {})), [today()]: vals.weight });
      }
      toast('บันทึกแล้ว');
      go('body');
    };
  };
  draw();
}

/* ---------- ที่มาของตัวเลข ---------- */
function renderRefs() {
  newView();
  const item = (t, v) => `<div class="card"><h2>${t}</h2><span class="mute">${v}</span></div>`;
  page(`${header('ที่มาของตัวเลข', 'เป็นค่าแนะนำทั่วไป ไม่ใช่คำแนะนำทางการแพทย์', 'me', false)}
    ${item('เป้าแคลต่อวัน', 'สูตร Mifflin-St Jeor คูณระดับกิจกรรม')}
    ${item('โปรตีน คาร์บ ไขมัน', 'โปรตีน 1.2 ก. ต่อน้ำหนัก 1 กก. (เล่นเวท 1.6) ถ้า BMI เกิน 25 คิดจากน้ำหนักที่ BMI 25 · ไขมัน 30% ของแคล · คาร์บคือแคลที่เหลือ')}
    ${item('ออกกำลังกาย', 'WHO: แอโรบิกปานกลาง 150 นาที และเวท 2 วันต่อสัปดาห์ สำหรับผู้ใหญ่')}
    ${item('น้ำตาล โซเดียม ใยอาหาร', 'WHO: โซเดียมไม่เกิน 2,000 มก. น้ำตาลเติมควรต่ำกว่า 5% ของพลังงาน ใยอาหารอย่างน้อย 25 ก.')}
    ${item('เอวต่อส่วนสูง', 'NICE: ควรต่ำกว่า 0.5')}
    ${item('แคลของอาหาร', 'เป็นค่าประมาณตัวอย่าง ยังไม่ได้ตรวจกับแหล่งข้อมูลจริง')}`);
}
