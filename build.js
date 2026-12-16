// สร้างเมนูเองจากวัตถุดิบ แล้วคำนวณแคล โปรตีน ไขมันให้
'use strict';
const tbsp = (g) => [['ช้อนโต๊ะ', g], ['ช้อนชา', g / 3]];
// [ชื่อ, แคล, โปรตีน, ไขมัน (ต่อ 100 กรัม ค่าประมาณ), หน่วย [[ชื่อหน่วย, กรัม], ...]]
const INGREDIENTS = {
  'ข้าว / เส้น': [
    ['ข้าวสวย', 130, 2.7, 0.3, [['ทัพพี', 60]]],
    ['ข้าวกล้อง', 123, 2.7, 1, [['ทัพพี', 60]]],
    ['ข้าวเหนียว', 200, 4, 0.4, [['ปั้น', 40], ['ห่อ', 120]]],
    ['เส้นก๋วยเตี๋ยว', 140, 2, 0.5, [['ทัพพี', 60]]],
    ['ขนมจีน', 110, 2, 0.2, [['จับ', 80]]],
    ['วุ้นเส้น', 85, 0.2, 0.1, [['ทัพพี', 60]]],
  ],
  'กับข้าว (ร้านข้าวแกง)': [
    ['แกงเขียวหวาน', 120, 7, 8, [['ทัพพี', 80]]],
    ['แกงเผ็ด', 140, 9, 10, [['ทัพพี', 80]]],
    ['พะแนง', 200, 12, 14, [['ทัพพี', 80]]],
    ['มัสมั่น', 180, 10, 12, [['ทัพพี', 80]]],
    ['แกงส้ม', 50, 5, 1.5, [['ทัพพี', 80]]],
    ['แกงจืด', 50, 5, 2.5, [['ทัพพี', 80]]],
    ['ผัดกะเพรา', 200, 16, 13, [['ทัพพี', 70]]],
    ['ผัดพริกแกง', 190, 14, 12, [['ทัพพี', 70]]],
    ['ผัดผัก', 100, 3, 7, [['ทัพพี', 70]]],
    ['ไข่พะโล้', 160, 10, 10, [['ฟอง', 60], ['ทัพพี', 80]]],
    ['ลาบ / น้ำตก', 170, 19, 9, [['ทัพพี', 70]]],
  ],
  'เนื้อสัตว์ / โปรตีน': [
    ['หมูเนื้อแดง', 200, 28, 9, []],
    ['หมูสับ', 260, 25, 18, [['ทัพพี', 60]]],
    ['หมูสามชั้น', 450, 15, 43, [['ชิ้น', 20]]],
    ['หมูกรอบ', 500, 18, 46, [['ชิ้น', 20]]],
    ['หมูทอด', 300, 26, 21, [['ชิ้น', 40]]],
    ['อกไก่', 165, 31, 3.6, [['ชิ้น', 120]]],
    ['ไก่ติดหนัง', 240, 26, 15, [['ชิ้น', 80]]],
    ['ไก่ทอด', 290, 24, 19, [['ชิ้น', 100]]],
    ['เนื้อวัว', 250, 26, 16, []],
    ['ปลา', 130, 25, 3, [['ชิ้น', 100]]],
    ['ปลาทอด', 230, 25, 14, [['ชิ้น', 100]]],
    ['กุ้ง', 100, 23, 1, [['ตัว', 15]]],
    ['ปลาหมึก', 110, 18, 2, []],
    ['ลูกชิ้น', 150, 12, 8, [['ลูก', 10]]],
    ['ตับ', 165, 25, 5, []],
    ['เต้าหู้', 80, 8, 4.5, [['หลอด', 120]]],
  ],
  'ไข่': [
    ['ไข่ต้ม', 140, 12, 10, [['ฟอง', 50]]],
    ['ไข่ดาว', 200, 10, 15, [['ฟอง', 60]]],
    ['ไข่เจียว', 250, 12, 20, [['ฟอง', 100]]],
  ],
  'ผัก': [
    ['ผักรวม', 30, 2, 0.3, [['ทัพพี', 50]]],
    ['ผักสด', 20, 1, 0.2, [['กำมือ', 40]]],
    ['ฟักทอง', 35, 1, 0.2, [['ชิ้น', 40]]],
    ['ข้าวโพด', 95, 3.4, 1.5, [['ฝัก', 120]]],
    ['มันฝรั่ง', 87, 2, 0.1, [['หัว', 150]]],
  ],
  'เครื่องปรุง': [
    ['น้ำมัน', 884, 0, 100, tbsp(14)],
    ['น้ำตาล', 390, 0, 0, tbsp(12)],
    ['น้ำปลา', 50, 8, 0, tbsp(15)],
    ['ซีอิ๊วขาว', 60, 8, 0, tbsp(15)],
    ['ซีอิ๊วดำหวาน', 260, 3, 0, tbsp(18)],
    ['ซอสหอยนางรม', 110, 2, 0, tbsp(18)],
    ['ซอสปรุงรส', 80, 10, 0, tbsp(15)],
    ['ซอสพริก', 110, 1, 0.3, tbsp(16)],
    ['ซอสมะเขือเทศ', 110, 1, 0.2, tbsp(16)],
    ['พริกแกง', 120, 4, 5, tbsp(15)],
    ['กะทิ', 200, 2, 21, [...tbsp(15), ['ทัพพี', 60]]],
    ['กระเทียม', 150, 6, 0.5, tbsp(9)],
    ['พริก', 40, 2, 0.4, tbsp(6)],
    ['มะนาว', 25, 0.4, 0.1, tbsp(15)],
    ['น้ำจิ้มสุกี้', 150, 2, 5, tbsp(16)],
    ['มายองเนส', 680, 1, 75, tbsp(14)],
    ['เนย', 720, 1, 81, tbsp(14)],
  ],
  'ไม่มีในรายการ': [
    ['อย่างอื่น (ใส่แคลเอง)', 100, 0, 0, [['kcal', 1]]],
  ],
};

