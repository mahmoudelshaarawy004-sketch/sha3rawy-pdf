/* sha3rawy PDF - translation that actually runs.
   Loaded by file-guard.js so the big app file stays untouched.
   Free, key-less endpoints only: Google gtx first, MyMemory as a fallback.
   No native dialogs anywhere: every tap shows something, and every failure
   shows a short Egyptian-Arabic line instead of doing nothing. */
(function () {
  'use strict';
  if (window.__sha3rawyTranslate) return;
  window.__sha3rawyTranslate = true;

  var ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  var CHUNK = 900;
  var seq = 0;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el && typeof el.value === 'string' ? el.value : ''; }
  function norm(s) { try { return String(s).normalize('NFKC'); } catch (e) { return String(s); } }
  function hasArabic(s) { return ARABIC.test(s || ''); }
  function langName(c) { return c === 'ar' ? 'عربي' : c === 'en' ? 'إنجليزي' : (c === 'la' ? 'لاتيني' : String(c || '')); }
  function offline() { return navigator.onLine === false; }

  var MSG = {
    offline: 'مفيش اتصال بالإنترنت دلوقتي. الترجمة محتاجة نت، لكن القراءة والقاموس والملاحظات شغالين عادي.',
    fail: 'خدمة الترجمة المجانية مش بترد دلوقتي. جرّب تاني بعد شوية.',
    emptyTerm: 'اكتب مصطلح في الخانة أو حدد جملة من الصفحة الأول، وبعدها اضغط ترجمة.',
    emptyPage: 'الصفحة دي صورة من غير نص، فمفيش حاجة أترجمها. اضغط OCR الأول عشان التطبيق يقرا الكلام، وبعد كده اضغط ترجمة.',
    noDoc: 'افتح ملف PDF الأول وبعدها اضغط ترجمة الصفحة.',
    noSelection: 'حدد كلمة أو جملة من الصفحة الأول، وبعدها اضغط ترجمة.',
    noconsent: 'الترجمة محتاجة موافقتك على إرسال النص لخدمة الترجمة الخارجية — اضغط ترجمة تاني ووافق.'
  };

  /* ---------- the result panel ---------- */

  var panel = null;
  function ensurePanel() {
    if (panel && panel.root && panel.root.isConnected) return panel;
    if (!document.body) return null;
    var css = document.createElement('style');
    css.textContent = [
      '#trxPanel{position:fixed;left:8px;right:8px;bottom:16px;z-index:80;max-height:58vh;display:flex;flex-direction:column;',
      'background:#fff;color:#17243b;border:1px solid #8893aa45;border-radius:18px;box-shadow:0 18px 50px #11152b40;',
      'font-family:system-ui,-apple-system,"Segoe UI",sans-serif;direction:rtl;overflow:hidden}',
      '#trxPanel[hidden]{display:none}',
      '#trxPanel .trxHead{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;border-bottom:1px solid #e6eaf2}',
      '#trxPanel .trxHead b{font-size:14px;font-weight:700}',
      '#trxPanel .trxHead span{display:flex;gap:6px}',
      '#trxPanel button{border:1px solid #d5dbe8;background:#f5f7fb;color:#17243b;border-radius:10px;padding:6px 12px;font-size:13px;font-family:inherit}',
      '#trxPanel .trxBody{padding:12px 14px;overflow:auto;white-space:pre-wrap;word-break:break-word;line-height:1.75;font-size:15px}',
      '#trxPanel .trxNote{padding:0 14px 14px;font-size:12px;color:#64748b;line-height:1.6}',
      '#trxPanel.trxErr .trxBody{color:#a3341f}'
    ].join('');
    var root = document.createElement('div');
    root.id = 'trxPanel';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'الترجمة');
    root.innerHTML = '<div class="trxHead"><b id="trxTitle">ترجمة</b><span><button type="button" id="trxCopy">نسخ</button><button type="button" id="trxClose">إغلاق ✕</button></span></div>' +
      '<div class="trxBody" id="trxBody" dir="auto"></div><div class="trxNote" id="trxNote"></div>';
    document.head.append(css);
    document.body.append(root);
    $('trxClose').onclick = function () { root.hidden = true; };
    $('trxCopy').onclick = function () {
      var text = $('trxBody').textContent || '';
      var done = function (ok) { $('trxNote').textContent = ok ? 'تم نسخ الترجمة.' : 'النسخ مش متاح في المتصفح ده.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      else done(false);
    };
    panel = { root: root, title: $('trxTitle'), body: $('trxBody'), note: $('trxNote') };
    return panel;
  }

  function show(title, text, note, isError) {
    var p = ensurePanel();
    if (!p) return;
    p.title.textContent = title;
    p.body.textContent = text || '';
    p.note.textContent = note || '';
    p.root.classList.toggle('trxErr', !!isError);
    p.root.hidden = false;
    p.body.scrollTop = 0;
  }

  /* ---------- translation core ---------- */

  function chunk(text) {
    var out = [], cur = '';
    String(text).split(/\s+/).forEach(function (w) {
      if (!w) return;
      if (cur && cur.length + 1 + w.length > CHUNK) { out.push(cur); cur = w; }
      else cur = cur ? cur + ' ' + w : w;
    });
    if (cur) out.push(cur);
    return out;
  }

  function gtx(q, sl, tl) {
    var url = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' + encodeURIComponent(sl) +
      '&tl=' + encodeURIComponent(tl) + '&q=' + encodeURIComponent(q);
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('gtx HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      if (!j || !j[0] || !j[0].length) throw new Error('gtx empty');
      var s = j[0].map(function (seg) { return seg && seg[0] ? seg[0] : ''; }).join('');
      if (!s.trim()) throw new Error('gtx empty');
      return norm(s);
    });
  }

  function mymemory(q, sl, tl) {
    var url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(q) + '&langpair=' + encodeURIComponent(sl) + '|' + encodeURIComponent(tl);
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('mymemory HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      if (Number(j && j.responseStatus) !== 200) throw new Error((j && j.responseDetails) || 'mymemory refused');
      var s = j.responseData && j.responseData.translatedText;
      if (!s || !s.trim()) throw new Error('mymemory empty');
      return norm(s);
    });
  }

  function one(q, sl, tl) {
    return gtx(q, sl, tl).catch(function () { return mymemory(q, sl, tl); });
  }

  /* الموافقة على إرسال النص لخدمة ترجمة خارجية: مرة واحدة، وبتتخزن مع نفس مفتاح
     التطبيق الأساسي. قبل كده الموديول ده كان بيبعت النص على طول من غير ما يسأل. */
  var CONSENT_KEY = 'translationConsent';
  var consentPromise = null;
  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function ensureConsent() {
    if (lsGet(CONSENT_KEY)) return Promise.resolve(true);
    if (consentPromise) return consentPromise;
    var ask = 'الترجمة بتبعت النص المحدد لخدمة ترجمة على الإنترنت (MyMemory أو Google) — ومش بتبعت أي حاجة تانية. نكمّل؟';
    var p = (window.__sha3rawyConfirm ? window.__sha3rawyConfirm(ask, 'ترجم', { safe: true })
      : Promise.resolve(window.confirm(ask)));
    consentPromise = p.then(function (ok) {
      consentPromise = null;
      if (ok) lsSet(CONSENT_KEY, '1');
      return !!ok;
    }, function () { consentPromise = null; return false; });
    return consentPromise;
  }

  function run(text, fromSel, toSel) {
    return new Promise(function (resolve, reject) {
      text = norm(text || '').trim();
      if (!text) { reject({ code: 'empty' }); return; }
      if (offline()) { reject({ code: 'offline' }); return; }
      ensureConsent().then(function (ok) {
        if (!ok) { reject({ code: 'noconsent' }); return; }
        runNow(text, fromSel, toSel, resolve, reject);
      });
    });
  }

  function runNow(text, fromSel, toSel, resolve, reject) {
    var ar = hasArabic(text);
    var src = (fromSel && fromSel !== 'auto') ? fromSel : (ar ? 'ar' : 'en');
    var dst = toSel || (src === 'ar' ? 'en' : 'ar');
    /* the picked direction must actually be a translation, not an echo */
    if (src === 'en' && ar) { src = 'ar'; dst = 'en'; }
    if (src === 'ar' && !ar) { src = 'en'; dst = 'ar'; }
    if (src === dst) { dst = src === 'ar' ? 'en' : 'ar'; }
    var parts = chunk(text), out = [], i = 0;
    (function next() {
      if (i >= parts.length) { resolve({ text: out.join('\n'), from: src, to: dst }); return; }
      one(parts[i], src, dst).then(function (t) { out.push(t); i++; next(); }, function (err) {
        reject({ code: 'fail', error: err });
      });
    })();
  }

  function message(e) {
    if (e && e.code === 'offline') return MSG.offline;
    if (e && e.code === 'empty') return MSG.emptyTerm;
    if (e && e.code === 'noconsent') return MSG.noconsent;
    return MSG.fail;
  }

  function docOpen() {
    var p = $('page');
    return !!(p && /\d+\s*\/\s*\d+/.test(p.textContent || ''));
  }

  /* The page's own text. The app fills #pagetext from the PDF text layer;
     if that is empty, read whatever text layer is on screen (a slide deck
     opened natively exposes its slide text the same way). */
  function readPageText() {
    var t = val('pagetext').trim();
    if (t) return t;
    var nodes = document.querySelectorAll('#viewport .textLayer span, #layer span, [data-slide-text]');
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var s = (nodes[i].textContent || '').trim();
      if (s) out.push(s);
    }
    return out.join(' ').trim();
  }

  /* ---------- page translation ---------- */

  function pageTitle() {
    var m = (($('page') && $('page').textContent) || '').match(/(\d+)\s*\/\s*(\d+)/);
    return m ? ('ترجمة الصفحة ' + m[1] + ' من ' + m[2]) : 'ترجمة الصفحة';
  }

  function translatePage() {
    var pageText = readPageText();
    var label = pageTitle();
    if (!pageText) {
      if (!docOpen()) { show(label, MSG.noDoc, '', true); return; }
      show(label, MSG.emptyPage, '', true);
      return;
    }
    var mine = ++seq;
    show(label, 'جاري الترجمة…', '', false);
    run(pageText, 'auto', '').then(function (r) {
      if (mine !== seq) return;
      show(label, r.text, 'ترجمة آلية (' + langName(r.from) + ' ← ' + langName(r.to) + ') من خدمة ترجمة مجانية على الإنترنت؛ راجع المصطلحات الطبية.', false);
    }, function (e) {
      if (mine !== seq) return;
      show(label, message(e), '', true);
    });
  }

  function addToolbarButton() {
    if ($('trxPage')) return;
    var ocr = $('ocr');
    if (!ocr || !ocr.parentNode) return;
    var b = document.createElement('button');
    b.id = 'trxPage';
    b.type = 'button';
    b.title = 'ترجمة الصفحة';
    b.setAttribute('aria-label', 'ترجمة الصفحة');
    b.textContent = 'ترجمة';
    b.style.fontSize = '10px';
    b.onclick = function (ev) { ev.preventDefault(); translatePage(); };
    ocr.insertAdjacentElement('afterend', b);
  }

  /* ---------- the study-panel button ---------- */

  function wireStudy() {
    var btn = $('translate');
    if (!btn || btn.dataset.trx) return;
    var orig = btn.onclick;
    btn.dataset.trx = '1';
    btn.onclick = function (ev) {
      var from = val('source'), to = val('target');
      if (from === 'la' || to === 'la') { if (orig) return orig.call(btn, ev); return; }
      var term = val('term').trim();
      var box = $('result');
      if (!term) {
        if (readPageText() || docOpen()) { translatePage(); return; }
        if (box) { box.textContent = MSG.emptyTerm; }
        return;
      }
      var mine = ++seq;
      if (box) { box.textContent = 'جاري الترجمة…'; }
      run(term, from, to).then(function (r) {
        if (mine !== seq || !box) return;
        box.textContent = r.text + '\n\nترجمة آلية (' + langName(r.from) + ' ← ' + langName(r.to) + ')؛ راجع المصطلحات الطبية.';
      }, function (e) {
        if (mine !== seq || !box) return;
        box.textContent = message(e);
      });
    };
  }

  /* ---------- the selection popup ---------- */

  function selectionText() {
    var s = '';
    try { s = String(window.getSelection() || '').trim(); } catch (e) {}
    if (s) return s;
    var t = val('term').trim();
    if (t) return t;
    var sel = $('selected');
    return sel ? (sel.textContent || '').trim() : '';
  }

  function placePopup() {
    var pop = $('popup');
    if (!pop) return;
    pop.hidden = false;
    var r = null;
    try { var s = window.getSelection(); if (s && s.rangeCount) r = s.getRangeAt(0).getBoundingClientRect(); } catch (e) {}
    if (!r || (!r.width && !r.height)) {
      var t = $('term');
      r = t ? t.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, bottom: innerHeight / 2, width: 0 };
    }
    var w = pop.offsetWidth, h = pop.offsetHeight;
    pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + (r.width - w) / 2)) + 'px';
    pop.style.top = Math.max(8, Math.min(innerHeight - h - 8, r.top > h + 16 ? r.top - h - 10 : r.bottom + 10)) + 'px';
  }

  function popupTranslate() {
    var ctx = $('context');
    if (ctx) ctx.hidden = true;
    var text = selectionText();
    var from = val('popFrom'), to = val('popTo');
    var box = $('popResult');
    if ($('popTitle')) $('popTitle').textContent = 'الترجمة';
    if ($('selected')) $('selected').textContent = text;
    if (box) { box.dir = 'auto'; box.textContent = ''; }
    placePopup();
    if (!text) { if (box) box.textContent = MSG.noSelection; return; }
    var mine = ++seq;
    if (box) box.textContent = 'جاري الترجمة…';
    run(text, from, to).then(function (r) {
      if (mine !== seq || !box) return;
      box.textContent = r.text + '\n\nترجمة آلية (' + langName(r.from) + ' ← ' + langName(r.to) + ')؛ راجع المصطلحات الطبية.';
    }, function (e) {
      if (mine !== seq || !box) return;
      box.textContent = message(e);
    });
  }

  function wirePopup() {
    var btn = $('quickTranslate');
    if (btn && !btn.dataset.trx) {
      var orig = btn.onclick;
      btn.dataset.trx = '1';
      btn.onclick = function (ev) {
        var from = val('popFrom'), to = val('popTo');
        if (from === 'la' || to === 'la') { if (orig) return orig.call(btn, ev); return; }
        ev.preventDefault();
        popupTranslate();
      };
    }
    var retry = $('popRetry');
    if (retry && !retry.dataset.trx) {
      retry.dataset.trx = '1';
      retry.onclick = function (ev) { ev.preventDefault(); popupTranslate(); };
    }
  }

  /* ---------- boot: wait for the app's own handlers ---------- */

  var tries = 0;
  (function boot() {
    addToolbarButton();
    var t = $('translate'), q = $('quickTranslate');
    var ready = t && q && t.onclick && q.onclick;
    if (!ready && ++tries < 40) { setTimeout(boot, 250); return; }
    wireStudy();
    wirePopup();
  })();
})();
