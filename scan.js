// สแกนบาร์โค้ดสินค้า: หาในตารางที่เพื่อน ๆ กรอกไว้ก่อน แล้วค่อยถาม Open Food Facts ถ้าไม่มีให้กรอกจากฉลาก
'use strict';
// ตัวอ่านบาร์โค้ด (zxing-wasm) ใช้ได้ทั้ง Safari บน iPhone และเบราว์เซอร์อื่น
let scanLib = null;
function loadScanLib() {
  scanLib ||= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/barcode-detector@3.0.8/dist/iife/ponyfill.js';
    s.onload = () => ok(new BarcodeDetectionAPI.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }));
    s.onerror = () => { scanLib = null; s.remove(); fail(new Error('load')); };
    document.head.appendChild(s);
  });
  return scanLib;
}
async function readBarcode(source) {
  const hits = await (await loadScanLib()).detect(source);
  return hits.find((x) => /^\d{8,14}$/.test(x.rawValue))?.rawValue || null;
}
function camError(e) {
  if (e?.name === 'NotAllowedError') return 'แอปยังไม่ได้รับอนุญาตให้ใช้กล้อง กดเปิดกล้องอีกครั้งแล้วเลือก "อนุญาต"';
  if (e?.name === 'NotReadableError') return 'กล้องถูกแอปอื่นใช้อยู่ ปิดแอปนั้นแล้วลองใหม่';
  if (e?.message === 'load') return 'โหลดตัวอ่านบาร์โค้ดไม่ได้ เช็กเน็ตแล้วลองใหม่';
  return 'เปิดกล้องไม่ได้ ใช้ถ่ายรูปหรือพิมพ์เลขด้านล่างแทนได้';
}

// รูปสินค้า: รับเฉพาะรูปที่ถ่ายในแอป (ย่อแล้ว) หรือรูปจาก Open Food Facts
const safeImage = (s) => (typeof s === 'string' && (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s) || /^https:\/\/images\.openfoodfacts\.org\/[^\s"'<>]+$/.test(s)) ? s : null);
const photoOf = (f) => safeImage(f.prod?.image) || safeImage(S.pics?.[f.n]);
const foodPic = (f, size) => (photoOf(f)
  ? `<img src="${esc(photoOf(f))}" alt="" loading="lazy" referrerpolicy="no-referrer" style="width:${size}px;height:${size}px;object-fit:cover;border-radius:${Math.round(size / 4)}px;background:#fff;flex-shrink:0">`
  : icon(f, size));
// รูปของรายการที่บันทึกไว้ (ชื่ออาจมีท็อปปิ้งหรือจำนวนต่อท้าย)
function logPic(name, size) {
  const base = name.replace(/ \(×[\d.]+\)$/, '').split(' + ')[0];
  const b = (S.shared || []).find((x) => x.name === base);
  const f = allFoods().find((x) => x.n === base) || (b && { n: base, prod: b });
  return f && photoOf(f) ? foodPic(f, size) : icon(foodByName(name), size);
}
// รูปเมนูของฉัน เก็บใน kv ทีละรูป (kv รับค่าได้ไม่เกิน ~30KB)
async function loadPics() {
  const found = await Promise.all(S.own.map(async (x) => [x.name, await kvGet('pic:' + x.id, null)]));
  S.pics = { ...Object.fromEntries(found.filter((x) => x[1])), ...S.pics };
}
async function savePic(row, image) {
  await kvSet('pic:' + row.id, image);
  S.pics = { ...S.pics, [row.name]: image };
}
async function smallPhoto(file) {
  for (const [max, quality] of [[400, 0.7], [320, 0.6], [240, 0.55], [180, 0.5]]) {
    const data = await shrinkPhoto(file, max, quality);
    if (data.length < 28000) return data;
  }
  throw new Error('too big');
}
const CAM = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;color:var(--acc)"><path d="M3 9a2 2 0 0 1 2-2h2l1.500-2.500h7L17 7h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.500"/></svg>';
async function shrinkPhoto(file, max = 400, quality = 0.7) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', quality);
  } finally { URL.revokeObjectURL(url); }
}

async function findProduct(code) {
  const rows = await q(db.from('barcodes').select('*').eq('code', code));
  if (rows[0]) return rows[0];
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=image_front_small_url,product_name,product_name_th,serving_size,serving_quantity,product_quantity,nutriments`, { signal: AbortSignal.timeout(8000) });
    const p = (await r.json()).product;
    const n = p?.nutriments;
    if (!n || n['energy-kcal_100g'] == null) return null;
    const grams = Number(p.serving_quantity) || 100;
    const val = (k, times = 1) => (n[k + '_100g'] == null ? null : Math.round(n[k + '_100g'] * grams * times) / 100);
    return {
      code, image: safeImage(p.image_front_small_url), name: (p.product_name_th || p.product_name || 'สินค้า ' + code).slice(0, 80),
      serving: Number(p.serving_quantity) ? String(p.serving_size || grams + ' g').slice(0, 60) : '100 g',
      servings: Math.max(1, Math.min(100, Math.round(((Number(p.product_quantity) || grams) / grams) * 10) / 10)),
      kcal: Math.round(val('energy-kcal')), protein: val('proteins') || 0, carb: val('carbohydrates') || 0, fat: val('fat') || 0,
      sugar: val('sugars'), sodium: n.sodium_100g == null ? null : Math.round(val('sodium', 1000)),
    };
  } catch { return null; }
}

// ค้นด้วยชื่อจากหลายเว็บ (ฐานข้อมูลเป็นภาษาอังกฤษ จึงแปลงชื่อไทยที่เจอบ่อยให้)
const THAI_BRANDS = [[/[เแ]ป[๊็]?ปซี่|เป๊บซี่/, 'pepsi'], [/โค้?ก/, 'coca cola'], [/สไปร[ทต]/, 'sprite'], [/แฟนต้า/, 'fanta'], [/มาม่า/, 'mama'], [/เลย์/, 'lays'], [/โอรีโอ/, 'oreo'], [/คิทแคท/, 'kitkat'], [/ไมโล/, 'milo'], [/โอวัลติน/, 'ovaltine'], [/พริงเกิล/, 'pringles'], [/เรดบูล|กระทิงแดง/, 'red bull']];
function toProduct(source, name, amount, unit, per100) {
  const grams = amount > 0 && amount <= 2000 ? amount : 100;
  const at = (v, digits = 10) => (v == null || !Number.isFinite(Number(v)) ? null : Math.round((Number(v) * grams * digits) / 100) / digits);
  return {
    source, name, serving: `${Math.round(grams)} ${unit === 'ml' ? 'มล.' : 'กรัม'}`,
    kcal: at(per100.kcal, 1), protein: at(per100.protein) ?? 0, carb: at(per100.carb) ?? 0, fat: at(per100.fat) ?? 0, sugar: at(per100.sugar), sodium: at(per100.sodium, 1),
  };
}
async function searchByName(text) {
  let term = text.trim();
  const brand = THAI_BRANDS.find(([re]) => re.test(term));
  if (brand) term = brand[1];
  const get = async (url) => {
    const r = await fetch(url, { signal: AbortSignal.timeout(9000) });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  };
  const off = get(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(term)}&page_size=12&fields=product_name,serving_size,nutriments,image_front_small_url`).then((d) => (d.hits || [])
    .filter((h) => h.product_name && h.nutriments?.['energy-kcal_100g'] != null)
    .map((h) => {
      const m = /([\d.]+)\s*(ml|g)\b/i.exec(h.serving_size || '');
      const n = h.nutriments;
      return { image: safeImage(h.image_front_small_url), ...toProduct('Open Food Facts', String(h.product_name), m ? Number(m[1]) : 100, m?.[2].toLowerCase(), {
        kcal: n['energy-kcal_100g'], protein: n.proteins_100g, carb: n.carbohydrates_100g, fat: n.fat_100g, sugar: n.sugars_100g, sodium: n.sodium_100g == null ? null : n.sodium_100g * 1000,
      }) };
    }).slice(0, 6));
  // DEMO_KEY เป็นกุญแจสาธารณะของ USDA จำกัดจำนวนครั้งต่อชั่วโมง ถ้าเต็มก็ใช้ผลจากอีกเว็บ
  const usda = get(`https://api.nal.usda.gov/fdc/v1/foods/search?api_key=DEMO_KEY&dataType=Branded&pageSize=6&query=${encodeURIComponent(term)}`).then((d) => (d.foods || [])
    .map((f) => {
      const v = (id) => f.foodNutrients?.find((x) => x.nutrientId === id)?.value;
      if (v(1008) == null) return null;
      return toProduct('USDA', String(f.description), Number(f.servingSize), /^ml/i.test(f.servingSizeUnit || '') ? 'ml' : 'g', {
        kcal: v(1008), protein: v(1003), carb: v(1005), fat: v(1004), sugar: v(2000), sodium: v(1093),
      });
    }).filter(Boolean));
  const done = await Promise.allSettled([off, usda]);
  if (done.every((x) => x.status === 'rejected')) throw new Error('offline');
  return done.flatMap((x) => x.value || []).filter((x) => x.kcal >= 0 && x.kcal <= 5000);
}

