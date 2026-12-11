/* صور إلى PDF: صوّر المحاضرة أو اختار صور من المعرض، رتّبها، لفّها، اقصّها،
   واحفظها PDF حقيقي في المكتبة. ملف منفصل عشان التطبيق يفضل خفيف. */
(() => {
  const $ = id => document.getElementById(id);
  const CDN = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
  const say = t => { const s = $('status'); if (s) s.textContent = t; };
  let photos = [], busy = false, cropTarget = -1;

  const css = document.createElement('style');
  css.textContent = `
  #ppPanel{position:fixed;inset:0;z-index:88;background:var(--bg,#f4f6f9);display:flex;flex-direction:column;gap:10px;padding:10px;overflow:auto}
  #ppPanel header{display:flex;align-items:center;gap:10px;font-weight:750;font-size:15px;padding:4px 2px}
  #ppPanel header span{flex:1;text-align:center}
  #ppPanel header button{width:36px;height:36px;border-radius:12px;border:0;background:var(--accent-soft);color:var(--ink);font-size:15px}
  #ppGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:10px;padding-bottom:86px}
  .ppCell{position:relative;background:var(--surface,#fff);border:1px solid var(--line,#dbe3ea);border-radius:14px;overflow:hidden;display:flex;flex-direction:column}
  .ppCell img{width:100%;height:96px;object-fit:cover;display:block}
  .ppCell .ppNo{position:absolute;top:6px;inset-inline-start:6px;font-size:11px;font-weight:700;background:var(--accent);color:var(--accent-ink,#062a24);border-radius:999px;padding:1px 8px}
  .ppCell .ppCtl{display:flex;gap:4px;padding:5px}
  .ppCell .ppCtl button{flex:1;border:0;background:var(--accent-soft);color:var(--ink);font-size:12px;font-weight:650;padding:5px 0;border-radius:9px}
  #ppBar{position:fixed;bottom:0;left:8px;right:8px;display:flex;gap:8px;padding:10px;background:var(--surface,#fff);border-radius:18px 18px 0 0;box-shadow:0 -8px 28px rgba(16,24,40,.14),0 0 0 1px var(--line,#dbe3ea)}
  #ppBar button{flex:1;padding:12px;border-radius:13px;border:0;font-weight:700;font-size:14px;background:var(--accent-soft);color:var(--ink)}
  #ppBar .primary{background:var(--accent,#087f72);color:var(--accent-ink,#062a24)}
  #ppAdd{display:flex;gap:10px}
  #ppAdd button{flex:1;padding:13px;border-radius:14px;border:1px solid var(--line,#dbe3ea);font-weight:700;font-size:14px;background:var(--surface,#fff);color:var(--ink)}
  #ppEmpty{border:1px dashed var(--line,#c9d4de);border-radius:16px;padding:22px;text-align:center;color:var(--muted,#607687);font-size:13px}
  #ppCrop{position:fixed;inset:0;z-index:90;background:#000d;display:flex;flex-direction:column}
  #ppCrop .stage{flex:1;position:relative;overflow:hidden;touch-action:none}
  #ppCrop img{position:absolute;pointer-events:none;user-select:none}
  #ppCrop .box{position:absolute;border:2px solid var(--accent,#39dcc3);box-shadow:0 0 0 9999px #000a}
  #ppCrop .h{position:absolute;width:26px;height:26px;background:var(--accent,#39dcc3);border-radius:50%;touch-action:none}
  #ppCrop .row{display:flex;gap:8px;padding:10px}
  #ppCrop .row button{flex:1;padding:13px;border-radius:13px;border:0;font-weight:700;background:#ffffff1f;color:#fff}
  #ppCrop .row .primary{background:var(--accent,#39dcc3);color:var(--accent-ink,#062a24)}
  `;
  document.head.append(css);

  function addFiles(files) {
    for (const f of files) {
      if (!/^image\//.test(f.type)) continue;
      const url = URL.createObjectURL(f);
      const img = new Image();
      img.onload = () => paint();
      img.src = url;
      photos.push({ img, url, rot: 0, crop: null });
    }
    paint();
  }

  function cell(i) {
    const p = photos[i];
    const d = document.createElement('div');
    d.className = 'ppCell';
    const im = document.createElement('img');
    im.src = p.url;
    im.style.transform = p.rot ? 'rotate(' + p.rot + 'deg)' : '';
    im.style.objectFit = p.crop ? 'contain' : 'cover';
    d.append(im);
    const no = document.createElement('span');
    no.className = 'ppNo'; no.textContent = String(i + 1);
    d.append(no);
    const ctl = document.createElement('div');
    ctl.className = 'ppCtl';
    const mk = (label, title, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.title = title; b.onclick = fn; return b; };
    ctl.append(
      mk('↻', 'لف الصورة', () => { p.rot = (p.rot + 90) % 360; paint(); }),
      mk('✂', 'قص', () => openCrop(i)),
      mk('←', 'قدّم', () => { if (i > 0) { const t = photos[i]; photos[i] = photos[i - 1]; photos[i - 1] = t; paint(); } }),
      mk('→', 'أخّر', () => { if (i < photos.length - 1) { const t = photos[i]; photos[i] = photos[i + 1]; photos[i + 1] = t; paint(); } }),
      mk('✕', 'شيل', () => { photos.splice(i, 1); paint(); })
    );
    d.append(ctl);
    return d;
  }

  function paint() {
    const g = $('ppGrid');
    if (!g) return;
    g.replaceChildren();
    photos.forEach((p, i) => g.append(cell(i)));
    const n = $('ppCount');
    if (n) n.textContent = photos.length ? photos.length + ' صورة' : 'مفيش صور لسه';
  }

  /* ---------- القص ---------- */
  function openCrop(i) {
    cropTarget = i;
    const p = photos[i];
    const ov = document.createElement('div');
    ov.id = 'ppCrop';
    ov.innerHTML = '<div class="stage"></div><div class="row"><button type="button" id="pcCancel">إلغاء</button><button type="button" id="pcReset">الصورة كاملة</button><button type="button" id="pcOk" class="primary">تم</button></div>';
    document.body.append(ov);
    const stage = ov.querySelector('.stage');
    const img = document.createElement('img');
    img.src = p.url;
    stage.append(img);

    const fit = () => {
      const sw = stage.clientWidth, sh = stage.clientHeight;
      const rotated = p.rot % 180 !== 0;
      const iw = rotated ? p.img.naturalHeight : p.img.naturalWidth;
      const ih = rotated ? p.img.naturalWidth : p.img.naturalHeight;
      const k = Math.min(sw / iw, sh / ih) * 0.96;
      const w = iw * k, h = ih * k;
      img.style.width = w + 'px';
      img.style.height = h + 'px';
      img.style.left = ((sw - w) / 2) + 'px';
      img.style.top = ((sh - h) / 2) + 'px';
      img.style.transform = 'rotate(' + p.rot + 'deg)';
      return {x: (sw - w) / 2, y: (sh - h) / 2, w, h};
    };
    let base = fit();

    const box = document.createElement('div');
    box.className = 'box';
    stage.append(box);
    const handles = ['nw', 'ne', 'sw', 'se'].map(k => {
      const h = document.createElement('div');
      h.className = 'h';
      h.dataset.k = k;
      stage.append(h);
      return h;
    });

    let rect = {x: base.x, y: base.y, w: base.w, h: base.h};
    const drawBox = () => {
      box.style.left = rect.x + 'px'; box.style.top = rect.y + 'px';
      box.style.width = rect.w + 'px'; box.style.height = rect.h + 'px';
      handles.forEach(h => {
        const k = h.dataset.k;
        h.style.left = ((k.includes('w') ? rect.x : rect.x + rect.w) - 13) + 'px';
        h.style.top = ((k.includes('n') ? rect.y : rect.y + rect.h) - 13) + 'px';
      });
    };
    drawBox();

    let drag = null;
    const start = (e, kind) => { drag = {kind, sx: e.clientX, sy: e.clientY, r: {...rect}}; e.preventDefault(); };
    handles.forEach(h => h.addEventListener('pointerdown', e => { start(e, h.dataset.k); h.setPointerCapture(e.pointerId); }));
    box.addEventListener('pointerdown', e => { start(e, 'move'); box.setPointerCapture(e.pointerId); });
    stage.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      let r = {...drag.r};
      if (drag.kind === 'move') {
        r.x = Math.max(base.x, Math.min(base.x + base.w - r.w, r.x + dx));
        r.y = Math.max(base.y, Math.min(base.y + base.h - r.h, r.y + dy));
      } else {
        if (drag.kind.includes('w')) { const nx = Math.max(base.x, Math.min(drag.r.x + drag.r.w - 40, drag.r.x + dx)); r.w = drag.r.x + drag.r.w - nx; r.x = nx; }
        if (drag.kind.includes('e')) { r.w = Math.max(40, Math.min(base.x + base.w - drag.r.x, drag.r.w + dx)); }
        if (drag.kind.includes('n')) { const ny = Math.max(base.y, Math.min(drag.r.y + drag.r.h - 40, drag.r.y + dy)); r.h = drag.r.y + drag.r.h - ny; r.y = ny; }
        if (drag.kind.includes('s')) { r.h = Math.max(40, Math.min(base.y + base.h - drag.r.y, drag.r.h + dy)); }
      }
      rect = r; drawBox();
    });
    stage.addEventListener('pointerup', () => { drag = null; });
    stage.addEventListener('pointercancel', () => { drag = null; });

    $('pcCancel').onclick = () => { ov.remove(); cropTarget = -1; };
    $('pcReset').onclick = () => { rect = {...base}; drawBox(); };
    $('pcOk').onclick = () => {
      p.crop = {x: (rect.x - base.x) / base.w, y: (rect.y - base.y) / base.h, w: rect.w / base.w, h: rect.h / base.h};
      ov.remove(); cropTarget = -1; paint();
    };
  }

  /* ---------- الحفظ ---------- */
  function rotated(p) {
    const r = p.rot % 360;
    const w = r % 180 ? p.img.naturalHeight : p.img.naturalWidth;
    const h = r % 180 ? p.img.naturalWidth : p.img.naturalHeight;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(r * Math.PI / 180);
    ctx.drawImage(p.img, -p.img.naturalWidth / 2, -p.img.naturalHeight / 2);
    ctx.restore();
    return c;
  }

  function jpegOf(p) {
    let src = rotated(p);
    if (p.crop) {
      const c = p.crop;
      const x = Math.max(0, Math.round(c.x * src.width));
      const y = Math.max(0, Math.round(c.y * src.height));
      const w = Math.min(src.width - x, Math.round(c.w * src.width));
      const h = Math.min(src.height - y, Math.round(c.h * src.height));
      const out = document.createElement('canvas');
      out.width = Math.max(1, w); out.height = Math.max(1, h);
      out.getContext('2d').drawImage(src, x, y, w, h, 0, 0, out.width, out.height);
      src = out;
    }
    const max = 1600;
    const k = Math.min(1, max / Math.max(src.width, src.height));
    const out = document.createElement('canvas');
    out.width = Math.round(src.width * k);
    out.height = Math.round(src.height * k);
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, 0, 0, out.width, out.height);
    return out.toDataURL('image/jpeg', 0.85);
  }

  async function loadLib() {
    if (window.PDFLib) return window.PDFLib;
    await new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = CDN; s.onload = res;
      s.onerror = () => rej(new Error('محتاج نت أول مرة عشان أحفظ الـPDF'));
      document.head.append(s);
    });
    if (!window.PDFLib) throw new Error('مش قادر أحمّل أداة الحفظ');
    return window.PDFLib;
  }

  async function save() {
    if (busy) return;
    if (!photos.length) { say('ضيف صورة الأول'); return; }
    busy = true;
    say('بجهّز الـPDF…');
    try {
      const { PDFDocument } = await loadLib();
      const doc = await PDFDocument.create();
      const A4 = [595.28, 841.89];
      for (const p of photos) {
        const url = jpegOf(p);
        const bytes = await (await fetch(url)).arrayBuffer();
        const img = await doc.embedJpg(bytes);
        const page = doc.addPage(A4);
        const k = Math.min(A4[0] / img.width, A4[1] / img.height);
        const w = img.width * k, h = img.height * k;
        page.drawImage(img, {x: (A4[0] - w) / 2, y: (A4[1] - h) / 2, width: w, height: h});
      }
      const out = await doc.save();
      const stamp = new Date().toISOString().slice(0, 10);
      const f = new File([out], 'صور-' + stamp + '.pdf', { type: 'application/pdf' });
      const input = $('file');
      const dt = new DataTransfer();
      dt.items.add(f);
      input.files = dt.files;
      close();
      input.dispatchEvent(new Event('change', { bubbles: true }));
      say('اتحفظ: ' + f.name);
    } catch (e) {
      say('مش قادر أحفظ: ' + e.message);
    } finally { busy = false; }
  }

  function close() {
    const p = $('ppPanel'); if (p) p.remove();
    photos.forEach(x => { try { URL.revokeObjectURL(x.url); } catch (e) {} });
    photos = [];
  }

  function openPanel() {
    if ($('ppPanel')) return;
    const panel = document.createElement('div');
    panel.id = 'ppPanel';
    panel.innerHTML = '<header><button type="button" id="ppClose">✕</button><span>صور إلى PDF</span><span id="ppCount" style="font-weight:400;font-size:12px"></span></header>' +
      '<div id="ppAdd"><button type="button" id="ppCam">📷 التقط صورة</button><button type="button" id="ppGal">🖼 من المعرض</button></div>' +
      '<div id="ppGrid"></div>' +
      '<div id="ppBar"><button type="button" id="ppCancel">إلغاء</button><button type="button" id="ppSave" class="primary">حفظ PDF</button></div>';
    document.body.append(panel);
    $('ppClose').onclick = close;
    $('ppCancel').onclick = close;
    $('ppSave').onclick = save;
    const mk = (capture, multiple) => {
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = 'image/*';
      if (capture) inp.setAttribute('capture', 'environment');
      if (multiple) inp.multiple = true;
      inp.onchange = () => addFiles(inp.files);
      inp.click();
    };
    $('ppCam').onclick = () => mk(true, false);
    $('ppGal').onclick = () => mk(false, true);
    paint();
  }

  function mount() {
    const host = document.querySelector('#libraryPanel .intro') || document.querySelector('#libraryPanel');
    if (!host || $('ppBtn')) return;
    const b = document.createElement('button');
    b.id = 'ppBtn';
    b.type = 'button';
    b.className = 'btn';
    b.style.cssText = 'border:0;font-weight:700;margin-inline-start:8px';
    b.textContent = '🖼 صور → PDF';
    b.onclick = openPanel;
    host.append(b);
  }

  mount();
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', mount);
  window.__sha3rawyPhotos = { open: openPanel, add: addFiles };
})();
