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
  #ipBar .sw.er{background:#f4f6fb;display:grid;place-items:center;box-shadow:none;border:1px solid var(--line,#e2e8f2)}
  #ipBar .sw.er.on{box-shadow:0 0 0 3px var(--accent,#315de7)}
  #ipBar .sw.er i{display:block;border-radius:50%;background:#334155}
  #ipBar small{font:700 11.5px var(--font,system-ui);color:var(--muted,#66738d);text-align:center}
  #color{display:none !important}
  .ipCv{position:static!important;flex:0 0 auto;width:22px!important;height:46px!important;
    border-radius:12px!important;border:1px solid var(--line,#e2e8f2)!important;background:var(--bg,#f4f6fb)!important;
    display:grid!important;place-items:center!important;padding:0!important;margin-inline-end:2px!important;
    box-shadow:none!important;line-height:0!important}
  .ipCv::before{content:'';width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:9px solid var(--accent,#315de7)}
  .ipCv.on{background:#fff!important;border-color:var(--accent,#315de7)!important}
  #draw,#highlight{position:relative;overflow:visible}
  #draw,#highlight,#erase21,#ipErase{flex:0 0 auto !important;min-width:48px !important;max-width:48px !important}
  #bookmark,#uiDockMore{flex:0 0 auto !important;min-width:44px !important;max-width:44px !important}
  #draw,#highlight{position:relative;overflow:visible}
  #draw,#highlight,#erase21,#ipErase{flex:0 0 auto !important;min-width:48px !important;max-width:48px !important}
  #bookmark,#uiDockMore{flex:0 0 auto !important;min-width:44px !important;max-width:44px !important}
  `;
  document.head.append(css);

  const bar = document.createElement('div');
  bar.id = 'ipBar';
  document.body.append(bar);

  function openPalette(which, anchor) {
    if (which === 'er') {
      bar.innerHTML = '<small>حجم الممحاة</small><div class="row">' +
        ERASE_SIZES.map(v => { const d = Math.min(28, Math.max(12, Math.round(v * 0.85))); return '<button class="sw er' + (v === eraseR ? ' on' : '') + '" data-r="' + v + '">' +
          '<i style="width:' + d + 'px;height:' + d + 'px"></i></button>'; }).join('') + '</div>';
      bar.classList.add('on');
      const rr = anchor.getBoundingClientRect();
      const ww = bar.offsetWidth || Math.min(320, window.innerWidth - 16);
      bar.style.left = Math.max(8, Math.min(window.innerWidth - ww - 8, rr.left + rr.width / 2 - ww / 2)) + 'px';
      bar.style.top = Math.max(8, rr.top - bar.offsetHeight - 14) + 'px';
      bar.onclick = ev => {
        const b = ev.target.closest('[data-r]');
        if (!b) return;
        eraseR = Number(b.dataset.r);
        bar.classList.remove('on');
        setMode('erase');
      };
      return;
    }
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
    if (btn.nextElementSibling && btn.nextElementSibling.classList && btn.nextElementSibling.classList.contains('ipCv')) return;
    const cv = document.createElement('button');
    cv.type = 'button';
    cv.className = 'ipCv';
    cv.dataset.kind = which;
    cv.textContent = '';
    cv.setAttribute('aria-label','الألوان');
    cv.title = 'الألوان';
    cv.onclick = ev => {
      ev.preventDefault();
      ev.stopPropagation();
      openPalette(which, cv);
    };
    if (btn.parentElement) btn.parentElement.insertBefore(cv, btn.nextSibling);
    else btn.append(cv);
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

  /* ---------- الرسم: طبقة أساس + قناع ممحاة + خط حالي (كله بـrAF) ---------- */
  const base = document.createElement('canvas');
  const maskC = document.createElement('canvas');
  const live = document.createElement('canvas');
  let raf = 0, swipe = null, hasMask = false, liveOn = false;
  const ipRedo = new Map(); /* خطوات التراجع لكل صفحة، عشان زرار «إعادة» */
  let eraseR = 22; /* نصف قطر الممحاة بالـCSS px */
  const ERASE_SIZES = [12, 22, 34];

  function syncLayers(c) {
    for (const cv of [base, maskC, live]) {
      if (cv.width !== c.width || cv.height !== c.height) { cv.width = c.width; cv.height = c.height; }
    }
  }
  const Wpx = () => (canvas ? canvas.width : 900);
  const Hpx = () => (canvas ? canvas.height : 1200);
  function rPx() {
    const r = canvas && canvas.getBoundingClientRect();
    return r && r.width ? eraseR * (canvas.width / r.width) : eraseR;
  }

  function strokeOn(ctx, pts, w, color) {
    if (!pts || !pts.length) return;
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    pts.forEach((p, i) => i ? ctx.lineTo(p[0] * Wpx(), p[1] * Hpx()) : ctx.moveTo(p[0] * Wpx(), p[1] * Hpx()));
    if (pts.length === 1) ctx.lineTo(pts[0][0] * Wpx() + 0.1, pts[0][1] * Hpx());
    ctx.stroke();
  }

  function buildBase() {
    const b = base.getContext('2d');
    b.clearRect(0, 0, base.width, base.height);
    const key = inkKey();
    const list = key ? read(key, []) : [];
    const byColor = new Map();
    for (const a of list) {
      if (a.mode !== 'highlight' || !a.points || !a.points.length) continue;
      if (!byColor.has(a.color)) byColor.set(a.color, []);
      byColor.get(a.color).push(a);
    }
    /* التظليل: طبقة واحدة مسطّحة لكل لون، فالتقاطع والتكرار مايغمّقوش */
    for (const [color, strokes] of byColor) {
      const off = document.createElement('canvas');
      off.width = base.width; off.height = base.height;
      const o = off.getContext('2d');
      for (const a of strokes) strokeOn(o, a.points, 15 * base.width / 600, color);
      b.save();
      b.globalAlpha = 0.42;
      b.globalCompositeOperation = 'multiply';
      b.drawImage(off, 0, 0);
      b.restore();
    }
    for (const a of list) {
      if (a.mode === 'highlight' || !a.points || !a.points.length) continue;
      strokeOn(b, a.points, 2 * base.width / 600, a.color || '#142638');
    }
  }

  function composite() {
    raf = 0;
    const c = canvas;
    if (!c) return;
    const x = c.getContext('2d');
    x.clearRect(0, 0, c.width, c.height);
    x.drawImage(base, 0, 0);
    if (hasMask) { x.save(); x.globalCompositeOperation = 'destination-out'; x.drawImage(maskC, 0, 0); x.restore(); }
    if (liveOn) {
      x.save();
      x.globalAlpha = drawing && drawing.mode === 'highlight' ? 0.42 : 1;
      if (drawing && drawing.mode === 'highlight') x.globalCompositeOperation = 'multiply';
      x.drawImage(live, 0, 0);
      x.restore();
    }
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(composite); };
  function clearMask() { maskC.getContext('2d').clearRect(0, 0, maskC.width, maskC.height); hasMask = false; }

  function paint() {
    const c = ensureCanvas();
    if (!c) return;
    syncLayers(c);
    buildBase();
    clearMask();
    schedule();
  }

  /* مسافة نقطة عن مسار (إحداثيات بالنسبة للعرض، والمحور الرأسي مضروب في النسبة) */
  const distSeg = (p, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len = dx * dx + dy * dy;
    let t = len ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p[0] - (a[0] + dx * t), p[1] - (a[1] + dy * t));
  };
  function nearPath(p, path, R) {
    if (path.length === 1) return Math.hypot(p[0] - path[0][0], p[1] - path[0][1]) <= R;
    for (let i = 1; i < path.length; i++) if (distSeg(p, path[i - 1], path[i]) <= R) return true;
    return false;
  }

  const pt = e => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };

  function commitErase() {
    const key = inkKey();
    if (!key || !swipe || !swipe.length) return;
    const r = canvas.getBoundingClientRect();
    const R = eraseR / Math.max(1, r.width);
    const list = read(key, []);
    const out = [];
    let changed = false;
    for (const a of list) {
      if (!a.points || !a.points.length) continue;
      const segs = [];
      let cur = [];
      for (const p of a.points) {
        if (nearPath(p, swipe, R)) { changed = true; if (cur.length > 1) segs.push(cur); cur = []; }
        else cur.push(p);
      }
      if (cur.length > 1) segs.push(cur);
      if (!segs.length) continue;
      if (segs.length === 1 && segs[0].length === a.points.length) out.push(a);
      else segs.forEach(sg => out.push(Object.assign({}, a, {points: sg})));
    }
    if (changed) write(key, out);
  }

  function maskDot(p) {
    const m = maskC.getContext('2d');
    m.fillStyle = '#000';
    m.beginPath();
    m.arc(p[0] * Wpx(), p[1] * Hpx(), rPx(), 0, Math.PI * 2);
    m.fill();
    hasMask = true;
  }
  function maskSeg(a, b) {
    const m = maskC.getContext('2d');
    m.strokeStyle = '#000';
    m.lineWidth = rPx() * 2;
    m.lineCap = 'round'; m.lineJoin = 'round';
    m.beginPath();
    m.moveTo(a[0] * Wpx(), a[1] * Hpx());
    m.lineTo(b[0] * Wpx(), b[1] * Hpx());
    m.stroke();
    hasMask = true;
  }

  function bind(c) {
    const stop = () => { if (drawing) { drawing = null; liveOn = false; live.getContext('2d').clearRect(0, 0, live.width, live.height); schedule(); } swipe = null; };
    c.addEventListener('pointerdown', ev => {
      ptrs.add(ev.pointerId);
      if (ptrs.size > 1) { stop(); clearMask(); c.style.pointerEvents = 'none'; return; }
      if (!mode) return;
      ev.preventDefault();
      canvas = c;
      syncLayers(c);
      if (mode === 'erase') {
        swipe = [pt(ev)];
        maskDot(swipe[0]);
        schedule();
        try { c.setPointerCapture(ev.pointerId); } catch (e) {}
        return;
      }
      drawing = {mode: mode === 'pen' ? 'pen' : 'highlight', color: mode === 'pen' ? penColor : hlColor, points: [pt(ev)]};
      const l = live.getContext('2d');
      l.clearRect(0, 0, live.width, live.height);
      strokeOn(l, drawing.points, (drawing.mode === 'highlight' ? 15 : 2) * live.width / 600, drawing.color);
      liveOn = true;
      schedule();
      try { c.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    c.addEventListener('pointermove', ev => {
      if (!mode) return;
      if (mode === 'erase' && swipe && ptrs.size === 1) {
        ev.preventDefault();
        const p = pt(ev), last = swipe[swipe.length - 1];
        if (Math.hypot(p[0] - last[0], p[1] - last[1]) * Wpx() < 1.2) return;
        swipe.push(p);
        maskSeg(last, p);
        schedule();
        return;
      }
      if (!drawing) return;
      ev.preventDefault();
      const p = pt(ev), last = drawing.points[drawing.points.length - 1];
      drawing.points.push(p);
      const l = live.getContext('2d');
      l.strokeStyle = drawing.color;
      l.lineWidth = (drawing.mode === 'highlight' ? 15 : 2) * live.width / 600;
      l.lineCap = 'round'; l.lineJoin = 'round';
      l.beginPath();
      l.moveTo(last[0] * live.width, last[1] * live.height);
      l.lineTo(p[0] * live.width, p[1] * live.height);
      l.stroke();
      schedule();
    });
    const finish = () => {
      if (drawing) {
        const key = inkKey();
        if (key && drawing.points.length) write(key, read(key, []).concat([drawing]));
        drawing = null; liveOn = false;
        live.getContext('2d').clearRect(0, 0, live.width, live.height);
        buildBase();
        schedule();
      }
      if (swipe) { commitErase(); swipe = null; clearMask(); buildBase(); schedule(); }
    };
    c.addEventListener('pointerup', ev => { ptrs.delete(ev.pointerId); finish(); if (ptrs.size === 0) c.style.pointerEvents = ''; });
    c.addEventListener('pointercancel', ev => { ptrs.delete(ev.pointerId); finish(); if (ptrs.size === 0) c.style.pointerEvents = ''; });
    window.addEventListener('pointerup', ev => { ptrs.delete(ev.pointerId); if (ptrs.size === 0) c.style.pointerEvents = ''; });
  }

  function setMode(m) {
    mode = mode === m ? '' : m;
    const ib = document.querySelector('.inkbar');
    if (ib) {
      ib.classList.toggle('uihidden', !mode);
      if (mode) {
        /* الشريط لازم يبان فوق شريط الأدوات السفلي مش تحته */
        const tb = $('draw') && $('draw').parentElement;
        const tbH = tb ? tb.getBoundingClientRect().height : 76;
        ib.style.bottom = Math.round(tbH + 22) + 'px';
        ib.style.zIndex = '60';
      }
    }
    const c = ensureCanvas();
    if (c) c.classList.toggle('on', !!mode);
    $('draw') && $('draw').classList.toggle('primary', mode === 'pen');
    $('highlight') && $('highlight').classList.toggle('primary', mode === 'highlight');
    const er = $('erase21');
    if (er) er.classList.toggle('primary', mode === 'erase');
    const er2 = $('ipErase');
    if (er2) er2.classList.toggle('primary', mode === 'erase');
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
      openPalette(cv.dataset.kind || 'hl', cv);
      return;
    }
    if (t.closest('#draw')) { ev.preventDefault(); ev.stopPropagation(); setMode('pen'); return; }
    if (t.closest('#highlight')) { ev.preventDefault(); ev.stopPropagation(); setMode('highlight'); return; }
    if (t.closest('#erase21') || t.closest('#ipErase')) { ev.preventDefault(); ev.stopPropagation(); setMode('erase'); return; }
  }, true);

  /* ---------- الأزرار ---------- */
  function wire() {
    addChevron('draw', 'pen');
    addChevron('highlight', 'hl');
    addChevron('erase21', 'er');
    const d = $('draw'), h = $('highlight'), er = $('erase21'), un = $('undo');
    /* تراجع/إعادة: كل واحد بيحتفظ بحالته. قبل كده التراجع هنا كان بياخد مكان
       تراجع التطبيق اللي بيسجّل الإعادة، فزرار «إعادة» كان مابيرجّعش أي حاجة. */
    if (un && un.dataset.ip !== '3') {
      un.dataset.ip = '3';
      un.onclick = () => {
        const key = inkKey();
        if (!key) return;
        const a = read(key, []);
        const s = $('status');
        if (!a.length) { if (s) s.textContent = 'مفيش خطوة ترجعها'; return; }
        let stack = ipRedo.get(key);
        if (!stack) { stack = []; ipRedo.set(key, stack); }
        stack.push(a.pop());
        if (stack.length > 60) stack.shift();
        write(key, a);
        paint();
        if (s) s.textContent = 'رجعت خطوة';
      };
    }
    const re = $('redo21');
    if (re && re.dataset.ip !== '3') {
      re.dataset.ip = '3';
      re.onclick = () => {
        const key = inkKey();
        if (!key) return;
        const stack = ipRedo.get(key) || [];
        const s = $('status');
        if (!stack.length) { if (s) s.textContent = 'مفيش حاجة ترجعها'; return; }
        const a = read(key, []);
        a.push(stack.pop());
        write(key, a);
        paint();
        if (s) s.textContent = 'رجعت اللي شلته';
      };
    }
    const cl = $('clear21');
    if (cl && cl.dataset.ip !== '3') {
      cl.dataset.ip = '3';
      const prev = cl.onclick;
      cl.onclick = ev => {
        if (prev) prev.call(cl, ev);
        const key = inkKey();
        if (key) ipRedo.delete(key);
        const st = $('status');
        if (st && key) st.textContent = 'اتمسحت الصفحة';
      };
    }
    const tb = d && d.parentElement;
    if (tb && tb.dataset.ipScroll !== '1') { tb.dataset.ipScroll = '1'; tb.style.overflowX = 'auto'; tb.style.overflowY = 'visible'; tb.style.scrollbarWidth = 'none'; }
    /* زرار الترجمة المستقل اتشال: الترجمة بقت من شريط التحديد، والمكان اتوزّع على الباقي */
    const tr = $('trxPage');
    if (tr && tr.dataset.ipGone !== '1') {
      tr.dataset.ipGone = '1';
      /* المكان اللي فضل من زر الترجمة بياخده زر الممحاة: مسحة واحدة توصلها */
      if (!document.getElementById('ipErase')) {
        const er = document.createElement('button');
        er.id = 'ipErase';
        er.type = 'button';
        er.title = 'ممحاة';
        er.setAttribute('aria-label', 'ممحاة');
        er.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 20H5l-2-2 11-11 6 6-7 7z"/><path d="M10 20h10"/></svg><span class="lb">ممحاة</span>';
        er.onclick = ev => { ev.preventDefault(); ev.stopPropagation(); setMode('erase'); };
        const hl = $('highlight');
        er.className = hl ? (hl.className || '').replace(/\bprimary\b/g, '').trim() : '';
        tr.parentElement.insertBefore(er, tr);
      }
      tr.style.display = 'none';
    }
    if (tb) { tb.style.justifyContent = 'space-around'; tb.style.gap = '6px'; }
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
