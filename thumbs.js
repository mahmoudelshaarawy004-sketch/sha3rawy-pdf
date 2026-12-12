/* شرائح الصفحات: شبكة صور صغيرة لكل صفحات الملف عشان توصل لصفحة بالعين
   بدل ما تدوّر بالرقم. بتستخدم نفس ملف التطبيق من قاعدة البيانات. */
(() => {
  const $ = id => document.getElementById(id);
  const say = t => { const s = $('status'); if (s) s.textContent = t; };
  let open = false;

  function openDB() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('studypdf', 1);
      r.onupgradeneeded = () => { try { r.result.createObjectStore('pdf', { keyPath: 'id' }); } catch (e) {} };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function currentRecord() {
    const name = (($('title') && $('title').textContent) || '').trim();
    if (!name) return null;
    const db = await openDB();
    const all = await new Promise((res, rej) => {
      const rq = db.transaction('pdf', 'readonly').objectStore('pdf').getAll();
      rq.onsuccess = () => res(rq.result || []);
      rq.onerror = () => rej(rq.error);
    });
    return all.filter(x => x.name === name).sort((a, b) => (b.last || 0) - (a.last || 0))[0] || null;
  }

  const css = document.createElement('style');
  css.textContent = `#thPanel{position:fixed;inset:0;z-index:84;background:var(--bg,#f4f6f9);display:flex;flex-direction:column;gap:8px;padding:8px}
  #thPanel header{display:flex;align-items:center;gap:8px;font-weight:750;padding:2px 4px}
  #thPanel header span{flex:1;text-align:center;display:block}
  #thPanel header button{width:38px;height:38px;border-radius:12px;border:0;background:var(--accent-soft,#eef1f7);color:var(--ink);font-size:16px}
  #thGrid{flex:1;min-height:0;overflow:auto;display:grid;align-content:start;grid-template-columns:repeat(3,1fr);gap:8px;padding:4px 2px 20px}
  #thGrid button{border:0;background:var(--surface,#fff);border-radius:10px;padding:4px;display:flex;flex-direction:column;align-items:center;gap:4px;box-shadow:0 1px 4px #0001}
  #thGrid button.on{outline:2px solid var(--accent,#6156db)}
  #thGrid canvas{width:100%;height:auto;border-radius:6px;background:#fff}
  #thGrid i{font-style:normal;font-size:11px;color:var(--muted,#69758b);font-weight:700}`;
  document.head.append(css);

  let io = null;
  function close() {
    if (io) { try { io.disconnect(); } catch (e) {} io = null; }
    const el = $('thPanel'); if (el) el.remove(); open = false;
  }

  async function show() {
    if (open) { close(); return; }
    const name = (($('title') || {}).textContent || '').trim();
    if (!name) { say('افتح ملف الأول'); return; }
    /* ملف PowerPoint مفتوح: بنستخدم مستند الشرائح نفسه بدل ما نفتحه بمحرك PDF */
    const deck = window.__sha3rawySlides && window.__sha3rawySlides.currentDoc
      ? window.__sha3rawySlides.currentDoc() : null;
    const lib = window.pdfjsLib;
    if (!deck && !lib) { say('المحرّك لسه بيجهز'); return; }
    const rec = await currentRecord();
    if (!deck && (!rec || !rec.data)) { say('مش لاقي الملف في المكتبة'); return; }
    open = true;
    const panel = document.createElement('div');
    panel.id = 'thPanel';
    panel.innerHTML = '<header><button type="button" id="thClose">✕</button><span>شرائح الصفحات</span><span style="flex:0;width:38px"></span></header><div id="thGrid"></div>';
    document.body.append(panel);
    $('thClose').onclick = close;
    const grid = $('thGrid');
    const cur = +(($('page') || {}).textContent || '').split('/')[0].trim() || 0;
    let doc = deck || null;
    if (!doc) {
      try {
        const bytes = rec.data instanceof ArrayBuffer ? new Uint8Array(rec.data) : new Uint8Array(rec.data);
        doc = await lib.getDocument({ data: bytes.slice(0) }).promise;
      } catch (e) { say('مش قادر أقرا الملف'); close(); return; }
    }
    const n = doc.numPages;
    for (let i = 1; i <= n; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.page = i;
      if (i === cur) b.className = 'on';
      const c = document.createElement('canvas');
      c.width = 120; c.height = 90;
      const no = document.createElement('i');
      no.textContent = i;
      b.append(c, no);
      b.onclick = () => {
        close();
        const j = $('pagejump');
        if (j) { j.value = String(i); j.dispatchEvent(new Event('change', { bubbles: true })); }
      };
      grid.append(b);
      if (i % 3 === 1) await new Promise(r => setTimeout(r, 0));
    }
    /* بنرسم اللي على الشاشة بس: ملف 300 صفحة كان بيرسم 300 صورة مرة واحدة،
       فالشبكة كانت بتتقل على الموبايل. الباقي بيترسم لما تنزل عليه. */
    const paintOne = async b => {
      if (!b.isConnected || b.dataset.done) return;
      b.dataset.done = '1';
      const pg = +b.dataset.page;
      const c = b.querySelector('canvas');
      try {
        const page = await doc.getPage(pg);
        const base = page.getViewport({ scale: 1 });
        /* بنرسم بدقة مضاعفة والـCSS بيصغّرها، عشان الصورة تبان نضيفة على شاشة 2x */
        const v = page.getViewport({ scale: Math.min(240 / base.width, 180 / base.height) });
        c.width = Math.round(v.width);
        c.height = Math.round(v.height);
        await page.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
        try { if (rec) paintInk(c, pg, rec.id); } catch (e) {}
      } catch (e) { delete b.dataset.done; }
    };
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(es => {
        for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); paintOne(e.target); }
      }, { root: grid, rootMargin: '400px' });
      [...grid.querySelectorAll('button')].forEach(b => io.observe(b));
    } else {
      (async () => {
        for (const b of [...grid.querySelectorAll('button')]) {
          if (!b.isConnected) return;
          await paintOne(b);
        }
      })();
    }
  }


  /* خطوط القلم على الشرائح: تعرف من غير ما تفتح الصفحة إنك معلّم فيها */
  function paintInk(c, pg, id) {
    let strokes = [];
    try { strokes = JSON.parse(localStorage.getItem('ink:' + id + ':' + pg) || '[]') || []; } catch (e) { return; }
    if (!strokes.length) return;
    const ctx = c.getContext('2d');
    const W = c.width, H = c.height;
    for (const a of strokes) {
      if (!a.points || !a.points.length) continue;
      ctx.beginPath();
      ctx.strokeStyle = a.color || '#1b2a3a';
      ctx.globalAlpha = a.mode === 'highlight' ? 0.32 : 1;
      ctx.lineWidth = Math.max(1, (a.mode === 'highlight' ? 15 : 2) * W / 600);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      a.points.forEach((pt, i) => i ? ctx.lineTo(pt[0] * W, pt[1] * H) : ctx.moveTo(pt[0] * W, pt[1] * H));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function mount() {
    if ($('thumbBtn')) return;
    const host = $('uiHeadRest') || document.querySelector('#reader .readerhead');
    if (!host) return;
    const b = document.createElement('button');
    b.id = 'thumbBtn';
    b.type = 'button';
    b.title = 'شرائح الصفحات';
    b.setAttribute('aria-label', 'شرائح الصفحات');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:20px;height:20px"><rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="13" width="7" height="7" rx="1.5"/><rect x="14" y="13" width="7" height="7" rx="1.5"/></svg>';
    b.onclick = show;
    host.insertBefore(b, host.firstChild);
  }

  mount();
  document.addEventListener('DOMContentLoaded', mount);
  setTimeout(mount, 1500);
  window.__sha3rawyThumbs = { show };
})();
