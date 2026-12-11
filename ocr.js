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

  window.__sha3rawyOcr = { run };
})();