// วัตถุดิบตั้งต้นของเมนูในแอปที่คนทำเองบ่อย [วัตถุดิบ, จำนวน, หน่วย] เอาไปแก้ต่อได้
const U_G = 'กรัม', U_T = 'ทัพพี', U_S = 'ช้อนโต๊ะ';
const krapao = (meat) => [['ข้าวสวย', 3, U_T], meat, ['น้ำมัน', 1, U_S], ['ซอสหอยนางรม', 1, U_S], ['น้ำปลา', 1, U_S], ['กระเทียม', 1, U_S], ['พริก', 1, U_S], ['ผักสด', 1, 'กำมือ']];
const friedRice = (meat) => [['ข้าวสวย', 3, U_T], meat, ['ไข่ดาว', 1, 'ฟอง'], ['น้ำมัน', 1, U_S], ['ซีอิ๊วขาว', 1, U_S], ['ผักรวม', 1, U_T]];
const STARTERS = {
  'สุกี้น้ำ': [['วุ้นเส้น', 2, U_T], ['หมูเนื้อแดง', 100, U_G], ['ไข่ต้ม', 1, 'ฟอง'], ['ผักรวม', 3, U_T], ['น้ำจิ้มสุกี้', 2, U_S]],
  'สุกี้แห้ง': [['วุ้นเส้น', 2, U_T], ['หมูเนื้อแดง', 100, U_G], ['ไข่ต้ม', 1, 'ฟอง'], ['ผักรวม', 3, U_T], ['น้ำมัน', 1, U_S], ['น้ำจิ้มสุกี้', 2, U_S]],
  'กะเพราหมูสับ': krapao(['หมูสับ', 100, U_G]),
  'กะเพราไก่': krapao(['อกไก่', 120, U_G]),
  'กะเพรากุ้ง': krapao(['กุ้ง', 120, U_G]),
  'กะเพราทะเล': krapao(['ปลาหมึก', 120, U_G]),
  'กะเพราหมูกรอบ': krapao(['หมูกรอบ', 100, U_G]),
  'กะเพราคลีน': [['ข้าวกล้อง', 2, U_T], ['อกไก่', 120, U_G], ['น้ำมัน', 1, 'ช้อนชา'], ['ซีอิ๊วขาว', 1, U_S], ['กระเทียม', 1, U_S], ['ผักสด', 1, 'กำมือ']],
  'ข้าวผัดหมู': friedRice(['หมูเนื้อแดง', 80, U_G]),
  'ข้าวผัดกุ้ง': friedRice(['กุ้ง', 100, U_G]),
  'ข้าวไข่เจียว': [['ข้าวสวย', 3, U_T], ['ไข่เจียว', 1, 'ฟอง']],
  'ข้าวไข่ดาว': [['ข้าวสวย', 3, U_T], ['ไข่ดาว', 1, 'ฟอง']],
  'ข้าวหมูกระเทียม': [['ข้าวสวย', 3, U_T], ['หมูเนื้อแดง', 100, U_G], ['น้ำมัน', 1, U_S], ['กระเทียม', 1, U_S], ['ซอสปรุงรส', 1, U_S]],
  'ก๋วยเตี๋ยวน้ำใสหมู': [['เส้นก๋วยเตี๋ยว', 2, U_T], ['หมูเนื้อแดง', 80, U_G], ['ลูกชิ้น', 4, 'ลูก'], ['ผักสด', 1, 'กำมือ'], ['น้ำปลา', 1, U_S]],
  'ต้มจืดเต้าหู้หมูสับ': [['เต้าหู้', 1, 'หลอด'], ['หมูสับ', 60, U_G], ['ผักรวม', 2, U_T], ['ซีอิ๊วขาว', 1, U_S]],
  'ต้มยำน้ำใส': [['กุ้ง', 100, U_G], ['ผักรวม', 2, U_T], ['น้ำปลา', 1, U_S], ['มะนาว', 1, U_S], ['พริก', 1, U_S]],
  'ผัดผักรวม': [['ผักรวม', 3, U_T], ['น้ำมัน', 1, U_S], ['ซอสหอยนางรม', 1, U_S]],
  'ไข่เจียว': [['ไข่เจียว', 1, 'ฟอง']],
  'ไข่เจียวหมูสับ': [['ไข่เจียว', 1, 'ฟอง'], ['หมูสับ', 30, U_G]],
  'สลัดอกไก่': [['อกไก่', 100, U_G], ['ผักสด', 3, 'กำมือ'], ['มายองเนส', 1, U_S]],
  'ผัดซีอิ๊ว': [['เส้นก๋วยเตี๋ยว', 3, U_T], ['หมูเนื้อแดง', 80, U_G], ['ไข่ดาว', 1, 'ฟอง'], ['ผักรวม', 2, U_T], ['น้ำมัน', 2, U_S], ['ซีอิ๊วดำหวาน', 1, U_S]],
};
function starterRows(food) {
  const list = STARTERS[food.n];
  if (!list) return [{ label: `${food.n} 1 ที่ (ค่าในแอป)`, kcal: food.k, p: PF[food.n]?.[0] || 0, f: PF[food.n]?.[1] || 0 }];
  const all = Object.values(INGREDIENTS).flat();
  return list.map(([ing, n, unit]) => {
    const x = all.find((i) => i[0] === ing);
    const g = unit === 'กรัม' ? 1 : x[4].find((u) => u[0] === unit)[1];
    const k = (n * g) / 100;
    return { label: `${ing} ${n} ${unit}`, kcal: x[1] * k, p: x[2] * k, f: x[3] * k, ing, unit, n };
  });
}

