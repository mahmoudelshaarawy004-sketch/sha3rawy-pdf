/* اختيار كلمة عربي من صفحة PDF.
   طبقة النص في ملفات عربي كتير بتطلع حرف حرف وبترتيب بصري، فالتطبيق كان بيحدد
   حرف واحد و«حفظ» بيحفظه في المراجعة. هنا بنقرا نص الصفحة من عناصر PDF نفسها
   (text items)، بنعيد بناء الكلمات منها، وبنشوف الكلمة اللي تحت الإصبع.
   لو ترتيب العناصر مش منطقي أو الكلمة طلعت أقل من حرفين، بنرفض ونقول له —
   مفيش حفظ لكلمة مش متأكدين منها. */
(() => {
  const $ = id => document.getElementById(id);
  const AR = /[\u0600-\u06FF\uFB50-\uFEFF]/;
  const ARL = /[\u0621-\u064A\u0660-\u0669\uFB50-\uFEFF]/;
  const fold = s => (s || '').normalize('NFKC');
  const isPunct = ch => /[.,،:;؛!?؟()\[\]«»"'\-—–…\/]/.test(ch);

  let doc = null, docName = '', loading = null, pick = null;
  const pages = new Map();

  function allFiles() {
    return new Promise(res => {
      try {
        const r = indexedDB.open('studypdf', 1);
        r.onsuccess = () => {
          try {
            const rq = r.result.transaction('pdf', 'readonly').objectStore('pdf').getAll();
            rq.onsuccess = () => res(rq.result || []);
            rq.onerror = () => res([]);
          } catch (e) { res([]); }
        };
        r.onerror = () => res([]);
      } catch (e) { res([]); }
    });
  }

  async function openDoc() {
    const name = (($('title') || {}).textContent || '').trim();
    if (!name) return null;
    if (doc && docName === name) return doc;
    if (loading && docName === name) return loading;
    if (doc && doc.destroy) { try { doc.destroy(); } catch (e) {} }
    doc = null; docName = name; pages.clear();
    loading = (async () => {
      try {
        const lib = window.__faPdfjs || await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.mjs');
        try { lib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.mjs'; } catch (e) {}
        const files = await allFiles();
        const f = files.filter(x => x.name === name).sort((a, b) => (b.last || 0) - (a.last || 0))[0];
        if (!f || !f.data) return null;
        doc = await lib.getDocument({ data: new Uint8Array(f.data.slice(0)) }).promise;
        return doc;
      } catch (e) { return null; }
    })();
    return loading;
  }

  /* كلمة من حروف متتابعة: بنجمع الحروف ونقطع عند مسافة، ترقيم، أو فراغ كبير */
  function buildWords(lines) {
    const words = [];
    for (const L of lines) {
      let cur = null;
      const push = () => { if (cur && cur.text) words.push(cur); cur = null; };
      const add = (text, box) => {
        if (!cur) cur = { text: '', x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y1 };
        cur.text += text;
        cur.x0 = Math.min(cur.x0, box.x0); cur.x1 = Math.max(cur.x1, box.x1);
        cur.y0 = Math.min(cur.y0, box.y0); cur.y1 = Math.max(cur.y1, box.y1);
      };
      for (const it of L.items) {
        const s = fold(it.s);
        const n = Math.max(1, s.length);
        const w = Math.max(0.6, it.x1 - it.x0);
        const rtl = it.dir === 'rtl' || AR.test(s);
        const h = Math.max(4, it.h || 10);
        for (let i = 0; i < n; i++) {
          const ch = s[i];
          const a = it.x0 + (i * w) / n, b = it.x0 + ((i + 1) * w) / n;
          const box = rtl
            ? { x0: it.x1 - (b - it.x0), x1: it.x1 - (a - it.x0), y0: it.y0, y1: it.y1 }
            : { x0: a, x1: b, y0: it.y0, y1: it.y1 };
          if (/\s/.test(ch)) { push(); continue; }
          if (isPunct(ch)) { push(); continue; }
          if (cur) {
            const gap = rtl ? cur.x0 - box.x1 : box.x0 - cur.x1;
            if (gap > Math.max(2, h * 0.16)) push();
          }
          add(ch, box);
        }
      }
      push();
    }
    return words;
  }

  async function pageInfo(n) {
    if (pages.has(n)) return pages.get(n);
    const d = await openDoc();
    if (!d) { const r = { ok: false, why: 'nofile', words: [], vp: null }; pages.set(n, r); return r; }
    let info = { ok: false, why: 'error', words: [], vp: null };
    try {
      const p = await d.getPage(n);
      const vp = p.getViewport({ scale: 1 });
      const tc = await p.getTextContent();
      const items = [];
      for (const it of tc.items) {
        const s = it.str || '';
        if (!s.trim()) continue;
        const x = it.transform[4], y = it.transform[5], h = it.height || 10;
        items.push({
          s, dir: it.dir || '', x, y, h,
          x0: x, x1: x + (it.width || 0),
          y0: y - h * 0.3, y1: y + h * 0.7
        });
      }
      const lines = [];
      items.forEach(it => {
        const ln = lines.find(L => Math.abs(L.y - it.y) < Math.max(3, it.h * 0.5));
        if (ln) ln.items.push(it);
        else lines.push({ y: it.y, items: [it] });
      });
      /* الترتيب المنطقي لسطر عربي = الإحداثي بينقص مع تتابع العناصر.
         لو بزيد يبقى الترتيب بصري ومش ممكن نعرف الكلمة. */
      let rtlLines = 0, badLines = 0;
      lines.forEach(L => {
        const text = fold(L.items.map(i => i.s).join(''));
        if (!AR.test(text)) return;
        rtlLines++;
        if (L.items.length < 2) return;
        let rising = 0;
        for (let i = 1; i < L.items.length; i++) if (L.items[i].x > L.items[i - 1].x + 0.5) rising++;
        if (rising > L.items.length * 0.6) badLines++;
      });
      const words = buildWords(lines);
      info = { ok: rtlLines > 0 && badLines === 0, why: badLines ? 'order' : (rtlLines ? 'ok' : 'not-arabic'), words, vp, n: words.length };
    } catch (e) { info = { ok: false, why: 'error', words: [], vp: null }; }
    pages.set(n, info);
    return info;
  }

  function nearest(words, px, py) {
    let best = null, bestD = Infinity;
    for (const w of words) {
      const dx = Math.max(w.x0 - px, 0, px - w.x1);
      const dy = Math.max(w.y0 - py, 0, py - w.y1);
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = w; }
    }
    return bestD <= 900 ? best : null;
  }

  function toast(msg) {
    let t = $('wpToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'wpToast';
      t.style.cssText = 'position:fixed;inset-inline:0;bottom:96px;margin:auto;width:max-content;max-width:86vw;z-index:118;' +
        'background:#142334;color:#fff;font:650 12.5px var(--font,system-ui);padding:10px 14px;border-radius:999px;' +
        'box-shadow:0 10px 26px rgba(8,12,22,.28);opacity:0;transform:translateY(8px);transition:opacity .18s,transform .18s;pointer-events:none;text-align:center;line-height:1.7';
      document.body.append(t);
    }
    t.textContent = msg;
    t.style.opacity = '1'; t.style.transform = 'none';
    clearTimeout(t._t);
    t._t = setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateY(8px)'; }, 2800);
  }

  function clearMarks() { document.querySelectorAll('.wpSel').forEach(m => m.remove()); }
  function hideAppMarks(hide) {
    document.querySelectorAll('.study-selection').forEach(el => { el.style.display = hide ? 'none' : ''; });
  }
  function markLayer(layer, r) {
    clearMarks();
    const base = layer.getBoundingClientRect();
    const m = document.createElement('i');
    m.className = 'wpSel';
    m.style.cssText = 'position:absolute;pointer-events:none;background:rgba(49,93,231,.22);border-radius:3px;z-index:3;' +
      'left:' + (r.left - base.left) + 'px;top:' + (r.top - base.top) + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    layer.append(m);
  }
  function placeContext(r) {
    const c = $('context');
    if (!c) return;
    c.hidden = false;
    const w = c.offsetWidth, h = c.offsetHeight;
    const left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    const top = r.top > h + 16 ? r.top - h - 10 : r.bottom + 10;
    c.style.left = left + 'px';
    c.style.top = Math.max(8, Math.min(innerHeight - h - 8, top)) + 'px';
  }

  function resolve(n, layer, cx, cy, late) {
    const info = pages.get(n);
    if (!info || !info.words || !info.words.length) return false;
    const lr = layer.getBoundingClientRect();
    const scale = lr.width / (info.vp ? info.vp.width : lr.width);
    const px = (cx - lr.left) / (scale || 1);
    const py = (info.vp ? info.vp.height : 0) - (cy - lr.top) / (scale || 1);
    const w = nearest(info.words, px, py);
    if (!w || !AR.test(w.text)) return false;         /* إنجليزي: التطبيق زي ما هو */
    const letters = (w.text.match(new RegExp(ARL.source, 'g')) || []).length;
    if (!info.ok || letters < 2) {
      pick = { word: '', refused: true };
      const t = $('term'); if (t) t.value = '';
      clearMarks(); hideAppMarks(false);
      toast(info.ok
        ? 'مش عارف أحدد الكلمة دي من الصفحة. لو الصفحة صورة، اضغط «اقرأ الصفحة» الأول.'
        : 'نص الصفحة دي مش مرتّب، فمش هينفع أحدد كلمة لوحدها. جرّب «تحديد جملة» أو انسخها.');
      /* بنسيب التطبيق يحدد بنفسه: «تحديد جملة» والنسخ محتاجين تحديده،
         وإحنا بس بنمنع إن حرف واحد يتسجّل في المراجعة */
      return false;
    }
    pick = { word: w.text, refused: false };
    const t = $('term'); if (t) t.value = w.text;
    const r = {
      left: lr.left + w.x0 * scale,
      top: lr.top + (info.vp.height - w.y1) * scale,
      width: Math.max(8, (w.x1 - w.x0) * scale),
      height: Math.max(10, (w.y1 - w.y0) * scale)
    };
    hideAppMarks(true);
    markLayer(layer, r);
    placeContext(r);
    return true;
  }

  document.addEventListener('pointerup', e => {
    const layer = e.target && e.target.closest ? e.target.closest('.textLayer') : null;
    if (!layer || !document.body.classList.contains('reading')) return;
    if (e.isPrimary === false) return;
    const cp = layer.closest('.cp');
    const n = cp ? Number(cp.dataset.page) : 1;
    const cx = e.clientX, cy = e.clientY;
    if (pages.has(n)) {
      /* عندنا نص الصفحة: بنقرر على طول ونمنع التطبيق إنه يحدد حرف واحد */
      if (resolve(n, layer, cx, cy, false)) { e.stopPropagation(); e.preventDefault(); }
      return;
    }
    pageInfo(n).then(() => { resolve(n, layer, cx, cy, true); }).catch(() => {});
  }, true);

  document.addEventListener('click', e => {
    if (!pick || !e.target || !e.target.closest) return;
    const save = e.target.closest('#quickSave');
    const copy = e.target.closest('#quickCopy');
    if (!save && !copy) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (pick.refused) { toast('الكلمة مش مقروءة، فمش هتتحفظ.'); return; }
    if (save) {
      const t = $('term'); if (t) t.value = pick.word;
      const s = $('save'); if (s) s.click();
      return;
    }
    try { navigator.clipboard.writeText(pick.word); } catch (err) {}
    toast('اتنسخت: ' + pick.word);
  }, true);

  document.addEventListener('pointerdown', e => {
    if (e.target && e.target.closest && !e.target.closest('.textLayer') && !e.target.closest('#context') && !e.target.closest('#popup')) {
      clearMarks(); hideAppMarks(false); pick = null;
    }
  }, true);

  setInterval(() => {
    if (!document.body.classList.contains('reading')) return;
    const m = /^(\d+)/.exec((($('page') || {}).textContent || '').trim());
    const n = m ? Number(m[1]) : 0;
    if (!n) return;
    for (const k of [n, n + 1]) if (k > 0 && !pages.has(k)) pageInfo(k).catch(() => {});
  }, 800);

  window.__sha3rawyWordPick = { pageInfo, pick: () => pick };
})();