// done(code) เมื่ออ่านบาร์โค้ดได้
function renderScan(meal, back) {
  page(`<button class="link" id="back">‹ กลับ</button><h1>สแกนบาร์โค้ด</h1>
    <div class="card"><div id="cam" style="border-radius:16px;overflow:hidden"></div>
      <span class="mute center" id="msg">กำลังเปิดกล้อง…</span>
      <button type="button" id="retry" hidden>เปิดกล้องอีกครั้ง</button></div>
    <label class="card" id="shotl" hidden>ถ่ายรูปบาร์โค้ดแทน<input id="shot" type="file" accept="image/*"></label>
    <form class="card" id="cf"><label>หรือพิมพ์เลขใต้บาร์โค้ด<input id="code" inputmode="numeric" autocomplete="off" placeholder="เช่น 8852046011425"></label><button>ค้นหา</button></form>`);
  const v = newView();
  let stream = null, run = 0, busy = false;
  const stop = () => {
    run++;
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    if ($('#cam')) $('#cam').textContent = '';
  };
  const fail = (text) => {
    stop();
    if (v !== S.view || !$('#msg')) return;
    $('#msg').textContent = text;
    $('#retry').hidden = $('#shotl').hidden = false;
  };
  // ออกจากหน้านี้ทางไหนก็ตาม ต้องปิดกล้อง
  const watch = setInterval(() => { if (v !== S.view || !$('#cam')) { clearInterval(watch); stop(); } }, 500);
  const found = async (code) => {
    if (busy) return;
    busy = true;
    stop();
    $('#msg').textContent = 'กำลังค้นหา ' + code + '…';
    try {
      const p = await findProduct(code);
      if (v !== S.view) return;
      if (p) renderProduct(meal, p, back);
      else renderLabelForm(meal, code, back);
    } catch (e) {
      busy = false;
      fail('ค้นหาไม่สำเร็จ เช็กเน็ตแล้วลองใหม่');
    }
  };
  const open = async () => {
    stop();
    const me = run;
    $('#retry').hidden = true;
    $('#msg').textContent = 'กำลังเปิดกล้อง…';
    try {
      const got = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } });
      if (me !== run || v !== S.view || busy) return got.getTracks().forEach((t) => t.stop());
      stream = got;
      const video = document.createElement('video');
      video.muted = video.playsInline = true;
      video.style.cssText = 'display:block;width:100%;max-height:55vh;object-fit:cover';
      video.srcObject = got;
      $('#cam').appendChild(video);
      await video.play();
      await loadScanLib();
      if (me !== run) return;
      $('#msg').textContent = 'เล็งบาร์โค้ดให้เห็นทั้งอัน';
      $('#shotl').hidden = false;
      const tick = async () => {
        if (me !== run || v !== S.view || busy) return;
        let code = null;
        try { if (video.readyState >= 2) code = await readBarcode(video); } catch { /* เฟรมนี้อ่านไม่ได้ ลองเฟรมถัดไป */ }
        if (me !== run || v !== S.view || busy) return;
        if (code) return found(code);
        setTimeout(tick, 150);
      };
      tick();
    } catch (e) {
      if (me === run && !busy) fail(camError(e));
    }
  };
  $('#retry').onclick = open;
  $('#back').onclick = () => { stop(); back(); };
  $('#cf').onsubmit = (e) => {
    e.preventDefault();
    const code = $('#code').value.replace(/\s/g, '');
    if (!/^\d{8,14}$/.test(code)) return toast('เลขบาร์โค้ดมี 8–14 หลัก');
    found(code);
  };
  $('#shot').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file || busy) return;
    stop();
    $('#retry').hidden = false;
    $('#msg').textContent = 'กำลังอ่านรูป…';
    try {
      const code = await readBarcode(file);
      if (v !== S.view) return;
      if (code) return found(code);
      $('#msg').textContent = 'อ่านบาร์โค้ดจากรูปไม่ได้ ลองถ่ายใกล้ ๆ ให้ชัด หรือพิมพ์เลข';
    } catch (err) {
      fail(camError(err));
    }
  };
  open();
}

