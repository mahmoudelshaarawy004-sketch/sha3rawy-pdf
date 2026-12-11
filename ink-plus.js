/* sha3rawy: طبقة الرسم والتظليل — نسخة معدّلة من فوق طبقة التطبيق.
   ١) التظليل مابيتكرّرش: أي تظليلين فوق بعض بيبانوا لون واحد مسطّح.
   ٢) لون التظليل فاتح فالكلام مقروء تحته.
   ٣) الممحاة بتمسح الجزء اللي إيدك عدّت عليه بس.
   ٤) بإصبعين تقدر تتنقل بين الشرائح وإنت في وضع القلم/التظليل/الممحاة.
   ٥) سهم صغير جنب القلم وجنب التظليل بيفتح الألوان.
   ٦) شال مربّع اللون القديم من الشريط. */
(() => {
  const $ = id => document.getElementById(id);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  const PEN_COLORS = ['#142638', '#e23b3b', '#315de7', '#0f9d8a', '#e9a800', '#7b4bd3'];
  const HL_COLORS = ['#ffe066', '#a8e6a1', '#9ecbff', '#ffb3c7', '#ffd8a8', '#d9c2ff'];
  let mode = '', penColor = PEN_COLORS[0], hlColor = HL_COLORS[0];
  let fileId = null, lastName = '', canvas = null, drawing = null, ptrs = new Set(), lastSig = '';

  const css = document.createElement('style');
  css.textContent = `
  #ink{opacity:0}
  #inkX{position:absolute;inset:0;width:100%;height:100%;z-index:5;touch-action:none;pointer-events:none}
  #inkX.on{pointer-events:auto;cursor:crosshair}
  #ipBar{position:fixed;z-index:113;display:none;flex-direction:column;gap:8px;width:min(320px,calc(100vw - 16px));box-sizing:border-box;background:var(--surface,#fff);
    border:1px solid var(--line,#e2e8f2);border-radius:16px;padding:10px;box-shadow:0 14px 34px rgba(8,12,22,.24)}
  #ipBar.on{display:flex}
  #ipBar .row{display:flex;gap:9px;justify-content:center}
  #ipBar .sw{width:38px;height:38px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px var(--line,#e2e8f2);padding:0}
  #ipBar .sw.on{box-shadow:0 0 0 3px var(--accent,#315de7)}
  #ipBar small{font:700 11.5px var(--font,system-ui);color:var(--muted,#66738d);text-align:center}
  #color{display:none !important}
  .ipCv{position:absolute!important;inset:auto!important;top:-7px!important;inset-inline-end:-7px!important;
    width:24px!important;height:24px!important;min-width:24px!important;min-height:24px!important;max-width:24px!important;max-height:24px!important;
    border-radius:50%!important;border:1.8px solid var(--accent,#315de7)!important;background:#fff!important;
    display:grid!important;place-items:center!important;padding:0!important;z-index:9!important;
    box-shadow:0 1px 4px rgba(16,24,40,.22)!important;line-height:0!important;overflow:visible!important}
  .ipCv::before{content:'';width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:7.5px solid var(--accent,#315de7)}
  .ipCv::after{content:'';position:absolute;inset:-11px;border-radius:50%}
  #draw,#highlight{position:relative;overflow:visible}
  `;
  document.head.append(css);

  const bar = document.createElement('div');
  bar.id = 'ipBar';
  document.body.append(bar);

  function openPalette(which, anchor) {
    const list = which === 'pen' ? PEN_COLORS : HL_COLORS;
    const cur = which === 'pen' ? penColor : hlColor;
    bar.innerHTML = '<small>' + (which === 'pen' ? 'لون القلم' : 'لون التظليل') + '</small><div class="row">' +
      list.map(c => '<button class="sw' + (c === cur ? ' on' : '') + '" data-c="' + c + '" style="background:' + c + '"></button>').join('') + '</div>';
    bar.classList.add('on');
    const r = anchor.getBoundingClientRect();
    const w = bar.offsetWidth || Math.min(320, window.innerWidth - 16);
    bar.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    bar.style.top = Math.max(8, r.top - bar.offsetHeight - 14) + 'px';
    bar.onclick = ev => {
      const b = ev.target.closest('.sw');
      if (!b) return;
      if (which === 'pen') penColor = b.dataset.c; else hlColor = b.dataset.c;
      bar.classList.remove('on');
      setMode(which === 'pen' ? 'pen' : 'highlight');
    };
  }
  document.addEventListener('click', ev => {
    if (bar.classList.contains('on') && !bar.contains(ev.target) && !ev.target.closest('.ipCv')) bar.classList.remove('on');
  }, true);

  function addChevron(id, which) {
    const btn = $(id);
    if (!btn || btn.querySelector('.ipCv')) return;
    const cv = document.createElement('button');
    cv.type = 'button';
    cv.className = 'ipCv';
    cv.textContent = '';
    cv.setAttribute('aria-label','الألوان');
    cv.title = 'الألوان';
    cv.onclick = ev => {
      ev.preventDefault();
      ev.stopPropagation();
      openPalette(which, cv);
    };
    btn.append(cv);
  }

  /* ---------- هوية الملف (نفس مفتاح التطبيق ink:<id>:<page>) ---------- */
  function openDB() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('studypdf', 1);
      r.onupgradeneeded = () => { try { r.result.createObjectStore('pdf', {keyPath: 'id'}); } catch (e) {} };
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
  const inkKey = () => (fileId ? 'ink:' + fileId + ':' + pageNo() : null);

  function host() {
    const cont = $('continuousPages');
    if (cont && cont.classList.contains('on')) {
      const cur = pageNo();
      return [...cont.querySelectorAll('.cp')].find(el => +el.dataset.page === cur) || null;
    }
    return $('sheet');
  }

  function ensureCanvas() {
    const h = host();
    if (!h) return null;
    document.querySelectorAll('#inkX').forEach(el => { if (el.parentElement !== h) el.remove(); });
    let c = h.querySelector(':scope > #inkX');
    if (!c) {
      c = document.createElement('canvas');
      c.id = 'inkX';
      h.append(c);
      bind(c);
    }
    const base = h.querySelector('canvas');
    const w = (base && base.width) || 900, ht = (base && base.height) || 1200;
    if (c.width !== w || c.height !== ht) { c.width = w; c.height = ht; }
    c.classList.toggle('on', !!mode);
    return c;
  }

  /* ---------- الرسم ---------- */
  function paint() {
    const c = ensureCanvas();
    if (!c) return;
    const key = inkKey();
    const list = key ? read(key, []) : [];
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    /* التظليل: كله في طبقة واحدة صلبة، فالتقاطع مايغمّقش */
    const byColor = new Map();
    for (const a of list) {
      if (a.mode !== 'highlight' || !a.points || !a.points.length) continue;
      if (!byColor.has(a.color)) byColor.set(a.color, []);
      byColor.get(a.color).push(a);
    }
    for (const [color, strokes] of byColor) {
      const off = document.createElement('canvas');
      off.width = c.width; off.height = c.height;
      const o = off.getContext('2d');
      o.strokeStyle = color; o.lineWidth = 15 * c.width / 600; o.lineCap = 'round'; o.lineJoin = 'round';
      o.globalAlpha = 1;
      for (const a of strokes) {
        o.beginPath();
        a.points.forEach((p, i) => i ? o.lineTo(p[0] * c.width, p[1] * c.height) : o.moveTo(p[0] * c.width, p[1] * c.height));
        if (a.points.length === 1) o.lineTo(a.points[0][0] * c.width + 0.1, a.points[0][1] * c.height);
        o.stroke();
      }
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(off, 0, 0);
      ctx.restore();
    }
    /* القلم: خط عادي */
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    for (const a of list) {
      if (a.mode === 'highlight' || !a.points || !a.points.length) continue;
      ctx.beginPath();
      ctx.strokeStyle = a.color || '#142638';
      ctx.lineWidth = 2 * c.width / 600;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      a.points.forEach((p, i) => i ? ctx.lineTo(p[0] * c.width, p[1] * c.height) : ctx.moveTo(p[0] * c.width, p[1] * c.height));
      if (a.points.length === 1) ctx.lineTo(a.points[0][0] * c.width + 0.1, a.points[0][1] * c.height);
      ctx.stroke();
    }
    if (drawing) {
      ctx.beginPath();
      ctx.strokeStyle = drawing.color;
      ctx.lineWidth = (drawing.mode === 'highlight' ? 15 : 2) * c.width / 600;
      ctx.globalAlpha = drawing.mode === 'highlight' ? 0.42 : 1;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      drawing.points.forEach((p, i) => i ? ctx.lineTo(p[0] * c.width, p[1] * c.height) : ctx.moveTo(p[0] * c.width, p[1] * c.height));
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  const pt = e => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };

  /* الممحاة: بتشيل النقط اللي إيدك عدّت عليها بس وتقسّم الخط */
  function eraseAt(p) {
    const key = inkKey();
    if (!key) return;
    const c = canvas, R = 16 * c.width / 600 / c.width; /* نسبة من العرض */
    const rad = 20 / c.width;
    const list = read(key, []);
    const out = [];
    let changed = false;
    for (const a of list) {
      if (!a.points || !a.points.length) continue;
      let seg = [];
      for (const q of a.points) {
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (d < rad) { changed = true; if (seg.length > 1) out.push({...a, points: seg}); seg = []; }
        else seg.push(q);
      }
      if (seg.length > 1) out.push({...a, points: seg});
      else if (seg.length === 1 && !changed) out.push(a);
    }
    if (changed) { write(key, out); paint(); }
  }

  function bind(c) {
    c.addEventListener('pointerdown', ev => {
      
      ptrs.add(ev.pointerId);
      if (ptrs.size > 1) {
        /* إصبعين = تنقّل بين الشرائح، مش رسم */
        drawing = null;
        c.style.pointerEvents = 'none';
        return;
      }
      if (!mode) return;
      ev.preventDefault();
      canvas = c;
      if (mode === 'erase') { eraseAt(pt(ev)); c.setPointerCapture(ev.pointerId); return; }
      drawing = {mode: mode === 'pen' ? 'pen' : 'highlight', color: mode === 'pen' ? penColor : hlColor, points: [pt(ev)]};
      c.setPointerCapture(ev.pointerId);
      paint();
    });
    c.addEventListener('pointermove', ev => {
      
      if (!mode) return;
      if (mode === 'erase' && ptrs.size === 1) { ev.preventDefault(); eraseAt(pt(ev)); return; }
      if (!drawing) return;
      ev.preventDefault();
      drawing.points.push(pt(ev));
      paint();
    });
    const end = () => {
      if (drawing) {
        const key = inkKey();
        if (key) write(key, [...read(key, []), drawing]);
        drawing = null;
        paint();
      }
    };
    c.addEventListener('pointerup', ev => {  ptrs.delete(ev.pointerId); end(); if (ptrs.size === 0) c.style.pointerEvents = ''; });
    c.addEventListener('pointercancel', ev => { ptrs.delete(ev.pointerId); end(); if (ptrs.size === 0) c.style.pointerEvents = ''; });
    window.addEventListener('pointerup', ev => { ptrs.delete(ev.pointerId); if (ptrs.size === 0) c.style.pointerEvents = ''; });
  }

  function setMode(m) {
    mode = mode === m ? '' : m;
    const c = ensureCanvas();
    if (c) c.classList.toggle('on', !!mode);
    $('draw') && $('draw').classList.toggle('primary', mode === 'pen');
    $('highlight') && $('highlight').classList.toggle('primary', mode === 'highlight');
    const er = $('erase21');
    if (er) er.classList.toggle('primary', mode === 'erase');
    const s = $('status');
    if (s) s.textContent = mode === 'erase' ? 'الممحاة: امسح على الجزء اللي عايزه بس' : mode ? 'إصبع للرسم، إصبعين للتنقل' : '';
  }

  /* بنمسك ضغطة الأزرار قبل التطبيق (capture) عشان وضعه القديم ما يشتغلش */
  document.addEventListener('click', ev => {
    const t = ev.target;
    if (!t || !t.closest) return;
    const cv = t.closest('.ipCv');
    if (cv) {
      ev.preventDefault(); ev.stopPropagation();
      openPalette(cv.closest('#draw') ? 'pen' : 'hl', cv);
      return;
    }
    if (t.closest('#draw')) { ev.preventDefault(); ev.stopPropagation(); setMode('pen'); return; }
    if (t.closest('#highlight')) { ev.preventDefault(); ev.stopPropagation(); setMode('highlight'); return; }
    if (t.closest('#erase21')) { ev.preventDefault(); ev.stopPropagation(); setMode('erase'); return; }
  }, true);

  /* ---------- الأزرار ---------- */
  function wire() {
    addChevron('draw', 'pen');
    addChevron('highlight', 'hl');
    const d = $('draw'), h = $('highlight'), er = $('erase21'), un = $('undo');
    if (un && un.dataset.ip !== '3') {
      un.dataset.ip = '3';
      un.onclick = () => {
        const key = inkKey();
        if (!key) return;
        const a = read(key, []);
        a.pop();
        write(key, a);
        paint();
        const s = $('status'); if (s) s.textContent = 'رجعت خطوة';
      };
    }
    ensureCanvas();
  }
  function reown() {
    const d = $('draw'), h = $('highlight'), er = $('erase21');
  }

  const tick = () => {
    if (!document.body.classList.contains('reading')) return;
    wire();
    reown();
    if (!fileId) resolveId().then(() => { lastSig = ''; paint(); });
    const c = ensureCanvas();
    if (!c) return;
    const sig = (inkKey() || '') + '|' + c.width + 'x' + c.height;
    if (sig !== lastSig) { lastSig = sig; paint(); }
    c.classList.toggle('on', !!mode);
  };
  setInterval(tick, 700);
  document.addEventListener('click', ev => { if (ev.target.closest && ev.target.closest('#back,#next,#prev,#pagejump')) setTimeout(paint, 500); }, true);
  document.addEventListener('change', ev => { if (ev.target && ev.target.id === 'pagejump') setTimeout(paint, 500); }, true);
  wire();
  setTimeout(tick, 300);
  setTimeout(tick, 1200);
})();
