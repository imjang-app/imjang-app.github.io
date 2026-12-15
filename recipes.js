/* ---------- สูตรที่แชร์กัน ---------- */
'use strict';
const libSeg = (cur) => `<div class="seg"><button data-back="library" class="${cur === 'library' ? 'on' : ''}">คลังอาหาร</button><button data-back="recipes" class="${cur === 'recipes' ? 'on' : ''}">สูตรที่แชร์</button></div>`;

async function renderRecipes() {
  const v = newView();
  const [recipes, likes] = await Promise.all([q(db.from('recipes').select('*').order('id')), q(db.from('recipe_likes').select('*'))]);
  if (v !== S.view) return;
  const count = (id) => likes.filter((l) => l.recipe_id === id).length;
  const liked = (id) => likes.some((l) => l.recipe_id === id && l.user_id === S.user.id);
  // ใจเยอะสุดอยู่บน ถ้าเท่ากันสูตรใหม่อยู่บน
  const list = [...recipes].sort((a, b) => count(b.id) - count(a.id) || b.id - a.id);
  const block = (title, text) => `<div><b>${title}</b><div style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px">${esc(text)}</div></div>`;
  page(`${header('สูตรที่แชร์', 'ทำตามได้ กดใจให้สูตรที่ชอบ')}${libSeg('recipes')}
    <button class="pri" id="share">+ แชร์สูตรของฉัน</button>
    ${list.map((r) => `<div class="card"><div class="between"><div class="grow" style="min-width:0"><h2 style="overflow-wrap:anywhere">${esc(r.name)}</h2><div class="tiny">โดย ${esc(r.author)}${r.kcal != null ? ' · ' + num(r.kcal) + ' kcal' : ''}</div></div>
      <button data-like="${r.id}" aria-pressed="${liked(r.id)}" aria-label="กดใจ" class="${liked(r.id) ? 'on' : ''}" style="flex-shrink:0;color:var(--acc)">${liked(r.id) ? '♥' : '♡'} ${count(r.id)}</button></div>
      <details><summary style="min-height:36px;cursor:pointer;color:var(--acc)">ดูวิธีทำ</summary><div class="col">${block('วัตถุดิบ', r.ingredients)}${block('วิธีทำ', r.steps)}</div></details>
      <div class="row">${r.kcal != null ? `<button data-eat="${r.id}">บันทึกว่ากินแล้ว</button>` : ''}${r.user_id === S.user.id || S.me.is_owner ? `<button class="link" data-del="${r.id}">ลบสูตร</button>` : ''}</div></div>`).join('') || '<span class="mute">ยังไม่มีใครแชร์ เป็นคนแรกได้เลย</span>'}`);
  $('#share').onclick = renderShare;
  on('[data-like]', async (el) => {
    const id = Number(el.dataset.like);
    el.disabled = true;
    if (liked(id)) await q(db.from('recipe_likes').delete().eq('recipe_id', id).eq('user_id', S.user.id));
    else await q(db.from('recipe_likes').insert({ recipe_id: id }));
    const y = window.scrollY;
    await renderRecipes();
    window.scrollTo(0, y);
  });
  on('[data-eat]', (el) => {
    const r = list.find((x) => x.id === Number(el.dataset.eat));
    S.day = today(); S.tab = 'diary'; drawNav();
    renderChosen(mealNow(), { n: r.name, k: r.kcal, c: -1, i: 'smile' });
  });
  on('[data-del]', async (el) => {
    if (!confirm('ลบสูตรนี้?')) return;
    await q(db.from('recipes').delete().eq('id', Number(el.dataset.del)));
    renderRecipes();
  });
}

function renderShare() {
  newView();
  page(`${header('แชร์สูตร', 'ทุกคนที่มีบัญชีจะเห็นชื่อผู้ใช้และสูตรนี้', 'recipes', false)}
    <form class="card" id="rf">
      <label>ชื่อเมนู<input name="name" required maxlength="80"></label>
      <label>แคลต่อจาน (ไม่ใส่ก็ได้)<input name="kcal" type="text" inputmode="numeric" autocomplete="off"></label>
      <label>วัตถุดิบ<textarea name="ingredients" required maxlength="2000" rows="5" style="font-size:16px"></textarea></label>
      <label>วิธีทำ<textarea name="steps" required maxlength="3000" rows="7" style="font-size:16px"></textarea></label>
      <button class="pri">แชร์เลย</button></form>`);
  $('#rf').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target.elements;
    const text = f.kcal.value.trim().replace(',', '');
    const kcal = text ? Math.round(Number(text)) : null;
    if (kcal !== null && !(kcal >= 0 && kcal <= 5000)) return toast('แคลกรอกได้ 0–5000');
    const row = { name: f.name.value.trim(), kcal, ingredients: f.ingredients.value.trim(), steps: f.steps.value.trim() };
    if (!row.name || !row.ingredients || !row.steps) return toast('กรอกชื่อ วัตถุดิบ และวิธีทำ');
    e.submitter.disabled = true;
    await q(db.from('recipes').insert(row));
    toast('แชร์แล้ว');
    go('recipes');
  };
}
