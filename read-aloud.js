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

  function langOf(s) { return AR.test(s || '') ? 'ar-EG' : 'en-US'; }

  function voiceFor(lang) {
    let voices = [];
    try { voices = synth.getVoices() || []; } catch (e) { voices = []; }
    const pre = lang.slice(0, 2).toLowerCase();
    return voices.find(v => (v.lang || '').toLowerCase() === lang.toLowerCase())
      || voices.find(v => (v.lang || '').toLowerCase().startsWith(pre))
      || null;
  }

  function sentences(text) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const parts = clean.match(/[^.!?؟\n]+[.!?؟]*/g) || [clean];
    const out = [];
    let carry = '';
    for (const raw of parts) {
      const s = raw.trim();
      if (!s || s.length < 2) continue;
      /* أرقام التعداد لوحدها ("1." / "2)") تروح مع الجملة اللي بعدها */
      if (/^\d{1,2}[.)]?$/.test(s)) { carry += s + ' '; continue; }
      out.push((carry + s).trim());
      carry = '';
    }
    if (carry.trim()) out.push(carry.trim());
    return out;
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
    try { synth.cancel(); } catch (e) {}
    utt = null; active = false; paused = false; queue = []; idx = 0;
    paint();
    if (msg) say(msg);
  }

  function next(i) {
    idx = i;
    if (!active) return;
    if (i >= queue.length) { stop('خلصت الصفحة / End of page'); return; }
    const u = new SpeechSynthesisUtterance(queue[i]);
    u.lang = langOf(queue[i]);
    const v = voiceFor(u.lang);
    if (v) u.voice = v;
    u.rate = 1;
    u.onend = () => { if (active && !paused) next(i + 1); };
    u.onerror = e => {
      const err = e && e.error;
      if (err === 'interrupted' || err === 'canceled') return;
      if (active && !paused) next(i + 1);
    };
    utt = u;
    try { synth.speak(u); } catch (e) { stop('مش قادر أشغّل الصوت هنا'); return; }
    say('قراءة ' + (i + 1) + '/' + queue.length, queue[i].slice(0, 42));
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

  function start() {
    const text = readable(($('pagetext') && $('pagetext').value) || ($('term') && $('term').value) || '');
    const list = sentences(text);
    if (!list.length) { say('مفيش نص في الصفحة دي أقراه'); return; }
    queue = list; idx = 0; active = true; paused = false;
    sourcePage = ($('page') && $('page').textContent) || '';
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
})();
