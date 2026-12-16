/* قراءة الصفحة بصوت عالٍ: زرار في شريط القارئ بيقرأ نص الصفحة الحالية
   (#pagetext) جملة جملة، مع إيقاف مؤقت وإيقاف نهائي. ملف منفصل عشان
   التطبيق يفضل خفيف. */
(() => {
  const $ = id => document.getElementById(id);
  const synth = window.speechSynthesis;
  if (!synth || !window.SpeechSynthesisUtterance) return;

  const AR = /[\u0600-\u06FF]/;
  let queue = [], idx = 0, paused = false, active = false, utt = null, sourcePage = '';

  const statusEl = () => $('status');
  const say = (text, sub) => {
    const el = statusEl();
    if (el) el.textContent = sub ? text + ' · ' + sub : text;
  };

  /* ---------- الأصوات ---------- */
  /* كروم بيحمّل قائمة الأصوات بعد وقت، وأول نداء بيرجع فاضي. قبل كده كنا بنختار
     من قائمة فاضية فالصوت يبقى null والمتصفح يقرا العربي بصوت إنجليزي. */
  let voicesPromise = null;
  function loadVoices(waitMs) {
    if (voicesPromise) return voicesPromise;
    voicesPromise = new Promise(resolve => {
      const now = () => { try { return synth.getVoices() || []; } catch (e) { return []; } };
      let list = now();
      if (list.length) { resolve(list); return; }
      let done = false;
      const finish = () => { if (done) return; done = true; resolve(now()); };
      try { synth.addEventListener('voiceschanged', finish, { once: true }); } catch (e) {}
      const t0 = Date.now();
      const tick = () => {
        if (done) return;
        const l = now();
        if (l.length || Date.now() - t0 > (waitMs || 1600)) { finish(); return; }
        setTimeout(tick, 120);
      };
      setTimeout(tick, 120);
    });
    return voicesPromise;
  }

  function isAr(v) { return /^ar\b|^ar[-_]/i.test((v && v.lang) || ''); }
  function isEn(v) { return /^en\b|^en[-_]/i.test((v && v.lang) || ''); }

  /* الترتيب: ar-EG بالاسم أو بالكود، وبعده ar-SA، وبعده أي عربي.
     الأصوات اللي بتبقى "ar" من غير منطقة بتتقبل كآخر حل. */
  function pickAr(voices) {
    const ar = voices.filter(isAr);
    if (!ar.length) return null;
    const norm = v => String(v.lang || '').toLowerCase().replace('_', '-');
    const byName = ar.find(v => /egypt|مصر/i.test(v.name || ''));
    if (byName) return byName;
    const eg = ar.find(v => norm(v) === 'ar-eg');
    if (eg) return eg;
    const sa = ar.find(v => norm(v) === 'ar-sa');
    if (sa) return sa;
    return ar[0];
  }
  function pickEn(voices) {
    const en = voices.filter(isEn);
    if (!en.length) return null;
    const norm = v => String(v.lang || '').toLowerCase().replace('_', '-');
    return en.find(v => norm(v) === 'en-us') || en.find(v => norm(v) === 'en-gb') || en[0];
  }

  /* الإيقاع: العربي أهدى شوية من الإنجليزي عشان الحروف تبان */
  const RATE = { ar: 0.92, en: 1 };
  function rateFor(lang) { return /^ar/i.test(lang) ? RATE.ar : RATE.en; }


  function splitLong(s, max) {
    max = max || 180;
    if (s.length <= max) return [s];
    /* نقسم عند الفاصلة/الفاصلة المنقوطة عشان كل جملة تبقى قصيرة وواضحة */
    const chunks = s.replace(/([،؛:])\s*/g, '$1\u0001').split('\u0001').filter(x => x.trim());
    const out = [];
    let cur = '';
    for (const c of chunks) {
      if (!cur) { cur = c; continue; }
      if ((cur + ' ' + c).length <= max) { cur += ' ' + c; continue; }
      out.push(cur.trim()); cur = c;
    }
    if (cur.trim()) out.push(cur.trim());
    const final = [];
    for (const c of out) {
      if (c.length <= max) { final.push(c); continue; }
      let rest = c;
      while (rest.length > max) {
        let cut = rest.lastIndexOf(' ', max);
        if (cut < max * 0.6) cut = max;
        final.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trim();
      }
      if (rest) final.push(rest);
    }
    return final;
  }

  /* جملة فيها عربي وإنجليزي مع بعض: بنفصل الجزء الإنجليزي لوحده عشان يتقرا بصوت
     إنجليزي، بدل ما الصوت العربي ينطقه حرف حرف ويكسر الكلام. */
  function splitMixed(s) {
    if (!/[A-Za-z]/.test(s) || !AR.test(s)) return [s];
    const tokens = s.split(/\s+/);
    const typeOf = t => AR.test(t) ? 'ar' : (/[A-Za-z]/.test(t) ? 'en' : 'neutral');
    const groups = [];
    let cur = [], curType = null;
    for (const t of tokens) {
      const ty = typeOf(t);
      if (ty === 'neutral') { cur.push(t); continue; }
      if (curType === null || ty === curType) { curType = ty; cur.push(t); continue; }
      groups.push({ type: curType, text: cur.join(' ') });
      cur = [t]; curType = ty;
    }
    if (cur.length) groups.push({ type: curType, text: cur.join(' ') });
    /* منقسمش كلمة إنجليزية واحدة بين قوسين: الصوت العربي بينطقها مقبولة،
       والتقسيم بيعمل وقفة غريبة في نص الجملة */
    const worthSplitting = groups.some(g => {
      if (g.type !== 'en') return false;
      const words = g.text.trim().split(/\s+/);
      if (words.length >= 2) return true;
      return g.text.trim().length >= 8 && !/^[\(\[].*[\)\]]$/.test(g.text.trim());
    });
    if (!worthSplitting) return [s];
    const merged = [];
    for (const g of groups) {
      const prev = merged[merged.length - 1];
      if (prev && g.text.replace(/\s/g, '').length < 3) { prev.text = (prev.text + ' ' + g.text).trim(); continue; }
      merged.push({ type: g.type, text: g.text.trim() });
    }
    return merged.map(g => g.text).filter(Boolean);
  }

  function sentences(text) {
    const clean = String(text || '')
      .replace(/[\u200e\u200f\u202a-\u202e]/g, '')
      .replace(/[•·▪●◦]/g, ' ')
      .replace(/[–—]/g, '، ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return [];
    const parts = clean.match(/[^.!?؟\n]+[.!?؟]*/g) || [clean];
    const out = [];
    let carry = '';
    for (const raw of parts) {
      let s = raw.trim();
      if (!s || s.length < 2) continue;
      /* أرقام التعداد لوحدها ("1." / "2)") تروح مع الجملة اللي بعدها */
      if (/^\d{1,2}[.)]?$/.test(s)) { carry += s + ' '; continue; }
      s = (carry + s).trim();
      carry = '';
      /* سطر أرقام أو رموز لوحده (رقم صفحة مثلاً) مش بنقراه */
      if (/^[\d\s.,،٪%()\-–—/]+$/.test(s)) continue;
      for (const piece of splitLong(s)) {
        for (const part of splitMixed(piece)) out.push(part);
      }
    }
    if (carry.trim()) out.push(carry.trim());
    return out.filter(Boolean);
  }

  function paint() {
    const b = $('raBtn'), s = $('raStop');
    if (!b) return;
    b.setAttribute('aria-pressed', active && !paused ? 'true' : 'false');
    b.title = !active ? 'قراءة الصفحة بصوت عالٍ' : (paused ? 'تكملة القراءة' : 'إيقاف مؤقت');
    b.innerHTML = !active || paused
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 8.5a4.5 4.5 0 0 1 0 7"/><path d="M19.5 6a8 8 0 0 1 0 12"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 5v14M15 5v14"/></svg>';
    /* display مش hidden: قاعدة .readerhead button{display:grid} بتتغلب على [hidden] */
    if (s) s.style.display = active ? '' : 'none';
  }

  function stop(msg) {
    clearInterval(keepAlive); keepAlive = null;
    try { synth.cancel(); } catch (e) {}
    utt = null; active = false; paused = false; queue = []; idx = 0;
    paint();
    if (msg) say(msg);
  }

  let voicesCache = [];
  function next(i) {
    idx = i;
    if (!active) return;
    if (i >= queue.length) { stop('خلصت الصفحة / End of page'); return; }
    const text = queue[i];
    const arabic = AR.test(text);
    const lang = arabic ? 'ar-EG' : 'en-US';
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const v = arabic ? pickAr(voicesCache) : pickEn(voicesCache);
    if (v) { try { u.voice = v; } catch (e) {} if (v.lang) u.lang = v.lang; }
    u.rate = rateFor(lang);
    u.pitch = 1;
    u.onend = () => { if (active && !paused) next(i + 1); };
    u.onerror = e => {
      const err = e && e.error;
      if (err === 'interrupted' || err === 'canceled') return;
      if (active && !paused) next(i + 1);
    };
    utt = u;
    try { synth.speak(u); } catch (e) { stop('مش قادر أشغّل الصوت هنا'); return; }
    say('قراءة ' + (i + 1) + '/' + queue.length, text.slice(0, 42));
    paint();
  }

  /* النص العربي بيطلع مقلوب ومفصول، فبنعيد تركيبه قبل القراءة */
  const looksMangled = t => /[\uFE70-\uFEFF]/.test(t) ||
    ((t || '').match(/\s/g) || []).length > (t || '').replace(/\s/g, '').length * 0.5;
  const readable = t => {
    try {
      const ar = window.__sha3rawyAr;
      if (ar && ar.unmangle && /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(t || '') && looksMangled(t)) {
        return ar.unmangle(t);
      }
    } catch (e) {}
    return t;
  };

  let keepAlive = null;
  async function start() {
    const text = readable(($('pagetext') && $('pagetext').value) || ($('term') && $('term').value) || '');
    const list = sentences(text);
    if (!list.length) { say('مفيش نص في الصفحة دي أقراه'); return; }
    /* آيفون بيقفل محرّك الصوت لو أول نداء مش جوه اللمسة نفسها — بنفتحه بكلمة فاضية */
    try {
      const unlock = new SpeechSynthesisUtterance(' ');
      unlock.volume = 0;
      synth.speak(unlock);
      synth.cancel();
    } catch (e) {}
    say('بجهّز الصوت…', '');
    /* على أندرويد الأصوات بتحمّل بعد وقت: بنستناها بدل ما نختار من قائمة فاضية */
    voicesCache = await loadVoices(1200);
    const arabic = list.some(s => AR.test(s));
    if (arabic && !pickAr(voicesCache)) {
      say('مفيش صوت عربي على الجهاز ده — القراءة بالعربي محتاجة صوت عربي. ثبّته من إعدادات الجهاز (اللغة ← تحويل النص لكلام / Text-to-speech) وبعدها جرّب تاني. مش هقرا العربي بصوت إنجليزي عشان ما يتنطقش غلط.', '');
      active = false; paint();
      return;
    }
    queue = list; idx = 0; active = true; paused = false;
    sourcePage = ($('page') && $('page').textContent) || '';
    const v = arabic ? pickAr(voicesCache) : pickEn(voicesCache);
    if (v) say('قراءة بصوت ' + (v.name || '') + ' (' + (v.lang || '') + ')', '');
    /* كروم بيفصل الصوت بعد شوية في القراءة الطويلة؛ بنخليه صاحي */
    clearInterval(keepAlive);
    keepAlive = setInterval(() => { if (active && !paused) { try { synth.resume(); } catch (e) {} } }, 8000);
    next(0);
  }

  function toggle() {
    if (!active) return start();
    if (paused) { paused = false; next(idx); return; }
    paused = true;
    try { synth.cancel(); } catch (e) {}
    say('وقفت مؤقتاً — اضغط تاني عشان تكمل', '');
    paint();
  }

  function mount() {
    const head = document.querySelector('.readerhead');
    if (!head || $('raBtn')) return;
    const b = document.createElement('button');
    b.id = 'raBtn';
    b.type = 'button';
    b.setAttribute('aria-label', 'قراءة الصفحة بصوت عالٍ');
    b.onclick = toggle;
    const s = document.createElement('button');
    s.id = 'raStop';
    s.type = 'button';
    s.style.display = 'none';
    s.setAttribute('aria-label', 'إيقاف القراءة');
    s.title = 'إيقاف القراءة';
    s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    s.onclick = () => stop('وقفت القراءة');
    const anchor = $('focus') || null;
    head.insertBefore(b, anchor);
    head.insertBefore(s, anchor);
    paint();
  }

  mount();
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', mount);

  /* الصفحة اتغيرت أثناء القراءة: نوقف عشان ما نقراش نص صفحة تانية */
  const pageEl = () => $('page');
  let watchTimer = setInterval(() => {
    const p = pageEl();
    if (!p) return;
    if (p.dataset.raWired) return;
    p.dataset.raWired = '1';
    new MutationObserver(() => {
      if (active && p.textContent !== sourcePage) stop('اتوقفت — الصفحة اتغيرت');
    }).observe(p, {childList: true, characterData: true, subtree: true});
    clearInterval(watchTimer);
  }, 500);

  try { synth.addEventListener('voiceschanged', () => {}); } catch (e) {}

  /* للاختبار: تقسيم النص واختيار الصوت من غير ما نشغّل صوت فعلاً */
  window.__sha3rawyRead = { sentences, splitMixed, pickAr, pickEn, rateFor, loadVoices, state: () => ({ active, idx, queue }) };
})();
