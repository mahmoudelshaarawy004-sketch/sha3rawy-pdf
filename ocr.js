/* OCR: بيقرا نص الصفحة اللي معندهاش نص (صورة أو سكان) ويكتبه في الصفحة
   عشان البحث والقراءة يشتغلوا عليها. بيوريك نسبة التقدم.
   الزرار نفسه هو زرار OCR اللي في ورقة "المزيد" — بنمسك الكليك قبل التطبيق
   لأن هاندلر التطبيق مش بيشتغل خالص. */
(() => {
  const $ = id => document.getElementById(id);
  const CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
  const AR = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const LAT = /[A-Za-z]/;
  const say = t => { const s = $('status'); if (s) s.textContent = t; };

  const css = document.createElement('style');
  css.textContent = `#ocrChoice{position:fixed;inset:0;z-index:120;background:rgba(10,16,28,.45);display:flex;align-items:flex-end}
  #ocrChoice .ocrBox{width:100%;background:var(--surface,#fff);border-radius:20px 20px 0 0;padding:16px 16px 22px;display:grid;gap:10px;font:600 14px/1.2 system-ui}
  #ocrChoice .ocrT{font-size:13px;color:#5b6b7f;padding:2px 4px 6px}
  #ocrChoice button{border:0;border-radius:14px;padding:15px;font:inherit;background:#eef1f7;color:#142638}
  #ocrChoice button[data-o="all"]{background:#315de7;color:#fff}
  #ocrChoice .ocrX{background:transparent;color:#5b6b7f}`;
  document.head.append(css);

  function loadLib() {
    if (window.Tesseract) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = CDN;
      s.onload = res;
      s.onerror = () => rej(new Error('مش قادر أحمّل محرّك OCR'));
      document.head.append(s);
    });
  }

  /* اللغة: عربي لو الصفحة فيها عربي، إنجليزي لو فيها لاتيني،
     ولو مفيش نص خالص (سكان) بنجرب الاتنين. */
  function pickLang() {
    const t = ($('pagetext') && $('pagetext').value) || '';
    if (AR.test(t)) return 'ara';
    if (LAT.test(t)) return 'eng';
    /* صفحة مصورة: من غير ما نعرف لغتها، العربي أولى — والإنجليزي بيتلقط بعدها
       لو النتيجة طلعت لاتينية */
    return 'ara';
  }

  /* --- تخزين نص الـOCR مع الملف والصفحة، وردّه لما ترجع للصفحة --- */
  const storeKey = (id, pg) => 'ocr:' + id + ':' + pg;
  let cachedName = '', cachedId = null;

  function openDB() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('studypdf', 1);
      r.onupgradeneeded = () => { try { r.result.createObjectStore('pdf', { keyPath: 'id' }); } catch (e) {} };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function fileId() {
    const name = (($('title') || {}).textContent || '').trim();
    if (!name) return null;
    if (name === cachedName && cachedId) return cachedId;
    try {
      const db = await openDB();
      const all = await new Promise((res, rej) => {
        const tx = db.transaction('pdf', 'readonly');
        const rq = tx.objectStore('pdf').getAll();
        rq.onsuccess = () => res(rq.result || []);
        rq.onerror = () => rej(rq.error);
      });
      const rec = all.find(x => x && x.name === name);
      if (rec) { cachedName = name; cachedId = rec.id; return rec.id; }
    } catch (e) {}
    return null;
  }
  function pageNo() {
    const m = /(\d+)\s*\/\s*\d+/.exec((($('page') || {}).textContent) || '');
    if (m) return +m[1];
    const j = $('pagejump');
    return j && j.value ? +j.value : 0;
  }
  function put(k, v) {
    try { localStorage.setItem(k, v); }
    catch (e) {
      const st = $('status');
      if (st) st.textContent = 'النص اتقرا بس الذاكرة مليانة — مش قادر أحفظه مع الملف';
    }
  }
  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }

  /* نص محفوظ للصفحة اللي مفتوحة دلوقتي، لو الصفحة مفيهاش نص أصلي */
  async function restoreForCurrent() {
    const pt = $('pagetext');
    if (!pt) return;
    if ((pt.value || '').trim()) return;
    const id = await fileId();
    const pg = pageNo();
    if (!id || !pg) return;
    const t = get(storeKey(id, pg));
    if (!t) return;
    pt.value = t;
    const term = $('term');
    if (term && !(term.value || '').trim()) term.value = t.slice(0, 300);
  }

  let lastPage = 0;
  function watchPage() {
    const tick = () => {
      const pg = pageNo();
      if (!pg || pg === lastPage) return;
      lastPage = pg;
      setTimeout(restoreForCurrent, 700);
      setTimeout(syncChip, 800);
    };
    const el = $('page');
    if (el && el.parentNode) new MutationObserver(tick).observe(el, { childList: true, characterData: true, subtree: true });
    setInterval(tick, 1500);
    tick();
  }

  /* نص الحالة: بنجمع اللي بنعمله (صفحة كام) مع نسبة المحرّك */
  let phase = '';
  const status = pct => {
    say(phase ? phase + (pct ? ' · ' + pct + '%' : '') : (pct ? pct + '%' : ''));
    updatePill();
  };

  /* شريط عائم بيبان طول ما الـOCR شغال: صفحة كام من كام + زرار إيقاف */
  const pillCss = document.createElement('style');
  pillCss.textContent = `#ocrPill{position:fixed;inset-inline:12px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:120;display:flex;align-items:center;gap:10px;
    background:#142638;color:#fff;border-radius:14px;padding:10px 12px;box-shadow:0 8px 24px rgba(16,24,40,.28);font:600 12.5px/1.2 system-ui}
    #ocrPill .opT{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #ocrPill button{border:0;border-radius:10px;padding:8px 12px;font:inherit;font-weight:700;background:#fff;color:#142638}`;
  document.head.append(pillCss);
  function updatePill() {
    let el = $('ocrPill');
    if (!window.__ocrBusy) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'ocrPill';
      el.innerHTML = '<span class="opT"></span><button type="button">إيقاف</button>';
      el.querySelector('button').onclick = () => { window.__ocrStop = true; say('بوقف بعد الصفحة دي…'); };
      document.body.append(el);
    }
    const t = el.querySelector('.opT');
    if (t) t.textContent = phase || 'بجهّز OCR';
  }

  function totalPages() {
    const m = /\d+\s*\/\s*(\d+)/.exec((($('page') || {}).textContent) || '');
    return m ? +m[1] : 0;
  }

  async function makeWorker() {
    await loadLib();
    return Tesseract.createWorker(pickLang(), 1, {
      logger: m => {
        if (!m || !m.status) return;
        const pct = Math.round((m.progress || 0) * 100);
        const label = m.status.indexOf('recognizing') === 0 ? 'بقرا'
          : m.status.indexOf('language') === 0 ? 'بنزّل اللغة'
          : m.status.indexOf('initializing') === 0 ? 'بجهّز المحرّك' : 'بجهّز OCR';
        phase = phase || label;
        status(pct);
      }
    });
  }

  /* صور التليفون بتطلع صغيرة وداكنة، فبنكبّرها ونحوّلها رمادي ونزوّد التباين
     قبل القراءة — بيفرق كتير في دقة العربي */
  function preprocess(src) {
    const w = src.width || 0, h = src.height || 0;
    if (!w || !h) return src;
    const scale = Math.max(1, Math.min(3, 1100 / w));
    const c = document.createElement('canvas');
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    const ctx = c.getContext('2d', {willReadFrequently: true});
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, c.width, c.height);
    try {
      const img = ctx.getImageData(0, 0, c.width, c.height);
      const d = img.data, n = d.length / 4;
      const g = new Uint8ClampedArray(n);
      let min = 255, max = 0;
      for (let i = 0, j = 0; i < d.length; i += 4, j++) {
        const v = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0;
        g[j] = v;
        if (v < min) min = v;
        if (v > max) max = v;
      }
      const range = Math.max(1, max - min);
      for (let i = 0, j = 0; i < d.length; i += 4, j++) {
        let v = (g[j] - min) * 255 / range;
        v = v < 128 ? v * 0.82 : 255 - (255 - v) * 0.82;
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    } catch (e) {}
    return c;
  }

  /* تباين محلي: بيصلّح الإضاءة غير المستوية واللمعة، لأن التباين العام مش بيعرف
     يفرّق بين نص في نص الصورة ونص في طرفها */
  function preprocessBinary(src) {
    const w = src.width || 0, h = src.height || 0;
    if (!w || !h) return src;
    const scale = Math.max(1, Math.min(3, 1100 / w));
    const c = document.createElement('canvas');
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    const ctx = c.getContext('2d', {willReadFrequently: true});
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, c.width, c.height);
    try {
      const W = c.width, H = c.height;
      const img = ctx.getImageData(0, 0, W, H);
      const d = img.data;
      const g = new Uint8Array(W * H);
      for (let i = 0, j = 0; i < d.length; i += 4, j++) g[j] = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0;
      /* مجموع تراكمي لحساب متوسط الخلفية بسرعة */
      const S = new Float64Array((W + 1) * (H + 1));
      for (let y = 0; y < H; y++) {
        let rowSum = 0;
        for (let x = 0; x < W; x++) {
          rowSum += g[y * W + x];
          S[(y + 1) * (W + 1) + (x + 1)] = S[y * (W + 1) + (x + 1)] + rowSum;
        }
      }
      const r = Math.max(6, Math.round(W / 28));
      const boxSum = (x0, y0, x1, y1) => S[(y1 + 1) * (W + 1) + (x1 + 1)] - S[y0 * (W + 1) + (x1 + 1)] - S[(y1 + 1) * (W + 1) + x0] + S[y0 * (W + 1) + x0];
      for (let y = 0; y < H; y++) {
        const y0 = Math.max(0, y - r), y1 = Math.min(H - 1, y + r);
        for (let x = 0; x < W; x++) {
          const x0 = Math.max(0, x - r), x1 = Math.min(W - 1, x + r);
          const area = (x1 - x0 + 1) * (y1 - y0 + 1);
          const mean = boxSum(x0, y0, x1, y1) / area;
          const v = g[y * W + x];
          const black = v < mean * 0.86 ? 0 : 255;
          const k = (y * W + x) * 4;
          d[k] = d[k + 1] = d[k + 2] = black;
          d[k + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    } catch (e) {}
    return c;
  }

  /* الصفحة اللي على الشاشة: في القراءة المتصلة الرسم بيتعمل في كانفس الصفحة نفسها،
     والـ#canvas بيفضل على آخر صفحة اتقريت لوحدها — فكان الـOCR بيقرا صفحة تانية
     ويحفظ نصها باسم الصفحة الغلط. */
  function pageCanvas() {
    const vp = $('viewport');
    if (vp && vp.classList.contains('continuous')) {
      const n = +(($('page') && $('page').textContent || '').split('/')[0].trim() || 0);
      const cp = n ? document.querySelector('#continuousPages .cp[data-page="' + n + '"]') : null;
      const c = cp && cp.querySelector('canvas');
      if (c && c.width) return c;
    }
    return $('canvas');
  }

  async function ocrCurrent(worker, pgOverride) {
    let canvas = pageCanvas();
    /* لو الصفحة لسه بترسم في القراءة المتصلة: بنستنى ثانية أو اتنين */
    if (canvas && canvas !== $('canvas') && !canvas.width) canvas = null;
    if (!canvas) {
      for (let i = 0; i < 12 && !canvas; i++) {
        await new Promise(r => setTimeout(r, 200));
        const c = pageCanvas();
        if (c && c.width) canvas = c;
      }
    }
    if (!canvas) return '';
    /* الأول على الصورة زي ما هي؛ لو النتيجة ضعيفة نعيدها على نسخة محسّنة
       وناخد الأحسن — كده الصفحات النضيفة مش بتتأثر */
    const first = await worker.recognize(canvas);
    const confOf = r => (r && r.data && typeof r.data.confidence === 'number') ? r.data.confidence : 0;
    const txtOf = r => String((r && r.data && r.data.text) || '').trim();
    const t1 = txtOf(first), c1 = confOf(first);
    const lang = pickLang();
    const arabicCount = t => (String(t).match(/[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/g) || []).length;
    const latinCount = t => (String(t).match(/[A-Za-z]/g) || []).length;
    /* درجة النص: حروف عربي أكتر = قراءة أحسن، والحروف اللاتينية الغريبة بتقلّل الدرجة */
    const score = t => arabicCount(t) - 2 * latinCount(t);
    let best = first, bestScore = score(t1);
    const messy = lang !== 'eng' && latinCount(t1) > 3;
    /* لو القراءة الأولى شكلها مش نظيفة، بنجرّب النسختين المحسّنتين وناخد الأحسن */
    if (messy || c1 < 70 || bestScore < 70) {
      for (const variant of [preprocess, preprocessBinary]) {
        try {
          const r = await worker.recognize(variant(canvas));
          const sc = score(txtOf(r));
          if (sc > bestScore + 4) { best = r; bestScore = sc; }
        } catch (e) {}
      }
    }
    let text = txtOf(best);
    /* صفحة مجهولة اللغة: لو مطلعناش حروف مفهومة (عربي أو لاتيني)، نجرب إنجليزي
       وناخد النتيجة اللي فيها حروف أكتر — ده اللي بيحصل مع صفحة إنجليزي مصورة */
    const knownLang = AR.test(($('pagetext') && $('pagetext').value) || '') || LAT.test(($('pagetext') && $('pagetext').value) || '');
    if (!knownLang && arabicCount(text) < 12 && latinCount(text) < 12) {
      try {
        await worker.reinitialize('eng');
        const r = await worker.recognize(canvas);
        const t = txtOf(r);
        if (latinCount(t) + arabicCount(t) > latinCount(text) + arabicCount(text)) text = t;
      } catch (e) {}
    }
    if (!text) return '';
    const pt = $('pagetext');
    if (pt) pt.value = text;
    const term = $('term');
    if (term) term.value = text.slice(0, 300);
    const id = await fileId(), pg = pgOverride || pageNo();
    if (id && pg) put(storeKey(id, pg), text);
    return text;
  }

  async function gotoPage(n) {
    const j = $('pagejump');
    if (j) { j.value = String(n); j.dispatchEvent(new Event('change', { bubbles: true })); }
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 120));
      if (pageNo() === n) break;
    }
    await new Promise(r => setTimeout(r, 600));
  }

  function closeSheet() {
    const close = document.querySelector('#uiSheet .uiSheetClose');
    if (close) close.click();
  }

  async function run() {
    if (!$('canvas')) { say('افتح صفحة الأول'); return; }
    if (window.__ocrBusy) { window.__ocrStop = true; say('بوقف بعد الصفحة دي…'); return; }
    window.__ocrBusy = true;
    let worker = null;
    try {
      closeSheet();
      phase = 'بجهّز OCR';
      status(0);
      worker = await makeWorker();
      phase = 'بقرا الصفحة';
      const text = await ocrCurrent(worker);
      say(text ? 'خلص الـOCR — راجع النص' : 'مفيش نص واضح في الصفحة دي');
    } catch (e) {
      say('مش قادر أشغّل OCR: ' + (e && e.message ? e.message : 'حاول تاني'));
    } finally {
      window.__ocrBusy = false;
      phase = '';
      try { if (worker) await worker.terminate(); } catch (e) {}
    }
  }

  /* كل صفحات الملف ورا بعض — للملفات اللي مصورة بالتليفون */
  async function runAll() {
    if (window.__ocrBusy) { window.__ocrStop = true; return; }
    const total = totalPages();
    if (!total) { say('افتح ملف الأول'); return; }
    window.__ocrBusy = true;
    window.__ocrStop = false;
    let worker = null;
    try {
      closeSheet();
      updatePill();
      const start = pageNo() || 1;
      phase = 'بجهّز OCR';
      status(0);
      worker = await makeWorker();
      let done = 0;
      for (let pg = 1; pg <= total; pg++) {
        if (window.__ocrStop || !document.body.classList.contains('reading')) { window.__ocrStop = true; break; }
        phase = 'صفحة ' + pg + ' من ' + total;
        status(0);
        await gotoPage(pg);
        if (await ocrCurrent(worker, pg)) done++;
      }
      if (window.__ocrStop) say('وقفت — خلصت ' + done + ' صفحة');
      else say('خلص الـOCR لكل الصفحات (' + done + ' صفحة)');
      await gotoPage(start);
    } catch (e) {
      say('مش قادر أشغّل OCR: ' + (e && e.message ? e.message : 'حاول تاني'));
    } finally {
      window.__ocrBusy = false;
      window.__ocrStop = false;
      phase = '';
      updatePill();
      try { if (worker) await worker.terminate(); } catch (e) {}
    }
  }

  /* ورقة صغيرة تختار: الصفحة دي ولا كل الصفحات */
  function choose() {
    if (window.__ocrBusy) { window.__ocrStop = true; say('بوقف بعد الصفحة دي…'); return; }
    const total = totalPages();
    if (total <= 1) { run(); return; }
    closeSheet();
    const old = $('ocrChoice');
    if (old) { old.remove(); return; }
    const box = document.createElement('div');
    box.id = 'ocrChoice';
    box.innerHTML = '<div class="ocrBox"><div class="ocrT">استخراج النص بالـOCR</div>' +
      '<button type="button" data-o="one">الصفحة اللي قدامي</button>' +
      '<button type="button" data-o="all">كل الصفحات (' + total + ')</button>' +
      '<button type="button" class="ocrX">إلغاء</button></div>';
    box.onclick = e => {
      const o = e.target.closest('[data-o]');
      if (o) { box.remove(); (o.dataset.o === 'all' ? runAll : run)(); return; }
      if (e.target === box || e.target.closest('.ocrX')) box.remove();
    };
    document.body.append(box);
  }

  document.addEventListener('click', e => {
    const t = e.target;
    if (!t || !t.closest) return;
    if (!t.closest('#ocr')) return;
    e.preventDefault();
    e.stopPropagation();
    choose();
  }, true);

  /* ملف مصوّر (مفيش نص خالص): نعرض عليه مرة واحدة إننا نستخرج النص بالـOCR */
  let offeredFor = '';
  async function offerForScanned() {
    const name = (($('title') || {}).textContent || '').trim();
    if (!name || !/\.pdf$/i.test(name)) return;
    if (offeredFor === name) return;
    if (window.__ocrBusy) return;
    await new Promise(r => setTimeout(r, 1600));
    /* ممكن يكون خرج من الملف قبل ما الورقة تظهر — منعرضهاش في المكتبة */
    if (!document.body.classList.contains('reading')) return;
    if ((($('title') || {}).textContent || '').trim() !== name) return;
    const txt = (($('pagetext') || {}).value || '').trim();
    if (txt.length > 20) return;
    const id = await fileId();
    if (!id) return;
    if (get('ocrOffered:' + id)) { syncChip(); return; }
    if (get(storeKey(id, 1))) { syncChip(); return; }
    const total = totalPages();
    if (!total) return;
    offeredFor = name;
    showOffer(id, total);
  }

  /* بطاقة صغيرة فوق شريط الأدوات، مش شاشة كاملة: القارئ بيفضل شغال تحتها.
     لو سابها من غير ما يجاوب، بنقفلها لوحدها بعد 12 ثانية ومنسألوش تاني على نفس الملف. */
  let offerTimer = null;
  function hideOffer(id, remember) {
    const c = $('ocrOffer');
    if (c) c.remove();
    clearTimeout(offerTimer);
    if (remember && id) put('ocrOffered:' + id, '1');
    syncChip();
  }
  /* مش بنطلع البطاقة وسط حركة إيد: لو فيه pinch شغال بنستنى لحد ما يخلص.
     قبل كده كانت بتطلع فوق الصوابع في نص التكبير. */
  function gestureBusy() {
    return document.body.classList.contains('pinching') || !!$('pinchGhost')
      || document.body.classList.contains('tools') || !!$('ocrChoice');
  }
  function showOffer(id, total, tries) {
    tries = tries || 0;
    if (gestureBusy() && tries < 40) { clearTimeout(offerTimer); offerTimer = setTimeout(() => showOffer(id, total, tries + 1), 500); return; }
    if (gestureBusy()) return;
    const old = $('ocrOffer');
    if (old) old.remove();
    clearTimeout(offerTimer);
    const card = document.createElement('div');
    card.id = 'ocrOffer';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'استخراج النص بالـOCR');
    card.innerHTML = '<div class="ocT">الملف ده صور من غير نص — أستخرج النص؟</div>' +
      '<div class="ocB">' +
      '<button type="button" data-o="one">الصفحة اللي قدامي</button>' +
      '<button type="button" data-o="all">كل الصفحات (' + total + ')</button>' +
      '<button type="button" class="ocX" aria-label="إغلاق">×</button>' +
      '</div>';
    card.onclick = e => {
      const o = e.target.closest('[data-o]');
      if (o) { hideOffer(id, true); (o.dataset.o === 'all' ? runAll : run)(); return; }
      if (e.target.closest('.ocX')) hideOffer(id, true);
    };
    document.body.append(card);
    offerTimer = setTimeout(() => hideOffer(id, true), 12000);
  }
  /* شارة صغيرة تحت على الشمال: تفضل موجودة بعد ما يقفل البطاقة، عشان يقدر يشغّل OCR وقت ما يحب */
  async function syncChip() {
    const chip = $('ocrChip');
    if (gestureBusy()) return;
    const reading = document.body.classList.contains('reading');
    const hasText = ((($('pagetext') || {}).value || '').trim().length > 20);
    if (!reading || hasText || $('ocrOffer')) { if (chip) chip.remove(); return; }
    const id = await fileId();
    if (!id || !get('ocrOffered:' + id) || get(storeKey(id, pageNo()))) { if (chip) chip.remove(); return; }
    if (chip) return;
    const b = document.createElement('button');
    b.id = 'ocrChip';
    b.type = 'button';
    b.textContent = 'OCR';
    b.title = 'استخراج نص الصفحة بالـOCR';
    b.onclick = async () => {
      const n = await fileId();
      if (!n) return;
      showOffer(n, totalPages());
    };
    document.body.append(b);
  }

  /* لو خرج من الملف والورقة لسه مفتوحة، نقفلها ونرجّع الفرصة لو فتح الملف تاني */
  function watchLeave() {
    if (window.__ocrLeaveWatch) return;
    window.__ocrLeaveWatch = true;
    const check = () => {
      const box = $('ocrOffer');
      if (!document.body.classList.contains('reading')) {
        if (box) box.remove();
        offeredFor = '';
        syncChip();
      }
    };
    new MutationObserver(check).observe(document.body, {attributes: true, attributeFilter: ['class']});
    document.addEventListener('click', e => {
      const t = e.target;
      if (t && t.closest && t.closest('#back')) setTimeout(check, 400);
    }, true);
  }

  /* بطاقة صغيرة + شارة OCR — مش شاشة كاملة، ومفيش خلفية بتمنع اللمس */
  const offerCss = document.createElement('style');
  offerCss.textContent = `#ocrOffer{position:fixed;z-index:126;inset-inline:8px;bottom:120px;margin:0 auto;max-width:420px;
    background:var(--surface,#fff);border:1px solid var(--line,#e2e8f2);border-radius:16px;padding:10px 12px;
    box-shadow:0 10px 26px rgba(8,12,22,.22);font:600 13px/1.3 system-ui;direction:rtl}
  #ocrOffer .ocT{color:#3c4a5c;padding:2px 2px 8px}
  #ocrOffer .ocB{display:flex;gap:8px;align-items:center}
  #ocrOffer button{border:0;border-radius:11px;padding:10px 12px;font:inherit;background:#eef1f7;color:#142638;flex:1}
  #ocrOffer button[data-o="all"]{background:#315de7;color:#fff}
  #ocrOffer .ocX{flex:0 0 auto;background:transparent;color:#5b6b7f;font-size:17px;padding:6px 8px}
  #ocrChip{position:fixed;z-index:125;inset-inline-end:8px;bottom:84px;border:1px solid var(--line,#e2e8f2);
    background:rgba(255,255,255,.94);color:#4a5a6e;border-radius:999px;padding:4px 10px;
    font:800 10.5px system-ui;letter-spacing:.4px;box-shadow:0 4px 12px rgba(8,12,22,.12);opacity:.92}
  body:not(.reading) #ocrChip{display:none!important}
  body.tools #ocrChip{display:none!important}`;
  document.head.append(offerCss);

  const titleEl = $('title');
  if (titleEl && titleEl.parentNode) new MutationObserver(() => { offerForScanned(); }).observe(titleEl, { childList: true, characterData: true, subtree: true });

  watchPage();
  watchLeave();
  setTimeout(syncChip, 2500);
  document.addEventListener('click', e => { const t = e.target; if (t && t.closest && t.closest('#back')) setTimeout(syncChip, 500); }, true);
  window.__sha3rawyOcr = { run, runAll, offerForScanned, showOffer, syncChip, _pp: { enhance: preprocess, binary: preprocessBinary } };
})();
