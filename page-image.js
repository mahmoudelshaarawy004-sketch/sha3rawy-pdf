/* حفظ الصفحة كصورة (PNG) أو قص المنطقة المعلّمة، للمشاركة في جروب الكلاس.
   الصورة بتطلع بالعلامات نفسها مرسومة عليها (تظليل/تسطير/شطب + نقطة الملاحظة). */
(() => {
  const $ = id => document.getElementById(id);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const TYPE = {hl: 'تظليل', ul: 'تحته خط', st: 'شطب'};
  const HL = 'rgba(233,185,0,.38)', UL = '#e9b900', ST = '#d94a4a', NOTE = '#315de7';

  const css = document.createElement('style');
  css.textContent = `
  #piBtn{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;border:0;background:var(--accent-soft,#eef1f7);color:var(--ink)}
  #piPanel{position:fixed;inset:0;z-index:88;background:rgba(10,16,28,.45);backdrop-filter:blur(3px);display:flex;flex-direction:column;justify-content:flex-end}
  #piSheet{background:var(--surface,#fff);border-radius:22px 22px 0 0;padding:14px 12px calc(14px + env(safe-area-inset-bottom));box-shadow:0 -12px 34px rgba(16,24,40,.22)}
  #piSheet h3{margin:2px 4px 10px;font-size:15px;font-weight:750;color:var(--ink);display:block}
  #piSheet .piRow{display:flex;flex-direction:column;gap:8px;max-height:52vh;overflow:auto}
  #piSheet button{width:100%;display:flex;align-items:center;gap:10px;text-align:start;padding:13px 12px;border-radius:14px;border:1px solid var(--line,#dbe3ea);background:var(--surface,#fff);color:var(--ink);font-weight:700;font-size:13.5px}
  #piSheet button .piT{flex:1}
  #piSheet button small{font-weight:600;font-size:11.5px;color:var(--muted)}
  #piSheet button.primary{background:var(--accent,#087f72);color:var(--accent-ink,#062a24);border-color:transparent}
  #piSheet .piClose{margin-top:10px;justify-content:center;border-radius:999px;background:var(--surface,#fff)}
  #piSheet button.primary small{color:inherit;opacity:.8}
  #piNote{font-size:12px;color:var(--muted);padding:2px 6px 8px;display:block}
  `;
  document.head.append(css);

  function pageNo() { return Number((($('page') && $('page').textContent) || '').split('/')[0].trim()) || 1; }
  function name() { return (($('title') && $('title').textContent) || '').trim(); }

  /* --- نسخة عالية الجودة من الصفحة: بنعيد رسمها من ملف الـPDF نفسه --- */
  let engineMod = null, engineTried = false;
  const recCache = {};
  async function engine() {
    if (engineTried) return engineMod;
    engineTried = true;
    for (const u of ['https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.mjs', 'https://unpkg.com/pdfjs-dist@4.10.38/build/pdf.mjs']) {
      try {
        engineMod = await import(u);
        break;
      } catch (e) { /* جرّب اللي بعده */ }
    }
    if (engineMod && engineMod.GlobalWorkerOptions) {
      engineMod.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.mjs';
    }
    return engineMod;
  }
  function openDB() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('studypdf', 1);
      r.onupgradeneeded = () => { try { r.result.createObjectStore('pdf', {keyPath: 'id'}); } catch (e) {} };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function fileRecord() {
    const nm = name();
    if (!nm) return null;
    if (recCache[nm] !== undefined) return recCache[nm];
    let rec = null;
    try {
      const db = await openDB();
      const all = await new Promise((res, rej) => {
        const tx = db.transaction('pdf', 'readonly');
        const rq = tx.objectStore('pdf').getAll();
        rq.onsuccess = () => res(rq.result || []);
        rq.onerror = () => rej(rq.error);
      });
      rec = all.filter(x => x.name === nm).sort((a, b) => (b.last || 0) - (a.last || 0))[0] || null;
    } catch (e) { rec = null; }
    recCache[nm] = rec;
    return rec;
  }
  /* صفحة مرسومة بعرض قريب من targetW، أو null لو مش قادر */
  async function hiRes(n, targetW) {
    const rec = await fileRecord();
    if (!rec || rec.kind === 'slides' || !rec.data) return null;
    const mod = await engine();
    if (!mod || !mod.getDocument) return null;
    const d = await mod.getDocument({data: new Uint8Array(rec.data.slice(0))}).promise;
    try {
      const pg = await d.getPage(n);
      const v1 = pg.getViewport({scale: 1});
      const scale = Math.min(3, Math.max(1.4, targetW / v1.width));
      const v = pg.getViewport({scale});
      const c = document.createElement('canvas');
      c.width = Math.round(v.width);
      c.height = Math.round(v.height);
      await pg.render({canvasContext: c.getContext('2d'), viewport: v}).promise;
      return c;
    } finally {
      try { d.destroy(); } catch (e) {}
    }
  }

  function pageCanvas(n) {
    const cont = $('continuousPages');
    if (cont && cont.classList.contains('on')) {
      const cp = cont.querySelector('.cp[data-page="' + n + '"]');
      const c = cp && cp.querySelector('canvas');
      if (c) return c;
    }
    return $('canvas');
  }

  function marksOn(n) {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';
      if (!k.startsWith('ann:')) continue;
      if (k.slice(4).split(':')[0] !== name()) continue;
      const list = read(k, []);
      return {key: k, list: list.filter(m => (m.page || 1) === n)};
    }
    return {key: null, list: []};
  }

  /* حدود مجموعة مستطيلات + هامش بسيط، عشان المقطع يبان فيه سياق الكلام */
  function padRect(rs) {
    if (!rs || !rs.length) return null;
    const x1 = Math.min(...rs.map(r => r[0]));
    const y1 = Math.min(...rs.map(r => r[1]));
    const x2 = Math.max(...rs.map(r => r[0] + r[2]));
    const y2 = Math.max(...rs.map(r => r[1] + r[3]));
    const w = Math.max(0.001, x2 - x1), h = Math.max(0.001, y2 - y1);
    const px = Math.max(0.012, Math.min(0.03, w * 0.05));
    const py = Math.max(0.012, Math.min(0.03, h * 0.85));
    const l = Math.max(0, x1 - px), t = Math.max(0, y1 - py);
    const r = Math.min(1, x2 + px), b = Math.min(1, y2 + py);
    return [l, t, Math.max(0.004, r - l), Math.max(0.004, b - t)];
  }

  /* يرسم العلامات على الصورة المصدّرة، بنفس ألوان الشاشة */
  function paint(ctx, n, sx, sy, pw, ph) {
    const {list} = marksOn(n);
    if (!list.length) return 0;
    const W = ctx.canvas.width, H = ctx.canvas.height;
    const lw = Math.max(2, Math.round(pw / 240));
    let drawn = 0;
    for (const m of list) {
      for (const r of m.rects || []) {
        const x = r[0] * pw - sx, y = r[1] * ph - sy, w = r[2] * pw, h = r[3] * ph;
        if (x + w < -4 || y + h < -4 || x > W + 4 || y > H + 4) continue;
        if (m.type === 'hl') {
          ctx.globalCompositeOperation = 'multiply';
          ctx.fillStyle = HL;
          ctx.fillRect(x, y, w, h);
          ctx.globalCompositeOperation = 'source-over';
        } else if (m.type === 'ul') {
          ctx.fillStyle = UL;
          ctx.fillRect(x, y + h - lw, w, lw);
        } else if (m.type === 'st') {
          ctx.fillStyle = ST;
          ctx.fillRect(x, y + h / 2 - lw / 2, w, lw);
        }
        if (m.note) {
          ctx.fillStyle = NOTE;
          ctx.beginPath();
          ctx.arc(Math.min(W - 4, x + w - 1), Math.max(4, y + 1), Math.max(3, lw * 1.7), 0, Math.PI * 2);
          ctx.fill();
        }
        drawn++;
      }
    }
    return drawn;
  }


  /* القلم بيرسم في وضع الصفحة الواحدة، فالصورة المصدّرة كانت بتطلع من غير الخطوط.
     بنرسم نفس الخطوط على الصورة قبل ما نحفظها. */
  async function paintInk(ctx, n, sx, sy, pw, ph) {
    let rec = null;
    try { rec = await fileRecord(); } catch (e) { rec = null; }
    if (!rec || !rec.id) return 0;
    let strokes = [];
    try { strokes = JSON.parse(localStorage.getItem('ink:' + rec.id + ':' + n) || '[]') || []; } catch (e) { strokes = []; }
    if (!strokes.length) return 0;
    const W = ctx.canvas.width, H = ctx.canvas.height;
    let drawn = 0;
    for (const a of strokes) {
      if (!a.points || !a.points.length) continue;
      ctx.beginPath();
      ctx.strokeStyle = a.color || '#1b2a3a';
      ctx.globalAlpha = a.mode === 'highlight' ? 0.32 : 1;
      ctx.lineWidth = Math.max(2, (a.mode === 'highlight' ? 15 : 2) * pw / 600);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      a.points.forEach((pt, i) => {
        const x = pt[0] * pw - sx, y = pt[1] * ph - sy;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.stroke();
      drawn++;
    }
    ctx.globalAlpha = 1;
    return drawn;
  }

  /* هل الصورة فاضية؟ (الصفحة لسه ما اترسمتش) */
  function isBlank(canvas) {
    const c = document.createElement('canvas');
    c.width = 16; c.height = 16;
    const x = c.getContext('2d');
    x.drawImage(canvas, 0, 0, 16, 16);
    const d = x.getImageData(0, 0, 16, 16).data;
    for (let i = 0; i < d.length; i += 4) if (d[i] < 246 || d[i + 1] < 246 || d[i + 2] < 246) return false;
    return true;
  }

  /* يحوّل صورة الصفحة لـ PNG، مع قص اختياري بنسب [x,y,w,h] من الصفحة */
  async function build(rect, opts) {
    const n = (opts && opts.page) || pageNo();
    let hi = null;
    if (!opts || opts.hi !== false) {
      /* المقطع الصغير محتاج دقة أعلى عشان يبان واضح في واتساب */
      const wantW = rect ? Math.min(2000, Math.max(1100, 950 / Math.max(0.15, rect[2]))) : 1100;
      try { hi = await hiRes(n, wantW); } catch (e) { hi = null; }
    }
    const src = (hi && hi.width) ? hi : pageCanvas(n);
    if (!src || !src.width) throw new Error('الصفحة لسه بتترسم');
    const sx = rect ? Math.max(0, Math.floor(rect[0] * src.width)) : 0;
    const sy = rect ? Math.max(0, Math.floor(rect[1] * src.height)) : 0;
    const sw = rect ? Math.max(1, Math.min(src.width - sx, Math.ceil(rect[2] * src.width))) : src.width;
    const sh = rect ? Math.max(1, Math.min(src.height - sy, Math.ceil(rect[3] * src.height))) : src.height;
    const out = document.createElement('canvas');
    out.width = sw;
    out.height = sh;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, sw, sh);
    ctx.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
    paint(ctx, n, sx, sy, src.width, src.height);
    try { await paintInk(ctx, n, sx, sy, src.width, src.height); } catch (e) {}
    const blob = await new Promise(r => out.toBlob(r, 'image/png'));
    if (!blob) throw new Error('مش قادر أعمل الصورة');
    return {blob, width: sw, height: sh, blank: hi ? false : isBlank(out), hi: !!hi};
  }

  function fileName(n, tag) {
    const base = name().replace(/\.[^.]+$/, '') || 'صفحة';
    return base + '-' + (tag || 'صفحة-' + n) + '.png';
  }

  async function share(rect, tag, opts) {
    const n = (opts && opts.page) || pageNo();
    let out = await build(rect, {page: n});
    if (out.blank) {
      await new Promise(r => setTimeout(r, 500));
      out = await build(rect, {page: n});
      if (out.blank) throw new Error('الصفحة لسه بتترسم، جرّب تاني بعد لحظة');
    }
    const blob = out.blob;
    const file = new File([blob], fileName(n, tag), {type: 'image/png'});
    if (navigator.canShare && navigator.canShare({files: [file]})) {
      try {
        await navigator.share({files: [file], title: fileName(n, tag)});
        return 'share';
      } catch (e) {
        if (e && e.name === 'AbortError') return 'cancel';
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.append(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000);
    const s = $('status');
    if (s) s.textContent = 'اتحفظت الصورة: ' + file.name;
    return 'download';
  }

  /* نروح لصفحة العلامة لو مش إحنا عليها */
  async function jump(n) {
    if (pageNo() === n) return true;
    const j = $('pagejump');
    if (j) { j.value = String(n); j.dispatchEvent(new Event('change', {bubbles: true})); }
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 150));
      const c = pageCanvas(n);
      if (pageNo() === n && c && c.width > 8) return true;
    }
    return pageNo() === n;
  }

  /* مشاركة علامة واحدة كصورة — من قائمة العلامات */
  async function shareMark(m) {
    const say = t => { const s = $('status'); if (s) s.textContent = t; };
    if (!m) { say('مفيش علامة'); return; }
    const n = m.page || 1;
    try {
      const ok = await jump(n);
      if (!ok) throw new Error('مش عارف أروح للصفحة ' + n);
      await new Promise(r => setTimeout(r, 300));
      const rect = padRect(m.rects || []);
      if (!rect) throw new Error('مفيش منطقة معلّمة في الصفحة دي');
      say('بجهّز الصورة…');
      await share(rect, 'مقطع-' + n, {page: n});
    } catch (e) { say(e.message || 'مش قادر أعمل الصورة'); }
  }

  function close() { const p = $('piPanel'); if (p) p.remove(); }

  function panel() {
    if ($('piPanel')) { close(); return; }
    const n = pageNo();
    const {list} = marksOn(n);
    const el = document.createElement('div');
    el.id = 'piPanel';
    const sheet = document.createElement('div');
    sheet.id = 'piSheet';
    sheet.innerHTML = '<h3>حفظ كصورة</h3><span id="piNote">صفحة ' + n + ' من الملف</span><div class="piRow"></div><button type="button" class="piClose">إغلاق</button>';
    el.append(sheet);
    el.onclick = e => { if (e.target === el) close(); };
    document.body.append(el);
    const row = sheet.querySelector('.piRow');

    const full = document.createElement('button');
    full.type = 'button';
    full.className = 'primary';
    full.innerHTML = '<span class="piT">الصفحة كاملة<small style="display:block">صورة PNG بجودة الشاشة، والعلامات ظاهرة</small></span><span>⬇</span>';
    full.onclick = async () => { close(); try { await share(null, 'صفحة-' + n); } catch (e) { const s = $('status'); if (s) s.textContent = e.message; } };
    row.append(full);

    list.forEach(m => {
      const b = document.createElement('button');
      b.type = 'button';
      const label = (TYPE[m.type] || 'علامة');
      b.innerHTML = '<span class="piT">المنطقة المعلّمة<small style="display:block">' + label + (m.text ? ' · «' + String(m.text).slice(0, 40) + '»' : '') + '</small></span><span>✂</span>';
      b.onclick = async () => { close(); await shareMark(m); };
      row.append(b);
    });

    if (!list.length) {
      const hint = document.createElement('span');
      hint.id = 'piNote';
      hint.textContent = 'لو علّمت نص في الصفحة دي، هتلاقي هنا كمان قص المنطقة المعلّمة.';
      row.append(hint);
    }
    sheet.querySelector('.piClose').onclick = close;
  }

  function mount() {
    if ($('piBtn')) return;
    const host = $('uiHeadRest') || document.querySelector('#reader .readerhead');
    if (!host) return;
    const b = document.createElement('button');
    b.id = 'piBtn';
    b.type = 'button';
    b.title = 'حفظ كصورة';
    b.setAttribute('aria-label', 'حفظ كصورة');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:20px;height:20px"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15l5-4 4 3 3-3 6 5"/><circle cx="8.5" cy="9" r="1.3"/></svg>';
    b.onclick = panel;
    host.insertBefore(b, host.firstChild);
  }

  mount();
  document.addEventListener('DOMContentLoaded', mount);
  setTimeout(mount, 1400);
  window.__sha3rawyImage = {build, panel, shareMark, padRect};
})();
