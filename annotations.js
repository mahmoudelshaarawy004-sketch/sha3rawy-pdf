/* تظليل/تسطير/شطب على النص المحدد + ملاحظات، محفوظة مع الملف.
   ملف منفصل عشان التطبيق يفضل خفيف. */
(() => {
  const $ = id => document.getElementById(id);
  const KEY = id => 'ann:' + id;
  let fileId = null, lastName = '';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  /* لو ذاكرة المتصفح مليانة، لازم نقول للمستخدم بدل ما العلامة تختفي بصمت */
  const write = (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) {
      const st = document.getElementById('status');
      if (st) st.textContent = 'الذاكرة مليانة — مش قادر أحفظ العلامة، فرّغ مساحة وجرّب تاني';
      return false;
    }
  };

  const style = document.createElement('style');
  style.textContent = `
    .annLayer{position:absolute;inset:0;pointer-events:none;z-index:3}
    .inkLayer{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4}
    .annMark{position:absolute;pointer-events:auto;cursor:pointer;border-radius:2px}
    .annMark.hl{background:rgba(233,185,0,.35);mix-blend-mode:multiply}
    .annMark.ul{border-bottom:2px solid #e9b900}
    .annMark.st{border-top:2px solid #d94a4a;transform:translateY(.55em)}
    .annMark.hasNote::after{content:'';position:absolute;right:-3px;top:-3px;width:7px;height:7px;border-radius:50%;background:#315de7}
    #annBar{position:fixed;z-index:9999;display:none;gap:4px;padding:5px;background:var(--surface,#fff);border:1px solid #0002;
      border-radius:10px;box-shadow:0 6px 18px #0003;font:600 12px/1 system-ui}
    #annBar button{border:0;background:#eef1f7;color:#142638;border-radius:7px;padding:7px 9px;font:inherit}
    #annBar button.on{background:#315de7;color:#fff}
    #annNote{position:fixed;z-index:10000;display:none;width:250px;padding:8px;background:var(--surface,#fff);
      border:1px solid #0002;border-radius:10px;box-shadow:0 6px 18px #0003}
    #annNote textarea{width:100%;height:64px;font:13px/1.4 inherit;border:1px solid #ccc;border-radius:8px;padding:6px}
    #annNote .row{display:flex;gap:6px;margin-top:6px}
    #annNote button{flex:1;border:0;border-radius:8px;padding:7px;font:600 12px inherit;background:#eef1f7}
    #annNote button.primary{background:#315de7;color:#fff}
  `;
  document.head.append(style);

  const bar = document.createElement('div');
  bar.id = 'annBar';
  bar.innerHTML = '<button data-t="hl">تظليل</button><button data-t="ul">تحته خط</button><button data-t="st">شطب</button><button data-t="note">ملاحظة</button>';
  document.body.append(bar);

  const noteBox = document.createElement('div');
  noteBox.id = 'annNote';
  noteBox.innerHTML = '<textarea placeholder="ملاحظة على الجزء ده"></textarea><div class="row"><button data-a="cancel">إلغاء</button><button data-a="save" class="primary">حفظ</button></div>';
  document.body.append(noteBox);

  function openDB() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('studypdf', 1);
      /* نفس مخزن التطبيق بالظبط: لو إحنا أول اللي بيفتح القاعدة، لازم نعمل المخزن */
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
    } catch (e) { /* مش مشكلة */ }
    return null;
  }
  const pageNo = () => Number((($('page') && $('page').textContent) || '').split('/')[0].trim()) || 1;
  const marks = () => (fileId ? read(KEY(fileId), []) : []);
  const saveAll = list => { if (fileId) write(KEY(fileId), list); };

  function slots() {
    const cont = $('continuousPages');
    if (cont && cont.classList.contains('on')) {
      return [...cont.querySelectorAll('.cp')].map(el => ({ el, page: +el.dataset.page }));
    }
    const sheet = $('sheet');
    return sheet ? [{ el: sheet, page: pageNo() }] : [];
  }

  function drawSlot(slot, list) {
    let layer = slot.el.querySelector(':scope > .annLayer');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'annLayer';
      slot.el.append(layer);
    }
    layer.replaceChildren();
    for (const m of list) {
      if (m.page !== slot.page) continue;
      for (const r of m.rects || []) {
        const d = document.createElement('div');
        d.className = 'annMark ' + m.type + (m.note ? ' hasNote' : '');
        d.style.left = (r[0] * 100) + '%';
        d.style.top = (r[1] * 100) + '%';
        d.style.width = (r[2] * 100) + '%';
        d.style.height = (r[3] * 100) + '%';
        d.dataset.id = m.id;
        d.addEventListener('click', ev => { ev.stopPropagation(); showNote(m); });
        layer.append(d);
      }
    }
  }
  /* رسم القلم محفوظ لكل صفحة في ink:<fileId>:<page>، والتطبيق بيرسمه في وضع
     الصفحة الواحدة بس. في العرض المتصل بنرسمه إحنا فوق كل صفحة عشان مايختفيش. */
  function inkPages() {
    const out = new Map();
    if (!fileId) return out;
    const pre = 'ink:' + fileId + ':';
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';
      if (!k.startsWith(pre)) continue;
      const pg = Number(k.slice(pre.length));
      if (!pg) continue;
      try {
        const arr = JSON.parse(localStorage.getItem(k)) || [];
        if (arr.length) out.set(pg, arr);
      } catch (e) {}
    }
    return out;
  }
  function drawInk(slot, ink) {
    if (!slot.el.classList.contains('cp')) return;      /* وضع الصفحة الواحدة بيرسمه التطبيق */
    let c = slot.el.querySelector(':scope > .inkLayer');
    const strokes = ink.get(slot.page);
    if (!strokes || !strokes.length) { if (c) c.remove(); return; }
    const box = slot.el.getBoundingClientRect();
    if (!box.width) return;
    if (!c) {
      c = document.createElement('canvas');
      c.className = 'inkLayer';
      slot.el.append(c);
    }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    for (const a of strokes) {
      if (!a.points || !a.points.length) continue;
      ctx.beginPath();
      ctx.strokeStyle = a.color || '#1b2a3a';
      ctx.globalAlpha = a.mode === 'highlight' ? 0.32 : 1;
      ctx.lineWidth = (a.mode === 'highlight' ? 15 : 2) * w / 600;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      a.points.forEach((pt, i) => i ? ctx.lineTo(pt[0] * w, pt[1] * h) : ctx.moveTo(pt[0] * w, pt[1] * h));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function render() {
    const list = marks();
    const ink = inkPages();
    for (const s of slots()) { drawSlot(s, list); drawInk(s, ink); }
  }

  let pending = null;      /* {page, rects} */
  let editing = null;      /* mark being edited */
  let selection = null;

  function hideBar() { bar.style.display = 'none'; }
  function hideNote() { noteBox.style.display = 'none'; editing = null; pending = null; }

  function showNote(mark) {
    editing = mark;
    const ta = noteBox.querySelector('textarea');
    ta.value = mark ? (mark.note || '') : '';
    noteBox.style.display = 'block';
    const rect = mark && mark._anchor ? mark._anchor : null;
    const x = rect ? Math.min(window.innerWidth - 266, Math.max(8, rect.left)) : 12;
    const y = rect ? Math.min(window.innerHeight - 150, rect.bottom + 6) : 80;
    noteBox.style.left = x + 'px';
    noteBox.style.top = y + 'px';
    ta.focus();
  }

  noteBox.addEventListener('click', ev => {
    const a = ev.target.dataset && ev.target.dataset.a;
    if (a === 'cancel') { hideNote(); return; }
    if (a !== 'save') return;
    const note = noteBox.querySelector('textarea').value.trim();
    let list = marks();
    if (editing) {
      const cur = list.find(x => x.id === editing.id);
      if (cur) cur.note = note;
      if (cur && !note) delete cur.note;
    } else if (pending) {
      list.push({ id: 'a' + Date.now(), page: pending.page, type: 'hl', rects: pending.rects, note, text: (pending.text || '').slice(0, 240) });
    }
    saveAll(list); render(); hideNote();
  });

  function collectRects() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const node = sel.anchorNode;
    const host = node && (node.nodeType === 1 ? node : node.parentElement);
    const layer = host && host.closest('.textLayer');
    if (!layer) return null;
    const slotEl = layer.closest('.cp') || layer.closest('#sheet');
    if (!slotEl) return null;
    const box = slotEl.getBoundingClientRect();
    if (!box.width || !box.height) return null;
    const range = sel.getRangeAt(0);
    const rects = [...range.getClientRects()]
      .filter(r => r.width > 1 && r.height > 1)
      .map(r => [(r.left - box.left) / box.width, (r.top - box.top) / box.height, r.width / box.width, r.height / box.height]);
    if (!rects.length) return null;
    const page = slotEl.dataset && slotEl.dataset.page ? +slotEl.dataset.page : pageNo();
    const text = String(sel.toString() || '').replace(/\s+/g, ' ').trim().slice(0, 240);
    return { page, rects, text, box: range.getBoundingClientRect(), slot: slotEl };
  }

  /* التطبيق بيمسح التحديد الأصلي (removeAllRanges) وبيحدد هو بنفسه بكلمة أو
     جملة، وبيرسمهم كـ.study-selection. من غير ده شريط التظليل كان مايظهرش
     أبدًا على التليفون، فمفيش طريقة تظلّل نص غير القلم. */
  function appSelectionRects() {
    const els = [...document.querySelectorAll('.study-selection')];
    if (!els.length) return null;
    const layer = els[0].closest('.textLayer');
    if (!layer) return null;
    const slotEl = layer.closest('.cp') || layer.closest('#sheet');
    if (!slotEl) return null;
    const box = slotEl.getBoundingClientRect();
    if (!box.width || !box.height) return null;
    const rects = [];
    let l = Infinity, t = Infinity, r2 = -Infinity, b = -Infinity;
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      rects.push([(r.left - box.left) / box.width, (r.top - box.top) / box.height, r.width / box.width, r.height / box.height]);
      l = Math.min(l, r.left); t = Math.min(t, r.top); r2 = Math.max(r2, r.right); b = Math.max(b, r.bottom);
    }
    if (!rects.length) return null;
    const page = slotEl.dataset && slotEl.dataset.page ? +slotEl.dataset.page : pageNo();
    const text = String((($('term') && $('term').value) || '')).replace(/\s+/g, ' ').trim().slice(0, 240);
    return { page, rects, text, box: { left: l, top: t, bottom: b, right: r2, width: r2 - l, height: b - t }, slot: slotEl };
  }

  async function maybeShowBar() {
    const info = collectRects() || appSelectionRects();
    if (!info) { hideBar(); selection = null; return; }
    selection = info;
    if (!(await resolveId())) { hideBar(); return; }
    bar.style.display = 'flex';
    const w = 250, h = 40;
    const x = Math.min(window.innerWidth - w - 8, Math.max(8, info.box.left + info.box.width / 2 - w / 2));
    /* تحت التحديد عشان نبعد عن شريط الترجمة اللي التطبيق بيحطه فوق */
    let y = info.box.bottom + 10;
    if (y + h > window.innerHeight - 12) y = Math.max(8, info.box.top - h - 8);
    bar.style.left = x + 'px';
    bar.style.top = y + 'px';
  }

  bar.addEventListener('click', ev => {
    const t = ev.target.dataset && ev.target.dataset.t;
    if (!t || !selection) return;
    if (t === 'note') {
      pending = { page: selection.page, rects: selection.rects, text: selection.text };
      selection = null; hideBar();
      showNote(null);
      return;
    }
    const list = marks();
    list.push({ id: 'a' + Date.now(), page: selection.page, type: t, rects: selection.rects, text: String((selection.text || '')).slice(0, 240) });
    saveAll(list); render();
    selection = null; hideBar();
    window.getSelection()?.removeAllRanges();
  });

  document.addEventListener('pointerup', () => setTimeout(maybeShowBar, 30), true);
  document.addEventListener('selectionchange', () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) setTimeout(() => {
      if (!bar.matches(':hover') && !document.querySelector('.study-selection')) hideBar();
    }, 400);
  });

  /* التطبيق بيرسم تحديده بعد ما إحنا بنشوف pointerup، فبنستنى ظهور العلامات */
  let annT = 0;
  function watchSelection() {
    const host = document.getElementById('continuousPages') || document.getElementById('sheet');
    if (!host || host.dataset.annWatch === '1') return;
    host.dataset.annWatch = '1';
    new MutationObserver(() => {
      clearTimeout(annT);
      annT = setTimeout(() => { maybeShowBar(); }, 120);
    }).observe(host, { childList: true, subtree: true });
  }
  watchSelection();
  setTimeout(watchSelection, 1500);

  /* الملف اتغير: نقرا الـ id من جديد ونرسم */
  let lastTitle = '';
  setInterval(() => {
    const t = ($('title') && $('title').textContent || '').trim();
    if (t !== lastTitle) { lastTitle = t; fileId = null; lastName = ''; resolveId().then(render); }
    render();
  }, 1200);

  const cont = $('continuousPages');
  if (cont) new MutationObserver(() => render()).observe(cont, { childList: true });
  const sheet = $('sheet');
  if (sheet) new MutationObserver(() => render()).observe(sheet, { childList: true });
  resolveId().then(render);
  window.__sha3rawyAnnotations = { render, marks, resolveId, collectRects, maybeShowBar };
})();
