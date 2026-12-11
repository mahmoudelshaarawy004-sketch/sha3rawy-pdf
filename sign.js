/* التوقيع: ارسم توقيعك بإصبعك، حطه على الصفحة، واحفظ نسخة موقّعة.
   ملف منفصل عشان التطبيق يفضل خفيف. pdf-lib بيتحمّل وقت الحفظ بس. */
(() => {
  const $ = id => document.getElementById(id);
  const CDN = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
  const KEY = 'sign:png';
  const say = t => { const s = $('status'); if (s) s.textContent = t; };
  const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  let placing = false, spot = null, wFrac = 0.35, mark = null, busy = false;

  const css = document.createElement('style');
  css.textContent = `
  #sgPanel{position:fixed;inset:0;z-index:85;background:var(--bg,#0f1720);display:flex;flex-direction:column;gap:8px;padding:10px;overflow:auto}
  #sgPanel header{display:flex;align-items:center;gap:8px;font-weight:700}
  #sgPanel header span{flex:1;text-align:center}
  #sgPad{width:100%;height:180px;background:#fff;border-radius:10px;touch-action:none;display:block}
  #sgPanel .row{display:flex;gap:8px;align-items:center}
  #sgPanel button{padding:10px;border-radius:8px;border:0;font-weight:700;flex:1}
  #sgPanel .primary{background:#39dcc3;color:#062a24}
  #sgPanel img{max-width:100%;background:#fff;border-radius:8px}
  #sgPanel input[type=range]{flex:1}
  #sgHint{position:fixed;left:0;right:0;top:56px;z-index:86;display:flex;gap:6px;padding:8px;background:var(--surface,#182430);border-top:1px solid #ffffff22;align-items:center}
  #sgHint button{padding:10px;border-radius:8px;border:0;font-weight:700}
  #sgHint .primary{background:#39dcc3;color:#062a24}
  .sgMark{position:absolute;pointer-events:none;z-index:5}
  `;
  document.head.append(css);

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

  /* ---------- لوحة الرسم ---------- */
  function openPanel() {
    const old = $('sgPanel'); if (old) old.remove();
    const panel = document.createElement('div');
    panel.id = 'sgPanel';
    const saved = read(KEY);
    panel.innerHTML = '<header><button type="button" id="sgClose">✕</button><span>التوقيع</span><button type="button" id="sgReset">توقيع جديد</button></header>' +
      '<canvas id="sgPad"></canvas>' +
      '<div class="row"><button type="button" id="sgClear">مسح</button><button type="button" id="sgSavePad" class="primary">حفظ التوقيع</button></div>' +
      '<div id="sgPreview">' + (saved ? '<img src="' + saved + '" alt="signature">' : '') + '</div>' +
      '<div class="row"><button type="button" id="sgPlace" class="primary">حط التوقيع على الصفحة</button></div>';
    document.body.append(panel);
    $('sgClose').onclick = () => panel.remove();
    $('sgReset').onclick = () => { write(KEY, ''); $('sgPreview').replaceChildren(); say('ارسم توقيع جديد'); };
    $('sgPlace').onclick = () => { panel.remove(); startPlacing(); };
    pad();
  }

  function pad() {
    const c = $('sgPad');
    if (!c) return;
    const w = c.clientWidth || 320, h = c.clientHeight || 180;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = w * dpr; c.height = h * dpr;
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#111';
    let down = false;
    const at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.addEventListener('pointerdown', e => { down = true; const [x, y] = at(e); ctx.beginPath(); ctx.moveTo(x, y); c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { if (!down) return; const [x, y] = at(e); ctx.lineTo(x, y); ctx.stroke(); });
    c.addEventListener('pointerup', () => { down = false; });
    c.addEventListener('pointercancel', () => { down = false; });
    $('sgClear').onclick = () => { ctx.clearRect(0, 0, w, h); };
    $('sgSavePad').onclick = () => {
      const blank = document.createElement('canvas');
      blank.width = c.width; blank.height = c.height;
      const bctx = blank.getContext('2d');
      const src = ctx.getImageData(0, 0, c.width, c.height).data;
      let ink = false;
      for (let i = 3; i < src.length; i += 4) { if (src[i] > 8) { ink = true; break; } }
      if (!ink) { say('ارسم التوقيع الأول'); return; }
      /* نقصّ الفراغ حوالين التوقيع */
      let minX = c.width, minY = c.height, maxX = 0, maxY = 0;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
        if (src[(y * c.width + x) * 4 + 3] > 8) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
      }
      const pad = 6;
      minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
      maxX = Math.min(c.width - 1, maxX + pad); maxY = Math.min(c.height - 1, maxY + pad);
      const cw = maxX - minX + 1, chh = maxY - minY + 1;
      blank.width = cw; blank.height = chh;
      bctx.drawImage(c, minX, minY, cw, chh, 0, 0, cw, chh);
      const url = blank.toDataURL('image/png');
      write(KEY, url);
      $('sgPreview').innerHTML = '<img src="' + url + '" alt="signature">';
      say('اتحفظ التوقيع');
    };
  }

  /* ---------- الحط على الصفحة ---------- */
  function startPlacing() {
    if (!read(KEY)) { openPanel(); return; }
    placing = true; spot = null;
    if (!document.getElementById('sgHint')) {
      const bar = document.createElement('div');
      bar.id = 'sgHint';
      bar.innerHTML = '<span style="flex:1;font-size:12px">اضغط على المكان اللي عايز التوقيع فيه</span><button type="button" id="sgCancel">إلغاء</button>';
      document.body.append(bar);
      $('sgCancel').onclick = () => { placing = false; bar.remove(); if (mark) { mark.remove(); mark = null; } };
    }
    document.addEventListener('pointerup', onPlace, true);
  }

  function pageHost() {
    const cont = $('continuousPages');
    if (cont && cont.classList.contains('on')) return null; /* وضع الصفحة الواحدة */
    return $('sheet');
  }

  function onPlace(e) {
    if (!placing) return;
    const target = e.target;
    if (!target || !target.closest) return;
    const host = target.closest('#sheet') || target.closest('#continuousPages .cp');
    if (!host) return;
    const canvas = host.querySelector('canvas');
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const nx = (e.clientX - r.left) / r.width;
    const ny = (e.clientY - r.top) / r.height;
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
    const pageNo = host.dataset && host.dataset.page
      ? +host.dataset.page
      : (Number((($('page') && $('page').textContent) || '1/1').split('/')[0].trim()) || 1);
    spot = { page: pageNo, nx, ny, host, canvas };
    drawMark();
    placing = false;
    document.removeEventListener('pointerup', onPlace, true);
    showApplyBar();
  }

  function drawMark() {
    if (!spot) return;
    if (mark) { mark.remove(); mark = null; }
    const img = document.createElement('img');
    img.src = read(KEY);
    img.className = 'sgMark';
    img.style.width = (wFrac * 100) + '%';
    img.style.left = (spot.nx * 100) + '%';
    img.style.top = (spot.ny * 100) + '%';
    img.style.transform = 'translate(-50%,-50%)';
    const host = spot.host;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.append(img);
    mark = img;
  }

  function showApplyBar() {
    let bar = $('sgApply');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'sgApply';
      bar.className = 'sgHintRow';
      bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:86;display:flex;gap:6px;padding:8px;background:var(--surface,#182430);border-top:1px solid #ffffff22;align-items:center';
      bar.innerHTML = '<input type="range" id="sgSize" min="12" max="70" value="' + Math.round(wFrac * 100) + '" style="flex:1"><button type="button" id="sgCancel2" style="padding:10px;border-radius:8px;border:0;font-weight:700">إلغاء</button><button type="button" id="sgDo" class="primary" style="padding:10px;border-radius:8px;border:0;font-weight:700;background:#39dcc3;color:#062a24">حفظ نسخة موقّعة</button>';
      document.body.append(bar);
      $('sgCancel2').onclick = () => { bar.remove(); if (mark) { mark.remove(); mark = null; } spot = null; };
      $('sgSize').oninput = e => { wFrac = Math.max(0.12, Math.min(0.7, (+e.target.value) / 100)); if (mark) mark.style.width = (wFrac * 100) + '%'; };
      $('sgDo').onclick = applySign;
    }
    const hint = $('sgHint'); if (hint) hint.remove();
  }

  async function loadLib() {
    if (window.PDFLib) return window.PDFLib;
    await new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = CDN; s.onload = res;
      s.onerror = () => rej(new Error('محتاج نت أول مرة عشان أحفظ النسخة الموقّعة'));
      document.head.append(s);
    });
    if (!window.PDFLib) throw new Error('مش قادر أحمّل أداة الحفظ');
    return window.PDFLib;
  }

  async function applySign() {
    if (busy || !spot) return;
    busy = true;
    say('بحفظ النسخة الموقّعة…');
    try {
      const rec = await currentRecord();
      if (!rec || !rec.data) throw new Error('افتح ملف PDF الأول');
      const bytes = new Uint8Array(rec.data);
      const lib = await loadLib();
      const { PDFDocument, degrees } = lib;

      /* موضع الضغطة في إحداثيات الصفحة الحقيقية عن طريق pdf.js */
      const pdfDoc = await pdfjsLib.getDocument({ data: bytes.slice(0) }).promise;
      const page = await pdfDoc.getPage(spot.page);
      const vp = page.getViewport({ scale: 1 });
      const vx = spot.nx * vp.width, vy = spot.ny * vp.height;
      const [px, py] = vp.convertToPdfPoint(vx, vy);

      const img = new Image();
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = read(KEY); });
      const w = wFrac * vp.width;
      const h = w * (img.naturalHeight / img.naturalWidth);

      const out = await PDFDocument.load(bytes.slice(0));
      const png = await out.embedPng(await (await fetch(read(KEY))).arrayBuffer());
      const target = out.getPage(spot.page - 1);
      const rot = target.getRotation().angle || 0;
      target.drawImage(png, {
        x: px - w / 2,
        y: py - h / 2,
        width: w,
        height: h,
        rotate: degrees((360 - rot) % 360)
      });
      const outBytes = await out.save();
      const old = (($('title') && $('title').textContent) || 'file.pdf').replace(/\.pdf$/i, '');
      const f = new File([outBytes], old + '-موقّع.pdf', { type: 'application/pdf' });
      const input = $('file');
      const dt = new DataTransfer();
      dt.items.add(f);
      input.files = dt.files;
      const bar = $('sgApply'); if (bar) bar.remove();
      if (mark) { mark.remove(); mark = null; }
      spot = null;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      say('اتحفظت نسخة موقّعة: ' + f.name);
    } catch (e) {
      say('مش قادر أحفظ: ' + e.message);
    } finally { busy = false; }
  }

  function mount() {
    const head = document.querySelector('.readerhead');
    if (!head || $('sgBtn')) return;
    const b = document.createElement('button');
    b.id = 'sgBtn';
    b.type = 'button';
    b.title = 'توقيع';
    b.setAttribute('aria-label', 'توقيع');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17c3 0 4-9 7-9s2 8 5 8 3-4 6-4"/><path d="M3 21h18"/></svg>';
    b.onclick = () => {
      const title = (($('title') && $('title').textContent) || '').trim();
      if (/\.pptx$/i.test(title)) { say('التوقيع بيشتغل على ملفات PDF'); return; }
      openPanel();
    };
    const anchor = $('focus') || null;
    head.insertBefore(b, anchor);
  }

  mount();
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', mount);
  window.__sha3rawySign = { open: openPanel };
})();
