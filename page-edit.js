/* sha3rawy: تحرير الصفحة — نص، مستطيل، دايرة، خط، وصورة، تتحرك وتتكبّر وتلف،
   وتتحفظ في نسخة PDF جديدة. الأشكال والنصوص بتترسم vector في الـPDF،
   والنص العربي بيترسم صورة صغيرة عشان يطلع متصل صح. */
(() => {
  const $ = id => document.getElementById(id);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const COLORS = ['#315de7', '#e23b3b', '#0f9d8a', '#e9a800', '#142638'];
  let fileId = null, lastName = '', editing = false, color = COLORS[0], sel = null, undoStack = [];

  /* ---------- هوية الملف والصفحة (نفس طريقة annotations.js) ---------- */
  function openDB() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('studypdf', 1);
      r.onupgradeneeded = () => { try { r.result.createObjectStore('pdf', { keyPath: 'id' }); } catch (e) {} };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function resolveId() {
    const name = ($('title') && $('title').textContent || '').trim();
    if (!name) return null;
    if (name === lastName && fileId) return fileId;
    try {
      const db = await openDB();
      const all = await new Promise((res, rej) => {
        const tx = db.transaction('pdf', 'readonly');
        const rq = tx.objectStore('pdf').getAll();
        rq.onsuccess = () => res(rq.result || []);
        rq.onerror = () => rej(rq.error);
      });
      const rec = all.filter(x => x.name === name).sort((a, b) => (b.last || 0) - (a.last || 0))[0];
      if (rec) { fileId = rec.id; lastName = name; return fileId; }
    } catch (e) {}
    return null;
  }
  const pageNo = () => Number((($('page') && $('page').textContent) || '').split('/')[0].trim()) || 1;
  function slot() {
    const cont = $('continuousPages');
    if (cont && cont.classList.contains('on')) {
      const cur = pageNo();
      return [...cont.querySelectorAll('.cp')].find(el => +el.dataset.page === cur) || null;
    }
    return $('sheet');
  }
  const storeKey = () => (fileId ? 'ed:' + fileId + ':' + pageNo() : null);
  const list = () => { const k = storeKey(); return k ? read(k, []) : []; };
  function save(next) {
    const k = storeKey();
    if (!k) return;
    try { localStorage.setItem(k, JSON.stringify(next)); }
    catch (e) { say('الذاكرة مليانة — مش قادر أحفظ التعديل'); }
  }
  function say(t) { const s = $('status'); if (s) s.textContent = t; }

  /* ---------- الشكل ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .peLayer{position:absolute;inset:0;z-index:6;pointer-events:none}
  .peLayer.on{pointer-events:auto;background:rgba(49,93,231,.03);outline:2px dashed rgba(49,93,231,.45);outline-offset:-2px}
  .peObj{position:absolute;transform-origin:center center;box-sizing:border-box}
  .peObj.sel{outline:1.5px solid var(--accent,#315de7)}
  .peObj .peTxt{width:100%;height:100%;overflow:hidden;white-space:pre-wrap;line-height:1.25;word-break:break-word}
  .peObj .peH{position:absolute;width:18px;height:18px;border-radius:50%;background:#fff;border:1.5px solid var(--accent,#315de7);display:none;z-index:2}
  .peObj.sel .peH{display:block}
  .peH.rs{inset-inline-start:-9px;bottom:-9px;cursor:nwse-resize}
  .peH.rt{inset-inline-end:-9px;top:-9px;cursor:grab}
  .peH.dl{inset-inline-end:-9px;top:-9px;width:20px;height:20px;border-radius:6px;background:#e23b3b;border-color:#e23b3b;color:#fff;font:700 12px/18px system-ui;text-align:center;cursor:pointer}
  #peBar{position:fixed;z-index:120;inset-inline:0;bottom:0;background:var(--surface,#fff);border-top:1px solid var(--line,#e2e8f2);
    box-shadow:0 -6px 22px rgba(16,24,40,.14);padding:8px 8px calc(8px + env(safe-area-inset-bottom));display:none;gap:6px;flex-wrap:wrap;justify-content:center}
  #peBar.on{display:flex}
  #peBar button{border:1px solid var(--line,#e2e8f2);background:var(--bg,#f4f6fb);color:var(--ink,#121a2b);border-radius:10px;
    padding:8px 10px;font:700 12px var(--font,system-ui);min-width:44px}
  #peBar button.primary{background:var(--accent,#315de7);color:#fff;border-color:transparent}
  #peBar .sw{width:26px;height:26px;min-width:26px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px var(--line,#e2e8f2);padding:0}
  #peBar .sw.on{box-shadow:0 0 0 2px var(--accent,#315de7)}
  #peSheet{position:fixed;inset:0;z-index:130;display:none;align-items:center;justify-content:center;background:rgba(8,12,22,.45);padding:18px}
  #peSheet.on{display:flex}
  #peSheet .box{width:100%;max-width:360px;background:var(--surface,#fff);border-radius:16px;padding:14px}
  #peSheet textarea{width:100%;height:96px;border:1px solid var(--line,#e2e8f2);border-radius:10px;padding:9px;font:14px/1.5 var(--font,system-ui);resize:vertical}
  #peSheet .row{display:flex;gap:8px;margin-top:9px}
  #peSheet .row button{flex:1;border:1px solid var(--line,#e2e8f2);background:var(--bg,#f4f6fb);border-radius:10px;padding:10px;font:700 13px var(--font,system-ui)}
  #peSheet .row button.primary{background:var(--accent,#315de7);color:#fff;border-color:transparent}
  `;
  document.head.append(css);

  /* ---------- الرسم ---------- */
  function layerOf(sl, make) {
    if (!sl) return null;
    let l = sl.querySelector(':scope > .peLayer');
    if (!l && make) { l = document.createElement('div'); l.className = 'peLayer'; sl.append(l); }
    return l;
  }
  function paint() {
    const sl = slot();
    const l = layerOf(sl, editing);
    if (!l) return;
    l.classList.toggle('on', editing);
    l.replaceChildren();
    const rect = sl.getBoundingClientRect();
    for (const o of list()) {
      const d = document.createElement('div');
      d.className = 'peObj' + (sel === o.id ? ' sel' : '');
      d.dataset.id = o.id;
      d.style.left = (o.x * 100) + '%';
      d.style.top = (o.y * 100) + '%';
      d.style.width = (o.w * 100) + '%';
      d.style.height = (o.h * 100) + '%';
      d.style.transform = 'rotate(' + (o.r || 0) + 'deg)';
      if (o.t === 'text') {
        const t = document.createElement('div');
        t.className = 'peTxt';
        t.textContent = o.text || '';
        t.style.color = o.c || COLORS[0];
        t.style.font = '700 ' + Math.round((o.size || 0.045) * rect.width) + 'px var(--font,system-ui)';
        d.append(t);
      } else if (o.t === 'img') {
        const im = document.createElement('img');
        im.src = o.src; im.alt = ''; im.draggable = false;
        im.style.cssText = 'width:100%;height:100%;object-fit:contain';
        d.append(im);
      } else if (o.t === 'line') {
        d.style.borderTop = Math.max(2, Math.round(rect.width * 0.005)) + 'px solid ' + (o.c || COLORS[0]);
        d.style.height = '0';
      } else {
        d.style.border = Math.max(2, Math.round(rect.width * 0.005)) + 'px solid ' + (o.c || COLORS[0]);
        if (o.t === 'ellipse') d.style.borderRadius = '50%';
        if (o.fill) d.style.background = o.c + '22';
      }
      if (editing) {
        const rs = document.createElement('span'); rs.className = 'peH rs';
        const rt = document.createElement('span'); rt.className = 'peH rt';
        const dl = document.createElement('span'); dl.className = 'peH dl'; dl.textContent = '✕';
        d.append(rs, rt, dl);
      }
      l.append(d);
    }
    if (editing) bind(l, rect);
  }

  function pushUndo() { undoStack.push(JSON.stringify(list())); if (undoStack.length > 20) undoStack.shift(); }

  function bind(l, rect) {
    l.onpointerdown = ev => {
      const obj = ev.target.closest('.peObj');
      if (!obj) { if (sel) { sel = null; paint(); } return; }
      const id = obj.dataset.id;
      const o = list().find(x => x.id === id);
      if (!o) return;
      if (ev.target.classList.contains('dl')) {
        pushUndo(); save(list().filter(x => x.id !== id)); sel = null; paint(); return;
      }
      sel = id;
      const start = {x: ev.clientX, y: ev.clientY, ox: o.x, oy: o.y, ow: o.w, oh: o.h, or: o.r || 0};
      const mode = ev.target.classList.contains('rs') ? 'size' : ev.target.classList.contains('rt') ? 'rot' : 'move';
      pushUndo();
      obj.setPointerCapture(ev.pointerId);
      const move = e2 => {
        const dx = (e2.clientX - start.x) / rect.width, dy = (e2.clientY - start.y) / rect.height;
        if (mode === 'move') { o.x = clamp(start.ox + dx, -0.1, 0.95); o.y = clamp(start.oy + dy, -0.1, 0.95); }
        else if (mode === 'size') { o.w = clamp(start.ow + dx, 0.03, 1); o.h = clamp(start.oh + dy, 0.02, 1); }
        else {
          const cx = rect.left + (o.x + o.w / 2) * rect.width, cy = rect.top + (o.y + o.h / 2) * rect.height;
          o.r = Math.round(Math.atan2(e2.clientY - cy, e2.clientX - cx) * 180 / Math.PI + 90);
        }
        paint();
      };
      const up = () => {
        obj.removeEventListener('pointermove', move);
        obj.removeEventListener('pointerup', up);
        save(list());
      };
      obj.addEventListener('pointermove', move);
      obj.addEventListener('pointerup', up);
      paint();
    };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- الإضافة ---------- */
  function add(o) {
    pushUndo();
    const next = list().concat(Object.assign({id: 'o' + Date.now() + Math.random().toString(36).slice(2, 6), r: 0}, o));
    save(next); sel = next[next.length - 1].id; paint();
  }
  function textSheet(existing) {
    const box = $('peSheet');
    box.classList.add('on');
    const ta = box.querySelector('textarea');
    ta.value = existing ? existing.text : '';
    box.dataset.edit = existing ? existing.id : '';
    setTimeout(() => ta.focus(), 60);
  }
  function addText() {
    const v = prompt ? null : null;
    textSheet(null);
  }
  function addImage() {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        const img = new Image();
        img.onload = () => {
          const max = 1400, sc = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          const src = c.toDataURL('image/jpeg', 0.85);
          const ratio = c.height / c.width;
          add({t: 'img', src, x: 0.15, y: 0.2, w: 0.7, h: clamp(0.7 * ratio, 0.08, 0.9)});
        };
        img.src = rd.result;
      };
      rd.readAsDataURL(f);
    };
    inp.click();
  }

  /* ---------- التصدير ---------- */
  async function lib() {
    if (window.PDFLib) return window.PDFLib;
    await new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
      s.onload = res; s.onerror = rej;
      document.head.append(s);
    });
    return window.PDFLib;
  }
  async function bytesOf(id) {
    const db = await openDB();
    return await new Promise((res, rej) => {
      const tx = db.transaction('pdf', 'readonly');
      const rq = tx.objectStore('pdf').get(id);
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
    });
  }
  function textPng(o, wPt, hPt) {
    const scale = 3;
    const c = document.createElement('canvas');
    const w = Math.max(60, Math.round(wPt * scale)), h = Math.max(24, Math.round(hPt * scale));
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const size = Math.round((o.size || 0.045) * wPt * scale);
    ctx.font = '700 ' + size + 'px "Noto Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif';
    ctx.fillStyle = o.c || COLORS[0];
    ctx.textBaseline = 'top';
    ctx.direction = 'rtl';
    const lines = String(o.text || '').split('\n');
    lines.forEach((ln, i) => {
      ctx.fillText(ln, w - 2, 2 + i * size * 1.3, w - 4);
    });
    return c.toDataURL('image/png');
  }
  async function exportPdf() {
    if (!fileId) { say('افتح ملف الأول'); return; }
    say('بجهّز النسخة المعدّلة…');
    const rec = await bytesOf(fileId);
    if (!rec || !rec.data) { say('مش لاقي الملف الأصلي'); return; }
    const {PDFDocument, StandardFonts, degrees, rgb} = await lib();
    const doc = await PDFDocument.load(rec.data);
    const pages = doc.getPages();
    const hex = h => { const n = parseInt(h.replace('#', ''), 16); return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
    let touched = 0;
    for (let p = 0; p < pages.length; p++) {
      const key = 'ed:' + fileId + ':' + (p + 1);
      const objs = read(key, []);
      if (!objs.length) continue;
      touched++;
      const page = pages[p], PW = page.getWidth(), PH = page.getHeight();
      for (const o of objs) {
        const x = o.x * PW, w = o.w * PW, h = o.h * PH, yTop = o.y * PH;
        const y = PH - yTop - h;
        const rot = o.r || 0;
        const col = hex(o.c || COLORS[0]);
        try {
          if (o.t === 'rect' || o.t === 'ellipse') {
            const opt = {x, y, width: w, height: h, borderColor: col, borderWidth: Math.max(1, PW * 0.004), rotate: degrees(rot)};
            if (o.t === 'ellipse') page.drawEllipse({x: x + w / 2, y: y + h / 2, xScale: w / 2, yScale: h / 2, borderColor: col, borderWidth: Math.max(1, PW * 0.004), rotate: degrees(rot)});
            else page.drawRectangle(opt);
          } else if (o.t === 'line') {
            page.drawLine({start: {x, y: y + h / 2}, end: {x: x + w, y: y + h / 2}, thickness: Math.max(1.2, PW * 0.005), color: col});
          } else if (o.t === 'img') {
            const b = o.src.startsWith('data:image/png') ? await doc.embedPng(o.src) : await doc.embedJpg(o.src);
            page.drawImage(b, {x, y, width: w, height: h, rotate: degrees(rot)});
          } else if (o.t === 'text') {
            const png = await doc.embedPng(textPng(o, w, h));
            page.drawImage(png, {x, y, width: w, height: h, rotate: degrees(rot)});
          }
        } catch (e) { say('في عنصر مش عارف أرسمه: ' + e.message); }
      }
    }
    if (!touched) { say('مفيش تعديلات على الصفحة دي'); return; }
    const out = await doc.save();
    const name = (($('title') && $('title').textContent) || 'ملف').replace(/\.pdf$/i, '') + '-معدل.pdf';
    /* نسخة في المكتبة + نسخة تنزيل */
    try {
      const db = await openDB();
      const id = name + ':' + out.length + ':' + Date.now();
      const item = {id, name, data: out.buffer || out, kind: 'pdf', last: Date.now(), pages: pages.length};
      await new Promise((res, rej) => {
        const tx = db.transaction('pdf', 'readwrite');
        tx.objectStore('pdf').put(item);
        tx.oncomplete = res; tx.onerror = () => rej(tx.error);
      });
      say('اتحفظت «' + name + '» في المكتبة');
    } catch (e) { say('مش قادر أحفظ في المكتبة: ' + e.message); }
    try {
      const blob = new Blob([out], {type: 'application/pdf'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) {}
  }

  /* ---------- تصدير PPTX ---------- */
  async function pptxLib() {
    if (window.PptxGenJS) return window.PptxGenJS;
    await new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = 'https://cdn.jsdelivr.net/npm/pptxgenjs@4.0.1/dist/pptxgen.bundle.js';
      sc.onload = res; sc.onerror = () => rej(new Error('pptxgenjs'));
      document.head.append(sc);
    });
    return window.PptxGenJS;
  }
  async function pdfLib() {
    if (window.pdfjsLib && window.pdfjsLib.getDocument) return window.pdfjsLib;
    await new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
      sc.onload = res; sc.onerror = () => rej(new Error('pdfjs'));
      document.head.append(sc);
    });
    if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions)
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
    return window.pdfjsLib;
  }
  function drawOverlays(ctx, objs, W, H) {
    for (const o of objs) {
      const x = o.x * W, y = o.y * H, w = o.w * W, h = o.h * H;
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate((o.r || 0) * Math.PI / 180);
      ctx.translate(-w / 2, -h / 2);
      ctx.strokeStyle = o.c || COLORS[0];
      ctx.fillStyle = o.c || COLORS[0];
      ctx.lineWidth = Math.max(1.5, W * 0.004);
      if (o.t === 'rect') ctx.strokeRect(0, 0, w, h);
      else if (o.t === 'ellipse') { ctx.beginPath(); ctx.ellipse(w / 2, h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2); ctx.stroke(); }
      else if (o.t === 'line') { ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke(); }
      else if (o.t === 'img' && o.src) {
        const im = new Image(); im.src = o.src;
        try { ctx.drawImage(im, 0, 0, w, h); } catch (e) {}
      } else if (o.t === 'text') {
        const size = Math.round((o.size || 0.045) * W);
        ctx.font = '700 ' + size + 'px "Noto Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif';
        ctx.textBaseline = 'top';
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        String(o.text || '').split('\n').forEach((ln, i) => ctx.fillText(ln, w, i * size * 1.3, w));
      }
      ctx.restore();
    }
  }
  async function exportPptx() {
    if (!fileId) { say('افتح ملف الأول'); return; }
    say('بجهّز نسخة PowerPoint…');
    const rec = await bytesOf(fileId);
    if (!rec || !rec.data) { say('مش لاقي الملف الأصلي'); return; }
    let pdf, Pptx;
    try { pdf = await pdfLib(); } catch (e) { say('مش قادر أحمّل محرّك الـPDF'); return; }
    try { Pptx = await pptxLib(); } catch (e) { say('مش قادر أحمّل محرّك PowerPoint'); return; }
    const doc = await pdf.getDocument({data: rec.data.slice(0)}).promise;
    const pptx = new Pptx();
    pptx.author = 'sha3rawy'; pptx.title = ($('title') && $('title').textContent || 'ملف');
    let first = null;
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const vp1 = page.getViewport({scale: 1});
      const scale = Math.min(3, Math.max(1.6, 1600 / Math.max(vp1.width, vp1.height)));
      const vp = page.getViewport({scale});
      const c = document.createElement('canvas');
      c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      await page.render({canvasContext: ctx, viewport: vp}).promise;
      const objs = read('ed:' + fileId + ':' + p, []);
      if (objs.length) drawOverlays(ctx, objs, c.width, c.height);
      const data = c.toDataURL('image/jpeg', 0.86);
      if (!first) {
        first = {w: vp1.width / 72, h: vp1.height / 72};
        pptx.defineLayout({name: 'SHA3RAWY', width: first.w, height: first.h});
        pptx.layout = 'SHA3RAWY';
      }
      const sl = pptx.addSlide();
      sl.addImage({data, x: 0, y: 0, w: first.w, h: first.h});
      say('بجهّز نسخة PowerPoint… ' + p + ' / ' + doc.numPages);
    }
    const name = (($('title') && $('title').textContent) || 'ملف').replace(/\.(pdf|pptx)$/i, '') + '.pptx';
    try {
      await pptx.writeFile({fileName: name});
      say('اتنزلت «' + name + '» — ' + doc.numPages + ' شريحة');
    } catch (e) { say('مش قادر أحفظ الـPPTX: ' + e.message); }
  }

  /* ---------- وضع التحرير ---------- */
  const bar = document.createElement('div');
  bar.id = 'peBar';
  bar.innerHTML = '<button data-a="text">نص</button><button data-a="rect">▭</button><button data-a="ellipse">◯</button>' +
    '<button data-a="line">／</button><button data-a="img">صورة</button>' +
    COLORS.map(c => '<button class="sw" data-c="' + c + '" style="background:' + c + '"></button>').join('') +
    '<button data-a="undo">↶</button><button data-a="done">تم</button>' +
    '<button data-a="save">حفظ PDF</button><button class="primary" data-a="savepptx">حفظ PPTX</button>';
  document.body.append(bar);

  const sheet = document.createElement('div');
  sheet.id = 'peSheet';
  sheet.innerHTML = '<div class="box"><div style="font-weight:800;margin-bottom:8px">اكتب النص</div>' +
    '<textarea placeholder="اكتب اللي عايزه يظهر على الصفحة"></textarea>' +
    '<div class="row"><button data-a="cancel">إلغاء</button><button class="primary" data-a="ok">حفظ</button></div></div>';
  document.body.append(sheet);

  bar.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.c) {
      color = b.dataset.c;
      [...bar.querySelectorAll('.sw')].forEach(s => s.classList.toggle('on', s.dataset.c === color));
      const o = list().find(x => x.id === sel);
      if (o) { pushUndo(); o.c = color; save(list().map(x => x.id === o.id ? o : x)); paint(); }
      return;
    }
    const a = b.dataset.a;
    if (a === 'text') { textSheet(null); return; }
    if (a === 'img') { addImage(); return; }
    if (a === 'rect' || a === 'ellipse') { add({t: a, c: color, x: 0.18, y: 0.3, w: 0.6, h: 0.22}); return; }
    if (a === 'line') { add({t: 'line', c: color, x: 0.15, y: 0.45, w: 0.7, h: 0.02}); return; }
    if (a === 'undo') {
      const prev = undoStack.pop();
      if (prev) { save(JSON.parse(prev)); sel = null; paint(); say('رجعت خطوة'); }
      return;
    }
    if (a === 'done') { stop(); return; }
    if (a === 'save') { exportPdf(); return; }
    if (a === 'savepptx') { exportPptx(); return; }
  });

  sheet.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b) { if (ev.target === sheet) sheet.classList.remove('on'); return; }
    if (b.dataset.a === 'cancel') { sheet.classList.remove('on'); return; }
    if (b.dataset.a === 'ok') {
      const text = sheet.querySelector('textarea').value.trim();
      sheet.classList.remove('on');
      const id = sheet.dataset.edit;
      if (id) {
        const o = list().find(x => x.id === id);
        if (o) { pushUndo(); o.text = text; save(list().map(x => x.id === id ? o : x)); paint(); }
      } else if (text) {
        add({t: 'text', text, c: color, size: 0.045, x: 0.12, y: 0.4, w: 0.76, h: 0.12});
      }
    }
  });

  async function start() {
    await resolveId();
    if (!fileId) { say('افتح ملف الأول'); return; }
    editing = true; sel = null; undoStack = [];
    document.body.classList.add('editing');
    bar.classList.add('on');
    [...bar.querySelectorAll('.sw')].forEach(s => s.classList.toggle('on', s.dataset.c === color));
    paint();
    say('وضع التحرير: دوس على عنصر تحرّكه، اسحب الدواير لتكبّره أو تلفّه');
  }
  function stop() {
    editing = false; sel = null;
    document.body.classList.remove('editing');
    bar.classList.remove('on');
    const sl = slot();
    const l = layerOf(sl, false);
    if (l) { l.classList.remove('on'); l.replaceChildren(); }
    say('');
  }

  /* ---------- زرار الدخول في لوحة الأدوات ---------- */
  function mountBtn() {
    const host = $('assistant');
    if (!host || host.querySelector('#peOpen')) return;
    const row = document.createElement('div');
    row.className = 'bar';
    const b = document.createElement('button');
    b.id = 'peOpen';
    b.className = 'primary';
    b.textContent = '✎ تحرير الصفحة (نص / شكل / صورة)';
    b.onclick = () => {
      document.body.classList.remove('tools');
      start();
    };
    row.append(b);
    const hr = host.querySelector('hr');
    if (hr) host.insertBefore(row, hr); else host.append(row);
  }

  /* إعادة الرسم لما الصفحة تتغيّر أو الملف يتغيّر */
  const rerender = () => { if (editing) { sel = null; paint(); } else { const sl = slot(); const l = layerOf(sl, false); if (l) l.replaceChildren(); } };
  document.addEventListener('change', ev => { if (ev.target && ev.target.id === 'pagejump') setTimeout(rerender, 600); }, true);
  document.addEventListener('click', ev => { if (ev.target && ev.target.closest && ev.target.closest('#next,#prev')) setTimeout(rerender, 700); }, true);
  const obs = new MutationObserver(() => { mountBtn(); });
  obs.observe(document.body, {childList: true, subtree: true});
  document.addEventListener('DOMContentLoaded', mountBtn);
  setTimeout(mountBtn, 800);
  setInterval(mountBtn, 2500);
})();
