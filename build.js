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
  _dishes: [ // เป็นเมนู ไม่ใช่วัตถุดิบ ไม่โชว์ให้เลือก เก็บไว้ให้เมนูเก่าที่เคยใช้ยังแก้ได้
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

// วิธีทำของเนื้อสัตว์: [แคล, โปรตีน, ไขมัน] ต่อ 100 กรัม ตามลำดับ COOKS (ค่าประมาณ ทอด/ผัดรวมน้ำมันที่ซึมแล้ว)
const COOKS = [['ต้ม', 'ต้ม/นึ่ง'], ['ย่าง', 'ย่าง'], ['ทอด', 'ทอด'], ['ผัด', 'ผัด']];
const COOKED = {
  'หมูเนื้อแดง': [[185, 30, 7], [210, 31, 9], [290, 29, 19], [260, 27, 17]],
  'หมูสับ': [[240, 25, 15], [270, 26, 18], [340, 25, 27], [310, 23, 24]],
  'หมูสามชั้น': [[390, 17, 36], [460, 20, 42], [540, 19, 51], [500, 16, 48]],
  'อกไก่': [[155, 31, 3], [170, 32, 4], [240, 30, 13], [220, 28, 11]],
  'ไก่ติดหนัง': [[220, 25, 13], [245, 27, 15], [300, 25, 22], [290, 23, 22]],
  'เนื้อวัว': [[230, 28, 13], [250, 28, 15], [320, 27, 23], [300, 25, 22]],
  'ปลา': [[125, 25, 3], [150, 27, 5], [230, 25, 14], [210, 22, 13]],
  'กุ้ง': [[100, 23, 1], [115, 25, 2], [240, 20, 13], [190, 20, 11]],
  'ปลาหมึก': [[105, 18, 2], [125, 21, 2], [230, 17, 12], [190, 16, 11]],
  'ลูกชิ้น': [[150, 12, 8], [175, 13, 10], [260, 13, 19], [230, 11, 17]],
  'ตับ': [[165, 25, 5], [185, 27, 7], [260, 25, 16], [240, 23, 15]],
  'เต้าหู้': [[80, 8, 4.5], [130, 12, 8], [270, 17, 20], [180, 10, 14]],
};
// กลุ่มที่ชื่อขึ้นต้นด้วย _ ไม่โชว์ในรายการ เลือกผ่านปุ่ม "ทำแบบไหน"
INGREDIENTS._cooked = Object.entries(COOKED).flatMap(([base, list]) => {
  const plain = INGREDIENTS['เนื้อสัตว์ / โปรตีน'];
  return COOKS.map(([m], i) => [base + m, ...list[i], plain.find((x) => x[0] === base)[4]])
    .filter((x) => !plain.some((y) => y[0] === x[0]));
});

// เมนูที่ยังไม่มีในระบบ: คนแรกที่สร้างเลือกได้ว่าจะแชร์เข้าคลังของทุกคนไหม
function askShare(name, kcal) {
  return new Promise((resolve) => {
    const box = document.createElement('div');
    box.id = 'shareask';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    const bits = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join('');
    const colors = ['#c43d3d', '#f5c84c', '#4f8f6b', '#5b86d6', '#e8a08c'];
    box.innerHTML = `<style>
      #shareask{position:fixed;inset:0;z-index:1000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;overflow:hidden;background:radial-gradient(circle at 50% 30%,#ffe3d6,#fffaf6 70%);animation:sh-in .35s ease both}
      #shareask .snow{position:absolute;top:-30px;color:#e8a08c;animation:sh-fall linear infinite;pointer-events:none}
      #shareask .gift{width:190px;height:190px;animation:sh-bob 2.2s ease-in-out infinite}
      #shareask .lid{transform-origin:100px 78px;animation:sh-lid 2.2s ease-in-out infinite}
      #shareask .heart{opacity:0;animation:sh-heart 2.2s ease-out infinite}
      #shareask h2{font-size:26px;margin:0;animation:sh-up .5s .15s ease both}
      #shareask p{margin:0;max-width:300px;animation:sh-up .5s .25s ease both}
      #shareask .acts{display:flex;flex-direction:column;gap:12px;width:min(340px,100%);margin-top:10px;animation:sh-up .5s .35s ease both;position:relative}
      #shareask .acts button{min-height:56px}
      #shareask.sent .gift{animation:sh-fly 1.2s ease-in forwards}
      #shareask.sent .acts{visibility:hidden}
      #shareask .conf{position:absolute;left:50%;top:38%;width:10px;height:16px;border-radius:3px;opacity:0;pointer-events:none}
      #shareask.sent .conf{animation:sh-pop 1.3s ease-out forwards}
      @keyframes sh-in{from{opacity:0}}
      @keyframes sh-up{from{opacity:0;transform:translateY(14px)}}
      @keyframes sh-bob{50%{transform:translateY(-12px) rotate(-3deg)}}
      @keyframes sh-lid{30%,60%{transform:translateY(-22px) rotate(-10deg)}}
      @keyframes sh-heart{25%{opacity:1}100%{opacity:0;transform:translateY(-55px)}}
      @keyframes sh-fall{to{transform:translateY(110vh) rotate(260deg)}}
      @keyframes sh-fly{25%{transform:scale(1.15) rotate(6deg)}100%{transform:translateY(-75vh) scale(.3) rotate(-25deg);opacity:0}}
      @keyframes sh-pop{8%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r))}}
      @media (prefers-reduced-motion:reduce){#shareask,#shareask *{animation:none!important}}
    </style>
    ${bits(14, (i) => `<span class="snow" aria-hidden="true" style="left:${(i * 37) % 100}%;font-size:${16 + (i % 4) * 6}px;animation-duration:${6 + (i % 5)}s;animation-delay:-${i * 0.7}s">✻</span>`)}
    ${bits(28, (i) => `<i class="conf" style="background:${colors[i % 5]};--x:${Math.round(Math.cos(i * 2.4) * (90 + (i % 5) * 35))}px;--y:${Math.round(Math.sin(i * 2.4) * (120 + (i % 4) * 50))}px;--r:${i * 70}deg"></i>`)}
    <svg class="gift" viewBox="0 0 200 200" aria-hidden="true">
      <g fill="#e2574c">${[[72, 60, 0], [104, 48, 0.5], [130, 64, 1]].map(([x, y, d]) => `<path class="heart" style="animation-delay:${d}s" transform="translate(${x} ${y})" d="M0 6C-14-6-6-18 0-7C6-18 14-6 0 6z"/>`).join('')}</g>
      <rect x="42" y="92" width="116" height="88" rx="14" fill="#c43d3d" stroke="#3a1410" stroke-width="5"/>
      <rect x="88" y="92" width="24" height="88" fill="#f5c84c" stroke="#3a1410" stroke-width="5"/>
      <circle cx="68" cy="132" r="6" fill="#3a1410"/><circle cx="132" cy="132" r="6" fill="#3a1410"/>
      <path d="M62 152q10 14 22 1M116 153q12 13 22-1" fill="none" stroke="#3a1410" stroke-width="5" stroke-linecap="round"/>
      <g class="lid"><rect x="30" y="66" width="140" height="34" rx="12" fill="#e2574c" stroke="#3a1410" stroke-width="5"/>
        <rect x="88" y="66" width="24" height="34" fill="#f5c84c" stroke="#3a1410" stroke-width="5"/>
        <path d="M100 64C50 66 50 14 100 50C150 14 150 66 100 64z" fill="#f5c84c" stroke="#3a1410" stroke-width="5" stroke-linejoin="round"/></g>
    </svg>
    <h2 id="sht">แชร์เมนูให้เพื่อนไหม</h2>
    <p id="shp"><b>${esc(name)}</b> · ${num(kcal)} kcal<br><span class="mute">ยังไม่มีในระบบ คุณเป็นคนแรกเลย<br>เพื่อนจะเห็นชื่อ แคล และวัตถุดิบ ไม่เห็นรูป</span></p>
    <div class="acts"><button class="pri" id="shyes">แชร์ให้เพื่อน</button><button id="shno">เก็บไว้คนเดียว</button></div>`;
    document.body.appendChild(box);
    const done = (yes) => { box.remove(); resolve(yes); };
    box.querySelector('#shno').onclick = () => done(false);
    box.querySelector('#shyes').onclick = () => resolve.call(null, box);
  });
}
// ถามแล้วแชร์ถ้าผู้ใช้ตกลง เมนูของตัวเองบันทึกไปแล้ว ส่วนนี้พลาดได้
async function offerShare(name, kcal, protein, fat, items) {
  const answer = await askShare(name, kcal);
  if (!answer) return;
  const box = answer;
  box.querySelectorAll('button').forEach((b) => { b.disabled = true; });
  try {
    const row = await q(db.from('shared_menus').insert({ user_id: S.user.id, name, kcal, protein, fat, items }).select().single());
    S.menus = [...(S.menus || []), row];
    box.classList.add('sent');
    box.querySelector('#sht').textContent = 'แชร์แล้ว!';
    box.querySelector('#shp').textContent = 'ขอบคุณนะ เพื่อน ๆ จะเจอเมนูนี้ในคลังเลย';
    await new Promise((r) => setTimeout(r, 1700));
  } catch {
    toast('แชร์ไม่สำเร็จ แต่เมนูบันทึกไว้ให้คุณแล้ว');
  }
  box.remove();
}
const sharedMenu = (name) => (S.menus || []).find((m) => m.name === name);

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
  let image = null, cook = '';
  // วัตถุดิบที่จะใส่จริง รวมวิธีทำที่เลือกไว้
  const picked = () => { const x = all[$('#ing').value]; return (cook && COOKED[x[0]] && all.find((y) => y[0] === x[0] + cook)) || x; };
  const drawCook = () => {
    $('#cook').hidden = !COOKED[all[$('#ing').value][0]];
    $$('[data-cook]').forEach((b) => b.classList.toggle('on', b.dataset.cook === cook));
  };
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
      <label>วัตถุดิบ<select id="ing">${Object.entries(INGREDIENTS).filter(([g]) => g[0] !== '_').map(([g, list]) => `<optgroup label="${g}">${list.map((x) => `<option value="${all.indexOf(x)}">${x[0]}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <div class="col" id="cook" hidden><span>ทำแบบไหน</span>
        <div class="seg" style="grid-template-columns:repeat(5,auto);gap:2px">${[['', 'ไม่ระบุ'], ...COOKS].map(([k, t]) => `<button type="button" data-cook="${k}" style="padding:6px 3px;font-size:13px;min-width:0">${t}</button>`).join('')}</div>
        <span class="tiny">ทอดกับผัด คิดน้ำมันที่ซึมเข้าไปให้แล้ว</span></div>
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
      let at = r.def ? addScanned(r.def) : all.findIndex((x) => x[0] === r.ing);
      if (at < 0) return;
      cook = '';
      const base = Object.keys(COOKED).find((b) => INGREDIENTS._cooked.includes(all[at]) && COOKS.some(([m]) => b + m === r.ing));
      if (base) { cook = r.ing.slice(base.length); at = all.findIndex((x) => x[0] === base); }
      if (editing) rows.push(editing);
      editing = rows.splice(i, 1)[0];
      // ของที่ไม่โชว์ในรายการแล้ว ใส่ตัวเลือกกลับมาเฉพาะตอนแก้
      if (!$$('#ing option').some((o) => Number(o.value) === at)) $('#ing').prepend(new Option(all[at][0], at));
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
    drawCook();
  };
  $('#ing').onchange = () => { cook = ''; setUnits(); };
  on('[data-cook]', (el) => { cook = el.dataset.cook; drawCook(); });
  $('#unit').onchange = () => { $('#amt').value = unitsOf(all[$('#ing').value])[$('#unit').value][0] === 'กรัม' ? 100 : 1; };
  $('#af').onsubmit = (e) => {
    e.preventDefault();
    const x = picked();
    const u = unitsOf(x)[$('#unit').value];
    const n = Number($('#amt').value.trim().replace(',', '.'));
    if (!(n > 0 && n <= 5000)) return toast('กรอกจำนวนเป็นตัวเลขมากกว่า 0');
    const k = (n * u[1]) / 100;
    rows.push({ label: u[0] === 'kcal' ? 'อย่างอื่น' : `${x[0]} ${n} ${u[0]}`, kcal: x[1] * k, p: x[2] * k, f: x[3] * k, ing: x[0], unit: u[0], n, ...(all.indexOf(x) >= builtIn ? { def: x } : {}) });
    editing = null;
    cook = '';
    drawCook();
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
      // เมนูที่เราเป็นคนแชร์ไว้ อันกลางเปลี่ยนตาม
      const menu = sharedMenu(existing.name);
      if (menu?.user_id === S.user.id) {
        const next = { kcal, protein: p, fat: f, items: rows };
        await q(db.from('shared_menus').update(next).eq('id', menu.id));
        Object.assign(menu, next);
      }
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
    const typed = n;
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
      if (n === typed && !/\(ทำเอง/.test(n)) await offerShare(n, kcal, Math.round(sum('p')), Math.round(sum('f')), rows);
      done({ n: row.name, k: row.kcal, c: -1, i: 'smile', g: '' });
    } finally {
      if ($('#bsave')) $('#bsave').disabled = false;
    }
  };
  setUnits();
  draw();
}
