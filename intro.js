/* ---------- คลิปแนะนำ: ครั้งแรกต้องดูจบก่อนเข้าแอป ---------- */
'use strict';
// back = null คือโดนบังคับดู (ไม่มีปุ่มปิด) / ถ้ามี back คือเปิดดูซ้ำจากโปรไฟล์ ปิดได้
function renderIntro(done, back = null) {
  $('#nav').hidden = true;
  newView();
  page(`<div class="col center"><h1>วิธีใช้อิ่มจัง</h1><span class="mute">${back ? 'ดูซ้ำได้ตลอด' : 'ดูจบแล้วจึงเข้าใช้แอปได้ (ประมาณ 1 นาที)'}</span></div>
    <video id="clip" src="intro.mp4?v=3" poster="intro.jpg" playsinline preload="auto" disablepictureinpicture style="width:100%;max-height:62vh;border-radius:20px;background:#A30F22"></video>
    <div class="tiny center" id="left"></div>
    <button class="pri" id="play">▶ เริ่มดู (เปิดเสียงด้วยนะ)</button>
    <button class="pri" id="enter" hidden>${back ? 'กลับ' : 'เข้าใช้แอป'}</button>
    <button id="skip" hidden>ข้ามไปก่อน</button>
    ${back ? '<button id="bk">ปิด</button>' : ''}`);
  window.scrollTo(0, 0);
  const video = $('#clip'), play = $('#play');
  let seen = 0;
  video.ontimeupdate = () => {
    // เลื่อนข้ามไม่ได้
    if (video.currentTime > seen + 1.5) video.currentTime = seen;
    else seen = Math.max(seen, video.currentTime);
    if (video.duration) $('#left').textContent = `เหลืออีก ${Math.max(0, Math.ceil(video.duration - video.currentTime))} วินาที`;
  };
  video.onplay = () => { play.hidden = true; };
  video.onpause = () => { if (!video.ended) { play.textContent = '▶ ดูต่อ'; play.hidden = false; } };
  video.onratechange = () => { if (video.playbackRate !== 1) video.playbackRate = 1; };
  video.onended = () => { play.hidden = true; $('#left').textContent = 'ดูจบแล้ว'; $('#enter').hidden = false; };
  // โหลดคลิปไม่ได้ (เน็ตหลุด ฯลฯ) ต้องไม่ล็อกคนไว้ตลอด
  const failed = () => { $('#left').textContent = 'โหลดคลิปไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่'; play.textContent = 'ลองใหม่'; play.hidden = false; $('#skip').hidden = false; };
  video.onerror = failed;
  play.onclick = () => {
    if (video.error) video.load();
    video.play().catch(failed);
  };
  $('#enter').onclick = done;
  // ข้ามเพราะโหลดไม่ได้ ไม่นับว่าดูแล้ว ครั้งหน้าจะให้ดูอีก
  $('#skip').onclick = back || (() => start(S.user, true));
  if ($('#bk')) $('#bk').onclick = back;
}
