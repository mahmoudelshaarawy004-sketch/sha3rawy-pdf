/* sha3rawy: شريط سحب على جنب القارئ — تسحبه بإيدك تروح لأي صفحة بسرعة،
   وفوقه عدّاد دايماً بيقول إنت في صفحة كام من كام. */
(() => {
  const $ = id => document.getElementById(id);
  const css = document.createElement('style');
  css.textContent = `
  #psRail{position:fixed;z-index:40;right:2px;left:auto;top:50%;transform:translateY(-50%);
    width:40px;height:min(52vh,420px);display:none;align-items:center;justify-content:center;touch-action:none}
  body.reading #psRail{display:flex}
  body.reading.psHide #psRail{display:none}
  #psTrack{position:relative;width:6px;height:100%;border-radius:99px;background:rgba(49,93,231,.18)}
  #psFill{position:absolute;inset-inline:0;top:0;border-radius:99px;background:var(--accent,#315de7);height:0}
  #psThumb{position:absolute;inset-inline:-9px;top:0;width:24px;height:24px;border-radius:50%;background:#fff;
    border:2.5px solid var(--accent,#315de7);box-shadow:0 3px 10px rgba(16,24,40,.28);transform:translateY(-50%)}
  #psCount{position:fixed;z-index:41;right:46px;left:auto;top:50%;transform:translateY(-50%);
    background:var(--ink,#142638);color:#fff;border-radius:12px;padding:7px 11px;font:800 13px/1 var(--font,system-ui);
    display:none;box-shadow:0 8px 22px rgba(8,12,22,.28);white-space:nowrap;direction:ltr;
    opacity:1;transition:opacity .35s ease}
  body.reading #psCount{display:block}
  body.reading.psHide #psCount{display:none}
  #psCount small{font-weight:800;opacity:1;font-size:15px;margin:0 5px;color:var(--accent,#7c93ff)}
  body.tools #psRail,body.tools #psCount{display:none!important}
  `;
  document.head.append(css);

  const rail = document.createElement('div');
  rail.id = 'psRail';
  rail.innerHTML = '<div id="psTrack"><div id="psFill"></div><div id="psThumb"></div></div>';
  document.body.append(rail);

  const count = document.createElement('div');
  count.id = 'psCount';
  count.innerHTML = '<span id="psNow">1</span><small>/</small><span id="psAll">1</span>';
  document.body.append(count);

  const track = rail.querySelector('#psTrack');
  const fill = rail.querySelector('#psFill');
  const thumb = rail.querySelector('#psThumb');

  function total() {
    const t = ($('page') && $('page').textContent || '').trim();
    const m = t.match(/(\d+)\s*\/\s*(\d+)/);
    return m ? {page: +m[1], all: +m[2]} : null;
  }
  function paint() {
    const s = total();
    if (!s) return;
    $('psNow').textContent = s.page;
    $('psAll').textContent = s.all;
    const pct = s.all > 1 ? (s.page - 1) / (s.all - 1) : 0;
    fill.style.height = Math.round(pct * 100) + '%';
    thumb.style.top = Math.round(pct * 100) + '%';
  }

  let dragging = false, pending = 0, vraf = 0, vis = null;
  function flushVis() {
    vraf = 0;
    if (!vis) return;
    $('psNow').textContent = vis.page;
    const p = Math.round(vis.pct * 100) + '%';
    fill.style.height = p;
    thumb.style.top = p;
    vis = null;
  }
  function jumpTo(clientY) {
    const s = total();
    if (!s) return;
    const r = track.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientY - r.top) / r.height));
    const page = Math.max(1, Math.min(s.all, Math.round(1 + pct * (s.all - 1))));
    if (page === s.page) return;
    /* الرسم بـrAF مرة واحدة في الفريم، مش مع كل حركة صباع */
    vis = {page, pct};
    if (!vraf) vraf = requestAnimationFrame(flushVis);
    clearTimeout(pending);
    pending = setTimeout(() => {
      const j = $('pagejump');
      if (j) { j.value = String(page); j.dispatchEvent(new Event('change', {bubbles: true})); }
    }, dragging ? 170 : 0);
  }

  rail.addEventListener('pointerdown', ev => {
    ev.preventDefault();
    dragging = true;
    showCount();
    try { rail.setPointerCapture(ev.pointerId); } catch (e) {}
    jumpTo(ev.clientY);
  });
  rail.addEventListener('pointermove', ev => { if (dragging) { ev.preventDefault(); jumpTo(ev.clientY); } });
  const stop = () => { dragging = false; setTimeout(paint, 400); showCount(); };
  rail.addEventListener('pointerup', stop);
  rail.addEventListener('pointercancel', stop);

  count.addEventListener('click', () => document.body.classList.add('psHide'));
  count.addEventListener('pointerdown', () => { window.__psT = setTimeout(() => document.body.classList.remove('psHide'), 900); });
  count.addEventListener('pointerup', () => clearTimeout(window.__psT));

  /* العدّاد بيختفي لوحده بعد شوية عشان ما يغطّيش محتوى الصفحة */
  let fadeT = 0;
  function showCount() {
    count.style.opacity = '1';
    clearTimeout(fadeT);
    fadeT = setTimeout(() => { if (!dragging) count.style.opacity = '0'; }, 1800);
  }
  const tick = () => { if (document.body.classList.contains('reading')) paint(); };
  document.addEventListener('change', ev => { if (ev.target && ev.target.id === 'pagejump') setTimeout(paint, 120); }, true);
  document.addEventListener('click', ev => { if (ev.target.closest && ev.target.closest('#next,#prev,#back')) setTimeout(paint, 300); }, true);
  setInterval(tick, 900);
  document.addEventListener('click', ev => { if (ev.target.closest && ev.target.closest('#next,#prev,#pagejump,#back')) showCount(); }, true);
  paint();
  showCount();
})();