// สแกนสินค้ามาเป็นวัตถุดิบ: เปิดทับหน้าเดิม (ของที่กรอกไว้ไม่หาย) คืนสินค้า หรือ null ถ้ากดยกเลิก
function scanIngredient() {
  return new Promise((resolve) => {
    const box = document.createElement('div');
    box.id = 'scanover';
    box.style.cssText = 'position:fixed;inset:0;z-index:1000;overflow-y:auto;background:#fffaf6;padding:calc(env(safe-area-inset-top) + 16px) 16px calc(env(safe-area-inset-bottom) + 24px)';
    box.innerHTML = `<div class="col" style="max-width:480px;margin:0 auto">
      <div><button type="button" class="link" id="sx">‹ ยกเลิก</button></div><h1>สแกนวัตถุดิบ</h1>
      <div class="card"><div id="scam" style="border-radius:16px;overflow:hidden"></div>
        <span class="mute center" id="smsg">กำลังเปิดกล้อง…</span>
        <button type="button" id="sretry" hidden>เปิดกล้องอีกครั้ง</button></div>
      <label class="card">ถ่ายรูปบาร์โค้ดแทน<input id="sshot" type="file" accept="image/*"></label>
      <form class="card" id="scf"><label>หรือพิมพ์เลขใต้บาร์โค้ด<input id="scode" inputmode="numeric" autocomplete="off" placeholder="เช่น 8852046011425"></label><button>ค้นหา</button></form>
      <form class="card" id="sman" hidden><span class="mute">ยังไม่รู้จักสินค้านี้ กรอกตามฉลากได้เลย</span>
        <label>ชื่อ<input name="name" required maxlength="60" placeholder="เช่น เต้าหู้ไข่"></label>
        <label>พลังงานต่อ 1 ครั้ง (kcal)<input name="kcal" type="number" inputmode="decimal" step="any" min="0" max="5000" required></label>
        <label>โปรตีนต่อ 1 ครั้ง (g)<input name="protein" type="number" inputmode="decimal" step="any" min="0" max="1000"></label>
        <label>ไขมันต่อ 1 ครั้ง (g)<input name="fat" type="number" inputmode="decimal" step="any" min="0" max="1000"></label>
        <button class="pri">ใช้สินค้านี้</button></form></div>`;
    document.body.appendChild(box);
    const el = (id) => box.querySelector('#' + id);
    let stream = null, run = 0, busy = false, closed = false;
    const stop = () => {
      run++;
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
      el('scam').textContent = '';
    };
    const close = (p) => {
      if (closed) return;
      closed = true;
      clearInterval(watch);
      stop();
      box.remove();
      resolve(p);
    };
    const view = S.view;
    const watch = setInterval(() => { if (view !== S.view) close(null); }, 500);
    const found = async (code) => {
      if (busy || closed) return;
      busy = true;
      stop();
      el('smsg').textContent = 'กำลังค้นหา ' + code + '…';
      try {
        const p = await findProduct(code);
        if (closed) return;
        if (p) return close(p);
        el('smsg').textContent = 'ไม่เจอเลข ' + code + ' ในระบบ';
        el('sman').hidden = false;
        el('sman').scrollIntoView();
      } catch {
        el('smsg').textContent = 'ค้นหาไม่สำเร็จ เช็กเน็ตแล้วลองใหม่';
      }
      busy = false;
      el('sretry').hidden = false;
    };
    const open = async () => {
      stop();
      const me = run;
      el('sretry').hidden = true;
      el('smsg').textContent = 'กำลังเปิดกล้อง…';
      try {
        const got = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } });
        if (me !== run || closed || busy) return got.getTracks().forEach((t) => t.stop());
        stream = got;
        const video = document.createElement('video');
        video.muted = video.playsInline = true;
        video.style.cssText = 'display:block;width:100%;max-height:45vh;object-fit:cover';
        video.srcObject = got;
        el('scam').appendChild(video);
        await video.play();
        await loadScanLib();
        if (me !== run) return;
        el('smsg').textContent = 'เล็งบาร์โค้ดให้เห็นทั้งอัน';
        const tick = async () => {
          if (me !== run || closed || busy) return;
          let code = null;
          try { if (video.readyState >= 2) code = await readBarcode(video); } catch { /* ลองเฟรมถัดไป */ }
          if (me !== run || closed || busy) return;
          if (code) return found(code);
          setTimeout(tick, 150);
        };
        tick();
      } catch (e) {
        if (me !== run || closed || busy) return;
        stop();
        el('smsg').textContent = camError(e);
        el('sretry').hidden = false;
      }
    };
    el('sx').onclick = () => close(null);
    el('sretry').onclick = open;
    el('scf').onsubmit = (e) => {
      e.preventDefault();
      const code = el('scode').value.replace(/\s/g, '');
      if (!/^\d{8,14}$/.test(code)) return toast('เลขบาร์โค้ดมี 8–14 หลัก');
      found(code);
    };
    el('sshot').onchange = async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file || busy) return;
      stop();
      el('sretry').hidden = false;
      el('smsg').textContent = 'กำลังอ่านรูป…';
      try {
        const code = await readBarcode(file);
        if (code) return found(code);
        el('smsg').textContent = 'อ่านบาร์โค้ดจากรูปไม่ได้ ลองถ่ายใกล้ ๆ ให้ชัด หรือพิมพ์เลข';
      } catch (err) { el('smsg').textContent = camError(err); }
    };
    el('sman').onsubmit = (e) => {
      e.preventDefault();
      const f = e.target.elements;
      close({ name: f.namedItem('name').value.trim() || 'สินค้า', serving: '1 ครั้ง', kcal: Number(f.kcal.value), protein: Number(f.protein.value) || 0, fat: Number(f.fat.value) || 0 });
    };
    open();
  });
}
// สินค้า → วัตถุดิบในรูปแบบเดียวกับ INGREDIENTS · ช่องที่ 6 = ไม่รู้น้ำหนัก ให้นับเป็นครั้งอย่างเดียว
function productIngredient(p) {
  const m = /([\d.]+)\s*(g|กรัม|ml|มล)/i.exec(p.serving || '');
  const grams = m && Number(m[1]) > 0 ? Number(m[1]) : 0;
  const k = 100 / (grams || 100);
  return [String(p.name).slice(0, 60), (Number(p.kcal) || 0) * k, (Number(p.protein) || 0) * k, (Number(p.fat) || 0) * k, [['ครั้ง', grams || 100]], !grams];
}

// อ่านตารางโภชนาการจากรูป: ให้ AI (askfood → Gemini) อ่าน · ไม่สำเร็จก็ให้ลองใหม่ ไม่เดาตัวเลข
async function readLabelAi(canvas) {
  const image = canvas.toDataURL('image/jpeg', 0.82).split(',')[1];
  const { data, error } = await Promise.race([
    db.functions.invoke('askfood', { body: { image } }),
    new Promise((_, no) => setTimeout(() => no(new Error('slow')), 45000)),
  ]);
  if (error) {
    const body = await error.context?.json?.().catch(() => null);
    throw new Error(body?.error || 'ai');
  }
  if (typeof data?.found !== 'boolean') throw new Error('ai');
  const ok = (v) => (data.found && Number.isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : null);
  const got = { by: 'ai', serving: ok(data.size) > 0 ? `${ok(data.size)} ${data.unit === 'ml' ? 'มล.' : 'กรัม'}` : null };
  ['kcal', 'protein', 'carb', 'fat', 'sugar', 'sodium', 'chol', 'fiber'].forEach((k) => { got[k] = ok(data[k]); });
  return got;
}
async function readLabel(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await readLabelAi(c);
  } finally { URL.revokeObjectURL(url); }
}
// ปุ่มถ่ายฉลาก + เติมค่าที่อ่านได้ลงช่องในฟอร์ม (ช่องตั้งชื่อตาม kcal, protein, carb, fat, sugar, sodium)
// ภาพตัวอย่าง ให้รู้ว่า "ตารางโภชนาการ" คือส่วนไหนของซอง
const labelRows = [['หนึ่งหน่วยบริโภค', '30 กรัม'], ['พลังงานทั้งหมด', '150 kcal'], ['ไขมันทั้งหมด', '8 ก.'], ['คอเลสเตอรอล', '0 มก.'], ['โปรตีน', '2 ก.'], ['คาร์โบไฮเดรต', '18 ก.'], ['ใยอาหาร', '1 ก.'], ['น้ำตาล', '5 ก.'], ['โซเดียม', '120 มก.']];
const labelExample = () => `<div class="card" id="ocreg" style="gap:8px"><b class="center">ตารางโภชนาการคือตรงนี้ (ดูหลังซองหรือข้างกล่อง)</b>
  <svg viewBox="0 0 300 330" role="img" aria-label="ตัวอย่างหลังซองขนม มีกรอบสีแดงล้อมตารางข้อมูลโภชนาการ" style="width:100%;max-width:290px;height:auto;margin:auto;display:block;font-family:inherit">
    <rect x="12" y="4" width="276" height="322" rx="18" fill="#ffe08a" stroke="#3b1512" stroke-width="2.5"/>
    <text x="150" y="32" text-anchor="middle" font-size="14" font-weight="700" fill="#3b1512">ด้านหลังซองขนม</text>
    <rect x="48" y="52" width="204" height="234" fill="#fff" stroke="#222" stroke-width="1.5"/>
    <text x="150" y="76" text-anchor="middle" font-size="15" font-weight="700" fill="#111">ข้อมูลโภชนาการ</text>
    ${labelRows.map(([a, b], i) => `<line x1="56" x2="244" y1="${88 + i * 21}" y2="${88 + i * 21}" stroke="#999"/><text x="58" y="${104 + i * 21}" font-size="11.5" fill="#111">${a}</text><text x="242" y="${104 + i * 21}" text-anchor="end" font-size="11.5" font-weight="700" fill="#111">${b}</text>`).join('')}
    <rect x="34" y="40" width="232" height="258" rx="14" fill="none" stroke="#d62233" stroke-width="4" stroke-dasharray="12 7"/>
    <text x="150" y="317" text-anchor="middle" font-size="14" font-weight="700" fill="#d62233">ถ่ายให้เห็นทั้งกรอบแดง</text>
  </svg>
  <span class="mute center">ถ่ายใกล้ ๆ ให้ตรง ตัวหนังสือชัด ไม่มีแสงสะท้อน<br>ถ้าซองไม่มีตารางนี้ ให้กลับไปกด “ถาม AI ว่ากี่แคล”<br>รูปที่ถ่ายจะถูกส่งให้ AI ของ Google อ่าน</span></div>`;