// start = วัตถุดิบของครั้งก่อน เมื่อทำเมนูเดิมอีกครั้งแบบปรับสัดส่วน
// existing = แถวเมนูของฉันที่กำลังปรับสัดส่วน (ไม่สร้างเมนูใหม่ในคลัง)
function renderBuild(name, done, back, start = [], existing = null) {
  const all = Object.values(INGREDIENTS).flat();
  const builtIn = all.length;
  const rows = start.map((r) => ({ ...r }));
  let image = null;
  const unitsOf = (x) => (x[4][0]?.[0] === 'kcal' || x[5] ? x[4] : [...x[4], ['กรัม', 1]]);
  // วัตถุดิบจากการสแกน เติมเข้ารายการให้เลือกได้ คืนลำดับใน all
  const addScanned = (x) => {
    let i = all.findIndex((y) => y[0] === x[0]);
    if (i < 0) {
      i = all.push(x) - 1;
      const o = document.createElement('option');
      o.value = i;
      o.textContent = x[0];
      $('#ing').prepend(o);
    }
    return i;
  };
  page(`<button class="link" id="back">‹ กลับ</button><h1>${existing ? esc(existing.name) : 'สร้างเมนูเอง'}</h1>
    <label ${existing ? 'hidden' : ''}>ชื่อเมนู<input id="bn" maxlength="80" placeholder="เช่น ข้าวราดแกง" value="${esc(name)}"></label>
    <div class="col center" id="bpic"></div>
    <label id="bpick" style="display:${existing ? 'none' : 'flex'};flex-direction:row;align-items:center;justify-content:center;min-height:48px;padding:0 14px;border-radius:22px;border:2px solid var(--line);background:var(--card);cursor:pointer;gap:8px">${CAM}ถ่ายรูป / แนบรูปเมนู (ไม่ใส่ก็ได้)<input id="bphoto" type="file" accept="image/*" hidden></label>
    <div class="card center"><span class="big" id="bk"></span><span class="mute" id="bm"></span></div>
    <div class="card"><h2>ใส่อะไรบ้าง</h2><div id="rows" class="col"></div></div>
    <form class="card" id="af"><h2>เพิ่มวัตถุดิบ</h2>
      <button type="button" id="bscan" style="display:flex;align-items:center;justify-content:center;gap:10px;background:var(--soft);border:2.5px solid var(--acc);color:var(--acc);font-weight:700">${CAM}สแกนบาร์โค้ดวัตถุดิบ</button>
      <label>วัตถุดิบ<select id="ing">${Object.entries(INGREDIENTS).map(([g, list]) => `<optgroup label="${g}">${list.map((x) => `<option value="${all.indexOf(x)}">${x[0]}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <div class="grid" style="--n:2"><label>จำนวน<input id="amt" type="text" inputmode="decimal" autocomplete="off" value="1"></label>
      <label>หน่วย<select id="unit"></select></label></div>
      <button>+ ใส่ในเมนู</button></form>
    ${existing ? '<button class="pri" id="bonce">ใช้สัดส่วนนี้แค่ครั้งนี้</button><button id="balways">ใช้สัดส่วนนี้ตลอด (ทับอันเดิม)</button>' : '<button class="pri" id="bsave">บันทึกเมนูนี้</button>'}
    <span class="mute">ค่าประมาณจากวัตถุดิบทั่วไป อาจต่างจากของจริง · อย่าลืมน้ำมันที่ใช้ผัดหรือทอด</span>`);
  newView();
  let editing = null;
  const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
  const draw = () => {
    $('#bk').textContent = num(Math.round(sum('kcal'))) + ' kcal';
    $('#bm').textContent = `โปรตีน ${num(Math.round(sum('p')))} g · ไขมัน ${num(Math.round(sum('f')))} g`;
    $('#rows').innerHTML = rows.map((r, i) => `<div class="row"><button type="button" class="plain grow" data-fix="${i}" aria-label="แก้ ${esc(r.label)}" style="text-align:left;justify-content:flex-start;padding:0;min-width:0;border-radius:0;text-decoration:underline">${esc(r.label)}</button><span class="mute">${num(Math.round(r.kcal))} kcal</span><button type="button" class="link" data-rm="${i}" aria-label="ลบ ${esc(r.label)}">✕</button></div>`).join('') || '<span class="mute">ยังไม่มี เลือกวัตถุดิบด้านล่างแล้วกด + ใส่ในเมนู</span>';
    on('[data-rm]', (el) => { rows.splice(Number(el.dataset.rm), 1); draw(); });
    // แตะชื่อวัตถุดิบ = ดึงกลับมาที่ช่องกรอกเพื่อแก้จำนวน
    on('[data-fix]', (el) => {
      const i = Number(el.dataset.fix), r = rows[i];
      const at = r.def ? addScanned(r.def) : all.findIndex((x) => x[0] === r.ing);
      if (at < 0) return;
      if (editing) rows.push(editing);
      editing = rows.splice(i, 1)[0];
      $('#ing').value = at;
      setUnits();
      $('#unit').value = Math.max(0, unitsOf(all[at]).findIndex((u) => u[0] === r.unit));
      $('#amt').value = r.n;
      draw();
      $('#af').scrollIntoView({ block: 'center' });
      $('#amt').focus();
      toast('แก้จำนวน แล้วกด + ใส่ในเมนู');
    });
  };
  const setUnits = () => {
    const units = unitsOf(all[$('#ing').value]);
    $('#unit').innerHTML = units.map((u, i) => `<option value="${i}">${u[0]}</option>`).join('');
    $('#amt').value = units[0][1] === 1 ? 100 : 1;
  };
  $('#ing').onchange = setUnits;
  $('#unit').onchange = () => { $('#amt').value = unitsOf(all[$('#ing').value])[$('#unit').value][0] === 'กรัม' ? 100 : 1; };
  $('#af').onsubmit = (e) => {
    e.preventDefault();
    const x = all[$('#ing').value];
    const u = unitsOf(x)[$('#unit').value];
    const n = Number($('#amt').value.trim().replace(',', '.'));
    if (!(n > 0 && n <= 5000)) return toast('กรอกจำนวนเป็นตัวเลขมากกว่า 0');
    const k = (n * u[1]) / 100;
    rows.push({ label: u[0] === 'kcal' ? 'อย่างอื่น' : `${x[0]} ${n} ${u[0]}`, kcal: x[1] * k, p: x[2] * k, f: x[3] * k, ing: x[0], unit: u[0], n, ...(all.indexOf(x) >= builtIn ? { def: x } : {}) });
    editing = null;
    draw();
  };
  $('#bscan').onclick = async () => {
    const p = await scanIngredient();
    if (!p || !$('#ing')) return;
    $('#ing').value = addScanned(productIngredient(p));
    setUnits();
    $('#amt').value = 1;
    toast('เจอแล้ว เลือกจำนวน แล้วกด + ใส่ในเมนู');
  };
  $('#back').onclick = back;
  const showPic = () => {
    $('#bpic').innerHTML = image ? `${foodPic({ prod: { image } }, 140)}<button type="button" class="link" id="bnopic">เอารูปออก</button>` : '';
    if ($('#bnopic')) $('#bnopic').onclick = () => { image = null; $('#bphoto').value = ''; showPic(); };
  };
  $('#bphoto').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try { image = await smallPhoto(file); showPic(); } catch { toast('ใช้รูปนี้ไม่ได้ ลองรูปอื่น'); }
  };
  const remake = async (always) => {
    if (editing) return toast('กด + ใส่ในเมนู ให้วัตถุดิบที่กำลังแก้ก่อน');
    if (!rows.length) return toast('ใส่วัตถุดิบอย่างน้อย 1 อย่าง');
    const kcal = Math.round(sum('kcal')), p = Math.round(sum('p')), f = Math.round(sum('f'));
    if (kcal > 5000) return toast('เกิน 5,000 kcal ลองเช็กจำนวนอีกที');
    const food = { n: existing.name, k: kcal, c: -1, i: 'smile', g: '' };
    if (!always) return done({ ...food, once: [p, f, kcal] });
    if (!confirm(`เปลี่ยน "${existing.name}" เป็น ${num(kcal)} kcal ตั้งแต่ครั้งนี้ไปไหม\nมื้อที่เคยบันทึกแล้วไม่เปลี่ยน`)) return;
    $('#balways').disabled = true;
    try {
      await freezeMacros(existing.name);
      await q(db.from('foods').update({ kcal }).eq('id', existing.id));
      existing.kcal = kcal;
      await kvSet('ing:' + existing.id, rows);
      S.myPF = { ...(await kvGet('myfoods', {})), [existing.name]: [p, f, kcal] };
      await kvSet('myfoods', S.myPF);
      done(food);
    } catch {
      if ($('#balways')) $('#balways').disabled = false;
      toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง');
    }
  };
  if (existing) {
    $('#bonce').onclick = () => remake(false);
    $('#balways').onclick = () => remake(true);
  }
  if ($('#bsave')) $('#bsave').onclick = async () => {
    // ชื่อห้ามมี + หรือ (×...) เพราะใช้คั่นท็อปปิ้งกับจำนวนในรายการที่บันทึก
    let n = $('#bn').value.replace(/[+×]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!n) return toast('ตั้งชื่อเมนูก่อน');
    if (editing) return toast('กด + ใส่ในเมนู ให้วัตถุดิบที่กำลังแก้ก่อน');
    if (!rows.length) return toast('ใส่วัตถุดิบอย่างน้อย 1 อย่าง');
    const kcal = Math.round(sum('kcal'));
    if (kcal > 5000) return toast('เกิน 5,000 kcal ลองเช็กจำนวนอีกที');
    n = freeName(n);
    if (!n) return $('#bn').focus();
    $('#bsave').disabled = true;
    try {
      const row = await q(db.from('foods').insert({ name: n, kcal }).select().single());
      S.own.push(row);
      if (image) await savePic(row, image).catch(() => toast('เก็บรูปไม่สำเร็จ แต่เมนูบันทึกแล้ว'));
      await kvSet('ing:' + row.id, rows).catch(() => {}); // ไว้ปรับสัดส่วนครั้งหน้า
      await markAdded(n);
      S.myPF = { ...(await kvGet('myfoods', {})), [n]: [Math.round(sum('p')), Math.round(sum('f')), kcal] };
      await kvSet('myfoods', S.myPF);
      done({ n: row.name, k: row.kcal, c: -1, i: 'smile', g: '' });
    } finally {
      if ($('#bsave')) $('#bsave').disabled = false;
    }
  };
  setUnits();
  draw();
}
