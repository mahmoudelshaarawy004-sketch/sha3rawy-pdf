/* sha3rawy: الترجمة بالمحدِّد — تضغط أيقونة الترجمة فتفتح وضع اختيار فاضي،
   تمسح بإصبعك على الجزء اللي عايزه، وما بيتترجمش غير الجزء ده.
   (قبل كده كانت بتترجم الصفحة كلها على طول.) */
(() => {
  const $ = id => document.getElementById(id);
  let arming = false, start = null, overlay = null;

  const css = document.createElement('style');
  css.textContent = `
  #stHint{position:fixed;z-index:118;inset-inline:12px;top:calc(8px + env(safe-area-inset-top));display:none;align-items:center;gap:10px;
    background:var(--ink,#142638);color:#fff;border-radius:14px;padding:10px 12px;font:700 13px/1.4 var(--font,system-ui);
    box-shadow:0 10px 26px rgba(8,12,22,.3)}
  #stHint.on{display:flex}
  #stHint span{flex:1}
  #stHint button{border:0;border-radius:9px;padding:7px 11px;font:700 12.5px var(--font,system-ui);background:rgba(255,255,255,.16);color:#fff}
  body.stPick .textLayer,body.stPick .textLayer *{user-select:text !important;-webkit-user-select:text !important;pointer-events:auto !important}
  body.stPick #sheet,body.stPick .cp{cursor:text}
  body.stPick .textLayer{touch-action:none !important}
  body.stPick #context,body.stPick #annBar{display:none !important}
  #stHint button.primary{background:var(--accent,#315de7);color:#fff}
  #stOut{position:fixed;z-index:125;inset-inline:12px;bottom:calc(12px + env(safe-area-inset-bottom));max-height:52vh;display:none;
    flex-direction:column;background:var(--surface,#fff);border-radius:16px;box-shadow:0 18px 44px rgba(8,12,22,.28);
    border:1px solid var(--line,#e2e8f2);padding:12px}
  #stOut.on{display:flex}
  #stOut .hd{display:flex;align-items:center;gap:8px;margin-bottom:8px}
  #stOut .hd b{flex:1;font:800 13.5px var(--font,system-ui);color:var(--ink,#121a2b)}
  #stOut .hd button{border:0;background:var(--accent-soft,#eef1f7);color:var(--accent,#315de7);border-radius:9px;padding:6px 10px;font:700 12px var(--font,system-ui)}
  #stOut .src{font:600 11.5px/1.5 var(--font,system-ui);color:var(--muted,#66738d);margin-bottom:6px;max-height:3em;overflow:hidden}
  #stOut .tr{font:400 15px/1.7 var(--font,system-ui);color:var(--ink,#121a2b);overflow:auto;white-space:pre-wrap}
  `;
  document.head.append(css);

  const hint = document.createElement('div');
  hint.id = 'stHint';
  hint.innerHTML = '<span>حدد الكلمة أو الجملة بالمسح على النص</span><button type="button" class="primary" id="stGo">ترجم المحدد</button><button type="button" id="stCancel">إلغاء</button>';
  document.body.append(hint);

  const panel = document.createElement('div');
  panel.id = 'stOut';
  panel.innerHTML = '<div class="hd"><b>ترجمة الجزء المحدد</b><button type="button" id="stCopy">نسخ</button><button type="button" id="stClose">✕</button></div>' +
    '<div class="src" id="stSrc"></div><div class="tr" id="stTr"></div>';
  document.body.append(panel);

  let timer = 0, last = '';

  const selText = () => {
    try { return String(window.getSelection() || '').replace(/\s+/g, ' ').trim(); } catch (e) { return ''; }
  };
  function clearSel() {
    try { const sel = window.getSelection(); if (sel) sel.removeAllRanges(); } catch (e) {}
    last = '';
  }

  function arm() {
    arming = true;
    document.body.classList.add('stPick');
    hint.classList.add('on');
    last = '';
    clearSel();
  }
  function cancel() {
    arming = false;
    clearTimeout(timer);
    document.body.classList.remove('stPick');
    hint.classList.remove('on');
    clearSel();
  }

  /* الاختيار بإيده: يدوس على كلمة أو يمسح على سطر — بنعمل تحديد نص عادي
     (اللي بيطلع عليه مقابض السحب بتاعة النظام) وبنترجم المحدد بس. */
  let down = null;
  function wordRangeAt(x, y) {
    try {
      if (document.caretRangeFromPoint) return document.caretRangeFromPoint(x, y);
      if (document.caretPositionFromPoint) {
        const pos = document.caretPositionFromPoint(x, y);
        if (!pos) return null;
        const r = document.createRange();
        r.setStart(pos.offsetNode, pos.offset);
        r.collapse(true);
        return r;
      }
    } catch (e) {}
    return null;
  }
  function pickSelection(a, b) {
    const r1 = wordRangeAt(a.x, a.y), r2 = wordRangeAt(b.x, b.y);
    if (!r1 || !r2) return '';
    let r = document.createRange();
    try {
      r.setStart(r1.startContainer, r1.startOffset);
      r.setEnd(r2.endContainer, r2.endOffset);
      if (r.collapsed) { r = r1; }
    } catch (e) { r = r1; }
    /* دوسة واحدة = الكلمة اللي تحت الصباع بس (جوّه نفس سطر النص) */
    if (r.collapsed) {
      const n = r.startContainer, off = r.startOffset;
      if (n && n.nodeType === 3) {
        const t = n.data;
        let a2 = Math.min(off, t.length), b2 = a2;
        while (a2 > 0 && !/\s/.test(t[a2 - 1])) a2--;
        while (b2 < t.length && !/\s/.test(t[b2])) b2++;
        if (b2 > a2) { r = document.createRange(); r.setStart(n, a2); r.setEnd(n, b2); }
      }
    }
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    document.dispatchEvent(new Event('selectionchange'));
    return String(sel).replace(/\s+/g, ' ').trim();
  }

  document.addEventListener('pointerdown', ev => {
    if (!arming) return;
    if (!ev.target.closest || !ev.target.closest('.textLayer')) return;
    down = {x: ev.clientX, y: ev.clientY};
    ev.stopPropagation();
  }, true);
  function finish(a, b) {
    if (!arming || !down) return;
    down = null;
    const txt = pickSelection(a, b);
    if (txt) {
      clearTimeout(timer);
      last = txt;
      timer = setTimeout(() => { if (arming && selText() === txt) translatePicked(txt); }, 900);
    }
  }
  document.addEventListener('pointermove', ev => {
    if (!arming || !down) return;
    down.last = {x: ev.clientX, y: ev.clientY};
  }, true);
  document.addEventListener('pointerup', ev => {
    if (!arming || !down) return;
    if (!ev.target.closest || !ev.target.closest('.textLayer')) { down = null; return; }
    ev.stopPropagation();
    finish(down, {x: ev.clientX, y: ev.clientY});
  }, true);
  /* الموبايل بيبعت pointercancel بدل pointerup لما الإصبع يتحرك — بنكمّل من آخر نقطة */
  document.addEventListener('pointercancel', ev => {
    if (!arming || !down) return;
    finish(down, down.last || down);
  }, true);
  document.addEventListener('touchend', ev => {
    if (!arming || !down) return;
    const t = ev.changedTouches && ev.changedTouches[0];
    finish(down, t ? {x: t.clientX, y: t.clientY} : (down.last || down));
  }, true);
  document.addEventListener('selectionchange', () => {
    if (!arming) return;
    const t = selText();
    if (!t || t === last) return;
    last = t;
    clearTimeout(timer);
    timer = setTimeout(() => { if (arming && selText() === t) translatePicked(t); }, 900);
  });

  $('stGo').onclick = () => {
    const t = selText();
    if (!t) { open('', 'حدد كلمة أو جملة الأول بالمسح على النص، وبعدها اضغط «ترجم المحدد».', 'مفيش حاجة محددة'); return; }
    clearTimeout(timer);
    translatePicked(t);
  };

  const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  async function gtx(q, sl, tl) {
    const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' + sl + '&tl=' + tl + '&q=' + encodeURIComponent(q);
    const res = await fetch(url, {cache: 'no-store'});
    if (!res.ok) throw new Error('http');
    const j = await res.json();
    const out = (j && j[0] ? j[0].map(s => (s && s[0]) || '').join('') : '').trim();
    if (!out) throw new Error('empty');
    return out;
  }
  async function mymem(q, sl, tl) {
    const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(q) + '&langpair=' + sl + '|' + tl;
    const res = await fetch(url, {cache: 'no-store'});
    const j = await res.json();
    const out = ((j && j.responseData && j.responseData.translatedText) || '').trim();
    if (!out) throw new Error('empty');
    return out;
  }

  function open(src, text, title) {
    if ($('stSrc')) $('stSrc').textContent = src ? '«' + src.slice(0, 160) + '»' : '';
    if ($('stTr')) $('stTr').textContent = text || '';
    panel.querySelector('.hd b').textContent = title || 'ترجمة الجزء المحدد';
    panel.classList.add('on');
  }

  async function translatePicked(text) {
    const toAr = !ARABIC.test(text);
    const sl = toAr ? 'en' : 'ar', tl = toAr ? 'ar' : 'en';
    open(text, 'بترجم…');
    let out = '';
    try { out = await gtx(text.slice(0, 1800), sl, tl); }
    catch (e) {
      try { out = await mymem(text.slice(0, 480), sl, tl); }
      catch (e2) {
        open(text, navigator.onLine === false ? 'محتاج نت عشان يترجم.' : 'خدمة الترجمة مش بترد دلوقتي، جرّب تاني.');
        return;
      }
    }
    open(text, out + '\n\nترجمة آلية — راجع المصطلحات الطبية.');
  }

  $('stCancel').onclick = cancel;
  $('stClose').onclick = () => { panel.classList.remove('on'); clearRect(); };
  $('stCopy').onclick = async () => {
    const t = $('stTr').textContent || '';
    try { await navigator.clipboard.writeText(t); $('stCopy').textContent = 'اتنسخ'; }
    catch (e) { $('stCopy').textContent = 'النسخ مش متاح'; }
    setTimeout(() => { $('stCopy').textContent = 'نسخ'; }, 1600);
  };

  function intercept(ev) {
    const b = ev.target.closest && ev.target.closest('#translate, #trxPage');
    if (!b) return;
    const term = ($('term') && $('term').value || '').trim();
    if (term && b.id === 'translate') return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    if (arming) cancel(); else arm();
  }
  window.addEventListener('click', intercept, true);

  document.addEventListener('click', ev => {
    if (!arming) return;
    if (ev.target.closest && ev.target.closest('#back, #next, #prev')) cancel();
  }, true);
  document.addEventListener('change', ev => { if (ev.target && ev.target.id === 'pagejump' && arming) cancel(); }, true);
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && arming) cancel(); });
})();