const labelPicker = () => `<label id="ocrl" style="display:flex;flex-direction:row;align-items:center;justify-content:center;gap:10px;min-height:54px;padding:0 14px;border-radius:26px;background:var(--soft);border:2.5px solid var(--acc);color:var(--acc);font-weight:700;cursor:pointer">${CAM}ถ่ายตารางโภชนาการ ให้แอปอ่านให้<input id="ocrf" type="file" accept="image/*" hidden></label>
  <span class="mute center" id="ocrmsg" role="status"></span><div class="center" id="ocrpic"></div>${labelExample()}`;
// แถบโหลดตอนรอ AI: ไม่รู้ว่าเสร็จเมื่อไร เลยค่อย ๆ วิ่งช้าลงจนเกือบเต็ม พร้อมนับวินาที
function labelLoading(msg, words = ['กำลังส่งรูปให้ AI…', 'AI กำลังอ่านฉลาก…']) {
  msg.innerHTML = `<span data-t></span>
    <span role="progressbar" aria-label="กำลังประมวลผล" style="display:block;height:16px;margin:8px auto 4px;max-width:320px;border-radius:99px;background:var(--soft);border:2px solid var(--acc);overflow:hidden"><i style="display:block;height:100%;width:4%;border-radius:99px;background:repeating-linear-gradient(45deg,#c22631 0 12px,#e0606a 12px 24px);transition:width 1s linear"></i></span>
    <span data-s></span>`;
  const t0 = Date.now(), bar = msg.querySelector('i');
  const tick = () => {
    if (!bar.isConnected) return clearInterval(timer);
    const s = Math.round((Date.now() - t0) / 1000);
    bar.style.width = `${Math.round(4 + 91 * (1 - Math.exp(-s / 14)))}%`;
    msg.querySelector('[data-t]').textContent = s < 4 ? words[0] : s < 20 ? words[1] : 'AI ตอบช้าหน่อย กำลังลองรุ่นอื่น…';
    msg.querySelector('[data-s]').textContent = `${s} วินาที · ปกติไม่เกิน 40 วินาที`;
  };
  const timer = setInterval(tick, 1000);
  tick();
}
function bindLabel(form, after = () => {}) {
  let shown = null;
  let run = 0;
  const read = async (file) => {
    const mine = ++run;
    const msg = $('#ocrmsg');
    labelLoading(msg);
    if ($('#ocreg')) $('#ocreg').style.display = 'none';
    if (shown) URL.revokeObjectURL(shown);
    shown = URL.createObjectURL(file);
    $('#ocrpic').innerHTML = `<img src="${shown}" alt="รูปฉลากที่ถ่าย" style="max-width:100%;border-radius:16px">`;
    try {
      const got = await readLabel(file);
      if (!msg.isConnected || mine !== run) return;
      const keys = ['kcal', 'protein', 'carb', 'fat', 'sugar', 'sodium', 'chol', 'fiber'];
      const n = keys.filter((k) => got[k] != null && form.namedItem(k)).length;
      keys.forEach((k) => { const el = form.namedItem(k); if (el) el.value = got[k] ?? ''; });
      after(got);
      msg.textContent = (n ? 'อ่านได้แล้ว เทียบตัวเลขกับรูปก่อนบันทึกนะ ช่องที่ว่างคืออ่านไม่ออก' : 'อ่านไม่ออก ลองถ่ายให้ตรง ใกล้ ๆ ไม่มีแสงสะท้อน หรือกรอกเองได้');
    } catch (err) {
      if (!msg.isConnected || mine !== run) return;
      msg.textContent = err.message === 'busy' ? 'ตอนนี้ AI คนใช้เยอะหรือโควตาเต็ม รอสักครู่แล้วลองอีกครั้ง หรือกรอกเองได้ ' : 'อ่านไม่สำเร็จ เช็กเน็ตแล้วลองอีกครั้ง หรือกรอกเองได้ ';
      const again = document.createElement('button');
      again.type = 'button';
      again.id = 'ocragain';
      again.className = 'pri';
      again.style.cssText = 'display:block;margin:8px auto 0;padding:0 18px';
      again.textContent = 'ลองอีกครั้ง (ใช้รูปเดิม)';
      again.onclick = () => read(file);
      msg.appendChild(again);
    }
  };
  $('#ocrf').onchange = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) read(file);
  };
}
// หนึ่งหน่วยบริโภคของสินค้าที่เพิ่มจากฉลาก: [จำนวน, 'กรัม' | 'มล.'] หรือ null
function servOf(name) {
  const v = S.myServ?.[name] || (S.menus || []).find((m) => m.name === name)?.items?.[0]?.serv;
  const unit = Array.isArray(v) ? String(v[1] ?? '').replace(/[^\u0E00-\u0E7Fa-zA-Z0-9 .]/g, '').trim().slice(0, 14) : '';
  return unit && Number(v[0]) > 0 ? [Number(v[0]), unit] : null;
}
// หน่วยที่เลือกได้ในฟอร์มสินค้า: กรัม/มล. หรือหน่วยนับ (1 ปีก, 1 ชิ้น ...)
const SERV_UNITS = ['กรัม', 'มล.', 'ปีก', 'ชิ้น', 'ชิ้นใหญ่', 'ถ้วย', 'แก้ว', 'ขวด', 'กระป๋อง', 'กล่อง', 'ซอง', 'ห่อ', 'แท่ง', 'แผ่น', 'ลูก', 'ฟอง', 'ไม้', 'ตัว', 'ที่', 'จาน', 'ชาม', 'ช้อนโต๊ะ', 'ทัพพี'];
const isMeasure = (u) => u === 'กรัม' || u === 'มล.';
const perText = (f) => { const v = servOf(f.n); return v ? ` / ${num(v[0])} ${v[1]}` : ''; };
// สินค้าไม่มีบาร์โค้ด: ถ่ายฉลาก ตรวจตัวเลข ตั้งชื่อ แล้วเก็บเป็นเมนู
// ถาม AI ว่าเมนูนี้กี่แคล แล้วเปิดฟอร์มที่เติมค่าไว้ให้ตรวจก่อนบันทึก
async function askAi(text, meal, back) {
  page(`<button class="link" id="back">‹ กลับ</button><div class="card center"><span class="big">✨</span><h2>กำลังถาม AI…</h2><b>${esc(text)}</b><span class="mute" id="aimsg" role="status" style="width:100%"></span></div>`);
  newView();
  const view = S.view;
  labelLoading($('#aimsg'), ['กำลังส่งชื่ออาหารให้ AI…', 'AI กำลังคิดแคลและสารอาหาร…']);
  $('#back').onclick = back;
  let why = 'ถามไม่สำเร็จ เช็กเน็ตแล้วลองใหม่';
  try {
    const { data, error } = await db.functions.invoke('askfood', { body: { q: text } });
    if (error) {
      const code = (await error.context?.json?.().catch(() => null))?.error;
      why = { no_key: 'AI ยังไม่ได้เปิดใช้ (รอเจ้าของแอปใส่รหัส)', busy: 'โควตา AI ฟรีเต็มชั่วคราว ลองใหม่อีกสักพัก', login: 'เข้าสู่ระบบใหม่ก่อน แล้วลองอีกครั้ง' }[code] || why;
      throw error;
    }
    if (view !== S.view) return;
    if (!data?.found) { why = `AI ไม่คิดว่า “${text}” เป็นอาหารหรือเครื่องดื่ม ลองพิมพ์ชื่อให้ชัดขึ้น`; throw new Error('not food'); }
    renderLabelFood(meal, back, { ...data, name: text });
  } catch {
    if (view !== S.view || !$('#aimsg')) return;
    $('#aimsg').textContent = why;
    $('#app h2').textContent = 'ยังตอบไม่ได้';
    $('#aimsg').insertAdjacentHTML('afterend', '<button class="pri" id="own" style="margin-top:10px">ถาม AI ของฉันเอง (คัดลอกคำสั่ง)</button>');
    $('#own').onclick = () => renderAiOwn(text, meal, back);
  }
}
// ทางสำรองตอนโควตา AI ฟรีเต็ม: คัดลอกคำสั่งไปถาม ChatGPT/Gemini/Claude ของตัวเอง แล้ววางคำตอบกลับ
function renderAiOwn(text, meal, back) {
  const ask = `ช่วยประมาณคุณค่าทางโภชนาการของ "${text}" แบบที่คนไทยกินทั่วไป ต่อ 1 หน่วยบริโภค ตอบเป็นบรรทัดตามนี้เท่านั้น ไม่ต้องอธิบาย ใส่เฉพาะตัวเลข ถ้าไม่รู้ให้เว้นว่าง
ขนาด: ตัวเลข หน่วย (หน่วยคือ กรัม หรือ มล. หรือหน่วยนับ เช่น ปีก ชิ้น ถ้วย)
แคล:
โปรตีน:
คาร์บ:
ไขมัน:
น้ำตาล:
โซเดียม:
คอเลสเตอรอล:
ใยอาหาร: `;
  const step = (n, t) => `<div class="row"><span class="num">${n}</span><h2>${t}</h2></div>`;
  page(`<button class="link" id="back">‹ กลับ</button><h1>ถาม AI ของฉันเอง</h1>
    <span class="mute">ใช้เมื่อโควตา AI ฟรีของแอปเต็ม ไม่เสียอะไรเพิ่ม</span>
    ${step(1, 'คัดลอกคำสั่ง')}<textarea id="ask" readonly rows="6" aria-label="คำสั่งสำหรับ AI">${esc(ask)}</textarea><button class="pri" id="docopy">คัดลอก</button>
    ${step(2, 'เปิด AI แล้ววางคำสั่ง')}<div class="grid" style="--n:3">${[['ChatGPT', 'https://chatgpt.com/'], ['Gemini', 'https://gemini.google.com/'], ['Claude', 'https://claude.ai/new']].map(([t, u]) => `<a class="card center" href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`).join('')}</div>
    ${step(3, 'วางคำตอบกลับมา')}<textarea id="reply" rows="6" placeholder="ขนาด: 1 ปีก&#10;แคล: 210&#10;โปรตีน: 14 ..." aria-label="วางคำตอบจาก AI"></textarea><div id="got" class="col"></div>`);
  newView();
  $('#back').onclick = back;
  $('#docopy').onclick = async () => {
    try { await navigator.clipboard.writeText(ask); toast('คัดลอกแล้ว'); } catch { $('#ask').select(); toast('กดคัดลอกจากกล่องข้อความเอง'); }
  };
  const KEYS = [['kcal', /แคล|kcal|พลังงาน/i], ['protein', /โปรตีน/], ['carb', /คาร์บ/], ['fat', /ไขมัน/], ['sugar', /น้ำตาล/], ['sodium', /โซเดียม/], ['chol', /คอเลสเตอรอล/], ['fiber', /ใยอาหาร|ไฟเบอร์/]];
  const parse = (t) => {
    const out = {};
    t.split('\n').forEach((raw) => {
      const line = raw.replace(/[*#>`|]/g, '').trim(), at = line.search(/[:：]/);
      if (at < 0) return;
      const key = line.slice(0, at), val = line.slice(at + 1).trim();
      if (/ขนาด|หน่วยบริโภค/.test(key)) {
        const m = /^([\d.]+)\s*(.*)$/.exec(val);
        if (m && Number(m[1]) > 0) {
          const u = m[2].replace(/\(.*$/, '').replace(/[^\u0E00-\u0E7Fa-zA-Z0-9 .]/g, '').trim();
          out.size = Number(m[1]);
          out.unit = /^(g|gram|กรัม|ก\.?)$/i.test(u) || !u ? 'g' : /^(ml|มล\.?|มิลลิลิตร)$/i.test(u) ? 'ml' : u.slice(0, 12);
        }
        return;
      }
      const hit = KEYS.find(([, re]) => re.test(key));
      const n = Number((/[\d.]+/.exec(val.replace(/,/g, '')) || [])[0]);
      if (hit && Number.isFinite(n) && !(hit[0] in out)) out[hit[0]] = n;
    });
    return out;
  };
  $('#reply').oninput = () => {
    const d = parse($('#reply').value);
    $('#got').innerHTML = d.kcal != null ? `<div class="card"><b>อ่านได้</b><div class="between"><span>${esc(text)}</span><span class="acc">${num(d.kcal)} kcal${d.size ? ' ต่อ ' + num(d.size) + ' ' + (d.unit === 'g' ? 'กรัม' : d.unit === 'ml' ? 'มล.' : esc(d.unit)) : ''}</span></div></div><button class="pri" id="usei">เปิดฟอร์มให้ตรวจก่อนบันทึก</button>` : ($('#reply').value.trim() ? '<span class="mute">ยังอ่านแคลไม่เจอ ต้องมีบรรทัด “แคล: ตัวเลข”</span>' : '');
    if ($('#usei')) $('#usei').onclick = () => renderLabelFood(meal, () => renderAiOwn(text, meal, back), { ...d, name: text, own: true });
  };
}
function renderLabelFood(meal, back, ai = null) {
  const field = (k, label, required) => `<label>${label}<input name="${k}" type="number" step="any" min="0" max="${k === 'kcal' ? 5000 : 100000}" inputmode="decimal" ${required ? 'required' : ''}></label>`;
  page(`<button class="link" id="back">‹ กลับ</button><h1>${ai ? '✨ AI ประมาณให้' : 'ถ่ายฉลากโภชนาการ'}</h1>
    ${ai ? `<span class="mute center">${ai.own ? 'ตัวเลขนี้มาจากคำตอบ AI ที่คุณวาง' : 'ตัวเลขนี้ AI เดา'} อาจผิดได้ แก้ได้ก่อนกดบันทึก</span>` : labelPicker()}
    <form class="card" id="of"><label>ชื่อสินค้า<input name="name" required maxlength="80" placeholder="เช่น หมูกระจก"></label>
      <div class="grid" style="--n:2"><label>1 หน่วยบริโภค เท่ากับ<input name="size" type="number" step="any" min="0" max="5000" inputmode="decimal" placeholder="เช่น 10"></label><label>หน่วย<select name="unit">${SERV_UNITS.map((u) => `<option>${u}</option>`).join('')}<option value="__other">อื่น ๆ (พิมพ์เอง)</option></select></label></div>
      <input name="unitx" maxlength="12" placeholder="พิมพ์หน่วยเอง เช่น ซี่ ชุด" hidden aria-label="หน่วยที่พิมพ์เอง">
      <span class="mute" id="sizehint"></span>
      <h2>ค่าต่อหนึ่งหน่วยบริโภค</h2>
      <div class="grid">${field('kcal', 'พลังงาน (kcal)', true)}${field('protein', 'โปรตีน (g)')}${field('carb', 'คาร์บ (g)')}${field('fat', 'ไขมัน (g)')}${field('sugar', 'น้ำตาล (g)')}${field('sodium', 'โซเดียม (mg)')}${field('chol', 'คอเลสเตอรอล (mg)')}${field('fiber', 'ใยอาหาร (g)')}</div>
      <span class="mute">ช่องไหนฉลากไม่มี เว้นว่างไว้ได้</span>
      <button class="pri">บันทึกว่ากิน + เก็บเข้าคลัง</button>
      <button id="keep" data-only="1">เก็บเข้าคลังอย่างเดียว</button></form>`);
  newView();
  $('#back').onclick = back;
  const form = $('#of');
  const unitOf = (f) => (f.namedItem('unit').value === '__other' ? f.namedItem('unitx').value.replace(/[^\u0E00-\u0E7Fa-zA-Z0-9 .]/g, '').trim().slice(0, 12) : f.namedItem('unit').value);
  const hint = () => {
    const f = form.elements, g = Number(f.namedItem('size').value), k = Number(f.namedItem('kcal').value), u = unitOf(f);
    f.namedItem('unitx').hidden = f.namedItem('unit').value !== '__other';
    $('#sizehint').textContent = g > 0 && k > 0 && u ? `แอปจะขึ้นว่า ${num(k)} kcal ต่อ ${num(g)} ${u}${isMeasure(u) ? ` (100 ${u} = ${num(Math.round((k * 100) / g))} kcal)` : ''}` : 'ดูบนฉลากตรง “หนึ่งหน่วยบริโภค” หรือถ้าเป็นของนับได้ เช่น ปีกไก่ ใส่ 1 แล้วเลือกหน่วย “ปีก”';
  };
  form.oninput = hint;
  if (ai) {
    ['name', 'kcal', 'protein', 'carb', 'fat', 'sugar', 'sodium', 'chol', 'fiber'].forEach((k) => {
      const v = ai[k];
      if (k === 'name') form.elements.namedItem(k).value = String(v).slice(0, 80);
      else if (Number.isFinite(v) && v >= 0) form.elements.namedItem(k).value = Math.round(v * 10) / 10;
    });
    if (ai.size > 0) {
      form.elements.namedItem('size').value = Math.round(ai.size * 10) / 10;
      const u = ai.unit === 'ml' ? 'มล.' : ai.unit === 'g' || !ai.unit ? 'กรัม' : ai.unit;
      if (SERV_UNITS.includes(u)) form.elements.namedItem('unit').value = u;
      else { form.elements.namedItem('unit').value = '__other'; form.elements.namedItem('unitx').value = u; }
    }
  }
  hint();
  if (!ai) bindLabel(form.elements, (got) => {
    const m = /^([\d.]+) (กรัม|มล\.)$/.exec(got.serving || '');
    form.elements.namedItem('size').value = m ? m[1] : '';
    if (m) form.elements.namedItem('unit').value = m[2];
    hint();
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    const f = form.elements, n = (k) => Math.round((Number(f.namedItem(k).value) || 0) * 10) / 10;
    const typed = f.namedItem('name').value.replace(/[+×]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!typed) return toast('ตั้งชื่อก่อน');
    const name = freeName(typed);
    if (!name) return f.namedItem('name').focus();
    const only = !!e.submitter?.dataset.only;
    const btns = [...form.querySelectorAll('button')], btn = btns[0];
    btns.forEach((b) => { b.disabled = true; });
    try {
      const kcal = Math.round(n('kcal'));
      const row = await q(db.from('foods').insert({ name, kcal }).select().single());
      S.own.push(row);
      S.myPF = { ...(await kvGet('myfoods', {})), [name]: [n('protein'), n('fat'), kcal, n('carb')] };
      await kvSet('myfoods', S.myPF);
      const nu = ['sugar', 'sodium', 'chol', 'fiber'].map((k) => (f.namedItem(k).value === '' ? null : n(k)));
      if (nu.some((x) => x != null)) {
        S.myNU = { ...(await kvGet('mynu', {})), [name]: nu };
        await kvSet('mynu', S.myNU);
      }
      const serv = n('size') > 0 && unitOf(f) ? [n('size'), unitOf(f)] : null;
      if (serv) {
        S.myServ = { ...(await kvGet('myserv', {})), [name]: serv };
        await kvSet('myserv', S.myServ);
      }
      await markAdded(name);
      if (name === typed) await offerShare(name, kcal, n('protein'), n('fat'), [{ label: `${name} 1 หน่วยบริโภค`, kcal, p: n('protein'), f: n('fat'), nu, serv }]);
      if (only) { toast(`เก็บ ${name} เข้าคลังแล้ว`); return back(); }
      await quickLog({ n: name, k: kcal }, meal, btn);
      S.tab = 'diary';
      drawNav();
      renderDiary();
    } catch {
      btns.forEach((b) => { b.disabled = false; });
      toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง');
    }
  };
}

// ค่าประมาณสำหรับสินค้าที่ไม่มีฉลากในมือ: [ชื่อ, หนึ่งครั้งคือ, แคล, โปรตีน, คาร์บ, ไขมัน, น้ำตาล, โซเดียม]
const ESTIMATES = {
  'เครื่องดื่ม': [
    ['น้ำอัดลม', '1 กระป๋อง (325 มล.)', 140, 0, 35, 0, 35, 30],
    ['น้ำอัดลมไม่มีน้ำตาล', '1 กระป๋อง (325 มล.)', 0, 0, 0, 0, 0, 40],
    ['ชา / กาแฟขวด', '1 ขวด (300 มล.)', 130, 1, 28, 1.5, 26, 60],
    ['น้ำผลไม้', '1 กล่อง (200 มล.)', 100, 0.5, 24, 0, 22, 15],
    ['นม', '1 กล่อง (200 มล.)', 130, 7, 10, 7, 10, 100],
    ['เครื่องดื่มชูกำลัง', '1 ขวด (150 มล.)', 100, 0, 25, 0, 25, 80],
  ],
  'ขนม': [
    ['ขนมกรุบกรอบ', '1 ซอง (30 กรัม)', 160, 2, 17, 9, 1, 180],
    ['คุกกี้ / บิสกิต', '30 กรัม', 150, 2, 20, 7, 8, 110],
    ['ช็อกโกแลต', '30 กรัม', 160, 2, 17, 9, 15, 30],
    ['ไอศกรีม', '1 แท่ง', 200, 3, 23, 11, 18, 60],
    ['ขนมปัง / เบเกอรี่', '1 ชิ้น', 250, 6, 38, 8, 12, 250],
    ['โยเกิร์ต', '1 ถ้วย', 120, 5, 18, 3, 15, 70],
  ],
  'อาหาร': [
    ['บะหมี่กึ่งสำเร็จรูป', '1 ซอง', 270, 6, 36, 11, 2, 1400],
    ['ข้าวกล่องพร้อมทาน', '1 กล่อง', 450, 18, 60, 15, 5, 1000],
    ['ไส้กรอก / ลูกชิ้นแพ็ก', '100 กรัม', 250, 12, 8, 19, 3, 900],
    ['ปลากระป๋อง', '1 กระป๋อง', 230, 25, 4, 13, 2, 600],
    ['ซอส / น้ำจิ้ม', '1 ช้อนโต๊ะ', 25, 0.5, 6, 0, 5, 500],
  ],
};
// ประเภทและคำว่า "ค่าประมาณ" เก็บต่อท้ายปริมาณ เช่น "1 กระป๋อง · เครื่องดื่ม · ค่าประมาณ"
const productType = (serving) => Object.keys(ESTIMATES).find((t) => String(serving || '').split(' · ').includes(t)) || '';

function renderLabelForm(meal, code, back, old = null) {
  const b = old ? { ...old, serving: old.serving.split(' · ')[0] } : {};
  const field = (k, label, max, required = true, start = '') => `<label>${label}<input name="${k}" type="number" step="any" min="0" max="${max}" inputmode="decimal" ${required ? 'required' : ''} value="${esc(b[k] ?? start)}"></label>`;
  page(`<button class="link" id="back">‹ สแกนใหม่</button><h1>${old ? 'แก้ค่าสินค้า' : 'ยังไม่รู้จักสินค้านี้'}</h1>
    <form class="card" id="lf"><span class="mute">บาร์โค้ด ${esc(code)} · กรอกตามฉลากครั้งเดียว ครั้งหน้าคุณหรือเพื่อนสแกนจะขึ้นเลย</span>
      <label>ชื่อสินค้า<input name="name" required maxlength="80" placeholder="เช่น เป๊ปซี่" value="${esc(b.name || '')}"></label>
      <label>รูปสินค้า (ไม่ใส่ก็ได้)<input id="photo" type="file" accept="image/*"></label>
      <div class="row" id="prev" hidden><span id="prevpic"></span><button type="button" class="link" id="nopic">เอารูปออก</button></div>
      ${labelPicker()}
      <button type="button" id="web">ค้นค่าจากชื่อนี้ในเว็บ</button>
      <div id="hits" class="col" style="gap:6px"></div>
      <label>เป็นอะไร<select name="type" required><option value="">เลือกประเภท</option>${Object.keys(ESTIMATES).map((t) => `<option ${t === productType(old?.serving) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label id="estl" hidden>ไม่รู้ค่า? เลือกอันที่ใกล้ที่สุด แอปใส่ค่าประมาณให้<select id="est"></select></label>
      <input name="serving" type="hidden" value="${esc(b.serving || '1 ครั้ง')}">
      <label class="check"><input type="checkbox" name="rough" ${old?.serving.includes('ค่าประมาณ') ? 'checked' : ''}>ตัวเลขนี้เป็นค่าประมาณ ไม่ได้ดูจากฉลาก</label>
      ${field('servings', 'กินได้กี่ครั้งต่อขวด/ซอง', 100, true, 1)}
      <h2>ค่าต่อหนึ่งครั้ง (ตามฉลาก)</h2>
      <div class="grid">${field('kcal', 'พลังงาน (kcal)', 5000)}${field('protein', 'โปรตีน (g)', 1000)}${field('carb', 'คาร์บ (g)', 1000)}${field('fat', 'ไขมัน (g)', 1000)}${field('sugar', 'น้ำตาล (g)', 1000, false)}${field('sodium', 'โซเดียม (mg)', 100000, false)}</div>
      <button class="pri">บันทึกสินค้านี้</button>
      <span class="mute">ทุกคนที่ใช้แอปจะเห็นค่านี้เมื่อสแกนสินค้าเดียวกัน</span></form>`);
  newView();
  $('#back').onclick = () => renderScan(meal, back);
  const form = $('#lf').elements;
  bindLabel(form, (got) => { if (got.serving) form.serving.value = got.serving; });
  let image = safeImage(b.image), ownPhoto = !!image;
  const showPic = () => {
    $('#prev').hidden = !image;
    $('#prevpic').innerHTML = image ? foodPic({ prod: { image } }, 96) : '';
  };
  showPic();
  $('#nopic').onclick = () => { image = null; ownPhoto = false; $('#photo').value = ''; showPic(); };
  $('#photo').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try { image = await shrinkPhoto(file); ownPhoto = true; showPic(); } catch { toast('ใช้รูปนี้ไม่ได้ ลองรูปอื่น'); }
  };
  const offer = () => {
    const list = ESTIMATES[form.type.value];
    $('#estl').hidden = !list;
    if (list) $('#est').innerHTML = `<option value="">มีฉลาก จะกรอกเอง</option>${list.map((x, i) => `<option value="${i}">${x[0]} · ${x[1]} · ~${x[2]} kcal</option>`).join('')}`;
  };
  form.type.onchange = offer;
  offer();
  $('#web').onclick = async () => {
    const text = form.namedItem('name').value.trim();
    if (!text) return toast('พิมพ์ชื่อสินค้าก่อน เช่น Pepsi');
    $('#web').disabled = true;
    $('#hits').innerHTML = '<span class="mute">กำลังค้นหา…</span>';
    try {
      const list = await searchByName(text);
      if (!$('#hits')) return;
      $('#hits').innerHTML = list.length
        ? `<span class="mute">แตะอันที่ใกล้ที่สุด แล้วเช็กตัวเลขกับฉลาก (สูตรต่างประเทศอาจไม่เท่าของไทย)</span>${list.map((x, i) => `<button type="button" class="col" data-hit="${i}" style="flex-direction:row;gap:10px;padding:8px 14px;align-items:center;justify-content:flex-start;text-align:left;height:auto">${x.image ? foodPic({ prod: x }, 48) : ''}<span class="col" style="gap:0;min-width:0"><b>${esc(x.name)}</b><span class="tiny">${esc(x.serving)} · ${num(x.kcal)} kcal · ${x.source}</span></span></button>`).join('')}`
        : '<span class="mute">ไม่เจอ ลองพิมพ์ชื่อเป็นภาษาอังกฤษ เช่น Pepsi, Lays, Oreo</span>';
      on('[data-hit]', (el) => {
        const x = list[el.dataset.hit];
        ['serving', 'kcal', 'protein', 'carb', 'fat', 'sugar', 'sodium'].forEach((k) => { form[k].value = x[k] ?? ''; });
        form.servings.value = 1;
        form.rough.checked = true;
        if (!ownPhoto) { image = x.image || null; showPic(); }
        $('#hits').innerHTML = `<span class="mute">ใส่ค่าจาก ${esc(x.name)} (${x.source}) แล้ว เช็กตัวเลขด้านล่างก่อนบันทึก</span>`;
      });
    } catch {
      if ($('#hits')) $('#hits').innerHTML = '<span class="mute">ค้นไม่สำเร็จ เช็กเน็ตแล้วลองใหม่</span>';
    } finally {
      if ($('#web')) $('#web').disabled = false;
    }
  };
  $('#est').onchange = () => {
    const x = ESTIMATES[form.type.value][$('#est').value];
    if (!x || $('#est').value === '') return;
    ['serving', 'kcal', 'protein', 'carb', 'fat', 'sugar', 'sodium'].forEach((k, i) => { form[k].value = x[i + 1]; });
    form.servings.value = 1;
    form.rough.checked = true;
  };
  $('#lf').onsubmit = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    const n = (k) => (d[k] === '' ? null : Number(d[k]));
    const p = {
      code, image, name: d.name.trim(), serving: d.serving.trim() && [d.serving.replace(/·/g, ' ').trim(), d.type, d.rough ? 'ค่าประมาณ' : ''].filter(Boolean).join(' · '), servings: Math.max(1, n('servings')),
      kcal: Math.round(n('kcal')), protein: n('protein'), carb: n('carb'), fat: n('fat'), sugar: n('sugar'), sodium: n('sodium'),
    };
    if (!p.name || !p.serving) return toast('กรอกชื่อและปริมาณก่อน');
    const btn = $('#lf .pri');
    btn.disabled = true;
    try {
      // ค่าที่มาจากเว็บยังไม่มีแถวในตาราง (ไม่มี user_id) แก้ครั้งแรกจึงเป็นการเพิ่ม
      const row = old?.user_id
        ? await q(db.from('barcodes').update(p).eq('code', code).select().single())
        : await q(db.from('barcodes').insert(p).select().single());
      renderProduct(meal, row, back);
    } catch {
      btn.disabled = false;
      toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง');
    }
  };
}

// ปุ่มเลือกว่ากินไปกี่ส่วนของทั้งหมด
const portionButtons = () => `<div class="grid" style="--n:4;gap:6px">${[[0.25, '1/4'], [0.5, '1/2'], [0.75, '3/4'], [1, 'ทั้งหมด']].map(([v, t]) => `<button type="button" data-part="${v}" style="padding:0 4px">${t}</button>`).join('')}</div>`;
const markPortion = (part) => $$('[data-part]').forEach((b) => b.classList.toggle('on', Math.abs(Number(b.dataset.part) - part) < 0.001));

function renderProduct(meal, p, back) {
  let qty = 1;
  const all = Number(p.servings) || 1;
  const fmt = (x) => num(Math.round(x * qty * 10) / 10);
  const canEdit = !p.user_id || p.user_id === S.user.id || S.me.is_owner; // ไม่มี user_id = ค่าจากเว็บ ใครก็แก้ได้
  page(`<button class="link" id="back">‹ สแกนใหม่</button>
    <div class="card center">${safeImage(p.image) ? `<div>${foodPic({ prod: p }, 120)}</div>` : ''}<h2>${esc(p.name)}</h2><span class="mute">หนึ่งครั้ง = ${esc(p.serving)}</span><span class="big" id="k"></span></div>
    <div class="card" id="nut"></div>
    <span class="mute">กินไปเท่าไร</span>${portionButtons()}
    <div class="row"><span class="grow">${all > 1 ? `หรือนับเป็นครั้ง (ทั้งหมด ${num(all)} ครั้ง)` : 'หรือปรับเอง'}</span><button id="m" aria-label="ลดจำนวน">−</button><b id="q"></b><button id="p" aria-label="เพิ่มจำนวน">+</button></div>
    ${whenFields(meal)}
    <button class="pri" id="save">กินแล้ว บันทึกเลย</button>
    <button id="keep">ยังไม่ได้กิน เก็บเข้าคลังไว้ก่อน</button>
    ${canEdit ? '<button class="link" id="edit">แก้ค่า หรือใส่รูป</button>' : ''}
    ${S.own.some((x) => x.name === p.name) || (p.user_id && !(S.hidden || []).includes(p.name)) ? `<button type="button" id="rmfood" class="row" style="justify-content:center;gap:8px;color:var(--acc)">${TRASH}ลบเมนูนี้ออกจากคลัง</button>` : ''}`);
  newView();
  if ($('#rmfood')) $('#rmfood').onclick = () => deleteOwnFood(p.name);
  const draw = () => {
    $('#k').textContent = num(Math.round(p.kcal * qty)) + ' kcal';
    $('#q').textContent = qty;
    markPortion(qty / all);
    const rows = [['โปรตีน', p.protein, 'g'], ['คาร์บ', p.carb, 'g'], ['น้ำตาล', p.sugar, 'g'], ['ไขมัน', p.fat, 'g'], ['โซเดียม', p.sodium, 'mg']];
    $('#nut').innerHTML = rows.filter((r) => r[1] != null).map((r) => `<div class="between"><span>${r[0]}</span><b>${fmt(Number(r[1]))} ${r[2]}</b></div>`).join('');
  };
  draw();
  bindWhen();
  $('#back').onclick = () => renderScan(meal, back);
  $('#m').onclick = () => { qty = Math.max(0.25, qty - (qty <= 1 ? 0.25 : 0.5)); draw(); };
  $('#p').onclick = () => { qty = Math.min(100, qty + (qty < 1 ? 0.25 : 0.5)); draw(); };
  on('[data-part]', (el) => { qty = Math.round(Number(el.dataset.part) * all * 1000) / 1000; draw(); });
  if ($('#edit')) $('#edit').onclick = () => renderLabelForm(meal, p.code, back, p);
  // ชื่อห้ามมี + หรือ × เพราะใช้คั่นท็อปปิ้งกับจำนวนในรายการที่บันทึก
  let base = p.name.replace(/[+×]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70);
  if (FOODS.some((x) => x.n === base)) base += ' (สินค้า)';
  const remember = async () => {
    // ค่าที่เจอจากเว็บยังไม่อยู่ในตาราง เก็บตอนนี้ จะได้ขึ้นในคลังของทุกคน
    if (!p.user_id) {
      try {
        p = await q(db.from('barcodes').insert(p).select().single());
        S.shared = [...(S.shared || []), p];
      } catch { /* มีคนเก็บไปแล้ว หรือเน็ตหลุด ยังบันทึกลงมื้อต่อได้ */ }
    }
    // สินค้าที่เคยลบออกจากคลัง พอกินอีกให้กลับมา
    if ((S.hidden || []).includes(p.name)) {
      S.hidden = S.hidden.filter((x) => x !== p.name);
      await kvSet('hidden', S.hidden);
    }
    S.myPF = { ...(await kvGet('myfoods', {})), [base]: [Number(p.protein), Number(p.fat), p.kcal, Number(p.carb)] };
    await kvSet('myfoods', S.myPF);
  };
  $('#keep').onclick = async () => {
    $('#keep').disabled = true;
    try {
      await remember();
      if (!S.own.some((x) => x.name === base)) S.own.push(await q(db.from('foods').insert({ name: base, kcal: p.kcal }).select().single()));
      await markAdded(base);
      S.cat = CATS.length;
      go('library');
      toast('เก็บเข้าคลังแล้ว อยู่ใน “ของฉัน”');
    } catch {
      if ($('#keep')) $('#keep').disabled = false;
      toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง');
    }
  };
  $('#save').onclick = async () => {
    $('#save').disabled = true;
    try {
      await remember();
      const logged = await q(db.from('food_logs').insert({ day: S.day, meal: Number($('#meal').value), name: base + (qty !== 1 ? ` (×${qty})` : ''), kcal: Math.min(10000, Math.round(p.kcal * qty)) }).select().single());
      await noteTime(logged, $('#time').value);
      await noteMeal(S.day, p.kcal, $('#time').value);
      S.tab = 'diary';
      drawNav();
      renderDiary();
    } catch {
      $('#save').disabled = false;
      toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง');
    }
  };
}
