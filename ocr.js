/* OCR: بيقرا نص الصفحة اللي معندهاش نص (صورة أو سكان) ويكتبه في الصفحة
   عشان البحث والقراءة يشتغلوا عليها. بيوريك نسبة التقدم. */
(() => {
  const $ = id => document.getElementById(id);
  const CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
  const AR = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const LAT = /[A-Za-z]/;
  const say = t => { const s = $('status'); if (s) s.textContent = t; };

  const css = document.createElement('style');
  css.textContent = `#ocrBtn{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;border:0;background:var(--accent-soft,#eef1f7);color:var(--ink)}`;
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

  function mount() {
    if ($('ocrBtn')) return;
    const host = $('uiHeadRest') || document.querySelector('#reader .readerhead');
    if (!host) return;
    const b = document.createElement('button');
    b.id = 'ocrBtn';
    b.type = 'button';
    b.title = 'OCR — استخراج نص الصفحة';
    b.setAttribute('aria-label', 'OCR');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:20px;height:20px"><path d="M4 8V5h4M20 8V5h-4M4 16v3h4M20 16v3h-4"/><path d="M8 12h8M8 15h5"/></svg>';
    b.onclick = run;
    host.insertBefore(b, host.firstChild);
  }

  mount();
  document.addEventListener('DOMContentLoaded', mount);
  setTimeout(mount, 1700);
  window.__sha3rawyOcr = { run };
})();
