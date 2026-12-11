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
    return 'ara+eng';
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
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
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
    };
    const el = $('page');
    if (el && el.parentNode) new MutationObserver(tick).observe(el, { childList: true, characterData: true, subtree: true });
    setInterval(tick, 1500);
    tick();
  }

  async function run() {
    const canvas = $('canvas');
    if (!canvas) { say('افتح صفحة الأول'); return; }
    if (window.__ocrBusy) return;
    window.__ocrBusy = true;
    let worker = null;
    try {
      const close = document.querySelector('#uiSheet .uiSheetClose');
      if (close) close.click();
      say('بجهّز OCR…');
      await loadLib();
      const lang = pickLang();
      worker = await Tesseract.createWorker(lang, 1, {
        logger: m => {
          if (!m || !m.status) return;
          const pct = Math.round((m.progress || 0) * 100);
          const label = m.status.indexOf('recognizing') === 0 ? 'بقرا الصفحة'
            : m.status.indexOf('language') === 0 ? 'بنزّل اللغة'
            : m.status.indexOf('initializing') === 0 ? 'بجهّز المحرّك' : 'بجهّز OCR';
          say(label + '… ' + pct + '%');
        }
      });
      const out = await worker.recognize(canvas);
      const text = String((out && out.data && out.data.text) || '').trim();
      if (!text) { say('مفيش نص واضح في الصفحة دي'); return; }
      const pt = $('pagetext');
      if (pt) pt.value = text;
      const term = $('term');
      if (term) term.value = text.slice(0, 300);
      const id = await fileId(), pg = pageNo();
      if (id && pg) put(storeKey(id, pg), text);
      say('خلص الـOCR — راجع النص');
    } catch (e) {
      say('مش قادر أشغّل OCR: ' + (e && e.message ? e.message : 'حاول تاني'));
    } finally {
      window.__ocrBusy = false;
      try { if (worker) await worker.terminate(); } catch (e) {}
    }
  }

  document.addEventListener('click', e => {
    const t = e.target;
    if (!t || !t.closest) return;
    if (!t.closest('#ocr')) return;
    e.preventDefault();
    e.stopPropagation();
    run();
  }, true);

  watchPage();
  window.__sha3rawyOcr = { run };
})();
